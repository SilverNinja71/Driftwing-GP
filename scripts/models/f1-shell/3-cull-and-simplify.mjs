// Step 2: drop the triangles no camera can see (with a 2-ring safety margin around everything that
// can be seen), then simplify what is left with meshoptimizer, keeping the error small.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { weld, prune, simplify, quantize, compactPrimitive, dedup } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import fs from 'fs';

const [, , dir, outFile, errArg, ringsArg] = process.argv;
const ERR = +(errArg ?? 0.001);
const RINGS = +(ringsArg ?? 2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(`${dir}/welded.glb`);
const map = JSON.parse(fs.readFileSync(`${dir}/map.json`, 'utf8'));
const counts = new Uint16Array(fs.readFileSync(`${dir}/counts.bin`).buffer.slice(0));

const root = doc.getRoot();
const prims = [];
root.listMeshes().forEach((m) => m.listPrimitives().forEach((p) => prims.push(p)));
// a primitive's triangle is visible if any instance of it was seen
const vis = prims.map((p) => {
  const idx = p.getIndices();
  return new Uint8Array(idx ? idx.getCount() / 3 : p.getAttribute('POSITION').getCount() / 3);
});
for (const [pi, first, n] of map.instances) for (let t = 0; t < n; t++) if (counts[first + t]) vis[pi][t] = 1;

const count = (d) => { let n = 0; d.getRoot().listMeshes().forEach((m) => m.listPrimitives().forEach((p) => { n += p.getIndices() ? p.getIndices().getCount() / 3 : 0; })); return n; };
const before = count(doc);
const stats = { parts: 0, dropped: 0 };

prims.forEach((p, pi) => {
  const idx = p.getIndices();
  if (!idx) return;
  const a = idx.getArray();
  const nT = a.length / 3;
  const keep = vis[pi];
  if (RINGS < 0) {
    // whole-part mode: split the primitive into connected parts; a part stays only if some camera
    // saw it, and it stays whole (a closed part simplifies far better than a ragged one)
    const nV = p.getAttribute('POSITION').getCount();
    const par = new Int32Array(nV).map((_, i) => i);
    const find = (x) => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
    for (let t = 0; t < nT; t++) { const r0 = find(a[t * 3]); for (const v of [a[t * 3 + 1], a[t * 3 + 2]]) { const r = find(v); if (r !== r0) par[r] = r0; } }
    const seen = new Uint32Array(nV), size = new Uint32Array(nV);
    for (let t = 0; t < nT; t++) { const r = find(a[t * 3]); size[r]++; if (keep[t]) seen[r]++; }
    for (let t = 0; t < nT; t++) { const r = find(a[t * 3]); keep[t] = seen[r] > 0 ? 1 : 0; }
    let parts = 0, dropped = 0;
    for (let v = 0; v < nV; v++) if (size[v]) { parts++; if (!seen[v]) dropped++; }
    stats.parts += parts; stats.dropped += dropped;
  } else for (let r = 0; r < RINGS; r++) {
    const hot = new Uint8Array(p.getAttribute('POSITION').getCount());
    for (let t = 0; t < nT; t++) if (keep[t]) { hot[a[t * 3]] = 1; hot[a[t * 3 + 1]] = 1; hot[a[t * 3 + 2]] = 1; }
    for (let t = 0; t < nT; t++) if (!keep[t] && (hot[a[t * 3]] || hot[a[t * 3 + 1]] || hot[a[t * 3 + 2]])) keep[t] = 2;
    for (let t = 0; t < nT; t++) if (keep[t] === 2) keep[t] = 1;
  }
  let k = 0;
  for (let t = 0; t < nT; t++) if (keep[t]) k++;
  if (k === 0) { p.dispose(); return; }
  const Arr = a.constructor;
  const na = new Arr(k * 3);
  let j = 0;
  for (let t = 0; t < nT; t++) if (keep[t]) { na[j++] = a[t * 3]; na[j++] = a[t * 3 + 1]; na[j++] = a[t * 3 + 2]; }
  idx.setArray(na);
  // the textures are absent, so the CAD UVs only add seams that stop the simplifier
  if (p.getAttribute('TEXCOORD_0')) p.setAttribute('TEXCOORD_0', null);
  compactPrimitive(p);
});
for (const m of root.listMeshes()) if (m.listPrimitives().length === 0) m.dispose();
await doc.transform(prune(), weld());
const culled = count(doc);

await MeshoptSimplifier.ready;
await doc.transform(simplify({ simplifier: MeshoptSimplifier, ratio: 0, error: ERR, lockBorder: process.env.LOCK === '1' }), dedup(), prune());
const simplified = count(doc);
await doc.transform(quantize({ quantizePosition: 16, quantizeNormal: 10 }));
await io.write(outFile, doc);
console.log(JSON.stringify({ ...stats, before, culled, simplified, bytes: fs.statSync(outFile).size }));
