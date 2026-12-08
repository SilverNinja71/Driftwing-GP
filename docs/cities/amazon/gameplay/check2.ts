// Candidate second ramp for the sprint (the Beach Launch fails rule 1): scan sizes and spots,
// check the pair with Temple Steps, the rings, and what each flight looks at.
(globalThis as any).__CITY = 'amazon';
(globalThis as any).__OPEN_EDGES = true;
import { Track } from '../sim/src/world/track';
import { sprint, circuit } from '../sim/routesAmazon';
import { validateRamps, validateRings, nominalFlight, resolveRings, rampFlightZones, type RampSite, type RingSite } from './placements';
const S = new Track(sprint()), C = new Track(circuit());
const temple: RampSite = { s: 2680, kind: 'kicker', len: 20, h: 1.6, w: 7, style: 'stone' };
const deg = (r: number) => (r * 180 / Math.PI).toFixed(0);
const at = (t: Track, s: number) => { const i = Math.round(s / t.ds); const p = t.pointAt(i); return `road ${s}: (${p.x.toFixed(0)}, ${p.y.toFixed(1)}, ${p.z.toFixed(0)}) heading ${deg(p.heading)} deg (bearing from +x toward +z: ${deg(Math.PI / 2 - p.heading)}), halfW ${t.halfW[i].toFixed(2)}, line ${(t.speed[i] * 3.6).toFixed(0)} km/h, grade ${(t.grade[i] * 100).toFixed(1)}%`; };
for (const s of [834, 860, 870, 880, 886, 890, 900, 950, 980, 1000]) console.log(at(S, s));
for (const s of [3392, 3420, 3433, 3440, 3446, 3480, 3520, 3548, 3600, 3670]) console.log(at(S, s));
const cands: RampSite[] = [];
for (const s of [874, 878, 882, 886, 890, 892]) for (const [len, h] of [[14, 1.2], [16, 1.5], [12, 1.0]]) cands.push({ s, kind: 'kicker', len, h, style: 'earth' });
for (const s of [3440, 3444, 3446, 3448]) cands.push({ s, kind: 'kicker', len: 14, h: 1.2, style: 'planks' });
for (const c of cands) {
  const p = validateRamps(S, [c, temple]);
  console.log(`pair s ${c.s} len ${c.len} h ${c.h}: ${p.length ? p.join(' | ') : 'OK'}`);
}
// w narrower than the asphalt
for (const w of [6, 8, 10]) console.log('886 w', w, validateRamps(S, [{ s: 886, kind: 'kicker', len: 14, h: 1.2, w }]).join(' | ') || 'OK');
const turn: RampSite = { s: 886, kind: 'kicker', len: 14, h: 1.2, style: 'earth' };
const river: RampSite = { s: 3446, kind: 'kicker', len: 14, h: 1.2, style: 'planks' };
for (const r of [turn, river]) { const f = nominalFlight(S, r); console.log('flight', r.s, 'start', f.start.map((v) => v.toFixed(1)).join(','), 'target', f.target.map((v) => v.toFixed(1)).join(','), 'apex', f.apex.toFixed(1)); }
console.log('three ramps', validateRamps(S, [turn, temple, river]).join(' | ') || 'OK');
function rings(t: Track, label: string, ramps: RampSite[], rs: RingSite[]) {
  (t.def as any).ramps = ramps; (t.def as any).rings = rs;
  const p = validateRings(t);
  console.log(`${label}: ${p.length ? p.join(' | ') : 'OK'} ->`, resolveRings(t).map((q) => q ? `(${q.x.toFixed(1)}, ${q.y.toFixed(1)}, ${q.z.toFixed(1)}) yaw ${q.yaw.toFixed(3)}` : 'null').join('; '));
  console.log('   flight zones', JSON.stringify(rampFlightZones(t.def)));
}
rings(S, 'sprint 2 ramps, Falls + Turnstile ring', [turn, temple], [{ gate: 0, t: 0.475, lat: -5 }, { ramp: 0, t: 0.5 }]);
rings(S, 'sprint 2 ramps, Falls + Temple ring', [turn, temple], [{ gate: 0, t: 0.475, lat: -5 }, { ramp: 1, t: 0.55 }]);
rings(S, 'sprint 3 ramps, Falls + River ring', [turn, temple, river], [{ gate: 0, t: 0.475, lat: -5 }, { ramp: 2, t: 0.5 }]);
const root: RampSite = { s: 740, kind: 'kicker', len: 17, h: 1.2, w: 6, style: 'earth' };
rings(C, 'circuit Root Hop + Lily (gate) + Root ring', [root], [{ gate: 0, t: 0.48, lat: 4, r: 4 }, { ramp: 0, t: 0.5 }]);
for (const s of [640, 700, 740, 780, 820, 860, 900]) console.log(at(C, s));
