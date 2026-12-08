// Critic: E3's mark rule against the Gannet pilot's plaza hit (Lantern s 3,011). The rule marks samples with
// |curv| > 1/RMAX and grade < GMIN, plus the PRE metres before each, and cuts the plan by CUT there (floor 6).
// Pilot (Albatross, Gannet) with Lamplighter's five rivals, seeds SEEDS (default 1-3), two laps; E1 on. No repo change.
import { Track } from '/home/user/driftwing-gp/src/world/track.ts';
import { CAR_BY_ID } from '/home/user/driftwing-gp/src/car/carDefs.ts';
import { Race, type EventDef } from '/home/user/driftwing-gp/src/game/race.ts';
import { AIDriver, PILOT } from '/home/user/driftwing-gp/src/game/ai.ts';
import { RIVAL_BY_ID, rivalCar } from '/home/user/driftwing-gp/src/game/roster.ts';
import { engineFields, lantern } from '../critic/bay.ts';

let seed = 1;
Math.random = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
function slow(track: Track, cut: number, rmax: number, gmin: number, preM: number) {
  const n = track.n, mark = new Uint8Array(n), pre = Math.round(preM / track.ds);
  for (let i = 0; i < n; i++) if (Math.abs(track.curv[i]) > 1 / rmax && track.grade[i] < gmin) for (let k = -pre; k <= 0; k++) mark[track.idx(i + k)] = 1;
  let m = 0, spans: string[] = [], open = -1;
  for (let i = 0; i < n; i++) {
    if (mark[i]) { track.speed[i] = Math.max(6, track.speed[i] - cut); m++; if (open < 0) open = i; }
    else if (open >= 0) { spans.push(`${track.sAt(open).toFixed(0)}-${track.sAt(i - 1).toFixed(0)}`); open = -1; }
  }
  if (open >= 0) spans.push(`${track.sAt(open).toFixed(0)}-end`);
  return `${(m * track.ds).toFixed(0)} m: ${spans.join(', ')}`;
}
const place = (s: number) => (s >= 2190 && s < 2600 ? 'bends' : s >= 1480 && s < 1830 ? 'reservoir' : s >= 2600 && s < 2900 ? 'drop' : s >= 2900 && s < 3060 ? 'plaza' : 'elsewhere');
function race(carId: string, s: number, v: { cut: number; rmax: number; gmin: number; pre: number }) {
  seed = s;
  const def = lantern({ gradeBrake: false }, true);
  const track = new Track(def);
  const marks = v.cut ? slow(track, v.cut, v.rmax, v.gmin, v.pre) : '';
  const rivals = ['nyx', 'mags', 'celeste', 'dario', 'pia'];
  const ev: EventDef = { id: 'critic', name: 'critic', type: 'circuit', route: def.id, laps: 2,
    sweep: { from: 19.1, to: 19.8 } as any, classes: ['A', 'B', 'C', 'D'], rivals, targets: [0, 0, 0, 0], reward: 0, blurb: '', pace: 1 };
  const r = new Race(ev, track);
  const cls = CAR_BY_ID[carId].cls;
  r.addRacer('player', 'You', CAR_BY_ID[carId], undefined, '#d9342b', null, rivals.length);
  rivals.forEach((id, k) => { const rv = RIVAL_BY_ID[id]; r.addRacer(id, rv.short, CAR_BY_ID[rivalCar(rv, ev.classes, cls)], undefined, rv.colour, rv.style, k); });
  const pilot = new AIDriver(r.player.car, track, PILOT);
  pilot.useGates = true;
  (r.player.car as any).holoSolid = false;
  r.autopilot = pilot;
  const idle = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
  const hits: { id: string; s: number }[] = [];
  const last = new Map<string, number>();
  let endAt = 900;
  while (r.time < endAt && (r.state !== 'finished' || r.racers.some((x) => !x.finished))) {
    if (r.state === 'finished' && endAt > r.time + 150) endAt = r.time + 150;
    r.meter = 1;
    r.step(idle as any);
    if (r.state !== 'racing') continue;
    for (const x of r.racers) {
      if (x.finished) continue;
      const c: any = x.car;
      if (c.events.impact > 8 && r.time - (last.get(x.id) ?? -9) > 0.6) { hits.push({ id: x.id, s: track.sAt(c.index) }); last.set(x.id, r.time); }
    }
  }
  return { hits, t: r.player.finished ? r.player.finishMs / 1000 : NaN, marks };
}
engineFields(true);
const SEEDS = (process.env.SEEDS ?? '1,2,3').split(',').map(Number);
const VARIANTS = (process.env.VARIANTS ?? '0/40/-0.04/40;2/40/-0.04/40;2/70/-0.04/40').split(';').map((x) => { const [cut, rmax, gmin, pre] = x.split('/').map(Number); return { cut, rmax, gmin, pre }; });
for (const v of VARIANTS) {
  let marks = '';
  for (const car of ['albatross', 'gannet']) {
    let pH = 0, rH = 0, t = 0;
    const by = new Map<string, number>(), pAt: number[] = [];
    for (const s of SEEDS) {
      const res = race(car, s, v);
      marks = res.marks; t += res.t;
      for (const h of res.hits) { if (h.id === 'player') { pH++; pAt.push(Math.round(h.s)); } else rH++; by.set(place(h.s), (by.get(place(h.s)) ?? 0) + 1); }
    }
    console.log(`cut ${v.cut} R<${v.rmax} grade<${v.gmin} pre ${v.pre} | ${car.padEnd(9)} pilot ${(pH / (2 * SEEDS.length)).toFixed(2)}/lap${pAt.length ? ` (at ${pAt.join(', ')})` : ''}, each rival ${(rH / (10 * SEEDS.length)).toFixed(2)}/lap; pilot 2 laps ${(t / SEEDS.length).toFixed(1)} s; ${[...by.entries()].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', ')}`);
  }
  console.log(`   marked ${marks}`);
}
engineFields(false);
