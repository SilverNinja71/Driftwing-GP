// Scratch (GAMEPLAY.md): what the Volo passes (landmark boxes from LAYOUT 4.1 against the glide line),
// and road points for the replay set-piece spots and photo spots.
import { Track, glideShape } from './src/world/track';
import { laguna, ponteLungo } from './src/world/vroutes';

const t: any = new Track(laguna());
const g = t.gates[0];
const [sx, sy, sz] = g.start, [tx, ty, tz] = g.target;
const L = Math.hypot(tx - sx, tz - sz), fx = (tx - sx) / L, fz = (tz - sz) / L;
// left normal in plan: x east, z south; left of travel = rotate forward CCW on a north-up map
const lx = fz, lz = -fx; // check: forward east (1,0) -> left (0,-1) = north
const lineY = (u: number) => sy + (ty - sy) * u + g.apex * glideShape(u);
const deg = (r: number) => (r * 180) / Math.PI;
const B: [string, number, number, number, number, number][] = [
  // tag, cx, cz, w, d, height
  ['BT Campanile', -2, -28, 12, 12, 98], ['BA Basilica', 40, -66, 64, 58, 43], ['DP Palazzo del Doge', 99, 37.5, 74, 127, 28],
  ['LI Libreria', -38, 45, 56, 118, 20], ['C1 column', 4, 88, 3, 3, 18], ['C2 column', 47, 88, 3, 3, 18],
  ['MW Molo palazzi', -206, 78, 68, 44, 16], ['GR Giardini', -120, 82, 100, 44, 10], ['DO Dogana', -366, 107.5, 10, 65, 12],
  ['DT Dogana tower', -366, 146, 10, 10, 26], ['SA Bonaccia', -445, 105, 50, 50, 62], ['ZT Zattere warehouses', -507.5, 145, 55, 30, 18],
  ['SG San Giorgio', 155, 450, 260, 140, 75], ['GU Giudecca', -700, 455, 1060, 130, 50], ['BF flotilla', -290, 205, 80, 30, 3],
  ['BG gondolas', -328, 105, 50, 30, 2], ['ZP pontoons', -480, 210, 80, 12, 4], ['CM Molo crowd', -200, 103.5, 60, 7, 2],
  ['CZ Punta crowd', -418, 150, 24, 32, 2], ['SB boats', 30, 157, 120, 30, 3], ['GE GC palazzi E', -248, -12, 50, 76, 22],
];
console.log(`Volo: start (${sx.toFixed(1)}, ${sy.toFixed(1)}, ${sz.toFixed(1)}) target (${tx.toFixed(1)}, ${ty.toFixed(1)}, ${tz.toFixed(1)}) span ${L.toFixed(1)} fwd (${fx.toFixed(3)}, ${fz.toFixed(3)})`);
for (const [tag, cx, cz, w, d, h] of B) {
  const corners = [[cx - w / 2, cz - d / 2], [cx + w / 2, cz - d / 2], [cx - w / 2, cz + d / 2], [cx + w / 2, cz + d / 2]];
  const us = corners.map(([x, z]) => ((x - sx) * fx + (z - sz) * fz) / L);
  const uc = ((cx - sx) * fx + (cz - sz) * fz) / L, latc = (cx - sx) * lx + (cz - sz) * lz;
  // min plan distance from the box to the segment u in [0,1]
  let best = 1e9, bu = 0;
  for (let u = 0; u <= 1.0001; u += 0.005) { const px = sx + (tx - sx) * u, pz = sz + (tz - sz) * u; const dx = Math.max(Math.abs(px - cx) - w / 2, 0), dz = Math.max(Math.abs(pz - cz) - d / 2, 0); const dd = Math.hypot(dx, dz); if (dd < best) { best = dd; bu = u; } }
  console.log(`${tag.padEnd(22)} centre u ${uc.toFixed(2)} lat ${latc >= 0 ? 'L' : 'R'} ${Math.abs(latc).toFixed(0)} m; box u ${Math.min(...us).toFixed(2)}..${Math.max(...us).toFixed(2)}; nearest ${best.toFixed(0)} m at u ${bu.toFixed(2)} (line y ${lineY(bu).toFixed(1)}, top ${h} m)`);
}
// bearing to the Campanile (top) from points on the line
for (const u of [0.2, 0.4, 0.5, 0.6, 0.8]) {
  const px = sx + (tx - sx) * u, pz = sz + (tz - sz) * u, dx = -2 - px, dz = -28 - pz;
  const ang = Math.atan2(dx * lx + dz * lz, dx * fx + dz * fz);
  console.log(`u ${u}: Campanile ${Math.hypot(dx, dz).toFixed(0)} m, ${deg(ang).toFixed(1)} deg ${ang > 0 ? 'left' : 'right'}; line y ${lineY(u).toFixed(1)}`);
}
function roadAt(tr: any, s: number) { const i = tr.idx(Math.round(s / tr.ds)); const hdg = Math.atan2(tr.tx[i], tr.tz[i]); return { x: tr.x[i], y: tr.y[i], z: tr.z[i], hw: tr.halfW[i], rx: tr.rx[i], rz: tr.rz[i], compass: ((90 - deg(Math.atan2(-tr.tz[i], tr.tx[i]))) + 360) % 360, hdg }; }
const sp: any = new Track(ponteLungo());
for (const [name, tr, list] of [['laguna', t, [0, 136, 160, 196, 230, 250, 480, 1050, 1135, 1150, 1261, 1291, 1341, 2000, 2025, 2051, 2413, 2420]], ['ponte', sp, [36, 300, 476, 500, 800, 1052, 1072, 1138, 1264, 1706, 2412, 2436, 2482, 2952, 3342, 3444]]] as any) {
  for (const s of list) { const r = roadAt(tr, s); console.log(`${name} s ${s}: (${r.x.toFixed(0)}, ${r.y.toFixed(1)}, ${r.z.toFixed(0)}) compass ${r.compass.toFixed(0)} halfW ${r.hw.toFixed(1)} right (${r.rx.toFixed(2)}, ${r.rz.toFixed(2)})`); }
}
