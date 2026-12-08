// Drive each Everest route with the game's own AI pilot and physics, headless (no rendering, no sound).
// npx tsx sim.ts [route] [car] [skill]
import { Track } from './track';
import { EVEREST_ROUTES } from './everestRoutes';
import { CAR_BY_ID } from '/home/user/driftwing-gp/src/car/carDefs';
import { Vehicle, DT } from '/home/user/driftwing-gp/src/car/physics';
import { AIDriver } from '/home/user/driftwing-gp/src/game/ai';

export function run(routeId: string, carId: string, skill: number, verbose = false) {
  const track = new Track(EVEREST_ROUTES[routeId]());
  const car = new Vehicle(CAR_BY_ID[carId], track as any);
  const ai = new AIDriver(car, track as any, { id: 't', name: 'Test', skill, aggression: 0.5, line: 1, consistency: 1, drift: 0 });
  car.placeOnRoad(track.startIndex, 0, 0);
  let time = 0, maxV = 0, impacts = 0, respawns = 0, airT = 0, glides = 0, progress = track.startIndex, lapDist = 0, wasGlide = false;
  const finish = track.finishIndex;
  const splits: Record<string, number> = {};
  const marks: [string, number][] = routeId === 'windhorse'
    ? [['T1', 516], ['base camp', 1016], ['kicker', 1316], ['crevasse', 1917], ['Stairs', 2313], ['portal', 3253], ['mouth', 3659], ['finish', 4270]]
    : [['kicker', 193], ['hairpin', 343], ['tarn', 849], ['mani', 1455], ['yak', 1646], ['line', 2110]];
  const log: string[] = [];
  while (time < 400) {
    car.clearEvents();
    const inp = ai.update(DT, [car]);
    car.step(inp);
    time += DT;
    maxV = Math.max(maxV, car.speed);
    if (car.airborne) airT += DT;
    const g = !!(car as any).glideGate;
    if (g && !wasGlide) { glides++; log.push(`  glide at i=${car.index} t=${time.toFixed(1)} v=${(car.speed * 3.6).toFixed(0)}`); }
    wasGlide = g;
    if (car.events.impact > 3) { impacts++; if (verbose && impacts < 15) log.push(`  impact ${car.events.impact.toFixed(1)} m/s at s=${(car.index * track.ds).toFixed(0)} v=${(car.speed * 3.6).toFixed(0)} lat=${car.lat.toFixed(1)}`); }
    if (ai.respawnRequest) { ai.respawnRequest = false; respawns++; car.placeOnRoad(track.idx(progress - 5), 0, 10); log.push(`  respawn at s=${(progress * track.ds).toFixed(0)} t=${time.toFixed(1)}`); }
    const d = track.forward(progress, car.index);
    if (d > 0 && d < 40) { lapDist += d; progress = car.index; }
    const sNow = (track.closed ? lapDist : progress * track.ds);
    if (verbose && Math.abs(time / 3 - Math.round(time / 3)) < DT / 6) log.push(`  t=${time.toFixed(0)} s=${(car.index * track.ds).toFixed(0)} v=${(car.speed * 3.6).toFixed(0)} prof=${(track.speed[car.index] * 3.6).toFixed(0)} lat=${car.lat.toFixed(1)} y=${car.y.toFixed(1)}`);
    for (const [name, s] of marks) if (splits[name] === undefined && sNow >= s) splits[name] = Math.round(time * 10) / 10;
    if (!track.closed && progress >= finish) break;
    if (track.closed && lapDist >= track.length) break;
  }
  const raceLen = track.closed ? track.length : (track.finishIndex - track.startIndex) * track.ds;
  return { routeId, carId, skill, time: +time.toFixed(1), avgKmh: Math.round(raceLen / time * 3.6), topKmh: Math.round(maxV * 3.6), impacts, respawns, glides, air: +airT.toFixed(1), splits, log };
}
if (process.argv[1]?.endsWith('sim.ts')) {
  const r = run(process.argv[2] ?? 'windhorse', process.argv[3] ?? 'albatross', Number(process.argv[4] ?? 1), true);
  console.log(r.log.join('\n'));
  const { log, ...rest } = r;
  console.log(JSON.stringify(rest));
}
