// Scratch (GAMEPLAY.md): ground height and biome under proposed photo and replay camera spots, the nearest road s on
// each route, and the bearing from the spot to a target (the summit, a kicker lip, a gate lip).
import { Track } from '../scripts/track';
import { EVEREST_ROUTES } from '../scripts/everestRoutes';
import { naturalHeight, biomeAt, SUMMIT } from '../scripts/everestTerrain';
const T: Record<string, any> = { windhorse: new Track(EVEREST_ROUTES.windhorse()), basecamp: new Track(EVEREST_ROUTES.basecamp()) };
const bearing = (x0: number, z0: number, x1: number, z1: number) => ((Math.atan2(x1 - x0, -(z1 - z0)) * 180) / Math.PI + 360) % 360;
const elev = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => (Math.atan2(y1 - y0, Math.hypot(x1 - x0, z1 - z0)) * 180) / Math.PI;
const spots: [string, number, number, number, number, number, number][] = [
  // name, x, y, z, target x, y, z
  ['Snout Kicker from the landing side', 40, 0, -1100, 71.6, 130.7, -1209.9],
  ['Snout crowd L18', 99.4, 0, -1216.1, 71.6, 130.7, -1209.9],
  ['Serac crowd R18', 212.5, 0, -1301.5, 190.3, 138.4, -1320.2],
  ['Tarn water camera', -75, 0, -880, -65.8, 122.7, -1031.8],
  ['Moraine from helipad', 295, 0, -1215, 197.5, 131.0, -1152.9],
  ['hairpin 1 chorten', 380, 0, -2095, 345.8, 185.9, -2073.2],
  ['far rim', 200, 0, -3013, 172.6, 291.7, -2878.2],
  ['balcony', 194, 0, -2902, 153.4, 299.2, -2971.2],
  ['Pilgrims Straight low', -9, 0, -330, 27, 105, -96],
  ['arete side', 150, 0, -3140, 131.9, 292.6, -3142.9],
  ['Roof Col behind finish', 120, 0, -3340, 127.7, 300.0, -3281.4],
  ['grid title cam', 0, 0, 0, 0, 100.4, 24],
  ['ladder bridge', -98, 0, -1829, 162.9, 167.9, -1821.6],
  ['Cathedral S', 160, 0, -2700, 170.7, 275.6, -2690.1],
];
for (const [n, x, y0, z, tx, ty, tz] of spots) {
  const g = naturalHeight(x, z);
  const b = biomeAt(x, z, g);
  let near = '';
  for (const id of ['windhorse', 'basecamp']) {
    const t = T[id];
    let best = 1e9, bi = 0;
    for (let i = 0; i < t.n; i++) { const p = t.pointAt(i); const d = Math.hypot(p.x - x, p.z - z); if (d < best) { best = d; bi = i; } }
    near += ` ${id} s ${(bi * t.ds).toFixed(0)} (${best.toFixed(0)} m, road y ${t.pointAt(bi).y.toFixed(1)})`;
  }
  const cy = Math.max(g, y0) + 1.6;
  console.log(`${n.padEnd(36)} (${x}, ${z}) ground ${g.toFixed(1)} ${b}; target bearing ${bearing(x, z, tx, tz).toFixed(0)}, el ${elev(x, cy, z, tx, ty, tz).toFixed(1)}; summit bearing ${bearing(x, z, SUMMIT.x, SUMMIT.z).toFixed(0)} el ${elev(x, cy, z, SUMMIT.x, SUMMIT.y, SUMMIT.z).toFixed(1)} |${near}`);
}
