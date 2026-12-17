// Dev tool: run a full event headless with the autopilot driving the player car.
// npx tsx scripts/racesim.ts [route] [laps] [gates:0|1]
// gates 1 lets the autopilot fly the wing gates (they launch for free); its Nitro bar fills only by
// drifting, as in a race.
import { ROUTES } from '../src/world/routes';
import { Track } from '../src/world/track';
import { CARS, CAR_BY_ID } from '../src/car/carDefs';
import { Race, type EventDef } from '../src/game/race';
import { AIDriver, PILOT } from '../src/game/ai';

const route = process.argv[2] ?? 'japan-gates';
const laps = Number(process.argv[3] ?? 1);
const gates = (process.argv[4] ?? '1') === '1';
const track = new Track(ROUTES[route]());
const def: EventDef = { id: 'test', name: 'Test', type: track.closed ? 'circuit' : 'sprint', route, laps, sweep: { from: 17, to: 20 }, classes: ['A'], rivals: [], targets: [0, 0, 0, 0], reward: 0, blurb: '' };
const race = new Race(def, track);
race.addRacer('player', 'You', CAR_BY_ID.albatross, undefined, '#d9342b', null, 5);
const names = ['Rook', 'Celeste', 'Dario', 'Nyx', 'Mags'];
for (let k = 0; k < 5; k++) race.addRacer(names[k], names[k], CARS[k % CARS.length], undefined, '#888', { id: names[k], name: names[k], skill: 0.6 + k * 0.08, aggression: 0.5, line: 0.9, consistency: 0.9, drift: 0.5 }, k);
const pilot = new AIDriver(race.player.car, track, PILOT);
pilot.useGates = gates;
race.player.car.holoSolid = false;
race.autopilot = pilot;
const t0 = Date.now();
let steps = 0;
const noInput = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
while (race.state !== 'finished' && race.time < 600) {
  race.step(noInput);
  steps++;
  for (const e of race.events) {
    if (e.type === 'skill' && (e.kind === 'drift' || e.kind === 'clean')) continue;
    if (e.type === 'checkpoint' || e.type === 'skill' && e.kind === 'overtake') continue;
    console.log(`  ${race.time.toFixed(1)}s`, JSON.stringify(e), e.type === 'glideEnd' || e.type === 'glideStart' ? `y=${race.player.car.y.toFixed(1)} v=${(race.player.car.speed*3.6).toFixed(0)}` : '');
  }
}
console.log(`finished in ${race.time.toFixed(1)} s (${steps} steps, ${(Date.now() - t0)} ms wall), position ${race.player.position}, score ${race.score}`);
for (const r of [...race.racers].sort((a, b) => a.position - b.position)) console.log(`  P${r.position} ${r.name.padEnd(8)} ${r.car.def.name.padEnd(10)} ${r.finished ? (r.finishMs / 1000).toFixed(1) + ' s' : 'running, ' + r.progress.toFixed(0) + ' m'}`);
