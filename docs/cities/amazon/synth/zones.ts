(globalThis as any).__CITY = 'amazon';
(globalThis as any).__OPEN_EDGES = true;
import { Track } from '../sim/src/world/track';
import { sprint, circuit } from '../sim/routesAmazon';
const S = new Track(sprint()), C = new Track(circuit());
function gap(t: Track, from: number, to: number, x: number, z: number, r: number) {
  let best = 1e9, at = 0;
  for (let s = from; s <= to; s += 2) { const i = Math.round(s / t.ds); const p = t.pointAt(i); const d = Math.hypot(p.x - x, p.z - z) - t.halfW[i] - r; if (d < best) { best = d; at = s; } }
  return `${best.toFixed(1)} m (at road ${at})`;
}
const tall: [string, number, number, number][] = [['turnstile', -565, -42, 12], ['mother', 78, -508, 18], ['sunTerrace', 290, -345, 28], ['brinkAnchorN?', 150, -510, 2.8]];
for (const [n, x, z, r] of tall) console.log('sprint', n, 'hop 613-733', gap(S, 613, 733, x, z, r), '| turnstile 871-991', gap(S, 871, 991, x, z, r), '| temple 2665-2785', gap(S, 2665, 2785, x, z, r));
console.log('circuit root hop 725-845 vs turnstile', gap(C, 725, 845, -565, -42, 12));
// Hollow: halfW along the sprint 674-710 and the circuit 584-622
for (const s of [674, 692, 710]) { const i = Math.round(s / S.ds); console.log('sprint', s, 'halfW', S.halfW[i].toFixed(2), 'y', S.pointAt(i).y.toFixed(2)); }
for (const s of [584, 602, 616, 620, 622, 626]) { const i = Math.round(s / C.ds); const p = C.pointAt(i); console.log('circuit', s, 'halfW', C.halfW[i].toFixed(2), 'x', p.x.toFixed(1), 'z', p.z.toFixed(1), 'y', p.y.toFixed(2)); }
