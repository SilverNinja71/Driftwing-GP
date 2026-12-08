import { Track } from './src/world/track';
import { L, S } from './defs';
import { isWater } from './src/cities/venice/veniceRegion';
for (const [nm, d, ss] of [['laguna', L, [60, 200, 1900, 1980]], ['ponte', S, [1500, 2900]]] as const) {
  const t = new Track(d as any);
  for (const s of ss) { const i = Math.round(s / t.ds); const row: string[] = [];
    for (const side of [-1, 1]) { let edge = '';
      for (let o = 6; o <= 24; o += 0.5) { const x = t.x[i] + t.rx[i] * o * side, z = t.z[i] + t.rz[i] * o * side;
        const h = (t as any).terrainHeight(x, z); if (h < 0 && !edge) edge = `y<0 at ${o} m`; }
      let wEdge = ''; for (let o = 6; o <= 40; o += 0.5) { const x = t.x[i] + t.rx[i] * o * side, z = t.z[i] + t.rz[i] * o * side; if (isWater(x, z)) { wEdge = `water from ${o} m`; break; } }
      row.push(`${side < 0 ? 'left' : 'right'}: ${wEdge || 'no water ≤40 m'}, terrain ${edge || 'stays ≥0 to 24 m'}`); }
    console.log(`${nm} s ${s} (road y ${t.y[i].toFixed(2)}, halfW ${t.halfW[i].toFixed(1)}): ${row.join(' | ')}`); }
}
