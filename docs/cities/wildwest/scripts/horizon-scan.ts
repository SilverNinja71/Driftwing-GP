// The skyline's elevation (deg) by bearing from points on the Goldspur Loop: the terrain to 4.2 km,
// then the horizon ring (HORIZON_RIDGE). Used to pick the sun's yaw for the circuit's sunset event.
import { naturalHeight } from './wwTerrain';
const RING: [number, number, number][] = [[-5570, 5179, 185], [-6239, 4647, 222], [-6917, 3945, 295], [-7491, 3155, 356], [-7950, 2293, 307], [-8249, 1492, 381], [-8449, 661, 417], [-8538, -66, 393], [-8555, -616, 344], [-8552, -750, 197], [-8550, -823, 104], [-8525, -1201, 104], [-8517, -1286, 209], [-8503, -1408, 344], [-8426, -1890, 430], [-8249, -2601, 368], [-7950, -3402, 405], [-7491, -4264, 319], [-6917, -5054, 271], [-6239, -5757, 222], [-5570, -6289, 185]];
const deg = (r: number) => (r * 180) / Math.PI;
function ringElev(ex: number, ey: number, ez: number, b: number) {
  // intersect the bearing's ray with the ring's polyline (west part only)
  const dx = Math.sin((b * Math.PI) / 180), dz = -Math.cos((b * Math.PI) / 180);
  for (let i = 1; i < RING.length; i++) {
    const [ax, az, ay] = RING[i - 1], [bx, bz, by] = RING[i];
    const sx = bx - ax, sz = bz - az, den = dx * sz - dz * sx;
    if (Math.abs(den) < 1e-9) continue;
    const t = ((ax - ex) * sz - (az - ez) * sx) / den, u = ((ax - ex) * dz - (az - ez) * dx) / den;
    if (t > 0 && u >= 0 && u <= 1) return deg(Math.atan2(ay + (by - ay) * u - ey, t));
  }
  return NaN;
}
for (const [name, ex, ez, ey] of [['Main Street (0, 0)', 0, 0, 121.2], ['Chute Straight (-346, 30)', -346, 30, 119.6], ['Boot Hill Bends (-20, 250)', -20, 250, 121.2]] as [string, number, number, number][]) {
  const row: string[] = [];
  for (let b = 245; b <= 290; b += 5) {
    const dx = Math.sin((b * Math.PI) / 180), dz = -Math.cos((b * Math.PI) / 180);
    let best = -90;
    for (let d = 30; d <= 4200; d += 10) best = Math.max(best, deg(Math.atan2(naturalHeight(ex + dx * d, ez + dz * d) - ey, d)));
    row.push(`${b}: ${Math.max(best, ringElev(ex, ey, ez, b) || -90).toFixed(1)}`);
  }
  console.log(`${name}: skyline elevation by bearing (deg): ${row.join(', ')}`);
}
// the sun: elev = 0.95 sin(dayT pi) rad, compass = dayT*180 + yaw(deg) + 90, dayT = (h - 6.2) / 12.9
for (const yaw of [0.0816, 0, -0.05, -0.1]) {
  const row: string[] = [];
  for (const h of [18.6, 18.7, 18.8, 18.9, 19.0, 19.1, 19.15]) {
    const dT = (h - 6.2) / 12.9;
    row.push(`${h}h ${deg(0.95 * Math.sin(dT * Math.PI)).toFixed(1)}deg@${((dT * 180 + deg(yaw) + 90 + 360) % 360).toFixed(1)}`);
  }
  console.log(`sunYaw ${yaw}: ${row.join(', ')}`);
}
