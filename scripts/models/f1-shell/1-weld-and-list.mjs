// Step 1: weld every primitive, then write all triangles (world space) for the visibility pass.
// Output: work/welded.glb, work/tris.bin (Float32, 9 per triangle), work/map.json
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { weld, prune, dedup } from '@gltf-transform/functions';
import fs from 'fs';

const [, , src, out] = process.argv;
fs.mkdirSync(out, { recursive: true });
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(src);
await doc.transform(dedup(), weld(), prune());
await io.write(`${out}/welded.glb`, doc);

const root = doc.getRoot();
const prims = [];
root.listMeshes().forEach((m) => m.listPrimitives().forEach((p) => prims.push(p)));
const primIndex = new Map(prims.map((p, i) => [p, i]));
const chunks = [];
const instances = []; // [primIdx, firstGlobalTri, triCount]
let total = 0;
for (const node of root.listNodes()) {
  const mesh = node.getMesh();
  if (!mesh) continue;
  const M = node.getWorldMatrix();
  for (const p of mesh.listPrimitives()) {
    if (p.getMode() !== 4) continue;
    const pos = p.getAttribute('POSITION');
    const idx = p.getIndices();
    const n = idx ? idx.getCount() / 3 : pos.getCount() / 3;
    const buf = new Float32Array(n * 9);
    const v = [0, 0, 0];
    for (let t = 0; t < n; t++) {
      for (let k = 0; k < 3; k++) {
        const vi = idx ? idx.getScalar(t * 3 + k) : t * 3 + k;
        pos.getElement(vi, v);
        const x = v[0], y = v[1], z = v[2];
        buf[t * 9 + k * 3] = M[0] * x + M[4] * y + M[8] * z + M[12];
        buf[t * 9 + k * 3 + 1] = M[1] * x + M[5] * y + M[9] * z + M[13];
        buf[t * 9 + k * 3 + 2] = M[2] * x + M[6] * y + M[10] * z + M[14];
      }
    }
    chunks.push(Buffer.from(buf.buffer));
    instances.push([primIndex.get(p), total, n]);
    total += n;
  }
}
fs.writeFileSync(`${out}/tris.bin`, Buffer.concat(chunks));
fs.writeFileSync(`${out}/map.json`, JSON.stringify({ total, instances, prims: prims.length }));
console.log('prims', prims.length, 'instances', instances.length, 'triangles', total);
