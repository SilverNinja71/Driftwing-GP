// The first seconds of each race: where the player (autopilot) is every 2.5 s after the green
// light, its speed and place, and the leader's gap, for "the first 30 s" storyboard.
(globalThis as any).__CITY = 'amazon';
(globalThis as any).__OPEN_EDGES = true;
import { Track } from './src/world/track';
import { CARS, CAR_BY_ID } from './src/car/carDefs';
import { Race, type EventDef } from './src/game/race';
import { AIDriver, PILOT } from './src/game/ai';
import { sprint, circuit } from './routesAmazon';
const route = process.argv[2] ?? 'sumauma';
const track = new Track(route === 'varzea' ? circuit() : sprint());
const def = { id: 't', name: 'T', type: track.closed ? 'circuit' : 'sprint', route, laps: 1, sweep: { from: 17, to: 20 }, classes: ['A'], rivals: [], targets: [0, 0, 0, 0], reward: 0, blurb: '' } as unknown as EventDef;
const race = new Race(def, track);
race.addRacer('player', 'You', CAR_BY_ID.albatross, undefined, '#d9342b', null, 5);
const names = ['Rook', 'Celeste', 'Dario', 'Nyx', 'Mags'];
for (let k = 0; k < 5; k++) race.addRacer(names[k], names[k], CARS[k % CARS.length], undefined, '#888', { id: names[k], name: names[k], skill: 0.6 + k * 0.08, aggression: 0.5, line: 0.9, consistency: 0.9, drift: 0.5 }, k);
const pilot = new AIDriver(race.player.car, track, PILOT);
pilot.useGates = true;
race.autopilot = pilot;
const noInput = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
let next = 0, t0 = -1;
while (race.state !== 'finished' && race.time < 60) {
  race.step(noInput);
  if (race.state === 'racing' && t0 < 0) t0 = race.time;
  if (t0 >= 0 && race.time - t0 >= next) {
    const p = race.player, lead = [...race.racers].sort((a, b) => b.progress - a.progress)[0];
    const s = t0 >= 0 ? track.sAt(p.lastIndex) : 0;
    console.log(`t+${next.toFixed(1).padStart(4)} s  player ${p.progress.toFixed(0).padStart(4)} m race (road ${s.toFixed(0)} m) ${(p.car.speed * 3.6).toFixed(0).padStart(3)} km/h P${p.position}  y ${p.car.y.toFixed(1)}  leader ${lead.name} ${lead.progress.toFixed(0)} m`);
    next += 2.5;
    if (next > 35) break;
  }
}
