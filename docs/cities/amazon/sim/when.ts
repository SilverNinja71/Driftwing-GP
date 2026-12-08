// When the player (autopilot) passes each feature after the green light, and at what speed.
(globalThis as any).__CITY = 'amazon';
(globalThis as any).__OPEN_EDGES = true;
import { Track } from './src/world/track';
import { CARS, CAR_BY_ID } from './src/car/carDefs';
import { Race, type EventDef } from './src/game/race';
import { AIDriver, PILOT } from './src/game/ai';
import { sprint } from './routesAmazon';
const track = new Track(sprint());
const def = { id: 't', name: 'T', type: 'sprint', route: 'amazon-canopy', laps: 1, sweep: { from: 17, to: 20 }, classes: ['A'], rivals: [], targets: [0, 0, 0, 0], reward: 0, blurb: '' } as unknown as EventDef;
const race = new Race(def, track);
race.addRacer('player', 'You', CAR_BY_ID.albatross, undefined, '#d9342b', null, 5);
const names = ['Rook', 'Celeste', 'Dario', 'Nyx', 'Mags'];
for (let k = 0; k < 5; k++) race.addRacer(names[k], names[k], CARS[k % CARS.length], undefined, '#888', { id: names[k], name: names[k], skill: 0.6 + k * 0.08, aggression: 0.5, line: 0.9, consistency: 0.9, drift: 0.5 }, k);
const pilot = new AIDriver(race.player.car, track, PILOT);
pilot.useGates = true;
race.autopilot = pilot;
const marks: [string, number][] = [['Canopy Stair', 1150], ['ravine span', 1416], ['the Leap lip', 1962], ['landing', 2234], ['Sun Terrace corner', 2300], ['causeway head', 2600], ['Temple Steps lip', 2680], ['the Lianas', 3120], ['Beach Launch lip', 3700], ['finish', 3840]];
const noInput = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
let t0 = -1, k = 0, maxS = 0;
while (race.state !== 'finished' && race.time < 200 && k < marks.length) {
  if (process.argv[2] === 'wing') race.meter = 1;
  race.step(noInput);
  if (race.state === 'racing' && t0 < 0) t0 = race.time;
  const s = track.sAt(race.player.lastIndex);
  maxS = Math.max(maxS, s);
  while (k < marks.length && maxS >= marks[k][1]) { const t = race.time - t0; console.log(`${marks[k][0].padEnd(20)} road ${marks[k][1]} m at ${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')} (${t.toFixed(1)} s), ${(race.player.car.speed * 3.6).toFixed(0)} km/h, P${race.player.position}`); k++; }
}
