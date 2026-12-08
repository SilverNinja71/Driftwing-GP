// Where the sun can get through to the Sky Gate and the Sky Ledge: the horizon by bearing (230-320).
import { tracks } from '../scripts/place';
import { naturalHeight, CLOUD_Y } from '../scripts/everestTerrain';
const T = tracks.windhorse, D = Math.PI / 180;
const horizon = (x0: number, z0: number, y0: number, b: number) => {
  const dx = Math.sin(b * D), dz = -Math.cos(b * D);
  let best = -90;
  for (let d = 12; d <= 9000; d += d < 1000 ? 8 : 30) best = Math.max(best, Math.atan2(Math.max(naturalHeight(x0 + dx * d, z0 + dz * d), CLOUD_Y) - y0, d) / D);
  return best;
};
const lines: string[] = [];
for (const s of [3300, 3620, 3660, 3700, 3760, 3820, 3880, 3940, 4000, 4042, 4100, 4160, 4232, 4280]) {
  const i = Math.round(s / T.ds), x = T.x[i], z = T.z[i], y = T.y[i] + 1.2;
  const row = [];
  for (let b = 230; b <= 320; b += 10) row.push(`${b}:${horizon(x, z, y, b).toFixed(0).padStart(3)}`);
  lines.push(`s ${s} (${x.toFixed(0)}, ${y.toFixed(0)}, ${z.toFixed(0)}) ${row.join(' ')}`);
}
console.log(lines.join('\n'));
import { writeFileSync } from 'node:fs';
writeFileSync(new URL('./out-window.txt', import.meta.url), lines.join('\n') + '\n');
