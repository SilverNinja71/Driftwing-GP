// Everest landmarks scratch: sightlines to the hero summit with the proposed massif (same method as
// ../scripts/checks.ts: the foreground horizon over ground more than 2.3 km from the apex).
import { naturalHeight, CLOUD_Y } from './terrain';
import { SUMMIT, LANTERN, summitH } from './hero';
const R = Math.PI / 180;
const views: [string, number, number, number][] = [
  ['grid (front row)', 0, 36, 100.4 + 1.2], ['base camp', 200, -1100, 126 + 1.2], ['Moraine Kicker', 197.5, -1153, 131 + 1.2],
  ['cave mouth', 172.7, -2878, 291.7 + 1.5], ['Sky Gate apex', 155.9, -2971, 300.2], ['Roof Col', 127.6, -3282.4, 300 + 1.5],
];
for (const [name, x, z, y] of views) {
  const dx = SUMMIT.x - x, dz = SUMMIT.z - z, dist = Math.hypot(dx, dz);
  const elev = Math.atan2(SUMMIT.y - y, dist) / R;
  let hz = -90;
  for (let k = 1; k < 600; k++) {
    const u = k / 600; if (dist * (1 - u) < 2300) break;
    const gy = Math.max(naturalHeight(x + dx * u, z + dz * u), CLOUD_Y);
    hz = Math.max(hz, Math.atan2(gy - y, dist * u) / R);
  }
  const above = (Math.tan(elev * R) - Math.tan(hz * R)) * dist;
  // apparent size of the summit pyramid: width at 300 m below the top, seen from here (deg)
  let wl = 0, wr = 0;
  const brg = Math.atan2(dx, -dz);
  for (let off = 0; off < 1500; off += 5) {
    for (const s of [-1, 1]) {
      const px = SUMMIT.x + Math.cos(brg) * off * s, pz = SUMMIT.z + Math.sin(brg) * off * s; // across the line of sight
      let top = -1e9; for (let d = -800; d <= 800; d += 20) top = Math.max(top, summitH(px + Math.sin(brg) * d, pz - Math.cos(brg) * d));
      if (top > SUMMIT.y - 300) { if (s < 0) wl = off; else wr = off; }
    }
  }
  console.log(`${name.padEnd(17)} ${(dist / 1000).toFixed(2)} km, top ${elev.toFixed(1)} deg up, foreground ${hz.toFixed(1)} deg: ${above > 0 ? `top ${Math.min(SUMMIT.y - CLOUD_Y, above).toFixed(0)} m in view` : 'hidden'}; the top 300 m of the pyramid is ${((Math.atan2(wl + wr, dist)) / R).toFixed(1)} deg wide and ${(Math.atan2(300, dist) / R).toFixed(1)} deg tall`);
}
const D = Math.hypot(LANTERN.x, LANTERN.z - 30);
console.log(`Lantern from the grid: ${(D / 1000).toFixed(2)} km, top ${(Math.atan2(LANTERN.y - 102.5, D) / R).toFixed(1)} deg up`);
