// Repeated headless races: the AI has random elements (its line wobble, drift flicks, the rivals'
// starting wing charge), so one run per route can mislead. Same set-up as analyze.ts / simcurrent.ts
// (the PILOT AI drives the player's car with a full wing; five rivals at skill 0.60-0.92), run N times.
// Run from this folder: npx --prefix /home/user/driftwing-gp tsx simstats.ts <N> <route> [<route> ...]
// Routes: fogline and lantern (proposed pipeline), fogline-cur and lantern-cur (current pipeline),
// or any current route id (corniche, halvard, greywater, gull, porto).
import { Track as TrackBay, TrackKnobs } from './trackBay.ts';
import { lanternCircuit, foglineSprint } from './bayRoutes.ts';
import { ROUTES } from '/home/user/driftwing-gp/src/world/routes.ts';
import { Track } from '/home/user/driftwing-gp/src/world/track.ts';
import { CARS, CAR_BY_ID } from '/home/user/driftwing-gp/src/car/carDefs.ts';
import { Race, type EventDef } from '/home/user/driftwing-gp/src/game/race.ts';
import { AIDriver, PILOT } from '/home/user/driftwing-gp/src/game/ai.ts';

const N = Number(process.argv[2] ?? 8);
const ids = process.argv.slice(3);
function build(id: string): any {
  if (id.startsWith('fogline') || id.startsWith('lantern')) {
    const def = id.startsWith('fogline') ? foglineSprint() : lanternCircuit();
    TrackKnobs.on = !id.endsWith('-cur');
    const t = new TrackBay(def);
    TrackKnobs.on = false;
    return t;
  }
  return new Track(ROUTES[id]());
}
const med = (a: number[]) => { const b = [...a].sort((x, y) => x - y); return b.length % 2 ? b[(b.length - 1) / 2] : (b[b.length / 2 - 1] + b[b.length / 2]) / 2; };
for (const id of ids) for (const carId of ['puffin', 'albatross']) {
  const times: number[] = [], places: number[] = [], hits: number[] = [], bigs: number[] = [], misses: number[] = [];
  let gates = 0;
  for (let run = 0; run < N; run++) {
    const track = build(id);
    gates = track.gates.length;
    const ev: EventDef = { id: 'test', name: 'Test', type: track.closed ? 'circuit' : 'sprint', route: track.def.id, laps: 1, sweep: { from: 17, to: 20 }, classes: ['A'], rivals: [], targets: [0, 0, 0, 0], reward: 0, blurb: '' };
    const race = new Race(ev, track);
    race.addRacer('player', 'You', CAR_BY_ID[carId], undefined, '#d9342b', null, 5);
    const names = ['Rook', 'Celeste', 'Dario', 'Nyx', 'Mags'];
    for (let k = 0; k < 5; k++) race.addRacer(names[k], names[k], carId === 'puffin' ? CAR_BY_ID.puffin : CARS[k % CARS.length], undefined, '#888', { id: names[k], name: names[k], skill: 0.6 + k * 0.08, aggression: 0.5, line: 0.9, consistency: 0.9, drift: 0.5 }, k);
    const pilot = new AIDriver(race.player.car, track, PILOT);
    pilot.useGates = true;
    race.player.car.holoSolid = false;
    race.autopilot = pilot;
    const noInput = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
    let h = 0, b = 0, glides = 0;
    while (race.state !== 'finished' && race.time < 400) {
      race.meter = 1; race.step(noInput);
      const imp = (race.player.car.events as any).impact;
      if (imp > 3) h++;
      if (imp > 8) b++;
      for (const e of race.events as any[]) if (e.type === 'glideStart') glides++;
    }
    times.push(race.player.finished ? race.player.finishMs / 1000 : NaN);
    places.push(race.player.position);
    hits.push(h); bigs.push(b); misses.push(gates - glides);
  }
  const ok = times.filter((t) => !isNaN(t));
  console.log(`${id.padEnd(12)} ${carId.padEnd(9)} runs ${N}: time median ${med(ok).toFixed(1)} s (${Math.min(...ok).toFixed(1)}-${Math.max(...ok).toFixed(1)}), P1 in ${places.filter((p) => p === 1).length}/${N}` +
    ` (places ${places.join(',')}), hits >3 m/s ${hits.join(',')}, >8 m/s ${bigs.join(',')}, gates missed ${misses.join(',')} of ${gates}`);
}
