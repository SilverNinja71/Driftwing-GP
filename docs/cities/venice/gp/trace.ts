// Scratch: trace the passive Volo glide (heading, velocity heading, lateral, height) to see the early swing.
import { Track } from './src/world/track';
import { laguna } from './src/world/vroutes';
import { Race } from './src/game/race';
import { CAR_BY_ID } from './src/car/carDefs';
import { defaultCarSetup } from './src/core/save';
import { AIDriver, PILOT } from './src/game/ai';
import { DT } from './src/car/physics';
import { mulberry32 } from './src/core/rng';
(globalThis as any).__FLIGHT = { steer: 0.30, correct: 0.05, correctMax: 0.4, corridor: 10, flare: 0 };
Math.random = mulberry32(7);
const track = new Track(laguna());
const g = track.gates[0];
const ux = (g.target[0] - g.start[0]) / g.span, uz = (g.target[2] - g.start[2]) / g.span;
const def: any = { id: 'v', name: 'v', type: 'circuit', route: 'venice-laguna', laps: 1, sweep: { from: 18, to: 18.5 }, classes: ['A'], rivals: [], targets: [0, 0, 0, 0], reward: 0, blurb: '' };
const race = new Race(def, track);
const player = race.addRacer('player', 'You', CAR_BY_ID['albatross'], defaultCarSetup(), '#fff', null, 0);
const ap = new AIDriver(player.car, track, { ...PILOT, drift: 0 }); ap.useGates = true; race.autopilot = ap;
const idle = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
const deg = (r: number) => ((r * 180) / Math.PI).toFixed(0);
let k = 0, was = false;
for (let n = 0; n < 120 / DT; n++) {
  race.meter = 1; race.step(idle);
  const c = player.car; const s = c.index * track.ds;
  if (!c.glideGate && s > 1960 && s < 2030 && n % 12 === 0) console.log(`  road s ${s.toFixed(0)} v ${(c.speed * 3.6).toFixed(0)} lat ${c.lat.toFixed(1)} heading ${deg(c.heading)} vel ${deg(Math.atan2(c.vx, c.vz))} committed ${(ap as any).committed}`);
  if (c.glideGate) {
    if (!was) console.log(`launch: heading ${deg(c.heading)} (engine), velocity heading ${deg(Math.atan2(c.vx, c.vz))}, bearing ${deg(g.bearing)}, speed ${(c.speed * 3.6).toFixed(0)}`);
    was = true;
    if (k++ % 15 === 0) { const px = c.x - g.start[0], pz = c.z - g.start[2]; console.log(`t ${c.glideT.toFixed(2)} time ${c.glideTime.toFixed(2)} lat ${(-(px * uz - pz * ux)).toFixed(1)} heading ${deg(c.heading)} vel ${deg(Math.atan2(c.vx, c.vz))} y ${c.y.toFixed(1)} vy ${c.vy.toFixed(1)}`); }
  } else if (was) break;
}
