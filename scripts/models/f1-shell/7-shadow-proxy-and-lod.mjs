// Step 7 (after 6-compress): adds the shadow-only proxy and the distant-car copies.
// LOCK=0 node 7-shadow-proxy-and-lod.mjs f1_chassis.glb out.glb 2500 0.2 0.006
// Adds a low-poly shadow-only proxy (F1_ShadowProxy / material F1_Shadow) to the chassis GLB.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dequantize, quantize, dedup, prune, simplifyPrimitive, weld } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
const [, , src, out, target = '1600', lodRatio = '0.25', lodErr = '0.004'] = process.argv;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(src);
await doc.transform(dequantize());
await MeshoptSimplifier.ready;
const P = [], I = [];
const root = doc.getRoot().listScenes()[0].listChildren()[0];
for (const n of root.listChildren()) {
  const name = n.getName(); if (name !== 'F1_Paint' && name !== 'F1_Carbon') continue;
  const t = n.getTranslation(), s = n.getScale();
  for (const p of n.getMesh().listPrimitives()) {
    const pos = p.getAttribute('POSITION'), idx = p.getIndices(); const base = P.length / 3; const v = [];
    for (let i = 0; i < pos.getCount(); i++) { pos.getElement(i, v); P.push(v[0] * s[0] + t[0], v[1] * s[1] + t[1], v[2] * s[2] + t[2]); }
    for (let i = 0; i < idx.getCount(); i++) I.push(idx.getScalar(i) + base);
  }
}
// weld positions (1 mm grid) so the two parts merge into one surface
const key = new Map(), remap = [], WP = [];
for (let i = 0; i < P.length / 3; i++) { const k = `${Math.round(P[i*3]*1000)},${Math.round(P[i*3+1]*1000)},${Math.round(P[i*3+2]*1000)}`; let j = key.get(k); if (j === undefined) { j = WP.length / 3; key.set(k, j); WP.push(P[i*3], P[i*3+1], P[i*3+2]); } remap.push(j); }
const idx = new Uint32Array(I.map((i) => remap[i]));
const pos = new Float32Array(WP);
let [res, err] = MeshoptSimplifier.simplify(idx, pos, 3, +target * 3, 0.05, ['LockBorder']);
if (res.length / 3 > +target * 1.5) [res, err] = MeshoptSimplifier.simplifySloppy(idx, pos, 3, null, +target * 3, 0.05);
// compact
const used = new Map(), np = [], ni = [];
for (const i of res) { let j = used.get(i); if (j === undefined) { j = np.length / 3; used.set(i, j); np.push(pos[i*3], pos[i*3+1], pos[i*3+2]); } ni.push(j); }
console.log('source tris', I.length / 3, 'proxy tris', ni.length / 3, 'err', err.toFixed(4));
const buf = doc.getRoot().listBuffers()[0];
const prim = doc.createPrimitive()
  .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(new Float32Array(np)).setBuffer(buf))
  .setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint16Array(ni)).setBuffer(buf))
  .setMaterial(doc.createMaterial('F1_Shadow'));
root.addChild(doc.createNode('F1_ShadowProxy').setMesh(doc.createMesh('F1_ShadowProxy').addPrimitive(prim)));
// distant-car level of detail: lighter copies of the big parts, named <part>_LOD (blenderShell.ts swaps them in)
for (const n of [...root.listChildren()]) {
  const name = n.getName(); if (!['F1_Paint', 'F1_Carbon', 'F1_Chrome'].includes(name)) continue;
  const src = n.getMesh().listPrimitives()[0];
  const p2 = doc.createPrimitive().setMaterial(src.getMaterial()).setIndices(src.getIndices().clone());
  for (const sem of src.listSemantics()) p2.setAttribute(sem, src.getAttribute(sem).clone());
  simplifyPrimitive(p2, { simplifier: MeshoptSimplifier, ratio: +lodRatio, error: +lodErr, lockBorder: process.env.LOCK !== '0' });
  console.log(name, 'LOD', src.getIndices().getCount() / 3, '->', p2.getIndices().getCount() / 3);
  root.addChild(doc.createNode(name + '_LOD').setTranslation(n.getTranslation()).setScale(n.getScale()).setMesh(doc.createMesh(name + '_LOD').addPrimitive(p2)));
}
await doc.transform(dedup(), prune({ keepExtras: true }), quantize({ quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 12 }));
await io.write(out, doc);
console.log(JSON.stringify(root.getExtras()));
