// The first 15 s of the Fogline Run: what gate 1 does for a car starting from the back of the grid.
// Prints gate events (open / closed with the reason), the player's speed 70 m before the lip, and
// which racers glide. Read-only use of the game's code; run from this folder (see Appendix C).
import { Track as TrackBay, TrackKnobs } from './trackBay.ts';
import { foglineSprint } from './bayRoutes.ts';
import { CAR_BY_ID } from '/home/user/driftwing-gp/src/car/carDefs.ts';
import { Race, type EventDef } from '/home/user/driftwing-gp/src/game/race.ts';
import { AIDriver, PILOT } from '/home/user/driftwing-gp/src/game/ai.ts';

const minSpeedArg = process.argv.find((a) => a.startsWith('min='));
for (const difficulty of ['normal', 'hard']) {
  const def = foglineSprint();
  if (minSpeedArg) (def.wingGates![0] as any).minSpeed = Number(minSpeedArg.slice(4));
  (def as any).startWing = 1;
  TrackKnobs.on = true;
  const track = new TrackBay(def);
  TrackKnobs.on = false;
  const ev: EventDef = { id: 'test', name: 'Test', type: 'sprint', route: def.id, laps: 1, sweep: { from: 17.8, to: 18.9 }, classes: ['A'], rivals: [], targets: [0, 0, 0, 0], reward: 0, blurb: '' };
  const race = new Race(ev, track as any);
  (race as any).difficulty = difficulty;
  race.addRacer('player', 'You', CAR_BY_ID.puffin, undefined, '#d9342b', null, 5);
  const names = ['Rook', 'Celeste', 'Dario', 'Nyx', 'Mags'];
  for (let k = 0; k < 5; k++) race.addRacer(names[k], names[k], CAR_BY_ID.puffin, undefined, '#888', { id: names[k], name: names[k], skill: 0.6 + k * 0.08, aggression: 0.5, line: 0.9, consistency: 0.9, drift: 0.5 }, k);
  const pilot = new AIDriver(race.player.car, track as any, PILOT);
  pilot.useGates = true;
  race.player.car.holoSolid = false;
  race.autopilot = pilot;
  const noInput = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
  const g = track.gates[0];
  const lipS = g.launch * track.ds;
  const car = race.player.car;
  let said70 = false;
  const out: string[] = [];
  const glided = new Set<string>();
  while (race.time < 15 && race.state !== 'finished') {
    race.step(noInput);
    if (race.state !== 'racing') continue;
    const s = car.index * track.ds;
    if (!said70 && lipS - s <= 70) { said70 = true; out.push(`${race.time.toFixed(2)} s: 70 m before the lip at ${(car.speed * 3.6).toFixed(0)} km/h (gate asks ${(g.minSpeed * 3.6).toFixed(0)} km/h, ${((g.minSpeed + 2) * 3.6).toFixed(0)} to open fresh)`); }
    for (const e of race.events as any[]) {
      if (e.type === 'gate') out.push(`${race.time.toFixed(2)} s: gate ${e.open ? 'OPEN' : 'CLOSED'}${e.reason ? ' (' + e.reason + ')' : ''} at s ${s.toFixed(0)}, ${(car.speed * 3.6).toFixed(0)} km/h`);
      if (e.type === 'glideStart') out.push(`${race.time.toFixed(2)} s: player glides at ${(car.speed * 3.6).toFixed(0)} km/h`);
      if (e.type === 'glideEnd') out.push(`${race.time.toFixed(2)} s: player lands, clean ${e.clean}, rescued ${e.rescued}`);
    }
    for (const r of race.racers) if (r.ai && r.car.glideGate && !glided.has(r.name)) { glided.add(r.name); out.push(`${race.time.toFixed(2)} s: ${r.name} glides`); }
  }
  const order = [...race.racers].sort((a, b) => a.position - b.position).map((r) => `${r.name} ${r.progress.toFixed(0)}`).join(', ');
  console.log(`\n--- ${difficulty}${minSpeedArg ? ', gate 1 ' + minSpeedArg : ''}:\n  ` + out.join('\n  ') + `\n  at 15 s: ${order}`);
}
