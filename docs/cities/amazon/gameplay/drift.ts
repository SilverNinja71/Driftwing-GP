// Drift scores on the sprint (Buttress Ballet): the pilot drifting, in the shearwater, solo, gates on.
(globalThis as any).__CITY = 'amazon';
(globalThis as any).__OPEN_EDGES = true;
import { Track } from '../sim/src/world/track';
import { CAR_BY_ID } from '../sim/src/car/carDefs';
import { Race, type EventDef } from '../sim/src/game/race';
import { AIDriver, PILOT } from '../sim/src/game/ai';
import { defaultCarSetup } from '../sim/src/core/save';
import { mulberry32 } from '../sim/src/core/rng';
import { DT } from '../sim/src/car/physics';
import { sprint } from '../sim/routesAmazon';
import './race'; // installs the optional open-edge caution (env CAUTION, RESCUE)
const car = process.argv[2] ?? 'shearwater', drift = Number(process.argv[3] ?? 1);
const scores: number[] = [];
for (const seed of [1, 2, 3, 4, 5, 6, 7]) {
  Math.random = mulberry32(seed);
  const track = new Track(sprint());
  (track as any).computeWalls(); // the sim's open-edge patch reads barrierAt() before raceEnd is set: rebuild so 'none' is really open
  const def = { id: 'amazon-drift', name: 't', type: 'drift', route: 'amazon-canopy', laps: 1, sweep: { from: 8, to: 9 }, classes: ['D', 'C', 'B', 'A'], rivals: [], targets: [4000, 8000, 13000, 21000], reward: 0, blurb: '' } as unknown as EventDef;
  const race = new Race(def, track);
  const p = race.addRacer('player', 'You', CAR_BY_ID[car], defaultCarSetup(), '#fff', null, 0);
  const pilot = new AIDriver(p.car, track, { ...PILOT, drift }); pilot.useGates = true; race.autopilot = pilot; p.car.holoSolid = false; p.car.driftEnabled = true;
  const idle = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
  let resp = 0, dr = 0;
  for (let n = 0; n < 400 / DT; n++) { race.step(idle); if (p.car.drifting) dr += DT; for (const e of race.events) if (e.type === 'respawn') resp++; if (p.finished) break; }
  scores.push(Math.round(race.score));
  console.log(`seed ${seed}: score ${Math.round(race.score)}, time ${(p.finishMs / 1000).toFixed(1)} s, drifting ${dr.toFixed(0)} s, respawns ${resp}`);
}
scores.sort((a, b) => a - b);
console.log(car, 'drift', drift, 'median', scores[3], 'targets (Tarnside [4000, 8000, 13000, 21000] x median/31148):', [4000, 8000, 13000, 21000].map((x) => Math.round(x * scores[3] / 31148 / 500) * 500).join(', '));
