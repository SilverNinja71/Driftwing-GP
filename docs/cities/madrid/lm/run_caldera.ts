import { caldera, portals, CAL, rimH, plazaAt } from './caldera';
import { glideShape } from '../sim/src/world/track';
import { dump, Kit } from './helpers';
import { terrain, road, sprint, circuit, blocks, corridorGap } from './context';
import { madridHeight } from '../sim/madridTerrain';

// the gate's glide line (from glide.ts)
const lip = { x: 4.0, y: 54.15, z: -1011.8 }, land = { x: 5.2, y: 51.7, z: -787.6 }, apex = 12;
const glideAt = (x: number, z: number) => {
  const dx = land.x - lip.x, dz = land.z - lip.z, L2 = dx * dx + dz * dz;
  const u = ((x - lip.x) * dx + (z - lip.z) * dz) / L2;
  const px = lip.x + dx * u, pz = lip.z + dz * u;
  return { u, lat: Math.hypot(x - px, z - pz), y: lip.y + (land.y - lip.y) * u + apex * glideShape(u) };
};
for (const lod of [0, 1, 2] as const) {
  const k = caldera(lod).take(portals());
  let minFloor = 1e9, wide = 1e9, underCol = '', wideCol = ''; let worst = -1e9, worstAt = '', outside = 0, nearRoad = 1e9, minOver = 1e9, minUnder = 1e9;
  for (const p of k.parts) {
    const a = p.g.getAttribute('position');
    // sample every triangle's surface: inside the glide band, a surface must lie 4 m below the glide line or 5.5 m above it
    const gi = p.g.index ? p.g.index.array : null; const nt = (gi ? gi.length : a.count) / 3;
    for (let t = 0; t < nt; t++) {
      const ia = gi ? gi[t * 3] : t * 3, ib = gi ? gi[t * 3 + 1] : t * 3 + 1, ic = gi ? gi[t * 3 + 2] : t * 3 + 2;
      for (let u = 0; u <= 6; u++) for (let v = 0; u + v <= 6; v++) {
        const w = 6 - u - v;
        const x = (a.getX(ia) * u + a.getX(ib) * v + a.getX(ic) * w) / 6, y = (a.getY(ia) * u + a.getY(ib) * v + a.getY(ic) * w) / 6, z = (a.getZ(ia) * u + a.getZ(ib) * v + a.getZ(ic) * w) / 6;
        const g = glideAt(x, z);
        if (!(g.u > 0 && g.u < 1 && g.lat < 8.6)) continue;
        if (y > 0) { /* rule e: tall parts (over 10 m above the plaza) beside the flight */ }
        const below = (g.y - 4) - y, above = y - (g.y + 5.5);
        if (y <= g.y) { if (p.col !== '#b9ad98' && y > plazaAt(x, z) - 0.6 - 99 && !(Math.abs(y - plazaAt(x, z)) < 0.7)) { if (g.y - y < minUnder) underCol = `${p.col}/${p.mat} at (${x.toFixed(1)},${y.toFixed(1)},${z.toFixed(1)})`; minUnder = Math.min(minUnder, g.y - y); } else minFloor = Math.min(minFloor, g.y - y); } else minOver = Math.min(minOver, y - g.y);
        const ex = Math.min(-below, -above) ; // > 0 when inside the forbidden slab
        if (below < 0 && above < 0 && -Math.max(below, above) > worst) { worst = -Math.max(below, above); worstAt = `(${x.toFixed(1)},${y.toFixed(1)},${z.toFixed(1)}) glide ${g.y.toFixed(1)} mat ${p.mat} col ${p.col}`; }
        void ex;
      }
    }
    for (let i = 0; i < a.count; i++) {
      const x = a.getX(i), y = a.getY(i), z = a.getZ(i);
      const e = Math.hypot((x - CAL.x) / CAL.a, (z - CAL.z) / CAL.b);
      if (e > 1.002) outside++;
      { const g = glideAt(x, z); if (g.u > 0 && g.u < 1 && g.lat < 20 && y - g.y < 5.5 && y > plazaAt(x, z) + 10) { if (g.lat < wide) wideCol = `${p.col} at (${x.toFixed(1)},${y.toFixed(1)},${z.toFixed(1)})`; wide = Math.min(wide, g.lat); } }
      if (e > 0.95 && y > 45) nearRoad = Math.min(nearRoad, Math.min(corridorGap(sprint, x, z), corridorGap(circuit, x, z)));
    }
  }
  const bb = k.bbox();
  console.log(`LOD${lod}: tris ${k.tris()} by mat ${JSON.stringify(k.byMat())} parts ${k.parts.length}; bbox y ${bb.min.y.toFixed(1)}..${bb.max.y.toFixed(1)} x ${bb.min.x.toFixed(1)}..${bb.max.x.toFixed(1)} z ${bb.min.z.toFixed(1)}..${bb.max.z.toFixed(1)}`);
  console.log(`   under the glide line (not counting the concourse floor at grade): ${minUnder.toFixed(2)} m (rule b wants 10) ${underCol}; concourse/portal floor at grade ${minFloor.toFixed(2)} m; closest part over 10 m tall within 20 m of the line and not 5.5 m over it: ${wide.toFixed(1)} m ${wideCol}`);
  console.log(`   glide band (4 m below / 5.5 m above): ${worst > -1e8 ? 'VIOLATION ' + worst.toFixed(2) + ' m at ' + worstAt : 'clear'}; closest surface under the glide line ${minUnder.toFixed(2)} m, over it ${minOver.toFixed(2)} m; vertices outside the facade ellipse: ${outside}; min gap to a corridor edge (upper structure): ${nearRoad.toFixed(1)} m`);
}
console.log('rim heights:', [0, 10, 16, 20, 30, 40, 50, 60, 72, 84].map((x) => `${x}:${rimH(x).toFixed(1)}`).join(' '));
// preview scene
const k0 = caldera(0).take(portals());
const ter = terrain(-420, -1300, 420, -560, 6, (x, y, z) => {
  const e = Math.hypot(x / CAL.a, (z - CAL.z) / CAL.b);
  if (e < 1.08) return '#c9bba3';
  return y > 50 ? '#c4b8a2' : '#b0a48d';
});
const rd = road(sprint, 400, 1500); const rc = road(circuit, 1400, 2494); const rc2 = road(circuit, 0, 300);
const avoid = (x: number, z: number, r: number) => Math.hypot(x / (CAL.a + 60), (z - CAL.z) / (CAL.b + 55)) < 1 || Math.min(corridorGap(sprint, x, z), corridorGap(circuit, x, z)) < r - 40 + 6;
const bl = blocks(-420, -1300, 420, -560, avoid, 7);
dump('out/caldera', [k0, ter, rd, rc, rc2, bl]);
console.log('dumped', [k0, ter, rd, rc, bl].map((k) => k.tris()).join(' '));
void madridHeight; void Kit;
