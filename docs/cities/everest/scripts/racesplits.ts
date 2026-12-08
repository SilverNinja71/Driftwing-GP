// racesim.ts with the player's car as an argument and split times (from GO) at named places, lap 1.
// npx tsx racesplits.ts route carId
import { Track } from './track';
import { EVEREST_ROUTES } from './everestRoutes';
import { CARS, CAR_BY_ID } from '/home/user/driftwing-gp/src/car/carDefs';
import { Race, type EventDef } from '/home/user/driftwing-gp/src/game/race';
import { AIDriver, PILOT } from '/home/user/driftwing-gp/src/game/ai';

const route = process.argv[2] ?? 'windhorse';
const carId = process.argv[3] ?? 'albatross';
const track = new Track(EVEREST_ROUTES[route]()) as any;
const def: EventDef = { id: 'test', name: 'Test', type: track.closed ? 'circuit' : 'sprint', route, laps: track.closed ? 3 : 1, sweep: { from: 17, to: 20 }, classes: ['A', 'B', 'C', 'D'], rivals: [], targets: [0, 0, 0, 0], reward: 0, blurb: '' };
const race = new Race(def, track);
race.addRacer('player', 'You', CAR_BY_ID[carId], undefined, '#d9342b', null, 5);
const names = ['Rook', 'Celeste', 'Dario', 'Nyx', 'Mags'];
for (let k = 0; k < 5; k++) race.addRacer(names[k], names[k], CARS[k % CARS.length], undefined, '#888', { id: names[k], name: names[k], skill: 0.6 + k * 0.08, aggression: 0.5, line: 0.9, consistency: 0.9, drift: 0.5 }, k);
const pilot = new AIDriver(race.player.car, track, PILOT);
pilot.useGates = true;
race.player.car.holoSolid = false;
race.autopilot = pilot;
const noInput = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
// progress (m from the start line) of each named place on lap 1
const marks: [string, number][] = track.closed
  ? [['Moraine Kicker', 192], ['Snout Hairpin', 343], ['diagonal', 615], ['Tarn Gate launch', 830], ['Mani Sweep', 1455], ['Yak Bends', 1646], ['line (lap 1)', 2117]]
  : [['White Chorten', 120], ['T1 braking', 480], ['Yak Bends', 617], ['base camp', 980], ['Moraine Kicker', 1280], ['Serac Kicker', 1504], ['Crevasse launch', 1860], ['the Stairs', 2277], ['portal', 3217], ['cave mouth', 3620], ['finish', 4242]];
const out: string[] = [];
let k = 0;
let wasRacing = false;
while (race.state !== 'finished' && race.time < 600) {
  race.meter = 1;
  race.step(noInput);
  if (race.state === 'racing' && !wasRacing) { wasRacing = true; out.push(`GO at race.time ${race.time.toFixed(2)}`); }
  for (const e of race.events as any[]) {
    if (e.type === 'glideStart' || e.type === 'glideEnd') out.push(`  ${race.time.toFixed(1)} s ${e.type} at progress ${race.player.progress.toFixed(0)} m, ${(race.player.car.speed * 3.6).toFixed(0)} km/h`);
  }
  while (k < marks.length && race.player.progress >= marks[k][1]) {
    out.push(`  ${race.time.toFixed(1)} s ${marks[k][0]} (${marks[k][1]} m), ${(race.player.car.speed * 3.6).toFixed(0)} km/h, position ${race.player.position}`);
    k++;
  }
}
console.log(`${route} / ${carId}: finished ${race.time.toFixed(1)} s, P${race.player.position}`);
console.log(out.join('\n'));
