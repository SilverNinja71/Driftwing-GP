// OBJ (positions + per-material faces) -> GLB with one primitive per material.
import fs from 'fs'; import readline from 'readline';
import { Document, NodeIO } from '@gltf-transform/core';
const [, , src, out] = process.argv;
const P = []; const F = {}; let mat = 'default';
const rl = readline.createInterface({ input: fs.createReadStream(src), crlfDelay: Infinity });
for await (const l of rl) {
  if (l.startsWith('v ')) { const a = l.split(/\s+/); P.push(+a[1], +a[2], +a[3]); }
  else if (l.startsWith('usemtl')) mat = l.split(/\s+/)[1];
  else if (l.startsWith('f ')) { const a = l.split(/\s+/).slice(1).filter(Boolean).map((t) => parseInt(t) - 1); (F[mat] ??= []); for (let k = 1; k + 1 < a.length; k++) F[mat].push(a[0], a[k], a[k + 1]); }
}
const doc = new Document(); const buf = doc.createBuffer(); const scene = doc.createScene();
for (const [m, idx] of Object.entries(F)) {
  const remap = new Map(); const pos = []; const ind = new Uint32Array(idx.length);
  idx.forEach((v, i) => { let j = remap.get(v); if (j === undefined) { j = remap.size; remap.set(v, j); pos.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); } ind[i] = j; });
  const prim = doc.createPrimitive().setMaterial(doc.createMaterial(m))
    .setAttribute('POSITION', doc.createAccessor().setType('VEC3').setArray(new Float32Array(pos)).setBuffer(buf))
    .setIndices(doc.createAccessor().setType('SCALAR').setArray(ind).setBuffer(buf));
  scene.addChild(doc.createNode(m).setMesh(doc.createMesh(m).addPrimitive(prim)));
  console.log(m, 'verts', remap.size, 'tris', idx.length / 3);
}
await new NodeIO().write(out, doc);
