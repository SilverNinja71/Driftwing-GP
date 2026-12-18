// Old Tree -> compact data for the game's cherry tree: a simplified bark mesh at two levels of
// detail, and the blossom gathered into puffs (k-means on the flower cards) at two levels.
import { NodeIO } from '@gltf-transform/core';
import { MeshoptSimplifier } from 'meshoptimizer';
import fs from 'fs';
const [, , src, out] = process.argv;
const doc = await new NodeIO().read(src);
await MeshoptSimplifier.ready;
const prim = (name) => doc.getRoot().listNodes().find((n) => n.getName() === name).getMesh().listPrimitives()[0];
const bark = prim('bark'), fl = prim('flowers');
const bp = bark.getAttribute('POSITION').getArray(), bi = bark.getIndices().getArray();
const fp = fl.getAttribute('POSITION').getArray(), fi = fl.getIndices().getArray();
// frame: trunk foot at the origin, 7.5 m tall
let minY = Infinity, maxY = -Infinity;
for (let i = 1; i < fp.length; i += 3) maxY = Math.max(maxY, fp[i]);
for (let i = 1; i < bp.length; i += 3) { minY = Math.min(minY, bp[i]); maxY = Math.max(maxY, bp[i]); }
// trunk centre: mean x,z of bark below 1 m
let cx = 0, cz = 0, cn = 0;
for (let i = 0; i < bp.length; i += 3) if (bp[i + 1] < minY + 1) { cx += bp[i]; cz += bp[i + 2]; cn++; }
cx /= cn; cz /= cn;
const S = 7.5 / (maxY - minY);
const T = (x, y, z) => [(x - cx) * S, (y - minY) * S - 0.15, (z - cz) * S];
function simp(target, err) {
  // weld first (the OBJ split vertices along seams)
  const key = new Map(), P = [], remap = new Uint32Array(bp.length / 3);
  for (let i = 0; i < bp.length / 3; i++) { const k = `${Math.round(bp[i*3]*2000)},${Math.round(bp[i*3+1]*2000)},${Math.round(bp[i*3+2]*2000)}`; let j = key.get(k); if (j === undefined) { j = P.length / 3; key.set(k, j); P.push(bp[i*3], bp[i*3+1], bp[i*3+2]); } remap[i] = j; }
  const pos = new Float32Array(P), idx = new Uint32Array(bi.length); for (let i = 0; i < bi.length; i++) idx[i] = remap[bi[i]];
  let [r] = MeshoptSimplifier.simplify(idx, pos, 3, target * 3, err, []);
  if (r.length / 3 > target * 1.3) [r] = MeshoptSimplifier.simplifySloppy(idx, pos, 3, null, target * 3, err);
  const used = new Map(), v = [], ix = [];
  for (const i of r) { let j = used.get(i); if (j === undefined) { j = used.size; used.set(i, j); v.push(...T(pos[i*3], pos[i*3+1], pos[i*3+2]).map((a) => +a.toFixed(3))); } ix.push(j); }
  return { v, i: ix };
}
function puffs(K, iters = 18) {
  // flower cards' centres
  const C = [];
  for (let t = 0; t < fi.length; t += 6) { let x = 0, y = 0, z = 0; for (let k = 0; k < 3; k++) { const a = fi[t + k] * 3; x += fp[a]; y += fp[a + 1]; z += fp[a + 2]; } C.push(T(x / 3, y / 3, z / 3)); }
  // k-means++ lite: seeds spread by a fixed stride, then Lloyd
  let cent = []; for (let k = 0; k < K; k++) cent.push([...C[Math.floor(((k + 0.5) / K) * C.length * 0.999)]]);
  // better spread: sort cards by angle+height so the stride covers the canopy
  const ord = C.map((c, i) => [Math.atan2(c[2], c[0]) * 3 + c[1] * 0.2, i]).sort((a, b) => a[0] - b[0]);
  cent = []; for (let k = 0; k < K; k++) cent.push([...C[ord[Math.floor(((k + 0.5) / K) * ord.length)][1]]]);
  const asg = new Int32Array(C.length);
  for (let it = 0; it < iters; it++) {
    for (let i = 0; i < C.length; i++) { let b = 0, bd = Infinity; const c = C[i]; for (let k = 0; k < K; k++) { const d = (c[0]-cent[k][0])**2 + (c[1]-cent[k][1])**2 + (c[2]-cent[k][2])**2; if (d < bd) { bd = d; b = k; } } asg[i] = b; }
    const sum = cent.map(() => [0, 0, 0, 0]);
    for (let i = 0; i < C.length; i++) { const s = sum[asg[i]]; s[0] += C[i][0]; s[1] += C[i][1]; s[2] += C[i][2]; s[3]++; }
    cent = sum.map((s, k) => (s[3] ? [s[0] / s[3], s[1] / s[3], s[2] / s[3]] : cent[k]));
  }
  const acc = cent.map(() => [0, 0, 0, 0]);
  for (let i = 0; i < C.length; i++) { const k = asg[i], a = acc[k]; a[0] += (C[i][0]-cent[k][0])**2; a[1] += (C[i][1]-cent[k][1])**2; a[2] += (C[i][2]-cent[k][2])**2; a[3]++; }
  return cent.map((c, k) => { const a = acc[k]; if (!a[3]) return null; const r = (q) => +Math.max(0.3, Math.sqrt(q / a[3]) * 1.75).toFixed(2); return [...c.map((x) => +x.toFixed(2)), r(a[0]), r(a[1]), r(a[2])]; }).filter(Boolean);
}
function cards(n, grow) {
  // every k-th flower card (a quad: two triangles), as its centre and two half-edges, grown
  const out = []; const quads = fi.length / 6, step = quads / n;
  for (let q = 0; q < n; q++) {
    const t = Math.floor(q * step) * 6;
    const a = T(fp[fi[t]*3], fp[fi[t]*3+1], fp[fi[t]*3+2]), b = T(fp[fi[t+1]*3], fp[fi[t+1]*3+1], fp[fi[t+1]*3+2]), c = T(fp[fi[t+2]*3], fp[fi[t+2]*3+1], fp[fi[t+2]*3+2]);
    // a, b, c: three corners of the quad (b-a and c-b its edges)
    const cen = [0, 1, 2].map((k) => (a[k] + c[k]) / 2);
    const u = [0, 1, 2].map((k) => ((b[k] - a[k]) / 2) * grow), v = [0, 1, 2].map((k) => ((c[k] - b[k]) / 2) * grow);
    out.push(...cen, ...u, ...v);
  }
  return out.map((x) => +x.toFixed(2));
}
const data = { bark: [simp(420, 0.02), simp(70, 0.08)], puffs: [puffs(34), puffs(11)], cards: cards(1300, 2.6) };
console.log('bark tris', data.bark.map((b) => b.i.length / 3), 'puffs', data.puffs.map((p) => p.length));
fs.writeFileSync(out, JSON.stringify(data));
