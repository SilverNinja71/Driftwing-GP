// Headless race on the Amazon routes (as scripts/racesim.ts), with open edges (barrier 'none' has
// no wall) so cars can fall off bridges: counts respawns, glides and impacts per racer.
// npx tsx racesim.ts [sumauma|varzea] [laps] [gates 0|1] [openEdges 0|1]
(globalThis as any).__CITY = 'amazon';
import { Track } from './src/world/track';
import { CARS, CAR_BY_ID } from './src/car/carDefs';
import { Race, type EventDef } from './src/game/race';
import { AIDriver, PILOT } from './src/game/ai';
import { sprint, circuit } from './routesAmazon';

const route = process.argv[2] ?? 'sumauma';
const laps = Number(process.argv[3] ?? 1);
const gates = (process.argv[4] ?? '1') === '1';
(globalThis as any).__OPEN_EDGES = (process.argv[5] ?? '1') === '1';
const track = new Track(route === 'varzea' ? circuit() : sprint());
const def: EventDef = { id: 'test', name: 'Test', type: track.closed ? 'circuit' : 'sprint', route, laps, sweep: { from: 17, to: 20 }, classes: ['A'], rivals: [], targets: [0, 0, 0, 0], reward: 0, blurb: '' } as EventDef;
const race = new Race(def, track);
race.addRacer('player', 'You', CAR_BY_ID.albatross, undefined, '#d9342b', null, 5);
const names = ['Rook', 'Celeste', 'Dario', 'Nyx', 'Mags'];
for (let k = 0; k < 5; k++) race.addRacer(names[k], names[k], CARS[k % CARS.length], undefined, '#888', { id: names[k], name: names[k], skill: 0.6 + k * 0.08, aggression: 0.5, line: 0.9, consistency: 0.9, drift: 0.5 }, k);
const pilot = new AIDriver(race.player.car, track, PILOT);
pilot.useGates = gates;
race.player.car.holoSolid = false;
race.autopilot = pilot;
const respawns: Record<string, number[]> = {};
const orig = race.respawn.bind(race);
const why: string[] = [];
race.respawn = (r: any) => { (respawns[r.name] ??= []).push(Math.round(r.lastIndex * track.ds)); if (process.argv[6] === 'why') why.push(`${r.name} @${Math.round(r.lastIndex * track.ds)} m: y ${r.car.y.toFixed(1)} lat ${r.car.lat?.toFixed(1)} v ${(r.car.speed * 3.6).toFixed(0)} km/h splash ${!!r.car.events?.splash} airborne ${r.car.airborne} road y ${track.y[r.lastIndex].toFixed(1)}`); orig(r); };
const noInput = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
let impacts = 0, glides = 0, clean = 0, hardImpacts = 0;
while (race.state !== 'finished' && race.time < 900) {
  if (gates) race.meter = 1;
  race.step(noInput);
  for (const e of race.events) {
    if (e.type === 'impact') { impacts++; if ((e as any).speed > 8) hardImpacts++; }
    if (e.type === 'glideStart') glides++;
    if (e.type === 'glideEnd' && (e as any).clean) clean++;
  }
}
console.log(`${route}: player (autopilot) finished in ${race.time.toFixed(1)} s, position ${race.player.position}; player glides ${glides} (clean ${clean}); impacts ${impacts} (over 8 m/s: ${hardImpacts}); open edges ${(globalThis as any).__OPEN_EDGES}`);
for (const w of why) console.log('   ', w);
for (const r of [...race.racers].sort((a, b) => a.position - b.position)) console.log(`  P${r.position} ${r.name.padEnd(8)} ${r.car.def.name.padEnd(10)} ${r.finished ? (r.finishMs / 1000).toFixed(1) + ' s' : 'running, ' + r.progress.toFixed(0) + ' m'} respawns ${(respawns[r.name] ?? []).length}${respawns[r.name] ? ' at ' + respawns[r.name].join(', ') + ' m' : ''}`);
