// Ukiyo Sakura (CC-BY 4.0, Blender IDK STH) to game weight. Its two foliage meshes are hundreds of
// thousands of separate leaves: keep one leaf in KEEP, grown about its own centre so the canopy keeps
// its fullness. The rest: welded and simplified. Textures to 512 px WebP; quantized.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, weld, simplify, flatten, join, textureCompress, quantize } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
const [, , src, out, keepArg = '0.07', growArg = '2.1', err = '0.01', size = '512'] = process.argv;
const KEEP = +keepArg, GROW = +growArg;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(src);
await MeshoptSimplifier.ready;
const tris = () => doc.getRoot().listMeshes().reduce((n, m) => n + m.listPrimitives().reduce((k, p) => k + (p.getIndices() ? p.getIndices().getCount() / 3 : p.getAttribute('POSITION').getCount() / 3), 0), 0);
console.log('before', tris());
await doc.transform(dedup(), flatten(), weld());
let seed = 1; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
// the figure's jewellery: 84K triangles of tiny beads, invisible from the road
for (const mesh of doc.getRoot().listMeshes()) for (const p of mesh.listPrimitives()) if (p.getMaterial()?.getName() === 'trang_suc') { mesh.removePrimitive(p); p.dispose(); }
for (const mesh of doc.getRoot().listMeshes()) for (const p of mesh.listPrimitives()) {
  if (!/^Leaves/.test(p.getMaterial()?.getName() ?? '')) continue;
  const idx = p.getIndices().getArray(), pos = p.getAttribute('POSITION');
  const nv = pos.getCount(), parent = new Int32Array(nv).map((_, i) => i);
  const find = (a) => { while (parent[a] !== a) { parent[a] = parent[parent[a]]; a = parent[a]; } return a; };
  for (let t = 0; t < idx.length; t += 3) { const a = find(idx[t]), b = find(idx[t + 1]), c = find(idx[t + 2]); parent[b] = a; parent[find(c)] = a; }
  const comps = new Map();
  for (let t = 0; t < idx.length; t += 3) { const r = find(idx[t]); let c = comps.get(r); if (!c) comps.set(r, (c = [])); c.push(t); }
  const keep = new Uint8Array(nv), cen = new Map();
  const newIdx = [];
  for (const [r, list] of comps) {
    if (rnd() > KEEP) continue;
    newIdx.push(...list.flatMap((t) => [idx[t], idx[t + 1], idx[t + 2]]));
    const vs = new Set(list.flatMap((t) => [idx[t], idx[t + 1], idx[t + 2]]));
    let cx = 0, cy = 0, cz = 0; const v = [];
    for (const i of vs) { pos.getElement(i, v); cx += v[0]; cy += v[1]; cz += v[2]; }
    cx /= vs.size; cy /= vs.size; cz /= vs.size;
    for (const i of vs) { pos.getElement(i, v); pos.setElement(i, [cx + (v[0] - cx) * GROW, cy + (v[1] - cy) * GROW, cz + (v[2] - cz) * GROW]); }
  }
  console.log(p.getMaterial().getName(), 'leaves', comps.size, 'kept tris', newIdx.length / 3);
  p.getIndices().setArray(new Uint32Array(newIdx));
}
await doc.transform(simplify({ simplifier: MeshoptSimplifier, ratio: 0.1, error: +err }), join(), prune(),
  textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [+size, +size], quality: 80 }), quantize());
console.log('after', tris());
await io.write(out, doc);
