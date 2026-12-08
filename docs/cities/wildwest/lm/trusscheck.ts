// The Narrows truss: lowest member over the corridor (|z| < 9.1 m) and triangle counts, for two widths.
import * as K from './kit.ts';
for (const [halfW, H] of [[10, 9], [12, 10]] as const) for (const lod of [0, 1]) {
  const m = K.howeTruss(68, H, halfW, 14, lod, true);
  let low = Infinity;
  for (const p of m.parts) { const a = p.geo.getAttribute('position'); for (let i = 0; i < a.count; i++) {
    const y = a.getY(i), z = a.getZ(i); if (Math.abs(z) < 9.1 && y > 1.5) low = Math.min(low, y); } }
  console.log(`halfW ${halfW} H ${H} LOD${lod}: ${m.tris()} tris, lowest member over the corridor ${low.toFixed(2)} m`);
}
