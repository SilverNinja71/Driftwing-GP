// CITY.md's numbers: half widths, arch spots, lion spots, the Lion Leap band. Read-only on the game.
import { GREECE_ROUTES } from '../tools/greece-routes';
import { Track, glideShape } from '../tools/track-gr';
import { naturalHeight } from '../tools/greece-region';
const T: Record<string, any> = {};
for (const id of ['greece-helios', 'greece-akropolis']) T[id] = new Track(GREECE_ROUTES[id]() as never);
const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2);
function at(id: string, s: number) {
  const t = T[id]; const i = Math.round(s / t.ds) % t.n;
  const brg = Math.atan2(-t.rz[i], t.rx[i]) * 180 / Math.PI; // across = atan2(-rz, rx) (rad->deg)
  const head = Math.atan2(t.rz[i] * -1 * -1, 0); // unused
  const fx = t.rz[i], fz = -t.rx[i]; // forward from right: right = (-fz, fx) => fx = rz, fz = -rx
  return { i, x: t.x[i], y: t.y[i], z: t.z[i], halfW: t.halfW[i], wall: t.wallOffset(i), across: Math.atan2(-t.rz[i], t.rx[i]), bearing: Math.atan2(fx, fz) * 180 / Math.PI, rx: t.rx[i], rz: t.rz[i] };
}
for (const [id, list] of [['greece-akropolis', [560, 600, 640, 660, 672, 684, 700, 820, 930, 946, 960, 978, 1000, 1030, 1088, 1982, 2000]], ['greece-helios', [36, 470, 700, 880, 1154, 1438, 2210, 2222, 2234, 2272, 2296, 2311, 2326, 2363, 2410, 2664, 3246, 3250]]] as const) {
  console.log(id, 'ds', T[id].ds.toFixed(3), 'n', T[id].n, 'shoulder', T[id].shoulder);
  for (const s of list) { const a = at(id, s); console.log(`  s ${s}: (${f1(a.x)}, ${f1(a.y)}, ${f1(a.z)}) halfW ${f2(a.halfW)} wall ${f2(a.wall)} bearing ${f1(a.bearing)} across ${a.across.toFixed(4)} rx ${a.rx.toFixed(3)} rz ${a.rz.toFixed(3)}`); }
}
// glide lines
for (const id of Object.keys(T)) for (const g of T[id].gates) console.log(id, 'gate start', g.start.map(f1).join(','), 'target', g.target.map(f1).join(','), 'apex', f2(g.apex));
// the Lion Leap band: line height over the ground along t
const gA = T['greece-akropolis'].gates[0];
const line = (t: number) => { const x = gA.start[0] + (gA.target[0] - gA.start[0]) * t, z = gA.start[2] + (gA.target[2] - gA.start[2]) * t; return { x, z, y: gA.start[1] + (gA.target[1] - gA.start[1]) * t + gA.apex * glideShape(t) }; };
let row = 'Lion band (t: line-ground at centre, min over +-12.6 m):';
for (let t = 0.05; t < 1; t += 0.05) {
  const p = line(t); const dx = gA.target[0] - gA.start[0], dz = gA.target[2] - gA.start[2], L = Math.hypot(dx, dz); const nx = -dz / L, nz = dx / L;
  let mn = 1e9; for (let o = -12.6; o <= 12.6; o += 2.1) mn = Math.min(mn, p.y - naturalHeight(p.x + nx * o, p.z + nz * o));
  row += ` ${t.toFixed(2)}:${f1(p.y - naturalHeight(p.x, p.z))}/${f1(mn)}`;
}
console.log(row);
// the lions: candidates on both sides of the road, s 950..1010, plinth r 1.5, 4 m beyond the corridor + 0.5
const tA = T['greece-akropolis'];
function off(g: any, x: number, z: number) { const ax = g.start[0], az = g.start[2]; const dx = g.target[0] - ax, dz = g.target[2] - az; const l2 = dx * dx + dz * dz; const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)); return { off: Math.hypot(x - (ax + dx * t), z - (az + dz * t)), t }; }
for (let s = 950; s <= 1020; s += 6) {
  const a = at('greece-akropolis', s); let out = `  lion s ${s}:`;
  for (const side of [-1, 1]) { const lat = (a.halfW + tA.shoulder + 4 + 0.5 + 1.5) * side; const x = a.x + a.rx * lat, z = a.z + a.rz * lat; const o = off(gA, x, z); out += ` side ${side} (${f1(x)}, ${f1(naturalHeight(x, z))}, ${f1(z)}) off ${f1(o.off)} t ${o.t.toFixed(2)} |`; }
  console.log(out);
}
// the dig pit vs the circuit corridor: the pit's north edge z 284, x 270..330
for (const x of [270, 285, 300, 315, 330]) {
  let best = 1e9; for (let i = 0; i < tA.n; i++) { const d = Math.hypot(tA.x[i] - x, tA.z[i] - 284) - tA.halfW[i] - tA.shoulder; best = Math.min(best, d); }
  console.log(`  dig north edge x ${x}: ${f1(best)} m beyond the corridor`);
}
