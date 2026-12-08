// Drive a route with the game's own AI (read-only imports) and log where the car is every 0.5 s,
// so the sky's sweep can be mapped to places on the road. usage: tsx simlog.ts <route> <car> [laps]
import { writeFileSync } from 'node:fs';
import { GREECE_ROUTES as ROUTES } from '../tools/greece-routes';
import { Track } from '../tools/track-gr';
import { CAR_BY_ID } from '/home/user/driftwing-gp/src/car/carDefs';
import { Vehicle, DT } from '/home/user/driftwing-gp/src/car/physics';
import { AIDriver } from '/home/user/driftwing-gp/src/game/ai';

const routeId = process.argv[2] ?? 'greece-helios';
const carId = process.argv[3] ?? 'albatross';
const laps = Number(process.argv[4] ?? 1);
const track = new Track(ROUTES[routeId]() as never);
const car = new Vehicle(CAR_BY_ID[carId], track);
const ai = new AIDriver(car, track, { id: 't', name: 'Test', skill: 1, aggression: 0.5, line: 1, consistency: 1, drift: 0 });
car.placeOnRoad(track.startIndex, 0, 0);
let time = 0, progress = track.startIndex, dist = 0, last = -1;
const log: { t: number; race: number; s: number; x: number; y: number; z: number; hd: number; v: number }[] = [];
const total = track.closed ? track.length * laps : track.sAt(track.finishIndex) - track.sAt(track.startIndex);
while (time < 600) {
  car.clearEvents();
  const inp = ai.update(DT, [car]);
  car.step(inp);
  time += DT;
  if (ai.respawnRequest) { ai.respawnRequest = false; car.placeOnRoad(track.idx(progress - 5), 0, 10); }
  const d = track.forward(progress, car.index);
  if (d > 0 && d < 200) { dist += d * track.ds; progress = car.index; }
  if (Math.floor(time * 2) !== last) {
    last = Math.floor(time * 2);
    const i = car.index;
    log.push({ t: +time.toFixed(2), race: +dist.toFixed(1), s: +track.sAt(i).toFixed(1), x: +car.x.toFixed(1), y: +car.y.toFixed(1), z: +car.z.toFixed(1),
      hd: +(Math.atan2(track.tx[i], track.tz[i]) * 180 / Math.PI).toFixed(1), v: +(car.speed * 3.6).toFixed(0) });
  }
  if (dist >= total) break;
}
writeFileSync(`simlog-${routeId}-${carId}.json`, JSON.stringify({ routeId, carId, total, time, log }));
console.log(`${routeId} ${carId}: ${time.toFixed(1)} s for ${total.toFixed(0)} m, ${log.length} samples`);
