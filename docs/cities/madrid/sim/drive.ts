// Dev tool: drive a car around a route with the AI pilot, headless. Prints lap stats.
// npx tsx scripts/sim.ts [route] [car] [skill]
import { H } from './src/world/heightHook';
import { madridHeight } from './madridTerrain';
import * as MR from './madridRoutes';
H.fn = madridHeight;
const ROUTES: Record<string, () => any> = { paseo: MR.paseoDorado, anillo: MR.anilloCaldera };
import { Track } from './src/world/track';
import { CAR_BY_ID } from './src/car/carDefs';
import { Vehicle, DT } from './src/car/physics';
import { AIDriver } from './src/game/ai';

const routeId = process.argv[2] ?? 'corniche';
const carId = process.argv[3] ?? 'albatross';
const skill = Number(process.argv[4] ?? 1);
const track = new Track(ROUTES[routeId]());
const car = new Vehicle(CAR_BY_ID[carId], track);
const ai = new AIDriver(car, track, { id: 't', name: 'Test', skill, aggression: 0.5, line: 1, consistency: 1, drift: 0 });
car.placeOnRoad(track.startIndex, 0, 0);
let time = 0, maxV = 0, impacts = 0, respawns = 0, maxSlip = 0, driftT = 0, airT = 0, lastPrint = 0, progress = track.startIndex;
const finish = track.closed ? track.n * 1 : track.finishIndex;
let lapDist = 0;
while (time < 400) {
  car.clearEvents();
  const inp = ai.update(DT, [car]);
  car.step(inp);
  time += DT;
  maxV = Math.max(maxV, car.speed);
  maxSlip = Math.max(maxSlip, Math.abs(car.slip));
  if (car.drifting) driftT += DT;
  if (car.airborne) airT += DT;
  if (car.events.impact > 3) { impacts++; if (impacts < 12) console.log(`  impact ${car.events.impact.toFixed(1)} m/s at i=${car.index} v=${(car.speed*3.6).toFixed(0)} prof=${(track.speed[car.index]*3.6).toFixed(0)} lat=${car.lat.toFixed(1)} line=${track.lineOff[car.index].toFixed(1)} slip=${(car.slip*57.3).toFixed(0)} curv=${track.curv[car.index].toFixed(4)} steer=${inp.steer.toFixed(2)}`); }
  if (ai.respawnRequest) { ai.respawnRequest = false; respawns++; car.placeOnRoad(track.idx(progress - 5), 0, 10); console.log(`  respawn at ${progress} t=${time.toFixed(1)} lat=${car.lat.toFixed(1)}`); }
  const d = track.forward(progress, car.index);
  if (d > 0 && d < 40) { lapDist += d; progress = car.index; }
  if (time - lastPrint >= 10) {
    lastPrint = time;
    console.log(`t=${time.toFixed(0)}s i=${car.index} v=${(car.speed * 3.6).toFixed(0)}km/h gear=${car.gear} rpm=${car.rpm.toFixed(0)} lat=${car.lat.toFixed(1)} slip=${(car.slip * 57.3).toFixed(0)}° y=${car.y.toFixed(1)}`);
  }
  if (!track.closed && progress >= finish) break;
  if (track.closed && lapDist >= track.length) break;
}
console.log(`${routeId} ${carId}: ${time.toFixed(1)} s, avg ${(track.length / time * 3.6).toFixed(0)} km/h, top ${(maxV * 3.6).toFixed(0)} km/h, impacts ${impacts}, respawns ${respawns}, max slip ${(maxSlip * 57.3).toFixed(0)}°, drift ${driftT.toFixed(1)} s, air ${airT.toFixed(1)} s`);
