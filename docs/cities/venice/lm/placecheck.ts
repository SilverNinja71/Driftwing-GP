// Checks the proposed landmark footprints (from the prototypes' bounding boxes) against both routes, the glide line
// and the land, the same way sim/placement.ts measures LAYOUT's boxes.
import { Track } from '../sim/track';
import { laguna, ponteLungo } from '../sim/vroutes';
import { naturalHeight } from '../sim/veniceRegion';
const T = [new Track(laguna()), new Track(ponteLungo())];
const boxDist = (px: number, pz: number, m: any) => Math.hypot(Math.max(0, Math.abs(px - m.x) - m.w / 2), Math.max(0, Math.abs(pz - m.z) - m.d / 2));
const B = (tag: string, x0: number, x1: number, z0: number, z1: number) => ({ tag, x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0 });
const boxes = [
  B('SA LAYOUT 50x50', -470, -420, 80, 130), B('SA proposed', -472.5, -414.0, 86.3, 123.7),
  B('SG church', 76.5, 222.5, 399.6, 474), B('GU Il Voto', -619, -581, 389, 445), B('GU2 mill', -1195, -1105, 425, 455),
  B('RE LAYOUT', 222, 288, 36, 100), B('RE proposed', 222, 288, 60, 100), B('LI 32 bays', -28.3, -9.5, -14.8, 104.3),
  B('DP built', 60.4, 136.7, -26.7, 102.6), B('BT+loggetta', -8.6, 8.5, -35.2, -20.8), B('BA built', 7, 72, -95, -37),
  B('DT built', -370.8, -361.2, 141.2, 150.8), B('C1', 1.4, 6.6, 85.4, 90.6), B('C2', 44.4, 49.6, 85.4, 90.6),
];
for (const m of boxes) {
  const rel: string[] = []; let g = Infinity;
  for (const t of T) {
    let best = Infinity, at = 0;
    for (let i = 0; i < t.n; i++) { const d = boxDist(t.x[i], t.z[i], m) - (t.halfW[i] + t.shoulder); if (d < best) { best = d; at = i; } }
    if (best < 400) rel.push(`${t.def.id === 'venice-laguna' ? 'C' : 'S'} ${Math.round(at * t.ds)} m: ${best.toFixed(1)} m`);
    for (const gt of t.gates) for (let k = 0; k <= 400; k++) { const u = k / 400; g = Math.min(g, boxDist(gt.start[0] + (gt.target[0] - gt.start[0]) * u, gt.start[2] + (gt.target[2] - gt.start[2]) * u, m)); }
  }
  let lo = Infinity; for (let x = m.x - m.w / 2; x <= m.x + m.w / 2; x += 2) for (let z = m.z - m.d / 2; z <= m.z + m.d / 2; z += 2) lo = Math.min(lo, naturalHeight(x, z));
  console.log(m.tag.padEnd(18), rel.join('; ').padEnd(40), 'glide', g < 900 ? g.toFixed(1) : '-', ' min ground y', lo.toFixed(2));
}
