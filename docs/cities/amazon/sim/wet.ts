// How far from the plateau river's centre line the ground lies below its water (for the ribbon's half width).
import { naturalHeight, plateauWaterAt, PLATEAU_RIVER, PLATEAU_WATER } from './src/world/amazon';
const p = PLATEAU_RIVER.pts;
let worst = 0, dry = 0, n = 0;
for (let i = 1; i < p.length; i++) {
  const [ax, az] = p[i - 1], dx = p[i][0] - ax, dz = p[i][1] - az, L = Math.hypot(dx, dz);
  for (let t = 0; t <= L; t += 5) {
    const cx = ax + dx * t / L, cz = az + dz * t / L, nx = -dz / L, nz = dx / L;
    for (const side of [-1, 1]) for (let o = 0; o <= 40; o += 0.5) {
      const x = cx + nx * o * side, z = cz + nz * o * side, h = naturalHeight(x, z);
      n++;
      if (h < PLATEAU_WATER && h > 30) { worst = Math.max(worst, o); if (plateauWaterAt(x, z) === null) dry++; }
    }
  }
}
console.log(`ground below the plateau water reaches ${worst.toFixed(1)} m from the line; ${dry} of ${n} samples below the water have no water (gorge pit excluded by h > 30)`);
