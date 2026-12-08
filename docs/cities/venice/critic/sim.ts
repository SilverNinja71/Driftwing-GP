// npx tsx sim.ts <laguna|ponte> <gates 0|1>: the current engine's Race + AI on Venice's routes.
import { Track } from './src/world/track';
import { CARS, CAR_BY_ID } from './src/car/carDefs';
import { Race, type EventDef } from './src/game/race';
import { AIDriver, PILOT } from './src/game/ai';
import { L, S } from './defs';
const which = process.argv[2] ?? 'laguna'; const gates = (process.argv[3] ?? '1') === '1';
const d = which === 'laguna' ? L : S; const track = new Track(d);
const def: EventDef = { id: 'test', name: 'Test', type: track.closed ? 'circuit' : 'sprint', route: d.id, laps: 1, sweep: { from: 17, to: 20 }, classes: ['A'], rivals: [], targets: [0, 0, 0, 0], reward: 0, blurb: '' } as any;
const race = new Race(def, track);
race.addRacer('player', 'You', CAR_BY_ID.albatross, undefined, '#d9342b', null, 5);
const names = ['Rook', 'Celeste', 'Dario', 'Nyx', 'Mags'];
for (let k = 0; k < 5; k++) race.addRacer(names[k], names[k], CARS[k % CARS.length], undefined, '#888', { id: names[k], name: names[k], skill: 0.6 + k * 0.08, aggression: 0.5, line: 0.9, consistency: 0.9, drift: 0.5 } as any, k);
const pilot = new AIDriver(race.player.car, track, PILOT); pilot.useGates = gates;
race.player.car.holoSolid = false; race.autopilot = pilot;
const noInput = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
let maxAir = 0, airS = 0, respawns = 0; let lastY = 0;
while (race.state !== 'finished' && race.time < 400) {
  if (gates) race.meter = 1;
  race.step(noInput as any);
  const c: any = race.player.car;
  for (const e of race.events as any[]) {
    if (e.type === 'respawn' || /respawn|reset|crash/i.test(e.type)) respawns++;
    if (e.type === 'glideStart' || e.type === 'glideEnd' || e.type === 'ramp' || e.type === 'landing' || e.type === 'respawn')
      console.log(`  ${race.time.toFixed(1)}s ${JSON.stringify(e)} y=${c.y.toFixed(1)} v=${(c.speed * 3.6).toFixed(0)}`);
  }
}
console.log(`${which} gates=${gates}: finished ${race.state === 'finished'} in ${race.time.toFixed(1)} s, P${race.player.position}, respawn-like events ${respawns}`);
for (const r of [...race.racers].sort((a, b) => a.position - b.position)) console.log(`  P${r.position} ${r.name.padEnd(8)} ${r.finished ? (r.finishMs / 1000).toFixed(1) + ' s' : 'running, ' + r.progress.toFixed(0) + ' m'}`);
