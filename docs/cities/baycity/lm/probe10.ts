import { fog } from './tracks.ts';
import { bayBiome, bayHeight } from '../scripts/bayRegion.ts';
import { lots } from './city.ts';
const L = lots();
for (let s = 2560; s <= 3080; s += 40) {
  const i = Math.round(s / fog.ds), x = fog.x[i], z = fog.z[i];
  const nx = -fog.tz[i], nz = fog.tx[i];
  const near = L.filter((l) => Math.hypot(l.x - x, l.z - z) < 45).length;
  console.log(s, x.toFixed(0), z.toFixed(0), fog.y[i].toFixed(1), 'hw', fog.halfW[i].toFixed(2), 'L', bayBiome(x + nx * 20, z + nz * 20), 'R', bayBiome(x - nx * 20, z - nz * 20), 'lots<45m', near);
}
