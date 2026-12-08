// Critic: a full AI race on the Wild West routes with the real engine (racesim.ts's method).
import { Track } from '/home/user/driftwing-gp/src/world/track';
import { CARS, CAR_BY_ID } from '/home/user/driftwing-gp/src/car/carDefs';
import { Race, type EventDef } from '/home/user/driftwing-gp/src/game/race';
import { AIDriver, PILOT } from '/home/user/driftwing-gp/src/game/ai';
import { sundown, goldspur } from './routes-real';
import { ROUTES } from '/home/user/driftwing-gp/src/world/routes';

const which = process.argv[2] ?? 'sundown';
const laps = Number(process.argv[3] ?? 1);
const gates = (process.argv[4] ?? '1') === '1';
const track = new Track(which === 'sundown' ? sundown() : which === 'goldspur' ? goldspur() : ROUTES[which]());
const def: EventDef = { id: 'test', name: 'Test', type: track.closed ? 'circuit' : 'sprint', route: track.def.id, laps, sweep: { from: 18.55, to: 19.15 }, classes: ['A'], rivals: [], targets: [0, 0, 0, 0], reward: 0, blurb: '' } as EventDef;
const race = new Race(def, track);
race.addRacer('player', 'You', CAR_BY_ID.albatross, undefined, '#d9342b', null, 5);
const names = ['Rook', 'Celeste', 'Dario', 'Nyx', 'Mags'];
for (let k = 0; k < 5; k++) race.addRacer(names[k], names[k], CARS[k % CARS.length], undefined, '#888', { id: names[k], name: names[k], skill: 0.6 + k * 0.08, aggression: 0.5, line: 0.9, consistency: 0.9, drift: 0.5 }, k);
const pilot = new AIDriver(race.player.car, track, PILOT);
pilot.useGates = gates;
race.player.car.holoSolid = false;
race.autopilot = pilot;
let steps = 0;
const noInput = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
const marks = [870, 2080, 2484, 3976];
const hit = new Set<number>();
let respawns = 0;
while (race.state !== 'finished' && race.time < 400) {
  if (gates) race.meter = 1;
  race.step(noInput);
  steps++;
  const p = race.player;
  const s = track.sAt(p.car.index);
  for (const m of marks) if (!hit.has(m) && !track.closed && s >= m && s < m + 40) { hit.add(m); console.log(`  player at s ${m}: t ${race.time.toFixed(1)} s, ${(p.car.speed * 3.6).toFixed(0)} km/h, y ${p.car.y.toFixed(1)}`); }
  for (const e of race.events) {
    if (e.type === 'respawn') respawns++;
    if (e.type === 'glideStart' || e.type === 'glideEnd' || e.type === 'respawn' || (e.type as string) === 'gateFail') console.log(`  ${race.time.toFixed(1)}s`, JSON.stringify(e));
  }
}
console.log(`${which} gates=${gates}: finished in ${race.time.toFixed(1)} s, position ${race.player.position}, respawn events ${respawns}`);
for (const r of [...race.racers].sort((a, b) => a.position - b.position)) console.log(`  P${r.position} ${r.name.padEnd(8)} ${r.car.def.name.padEnd(10)} ${r.finished ? (r.finishMs / 1000).toFixed(1) + ' s' : 'running, ' + r.progress.toFixed(0) + ' m'}`);
