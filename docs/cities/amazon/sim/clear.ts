// Clearance of every landmark from both roads: footprint edge to the nearest road edge
// (centreline distance minus half width minus the 2.6 m shoulder), and where on each route.
(globalThis as any).__CITY = 'amazon';
import { Track } from './src/world/track';
import { sprint, circuit } from './routesAmazon';
import { naturalHeight } from './src/world/amazon';
const S = new Track(sprint()), C = new Track(circuit());
type L = { name: string; x: number; z: number; r: number; hx?: number; hz?: number };
const marks: L[] = [
  { name: 'Mother Tree buttresses (r 18)', x: 78, z: -508, r: 18 },
  { name: 'Mother Tree trunk (r 6)', x: 78, z: -508, r: 6 },
  { name: 'Sun Terrace (40x40 box)', x: 290, z: -345, r: 0, hx: 20, hz: 20 },
  { name: 'Turnstile Tree trunk (r 7)', x: -565, z: -42, r: 7 },
  { name: 'falls curtain (x 130-170, z -472)', x: 150, z: -472, r: 0, hx: 20, hz: 2 },
  { name: 'spectators: start, west (circuit grid)', x: 70, z: 478, r: 0, hx: 4, hz: 15 },
  { name: 'spectators: start, east stilt stand', x: 108, z: 540, r: 0, hx: 3, hz: 15 },
  { name: 'spectators: finish beach', x: 1295, z: 384, r: 0, hx: 25, hz: 2.5 },
  { name: 'spectators: finish forest edge', x: 1295, z: 345, r: 0, hx: 15, hz: 2 },
  { name: 'spectators: the Leap (east rim)', x: 230, z: -398, r: 0, hx: 8, hz: 3 },
  { name: 'spectators: lagoon stilt platform', x: -235, z: 518, r: 0, hx: 9, hz: 4 },
  { name: 'Caiman sandbar under the crossing', x: -360, z: 108, r: 7 },
  { name: 'jaguar statue, left (causeway head)', x: 476.8, z: -199.8, r: 2.5 },
  { name: 'jaguar statue, right (causeway head)', x: 471.2, z: -168.2, r: 2.5 },
];
const routes: [string, Track][] = [['sprint', S], ['circuit', C]];
for (const m of marks) {
  const parts: string[] = [];
  for (const [rn, t] of routes) {
    let best = Infinity, at = 0;
    for (let i = 0; i < t.n; i++) {
      let d: number;
      if (m.hx !== undefined) { const dx = Math.max(0, Math.abs(t.x[i] - m.x) - m.hx), dz = Math.max(0, Math.abs(t.z[i] - m.z) - m.hz!); d = Math.hypot(dx, dz); }
      else d = Math.hypot(t.x[i] - m.x, t.z[i] - m.z) - m.r;
      d -= t.halfW[i] + 2.6;
      if (d < best) { best = d; at = i; }
    }
    parts.push(`${rn} ${best.toFixed(1)} m @${(at * t.ds).toFixed(0)} m (road y ${t.y[at].toFixed(1)})`);
  }
  console.log(`${m.name.padEnd(40)} ground ${naturalHeight(m.x, m.z).toFixed(1).padStart(5)} | clear of road edge: ${parts.join(' | ')}`);
}
// the hollow trunk on both routes: where the sprint's 674-710 m sits on the circuit
for (const m of [674, 710]) { const i = Math.round(m / S.ds); const j = C.nearestGlobal(S.x[i], S.z[i]); console.log(`hollow end sprint ${m} m (${S.x[i].toFixed(0)}, ${S.z[i].toFixed(0)}) = circuit ${(j * C.ds).toFixed(0)} m, offset ${Math.hypot(S.x[i] - C.x[j], S.z[i] - C.z[j]).toFixed(1)} m, circuit curv r ${(1 / Math.max(1e-6, Math.abs(C.curv[j]))).toFixed(0)}`); }
for (let m = 560; m <= 660; m += 10) { const j = Math.round(m / C.ds); console.log(`  circuit ${m} m: (${C.x[j].toFixed(1)}, ${C.z[j].toFixed(1)}) r ${(1 / Math.max(1e-6, Math.abs(C.curv[j]))).toFixed(0)} halfW ${C.halfW[j].toFixed(2)}`); }
