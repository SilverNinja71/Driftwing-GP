// Drive a Greece route with the game's AI (read-only imports), the test pilot's gate use on or off,
// and print when the car passes key road metres and when it glides. usage: tsx simglide.ts <route> <car> <gates 0|1> [laps]
import { GREECE_ROUTES } from '../tools/greece-routes';
import { Track } from '../tools/track-gr';
import { CAR_BY_ID } from '/home/user/driftwing-gp/src/car/carDefs';
import { Vehicle, DT } from '/home/user/driftwing-gp/src/car/physics';
import { AIDriver, PILOT } from '/home/user/driftwing-gp/src/game/ai';
import { convert } from './check-gp-lib';
const routeId = process.argv[2] ?? 'greece-helios', carId = process.argv[3] ?? 'albatross';
const gates = process.argv[4] !== '0', laps = Number(process.argv[5] ?? 1);
const track = new Track(convert(GREECE_ROUTES[routeId]()) as never);
const car = new Vehicle(CAR_BY_ID[carId], track as never);
const ai = new AIDriver(car, track as never, PILOT);
ai.useGates = gates;
car.placeOnRoad(track.startIndex, 0, 0);
const marks = routeId === 'greece-helios'
  ? [290, 470, 572, 700, 880, 1154, 1438, 1690, 2100, 2272, 2410, 2646, 3052, 3250]
  : [220, 560, 700, 928, 1282, 1420, 1982, 2239];
let time = 0, progress = track.startIndex, dist = 0, mi = 0, lap = 0, glideFrom = -1, respawns = 0;
const total = track.closed ? track.length * laps : track.sAt(track.finishIndex) - track.sAt(track.startIndex);
const out: string[] = [];
while (time < 600) {
  car.clearEvents();
  if (gates) { track.kickRaise.fill(1); ai.gateTarget = 0; }
  car.step(ai.update(DT, [car]));
  time += DT;
  if (gates && !(car as any).glideGate && car.airborne && car.airTime < 0.2) {
    for (let gi = 0; gi < track.gates.length; gi++) {
      const d = track.delta(track.gates[gi].launch, car.index);
      if (d >= -2 && d <= 8) car.startGlide(gi);
    }
  }
  if (ai.respawnRequest) { ai.respawnRequest = false; respawns++; car.placeOnRoad(track.idx(progress - 5), 0, 10); }
  const g = (car as any).glideGate;
  if (g && glideFrom < 0) { glideFrom = time; out.push(`glide start ${time.toFixed(1)}s at ${(car.speed * 3.6).toFixed(0)} km/h`); }
  if (!g && glideFrom >= 0) { out.push(`glide end ${time.toFixed(1)}s (${(time - glideFrom).toFixed(1)} s in the air)`); glideFrom = -1; }
  const d = track.forward(progress, car.index);
  if (d > 0 && d < 200) { dist += d * track.ds; progress = car.index; }
  const s0 = track.closed ? lap * track.length : track.sAt(track.startIndex);
  while (mi < marks.length && dist + track.sAt(track.startIndex) * (track.closed ? 0 : 1) >= marks[mi] + (track.closed ? lap * track.length : 0)) {
    out.push(`${track.closed ? 'L' + (lap + 1) + ' ' : ''}s ${marks[mi]}: ${time.toFixed(1)}s ${(car.speed * 3.6).toFixed(0)} km/h`);
    mi++;
    if (track.closed && mi === marks.length && lap + 1 < laps) { lap++; mi = 0; }
  }
  void s0;
  if (dist >= total) break;
}
console.log(`${routeId} ${carId} gates ${gates ? 'on' : 'off'}: ${time.toFixed(1)} s, respawns ${respawns}\n  ` + out.join('\n  '));
