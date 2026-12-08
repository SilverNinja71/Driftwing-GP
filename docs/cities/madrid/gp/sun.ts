import { madridHeight } from '../sim/madridTerrain';
const yaw = -0.6;
const elevAt = (h: number) => Math.sin(((h - 6.2) / 12.9) * Math.PI) * 0.95;
const dirAt = (h: number) => { const az = ((h - 6.2) / 12.9) * Math.PI + yaw; return [Math.cos(az), Math.sin(az)]; };
function skyline(x0: number, y0: number, z0: number, h: number) {
  const [dx, dz] = dirAt(h); let best = -1, at = 0;
  for (let d = 30; d <= 9000; d += 10) { const a = Math.atan2(madridHeight(x0 + dx * d, z0 + dz * d) - y0, d); if (a > best) { best = a; at = d; } }
  return [best, at];
}
for (const [nm, x, y, z] of [['finish', -1433, 8.2, 813], ['R3 lip', -1433, 8.2, 561], ['R2 lip (Cuesta)', -914, 45, -39], ['Cuesta foot s 3420', -1240, 18, 300]] as [string, number, number, number][]) {
  let touch = 0, gone = 0;
  for (let h = 18.0; h <= 19.15; h += 0.005) {
    const [sk] = skyline(x, y, z, h);
    const e = elevAt(h);
    if (!touch && e - 0.0047 <= sk) touch = h; // sun's lower limb (0.27 deg radius) touches
    if (!gone && e + 0.0047 <= sk) { gone = h; break; }
  }
  const [sk, at] = skyline(x, y, z, 19.0);
  console.log(`${nm.padEnd(20)} skyline toward the sun ${(sk * 57.3).toFixed(2)} deg at ${at} m; lower limb touches ${touch.toFixed(3)} h (sun ${(elevAt(touch) * 57.3).toFixed(2)} deg), gone ${gone.toFixed(3)} h`);
}
for (const h of [18.5, 18.6, 18.7, 18.8, 18.9, 19.0]) console.log(`h ${h}: sun ${(elevAt(h) * 57.3).toFixed(1)} deg, bearing vector (${dirAt(h).map((v) => v.toFixed(2)).join(', ')})`);
