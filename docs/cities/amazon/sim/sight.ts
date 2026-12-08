// Sightlines over the terrain plus a canopy proxy (canopyTop: forest top heights, open over
// water, beaches and the gorge; cleared within 14 m of either road): from the eye to each target,
// report clear/blocked and the first blocker.
(globalThis as any).__CITY = 'amazon';
import { Track } from './src/world/track';
import { sprint, circuit } from './routesAmazon';
import { naturalHeight, canopyTop } from './src/world/amazon';
const tracks = [new Track(sprint()), new Track(circuit())];
// the road corridors, and the glide corridors over each wing gate (no trees under a glide)
const segDist = (x: number, z: number, a: number[], b: number[]) => { const dx = b[0] - a[0], dz = b[2] - a[2]; const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a[0] - dx * t, z - a[2] - dz * t); };
const nearRoad = (x: number, z: number) => tracks.some((t) => { const i = t.nearestGlobal(x, z); if (i >= 0 && Math.hypot(t.x[i] - x, t.z[i] - z) < 14) return true; return t.gates.some((g) => segDist(x, z, g.start, g.target) < 14); });
export function los(e: [number, number, number], p: [number, number, number]) {
  const d = Math.hypot(p[0] - e[0], p[2] - e[2]);
  const n = Math.ceil(d / 4);
  for (let k = 2; k < n - 2; k++) {
    const f = k / n, x = e[0] + (p[0] - e[0]) * f, z = e[2] + (p[2] - e[2]) * f, y = e[1] + (p[1] - e[1]) * f;
    const g = naturalHeight(x, z);
    if (g > y) return `blocked by ground at ${(f * d).toFixed(0)} m (${x.toFixed(0)},${z.toFixed(0)}) ground ${g.toFixed(0)} > ray ${y.toFixed(0)}`;
    if (f * d > 30 && Math.hypot(p[0] - x, p[2] - z) > 40) { const c = canopyTop(x, z); if (c > y && !nearRoad(x, z)) return `blocked by canopy at ${(f * d).toFixed(0)} m (${x.toFixed(0)},${z.toFixed(0)}) canopy ${c.toFixed(0)} > ray ${y.toFixed(0)}`; }
  }
  return 'CLEAR';
}
const S = tracks[0];
const at = (t: Track, m: number, up = 2.2): [number, number, number] => { const i = Math.round(m / t.ds); return [t.x[i], t.y[i] + up, t.z[i]]; };
const T: Record<string, [number, number, number]> = {
  'falls top (150,-474,46)': [150, 46, -474], 'falls middle (150,-474,25)': [150, 25, -474], 'falls foot / spray (150,-468,8)': [150, 8, -468],
  'Mother Tree crown (78,-508,125)': [78, 125, -508], 'Mother Tree top (78,-508,146)': [78, 146, -508],
  'east tepui (520,-2900,380)': [520, 380, -2900], 'west tepui (-1450,-2650,260)': [-1450, 260, -2650],
  'the river at the finish (1150,420,0)': [1150, 0.5, 420],
};
const eyes: [string, [number, number, number], string[]][] = [
  ['sprint grid, pole (36 m)', at(S, 36), Object.keys(T).slice(0, 7)],
  ['sprint grid, last row (0 m)', at(S, 0), Object.keys(T).slice(0, 7)],
  ['start straight 150 m', at(S, 150), Object.keys(T).slice(0, 7)],
  ['circuit grid (line)', at(tracks[1], 0), Object.keys(T).slice(0, 7)],
  ['caiman crossing deck (800 m)', at(S, 800), ['Mother Tree crown (78,-508,125)', 'Mother Tree top (78,-508,146)']],
  ['canopy stair, ravine span (1390 m)', at(S, 1390), ['Mother Tree crown (78,-508,125)', 'Mother Tree top (78,-508,146)', 'east tepui (520,-2900,380)']],
  ['plateau approach (1880 m)', at(S, 1880), ['falls top (150,-474,46)', 'falls middle (150,-474,25)', 'Mother Tree top (78,-508,146)', 'east tepui (520,-2900,380)']],
  ['the lip (1955 m)', at(S, 1955), ['falls top (150,-474,46)', 'falls middle (150,-474,25)', 'falls foot / spray (150,-468,8)']],
  ['causeway top (2620 m)', at(S, 2620), ['the river at the finish (1150,420,0)']],
  ['causeway mid (2830 m)', at(S, 2830), ['the river at the finish (1150,420,0)']],
];
for (const [name, e, keys] of eyes) {
  console.log(`${name} at (${e[0].toFixed(0)}, ${e[2].toFixed(0)}), eye y ${e[1].toFixed(1)}:`);
  for (const k of keys) console.log(`   -> ${k.padEnd(38)} ${los(e, T[k])}`);
}
