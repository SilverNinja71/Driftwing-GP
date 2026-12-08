// Critic (resumed run): can the city itself cut Lantern's hairpin wall hits? The repo's own Race, Vehicle and
// AIDriver (read only), E1 emulated, E3 off (it doesn't help: ../critic/out_sim.txt), Lamplighter's rivals,
// 2 laps, seeded. Variants: today's corridor, a wider shoulder (the walls move out, the asphalt doesn't), a wider
// road, both. Run from this folder: npx --prefix /home/user/driftwing-gp tsx shoulder.ts
import { Track, type RouteDef } from '/home/user/driftwing-gp/src/world/track.ts';
import { CAR_BY_ID } from '/home/user/driftwing-gp/src/car/carDefs.ts';
import { Race, type EventDef } from '/home/user/driftwing-gp/src/game/race.ts';
import { AIDriver, PILOT } from '/home/user/driftwing-gp/src/game/ai.ts';
import { RIVAL_BY_ID, rivalCar } from '/home/user/driftwing-gp/src/game/roster.ts';
import { ROUTES as REPO } from '/home/user/driftwing-gp/src/cities/index.ts';
import { engineFields, lantern } from '../critic/bay.ts';

let seed = 1;
Math.random = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

function run(def: RouteDef, laps: number, carId: string, rivals: string[], s: number) {
  seed = s;
  const track = new Track(def);
  const ev: EventDef = { id: 'critic', name: 'critic', type: track.closed ? 'circuit' : 'sprint', route: def.id, laps,
    sweep: { from: 19.1, to: 19.8 } as any, classes: ['A', 'B', 'C', 'D'], rivals, targets: [0, 0, 0, 0], reward: 0, blurb: '', pace: 1 };
  const race = new Race(ev, track);
  const cls = CAR_BY_ID[carId].cls;
  race.addRacer('player', 'You', CAR_BY_ID[carId], undefined, '#d9342b', null, rivals.length);
  rivals.forEach((id, k) => { const r = RIVAL_BY_ID[id]; race.addRacer(id, r.short, CAR_BY_ID[rivalCar(r, ev.classes, cls)], undefined, r.colour, r.style, k); });
  const pilot = new AIDriver(race.player.car, track, PILOT);
  pilot.useGates = true;
  (race.player.car as any).holoSolid = false;
  race.autopilot = pilot;
  const noInput = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
  const hits: { id: string; s: number; v: number }[] = [];
  const last = new Map<string, number>();
  let endAt = 900, pTime = NaN;
  while (race.time < endAt && (race.state !== 'finished' || race.racers.some((r) => !r.finished))) {
    if (race.state === 'finished' && endAt > race.time + 150) endAt = race.time + 150;
    race.meter = 1;
    race.step(noInput as any);
    if (race.state !== 'racing') continue;
    for (const r of race.racers) {
      if (r.finished) continue;
      const c: any = r.car, imp = c.events.impact;
      if (imp > 8 && race.time - (last.get(r.id) ?? -9) > 0.6) { hits.push({ id: r.id, s: track.sAt(c.index), v: imp }); last.set(r.id, race.time); }
    }
  }
  if (race.player.finished) pTime = race.player.finishMs / 1000;
  return { hits, pTime };
}

const LAMP5 = ['nyx', 'mags', 'celeste', 'dario', 'pia'];
const place = (s: number) => (s >= 2200 && s < 2620 ? 'bends' : s >= 1480 && s < 1830 ? 'reservoir' : s >= 2620 && s < 3000 ? 'drop+plaza' : 'elsewhere');
function variant(label: string, over: Record<string, any>, cars: string[], seeds: number[]) {
  for (const car of cars) {
    let runs = 0, pH = 0, rH = 0, t = 0;
    const by = new Map<string, number>();
    for (const s of seeds) {
      const { hits, pTime } = run(lantern({ gradeBrake: false, ...over }), 2, car, LAMP5, s);
      runs++; t += pTime;
      for (const h of hits) { if (h.id === 'player') pH++; else rH++; by.set(place(h.s), (by.get(place(h.s)) ?? 0) + 1); }
    }
    const laps = runs * 2;
    console.log(`${label.padEnd(34)} ${car.padEnd(9)} hard hits per lap: pilot ${(pH / laps).toFixed(2)}, each rival ${(rH / laps / 5).toFixed(2)}; pilot 2 laps ${(t / runs).toFixed(1)} s; ${[...by.entries()].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ')}`);
  }
}

const t0 = Date.now();
engineFields(true);
const seeds = [1, 2, 3];
variant('today (width 11.5, shoulder 2.6)', {}, ['albatross', 'gannet'], seeds);
variant('shoulder 3.6', { shoulder: 3.6 }, ['albatross', 'gannet'], seeds);
variant('shoulder 4.6', { shoulder: 4.6 }, ['albatross', 'gannet'], seeds);
variant('width 12.5, shoulder 3.6', { width: 12.5, shoulder: 3.6 }, ['albatross', 'gannet'], seeds);
engineFields(false);
// Japan's lake for scale, on the same code
for (const car of ['albatross', 'gannet']) {
  let pH = 0, rH = 0, runs = 0;
  for (const s of seeds) { const { hits } = run(REPO['japan-lake'](), 2, car, ['mags', 'nyx', 'dario', 'celeste', 'rook'], s); runs++; for (const h of hits) { if (h.id === 'player') pH++; else rH++; } }
  console.log(`${'japan-lake (reference)'.padEnd(34)} ${car.padEnd(9)} hard hits per lap: pilot ${(pH / runs / 2).toFixed(2)}, each rival ${(rH / runs / 2 / 5).toFixed(2)}`);
}
console.log(`(${((Date.now() - t0) / 1000).toFixed(0)} s)`);
