// Validate the Amazon ramps and rings against the gameplay contract (placements.ts, copied from
// the gameplay team's contract), and list where else a default kicker could go.
// npx tsx check.ts
(globalThis as any).__CITY = 'amazon';
(globalThis as any).__OPEN_EDGES = true;
import { Track } from '../sim/src/world/track';
import { sprint, circuit } from '../sim/routesAmazon';
import { validateRamps, validateRings, rampSpots, nominalFlight, resolveRings, type RampSite, type RingSite } from './placements';

const S = new Track(sprint()), C = new Track(circuit());
const fmt = (t: Track) => `${t.def.id}: start road ${t.sAt(t.startIndex).toFixed(0)}, finish road ${t.sAt(t.finishIndex).toFixed(0)}, raceEnd ${t.sAt(t.raceEnd).toFixed(0)}, n ${t.n}, ds ${t.ds}`;
console.log(fmt(S)); console.log(fmt(C));
for (const z of S.zones) console.log('  zone', z.name, z.from, z.to);
for (const g of S.gates) console.log('  gate kickFrom', S.sAt(g.kickFrom).toFixed(0), 'launch', S.sAt(g.launch).toFixed(0), 'land', S.sAt(g.land).toFixed(0), 'start', g.start.map((v) => v.toFixed(1)).join(','), 'target', g.target.map((v) => v.toFixed(1)).join(','), 'apex', g.apex.toFixed(1), 'span', g.span.toFixed(0), 'bearing', g.bearing.toFixed(3));
for (const g of C.gates) console.log('  C gate kickFrom', C.sAt(g.kickFrom).toFixed(0), 'launch', C.sAt(g.launch).toFixed(0), 'land', C.sAt(g.land).toFixed(0), 'start', g.start.map((v) => v.toFixed(1)).join(','), 'target', g.target.map((v) => v.toFixed(1)).join(','), 'apex', g.apex.toFixed(1), 'span', g.span.toFixed(0), 'bearing', g.bearing.toFixed(3));

const arg = process.argv[2] ?? 'all';
function tryRamps(t: Track, label: string, ramps: RampSite[]) {
  const p = validateRamps(t, ramps);
  console.log(`${label}: ${p.length ? p.join(' | ') : 'OK'}`);
  return p;
}
// LAYOUT's three ramps in contract form
const temple: RampSite = { s: 2680, kind: 'kicker', len: 20, h: 1.6, w: 7, style: 'stone' };
const beach: RampSite = { s: 3700, kind: 'kicker', len: 14, h: 1.2, w: 6, style: 'planks' };
const root: RampSite = { s: 740, kind: 'kicker', len: 17, h: 1.2, w: 6, style: 'earth' };
tryRamps(S, 'sprint, Temple Steps alone', [temple]);
tryRamps(S, 'sprint, Beach Launch alone', [beach]);
tryRamps(C, 'circuit, Root Hop alone', [root]);
for (const s of [2640, 2660, 2680, 2700, 2720, 2760, 2800, 2840, 2880, 2920]) tryRamps(S, `  temple at ${s}`, [{ ...temple, s }]);
for (const s of [700, 720, 740, 760, 780, 800, 840, 880]) tryRamps(C, `  root at ${s}`, [{ ...root, s }]);
console.log('sprint rampSpots (default kicker):', JSON.stringify(rampSpots(S)));
console.log('circuit rampSpots (default kicker):', JSON.stringify(rampSpots(C)));
// candidate replacements for the Beach Launch
for (const s of [3440, 3460, 3480, 3500, 3520, 3540, 3560, 3580, 3600]) tryRamps(S, `  beach at ${s}`, [{ ...beach, s }]);
// nominal flights
for (const [t, r, n] of [[S, temple, 'Temple Steps'], [C, root, 'Root Hop']] as [Track, RampSite, string][]) {
  const f = nominalFlight(t, r);
  console.log(n, 'nominal flight start', f.start.map((v) => v.toFixed(1)).join(','), 'target', f.target.map((v) => v.toFixed(1)).join(','), 'apex', f.apex.toFixed(1));
}
// rings
function tryRings(t: Track, label: string, ramps: RampSite[], rings: RingSite[]) {
  (t.def as any).ramps = ramps; (t.def as any).rings = rings;
  const p = validateRings(t);
  const placed = resolveRings(t);
  console.log(`${label}: ${p.length ? p.join(' | ') : 'OK'} ->`, placed.map((q) => q ? `(${q.x.toFixed(1)}, ${q.y.toFixed(1)}, ${q.z.toFixed(1)}) yaw ${q.yaw.toFixed(3)} r ${q.r}` : 'null').join('; '));
}
tryRings(S, 'LAYOUT Falls Ring as x/y/z (no yaw)', [temple], [{ x: 150, y: 61, z: -435, r: 4.5 }]);
for (const t of [0.4, 0.45, 0.475, 0.5]) for (const lat of [-4, -5, -6]) tryRings(S, `Falls Ring gate 0 t ${t} lat ${lat}`, [temple], [{ gate: 0, t, lat }]);
tryRings(S, 'Temple ring ramp 0 t 0.5', [temple], [{ ramp: 0, t: 0.5 }]);
tryRings(C, 'Lily Ring as LAYOUT x/y/z', [root], [{ x: -235, y: 7.5, z: 550, r: 4 }]);
tryRings(C, 'Lily Ring gate 0 t 0.5', [root], [{ gate: 0, t: 0.5, r: 4 }]);
tryRings(C, 'Root ring ramp 0 t 0.5', [root], [{ ramp: 0, t: 0.5 }]);
