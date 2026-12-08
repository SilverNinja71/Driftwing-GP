// Scratch (CITY.md): footprint gaps to the Volo's glide segment, as check-world measures them (t clamped 0..1).
import { Track } from './src/world/track';
import { laguna, ponteLungo, HUMPS } from './src/world/vroutes';
const mk = (d: any) => new Track(d);
const L: any = mk(laguna());
const S: any = (() => { const d: any = ponteLungo(); d.humps = d.humps.map((h: any) => (h === HUMPS.sfide ? { ...h, at: [-668, -142] } : h)); return mk(d); })();
type Seg = { ax: number; az: number; bx: number; bz: number };
const segOf = (g: any, lat = 0): Seg => ({ ax: g.start[0], az: g.start[2], bx: g.target[0], bz: g.target[2] + lat });
function dPt(s: Seg, x: number, z: number) {
  const dx = s.bx - s.ax, dz = s.bz - s.az, l2 = dx * dx + dz * dz;
  const t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / l2));
  return Math.hypot(x - (s.ax + dx * t), z - (s.az + dz * t));
}
function dBox(s: Seg, cx: number, cz: number, w: number, d: number) {
  let best = Infinity; // sample the box's area on a 0.5 m grid
  for (let x = cx - w / 2; x <= cx + w / 2 + 1e-6; x += 0.5) for (let z = cz - d / 2; z <= cz + d / 2 + 1e-6; z += 0.5) best = Math.min(best, dPt(s, x, z));
  return best;
}
for (const [n, t] of [['laguna', L], ['ponte', S]] as const) {
  const g = t.gates[0];
  console.log(n, 'gate start', g.start.map((v: number) => v.toFixed(1)).join(','), 'target', g.target.map((v: number) => v.toFixed(1)).join(','), 'apex', g.apex?.toFixed?.(2));
}
const boxes: [string, number, number, number, number, number][] = [
  ['DT tower 9x9', -366, 146, 9, 9, 25.6], ['DO 10x65', -366, 107.5, 10, 65, 12], ['SA V3', -443.25, 105, 58.5, 37.4, 62],
  ['ZT', -507.5, 145, 55, 30, 18], ['MW', -206, 78, 68, 44, 16], ['GR', -120, 82, 100, 44, 10], ['GE', -248, -12, 50, 76, 22],
  ['CM crowd', -200, 103.5, 60, 7, 2], ['CZ crowd', -418, 150, 24, 32, 2], ['ZP pontoons', -480, 210, 80, 12, 4],
  ['BF flotilla', -290, 205, 80, 30, 3], ['BG gondolas', -328, 105, 50, 30, 2], ['LI', -38, 45, 56, 118, 21.8],
];
for (const lat of [0, -3]) {
  const s = segOf(L.gates[0], lat), s2 = segOf(S.gates[0], lat);
  console.log(`-- landLat ${lat}: box gap to the line (laguna / ponte); tall (>10 m) needs >= 28.6, any prop >= 12.6`);
  for (const [nm, cx, cz, w, d, h] of boxes) console.log(`  ${nm.padEnd(14)} h ${String(h).padStart(4)}  ${dBox(s, cx, cz, w, d).toFixed(1)} / ${dBox(s2, cx, cz, w, d).toFixed(1)}`);
}
// DT along the normal away from the line: where does a 9 m square (circle r 6.4) pass 28.6 + 0.5 on both variants?
const sA = segOf(L.gates[0], 0), sB = segOf(L.gates[0], -3), sC = segOf(S.gates[0], 0), sD = segOf(S.gates[0], -3);
const dx = sA.bx - sA.ax, dz = sA.bz - sA.az, len = Math.hypot(dx, dz); const nx = dz / len, nz = -dx / len; // left normal (north side)
for (let k = 0; k <= 12; k += 1) {
  const x = -366 + nx * k, z = 146 + nz * k;
  const m = Math.min(dPt(sA, x, z), dPt(sB, x, z), dPt(sC, x, z), dPt(sD, x, z));
  console.log(`  DT moved ${k} m -> (${x.toFixed(1)}, ${z.toFixed(1)}): centre ${m.toFixed(2)}, off-r(6.4) ${(m - 6.4).toFixed(2)}`);
}
// MW: how far north of the target does the 16 m part need to stop? rows of the box
for (const zEdge of [100, 96, 92, 90, 88, 85]) {
  const m = Math.min(dBox(sA, -206, (56 + zEdge) / 2, 68, zEdge - 56), dBox(sB, -206, (56 + zEdge) / 2, 68, zEdge - 56), dBox(sC, -206, (56 + zEdge) / 2, 68, zEdge - 56), dBox(sD, -206, (56 + zEdge) / 2, 68, zEdge - 56));
  console.log(`  MW tall part z 56..${zEdge}: gap ${m.toFixed(1)}`);
}
