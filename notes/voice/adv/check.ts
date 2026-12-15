// Independent adversarial check of the radio reachability audit. Uses the game's own Radio.pick
// (private, via `as any`), the real tracks (feature positions vs the start and finish), the real
// grids (rivalsFor), the career order (careerEvents, unlockPlan) and the time trials (ttEvent).
import fs from 'node:fs';
import { RADIO, Radio } from '/home/user/dw-wt/voice-count/src/game/radio.ts';
import { CITIES, CITY_BY_ID } from '/home/user/dw-wt/voice-count/src/cities/index.ts';
import { rivalsFor, RIVALS } from '/home/user/dw-wt/voice-count/src/game/roster.ts';
import { ROUTES } from '/home/user/dw-wt/voice-count/src/world/routes.ts';
import { Track } from '/home/user/dw-wt/voice-count/src/world/track.ts';
import { rampWindows, ringsOf } from '/home/user/dw-wt/voice-count/src/game/flight.ts';
import { careerEvents, unlockPlan } from '/home/user/dw-wt/voice-count/src/game/careerRules.ts';
import { ttEvent } from '/home/user/dw-wt/voice-count/src/game/timeTrial.ts';

const OUT = '/tmp/claude-0/s/739445758018/scratchpad/voice/adv';
const radio: any = new Radio(() => {}, () => 0);
const groupOf = (key: string, plain: boolean): string | undefined => {
  const lines = radio.pick(key, plain) as { id: string }[] | undefined;
  if (!lines) return undefined;
  const g = Object.keys(RADIO).find((k) => RADIO[k] === lines);
  if (!g) throw new Error(`no group for ${key}`);
  return g;
};

// 1. every group key parses as <base>_<scope> with a real scope, or is a plain key main.ts says
const eventIds = new Set(CITIES.flatMap((c) => c.events.map((e) => e.id)));
const routeIds = new Set(Object.keys(ROUTES));
const cityIds = new Set(CITIES.map((c) => c.id));
const rivalIds = RIVALS.map((r) => r.id);
const PLAIN = ['start', 'ttStart', 'rampAhead', 'gateAhead', 'gateRefused', 'landPerfect', 'glideClean', 'glideRough', 'launch',
  'boostFull', 'ring', 'lead', 'lostLead', 'finalLap', 'respawn', 'driftZone', 'ttBest', 'finish', 'careerWin', 'win', 'podium',
  'careerRetry', 'unlockCar', 'demoOffer', ...rivalIds.flatMap((r) => [`passed_${r}`, `bump_${r}`, `flight_${r}`])];
const parse: Record<string, string> = {};
for (const g of Object.keys(RADIO)) {
  if (PLAIN.includes(g)) { parse[g] = 'plain'; continue; }
  const base = PLAIN.filter((p) => g.startsWith(`${p}_`)).sort((a, b) => b.length - a.length)[0];
  const s = base ? g.slice(base.length + 1) : '';
  const kind = eventIds.has(s) ? 'event' : routeIds.has(s) ? 'route' : cityIds.has(s) ? 'city' : s === 'sunset' ? 'sunset' : '';
  if (!base || !kind) console.log('UNPARSED GROUP', g);
  parse[g] = `${base}|${kind}:${s}`;
}

// 2. the career order, the unlock plan, the last event
const career = careerEvents().map((e) => e.id);
const unlockAt = new Set(unlockPlan().map((u) => u.event));
console.log('career events', career.length, 'last', career[career.length - 1]);
console.log('unlock plan', JSON.stringify(unlockPlan()));

// 3. features per route, with positions checked against the start and finish of an open road
type Feat = { closed: boolean; gates: number[]; ramps: number[]; rampKinds: string[]; zones: number; rings: number; start: number; finish: number };
const feats: Record<string, Feat> = {};
for (const rid of Object.keys(ROUTES)) {
  const t: any = new Track(ROUTES[rid]());
  const ds = t.ds;
  const start = t.closed ? 0 : t.startIndex * ds, finish = t.closed ? Infinity : t.finishIndex * ds;
  const within = (s: number) => t.closed || (s > start && s < finish);
  const gates = t.gates.map((g: any) => g.launch * ds).filter(within);
  const rw = rampWindows(t).ramps;
  const ramps = rw.map((r: any) => r.s).filter(within);
  const zones = (t.zones ?? []).filter((z: any) => t.closed || (z.to > start && z.from < finish)).length;
  const rings = ringsOf(t).length;
  feats[rid] = { closed: t.closed, gates, ramps, rampKinds: rw.map((r: any) => r.kind), zones, rings, start, finish };
}

// 4. every run: the 50 events and the 20 time trials
type Ctx = { run: string; key: string; group: string; city: string; why: string };
const hits = new Map<string, Ctx[]>();
const missing = new Map<string, Set<string>>();
const inGold = (h: number) => h > 17.5 && h < 20.5;
function ask(run: string, city: string, key: string, why: string, plain = false, extra: string[] = []) {
  const scope = radio.scope;
  radio.scope = [...scope, ...extra];
  const g = groupOf(key, plain);
  radio.scope = scope;
  if (!g) { const m = missing.get(key) ?? new Set(); m.add(run); missing.set(key, m); return; }
  for (const l of RADIO[g]) { const h = hits.get(l.id) ?? []; h.push({ run, key, group: g, city, why }); hits.set(l.id, h); }
}
const runs = [
  ...CITIES.flatMap((c) => c.events.map((e) => ({ e, c, tt: false }))),
  ...Object.keys(ROUTES).map((rid) => ({ e: ttEvent(rid)!, c: CITIES.find((c) => rid in c.routes)!, tt: true })),
];
for (const { e, c, tt } of runs) {
  const f = feats[e.route];
  radio.scope = [e.id, e.route, c.id];
  radio.swap = tt ? { start: 'ttStart' } : {};
  const race = !tt && (e.type === 'sprint' || e.type === 'circuit');
  const laps = f.closed ? Math.max(1, e.laps) : 1;
  ask(e.id, c.id, 'start', 'race start');
  if (f.ramps.length) ask(e.id, c.id, 'rampAhead', `first ramp ${Math.round(Math.min(...f.ramps))} m`);
  if (f.gates.length) { ask(e.id, c.id, 'gateAhead', `gate(s) at ${f.gates.map(Math.round)}`); ask(e.id, c.id, 'gateRefused', 'gate refused'); }
  if (f.gates.length || f.ramps.length) ask(e.id, c.id, 'launch', 'first launch');
  if (f.gates.length) for (const k of ['landPerfect', 'glideClean', 'glideRough']) ask(e.id, c.id, k, 'gate glide landing', false);
  if (f.ramps.length) for (const k of ['landPerfect', 'glideClean', 'glideRough']) ask(e.id, c.id, k, 'ramp flight landing (plain)', true);
  if (f.rings) ask(e.id, c.id, 'ring', 'ring');
  ask(e.id, c.id, 'boostFull', 'bar full');
  if (f.zones) ask(e.id, c.id, 'driftZone', 'zone');
  if (f.closed && laps > 1) ask(e.id, c.id, 'finalLap', `${laps} laps`);
  ask(e.id, c.id, 'respawn', 'reset');
  if (race) {
    ask(e.id, c.id, 'lead', 'P1'); ask(e.id, c.id, 'lostLead', 'lost P1');
    for (const r of rivalsFor(e)) {
      ask(e.id, c.id, `passed_${r}`, `${r} on the grid`); ask(e.id, c.id, `bump_${r}`, `${r} on the grid`);
      if (f.gates.length || f.ramps.length) ask(e.id, c.id, `flight_${r}`, `${r} on the grid`);
    }
  }
  if (tt) { ask(e.id, c.id, 'ttBest', 'TT record'); ask(e.id, c.id, 'finish', 'TT no record'); continue; }
  // the hour at a winning finish: a race or a solo road run ends at sweep.to; a sunset run anywhere in (from, to)
  const hours = e.type === 'sunset' ? [e.sweep.from + 1e-3, e.sweep.to - 1e-3, (e.sweep.from + e.sweep.to) / 2] : [e.sweep.to - 1e-3];
  for (const h of hours) ask(e.id, c.id, 'win', `win (re-win / Open all events / last event) at ${h.toFixed(2)} h`, false, inGold(h) ? ['sunset'] : []);
  if (career.indexOf(e.id) < career.length - 1) ask(e.id, c.id, 'careerWin', 'first win opens the next');
  if (race) ask(e.id, c.id, 'podium', 'P2-P3', false, inGold(e.sweep.to) ? ['sunset'] : []);
  ask(e.id, c.id, 'careerRetry', 'loss on unwon career event');
  ask(e.id, c.id, 'finish', 'loss on a won event');
  if (unlockAt.has(e.id)) ask(e.id, c.id, 'unlockCar', 'first win gives a car');
  if (e.type !== 'drift') ask(e.id, c.id, 'demoOffer', '3 losses');
}

const all = Object.entries(RADIO).flatMap(([g, ls]) => ls.map((l) => ({ ...l, group: g })));
const tsv = fs.readFileSync('/tmp/claude-0/s/739445758018/scratchpad/voice/reachability.tsv', 'utf8').trim().split('\n').slice(1).map((r) => r.split('\t'));
const audit = new Map(tsv.map((r) => [r[0], r]));
let out = 'id\tgroup\tparse\truns\tcities\tsample\n';
for (const l of all) {
  const h = hits.get(l.id) ?? [];
  const rs = [...new Set(h.map((x) => x.run))];
  const cs = [...new Set(h.map((x) => x.city))];
  out += [l.id, l.group, parse[l.group], rs.length, cs.join(','), h.slice(0, 2).map((x) => `${x.run}: ${x.key} -> ${x.group} (${x.why})`).join(' | ')].join('\t') + '\n';
  const a = audit.get(l.id);
  if (!a) console.log('NOT IN AUDIT', l.id);
  else {
    const m = a[4].match(/plays in (\d+) runs?/);
    const n = m ? +m[1] : -1;
    if (!h.length || a[3] !== 'yes' || a[2] !== l.group || a[1] !== l.who || n !== rs.length) console.log('DIFF', l.id, 'audit', a[3], a[2], 'runs', n, '| mine', h.length ? 'yes' : 'NO', l.group, 'runs', rs.length);
  }
}
fs.writeFileSync(`${OUT}/mine.tsv`, out);
console.log('lines', all.length, 'reached', all.filter((l) => hits.has(l.id)).length, 'audit rows', tsv.length);
console.log('unreached:', all.filter((l) => !hits.has(l.id)).map((l) => l.id).join(', ') || 'none');
console.log('requested with no lines anywhere:', [...missing.entries()].map(([k, v]) => `${k} (${v.size} runs)`).join(', '));
const dupIds = all.map((l) => l.id).filter((id, i, a) => a.indexOf(id) !== i);
console.log('duplicate ids:', dupIds.join(',') || 'none');
