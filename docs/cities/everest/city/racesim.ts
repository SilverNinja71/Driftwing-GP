// A full headless race on an Everest route with the game's Race, 5 rivals, and the autopilot in
// the player's car (wing meter held full so it takes every gate). No rendering, no sound.
// npx tsx racesim.ts [route] [laps]
import { Track } from './track';
import { EVEREST_ROUTES } from './everestRoutes';
import { CARS, CAR_BY_ID } from '/home/user/driftwing-gp/src/car/carDefs';
import { Race, type EventDef } from '/home/user/driftwing-gp/src/game/race';
import { AIDriver, PILOT } from '/home/user/driftwing-gp/src/game/ai';

const route = process.argv[2] ?? 'windhorse';
const laps = Number(process.argv[3] ?? 1);
const track = new Track(EVEREST_ROUTES[route]()) as any;
const def: EventDef = { id: 'test', name: 'Test', type: track.closed ? 'circuit' : 'sprint', route, laps, sweep: { from: 17, to: 20 }, classes: ['A'], rivals: [], targets: [0, 0, 0, 0], reward: 0, blurb: '' };
const race = new Race(def, track);
race.addRacer('player', 'You', CAR_BY_ID.albatross, undefined, '#d9342b', null, 5);
const names = ['Rook', 'Celeste', 'Dario', 'Nyx', 'Mags'];
for (let k = 0; k < 5; k++) race.addRacer(names[k], names[k], CARS[k % CARS.length], undefined, '#888', { id: names[k], name: names[k], skill: 0.6 + k * 0.08, aggression: 0.5, line: 0.9, consistency: 0.9, drift: 0.5 }, k);
const pilot = new AIDriver(race.player.car, track, PILOT);
pilot.useGates = true;
race.player.car.holoSolid = false;
race.autopilot = pilot;
const noInput = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
const glides: string[] = [];
let respawns = 0;
while (race.state !== 'finished' && race.time < 600) {
  race.meter = 1;
  race.step(noInput);
  for (const e of race.events as any[]) {
    if (e.type === 'glideStart' || e.type === 'glideEnd') glides.push(`${race.time.toFixed(1)}s ${e.type}${e.type === 'glideEnd' ? ' ' + JSON.stringify(e) : ''} y=${race.player.car.y.toFixed(1)} v=${(race.player.car.speed * 3.6).toFixed(0)}`);
    if (e.type === 'respawn') respawns++;
  }
}
console.log(glides.join('\n'));
console.log(`${route}: player finished in ${race.time.toFixed(1)} s, position ${race.player.position}, respawns ${respawns}`);
for (const r of [...race.racers].sort((a: any, b: any) => a.position - b.position) as any[]) console.log(`  P${r.position} ${r.name.padEnd(8)} ${r.car.def.name.padEnd(10)} ${r.finished ? (r.finishMs / 1000).toFixed(1) + ' s' : 'running, ' + r.progress.toFixed(0) + ' m'}`);
