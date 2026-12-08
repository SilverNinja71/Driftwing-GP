// Scratch: where each route's road lies inside the marine-layer mask (section 5.3) and how far above the bank's
// top it stays; plus the squall's sun and rainbow (7.3). Run: ./node_modules/.bin/tsx fogcheck.ts
import { Track as TrackBay, TrackKnobs } from '../scripts/trackBay.ts';
import { lanternCircuit, foglineSprint } from '../scripts/bayRoutes.ts';
import { bayHeight } from '../scripts/bayRegion.ts';
TrackKnobs.on = true;
const tracks: any[] = [new TrackBay(foglineSprint()), new TrackBay(lanternCircuit())];
TrackKnobs.on = false;
const ss = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
// the mask of 5.3: strait band z -1800..-760 (60 m soft edges), x west of the bank's east edge (200 m soft)
const mask = (x: number, z: number, cov: number) => {
  const edge = -1900 + 800 * cov;
  return (1 - ss(edge - 200, edge + 200, x)) * ss(-1860, -1800, z) * (1 - ss(-820, -760, z));
};
for (const [ti, name] of [[0, 'fogline'], [1, 'lantern']] as [number, string][]) {
  const t = tracks[ti];
  let lowest = 1e9, at = 0, inside = 0, worst = 1e9, worstAt = 0;
  for (let i = 0; i < t.n; i++) {
    const m = mask(t.x[i], t.z[i], 1);
    if (m > 0.01) { inside++; const above = t.y[i] - 42; if (above < worst) { worst = above; worstAt = i * t.ds; } }
    if (t.y[i] < lowest) { lowest = t.y[i]; at = i * t.ds; }
  }
  console.log(`${name}: points inside the full-cover mask ${inside}; least height above the bank top (42 m) there ${worst.toFixed(1)} m at s ${worstAt.toFixed(0)}; lowest road ${lowest.toFixed(1)} m at s ${at.toFixed(0)}`);
}
// ground under the mask above the bank top: where the bank would cut into land (it is clipped by the ground anyway)
let cut = 0, tot = 0;
for (let x = -3000; x < -1000; x += 20) for (let z = -1900; z < -700; z += 20) { if (mask(x, z, 1) < 0.5) continue; tot++; if (bayHeight(x, z) > 0) cut++; }
console.log(`full-cover mask: ${tot} samples, ${cut} on land (${(100 * cut / tot).toFixed(0)} %)`);
const deg = (r: number) => (r * 180) / Math.PI;
const sun = (h: number, yaw = 0) => { const d = (h - 6.2) / 12.9, e = Math.sin(d * Math.PI) * 0.95, az = d * Math.PI + yaw; return { e: deg(e), b: (deg(Math.atan2(Math.cos(az), -Math.sin(az))) + 360) % 360 }; };
for (const h of [15.8, 16.0, 16.2, 16.4, 16.6]) { const s = sun(h); console.log(`squall ${h}: sun ${s.e.toFixed(1)} deg at ${s.b.toFixed(0)}; rainbow top ${(42 - s.e).toFixed(1)} deg up at ${((s.b + 180) % 360).toFixed(0)}`); }
