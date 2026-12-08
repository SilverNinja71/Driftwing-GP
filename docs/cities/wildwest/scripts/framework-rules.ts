// The Japan framework's check-world rules 1.9 (a) glide clearance and (e) tall landmarks, in 2D:
// every place's footprint against the two glide lines and the four ramp flights (straight hops).
import { PLACES } from './wwPlaces';
type Seg = { name: string; a: [number, number]; b: [number, number] };
const rad = (d: number) => (d * Math.PI) / 180;
const flight = (name: string, x: number, z: number, hdg: number, reach: number): Seg =>
  ({ name, a: [x, z], b: [x + Math.sin(rad(hdg)) * reach, z - Math.cos(rad(hdg)) * reach] });
const GLIDES: Seg[] = [
  { name: 'Sundown Leap glide', a: [-1555.1, -554.6], b: [-1785.1, -560.0] },
  { name: 'Rattlesnake Gully glide', a: [-260.9, 215.9], b: [-102.1, 215.6] },
];
const FLIGHTS: Seg[] = [
  flight('R1 flight', -609.7, -326.2, 353.2, 106), flight('R2 flight', -2316.6, -576.0, 245.8, 102),
  flight('R3 flight', -346.6, 30.9, 182.9, 162), flight('R4 flight', -1128.4, -579.9, 255.8, 116),
];
const segDist = (px: number, pz: number, s: Seg) => {
  const dx = s.b[0] - s.a[0], dz = s.b[1] - s.a[1], l2 = dx * dx + dz * dz;
  const u = Math.max(0, Math.min(1, ((px - s.a[0]) * dx + (pz - s.a[1]) * dz) / l2));
  return Math.hypot(px - s.a[0] - dx * u, pz - s.a[1] - dz * u);
};
// distance from a rotated box to a segment: sample the box's outline and interior densely
const boxDist = (p: (typeof PLACES)[number], s: Seg) => {
  const c = Math.cos(p.rot ?? 0), sn = Math.sin(p.rot ?? 0);
  let best = Infinity;
  for (let i = 0; i <= 20; i++) for (let j = 0; j <= 20; j++) {
    const lx = -p.hx + (2 * p.hx * i) / 20, lz = -p.hz + (2 * p.hz * j) / 20;
    best = Math.min(best, segDist(p.x + lx * c - lz * sn, p.z + lx * sn + lz * c, s));
  }
  return best;
};
let fails = 0;
for (const p of PLACES) {
  for (const g of GLIDES) {
    const d = boxDist(p, g);
    if (d < 8.6 && !p.overhead) { fails++; console.log(`FAIL ${p.name}: ${d.toFixed(1)} m from the ${g.name} (8.6 m needed)`); }
    if (p.h > 10 && d < 20) { fails++; console.log(`FAIL ${p.name} (${p.h} m tall): ${d.toFixed(1)} m from the ${g.name} (20 m needed)`); }
  }
  for (const f of FLIGHTS) {
    const d = boxDist(p, f);
    if (p.h > 10 && d < 20 && !p.overhead) { fails++; console.log(`FAIL ${p.name} (${p.h} m tall): ${d.toFixed(1)} m from the ${f.name}`); }
    if (p.overhead && d < 1) console.log(`  note: ${f.name} passes under ${p.name} (headroom ${p.overhead.clear} m over the road)`);
  }
}
// nearest tall landmark to each line, for the record
for (const s of [...GLIDES, ...FLIGHTS]) {
  let best = Infinity, who = '';
  for (const p of PLACES) if (p.h > 10 && !p.overhead) { const d = boxDist(p, s); if (d < best) { best = d; who = p.name; } }
  let near = Infinity, nwho = '';
  for (const p of PLACES) { const d = boxDist(p, s); if (d < near && !p.overhead) { near = d; nwho = p.name; } }
  console.log(`${s.name}: nearest landmark over 10 m ${who} ${best.toFixed(1)} m; nearest anything ${nwho} ${near.toFixed(1)} m`);
}
console.log(`${fails} framework rule failure(s)`);
