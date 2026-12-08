// Recipe D (dawn mist, Ponte Lungo, 6.3 -> 7.1 h, yaw +0.30): the sun against the Campanile d'Oro from the causeway,
// and recipe A's end moved to 19.0 h (the engine swaps the sun light for the moon below 0.02 of elevation).
// Run: cd /home/user/driftwing-gp && node_modules/.bin/tsx <this file>
import { Track } from '../sim/track';
import { ponteLungo, laguna } from '../sim/vroutes';
const deg = (r: number) => (r * 180) / Math.PI;
const compassOf = (x: number, z: number) => (deg(Math.atan2(x, -z)) + 360) % 360;
const sun = (h: number, yaw: number) => { const t = (h - 6.2) / 12.9, e = Math.sin(t * Math.PI) * 0.95, az = t * Math.PI + yaw; return { e: deg(e), y: Math.sin(e), c: compassOf(Math.cos(az), Math.sin(az)) }; };
const S = new Track(ponteLungo()), L = new Track(laguna());
const race = 3408, s0 = 36;
for (const s of [36, 200, 300, 400, 500, 600, 700, 800, 900, 1054, 1600, 2952, 3444]) {
  const i = Math.round(s / S.ds), p = (s - s0) / race, h = 6.3 + 0.8 * p, sn = sun(h, 0.3);
  const cx = -2 - S.x[i], cz = -28 - S.z[i], d = Math.hypot(cx, cz);
  console.log(`D s ${s}: ${h.toFixed(2)} h, sun ${sn.e.toFixed(1)} deg at ${sn.c.toFixed(1)}; Campanile at ${compassOf(cx, cz).toFixed(1)}, ${d.toFixed(0)} m, spire ${deg(Math.atan2(98 - 5.8, d)).toFixed(2)} deg, belfry ${deg(Math.atan2(60 - 5.8, d)).toFixed(2)} deg`);
}
for (const [lap, s] of [[1, 0], [3, 0], [3, 2026], [3, 2647]] as [number, number][]) {
  const p = ((lap - 1) * L.length + s) / (3 * L.length), h = 18.55 + 0.45 * p, sn = sun(h, -0.35);
  console.log(`A lap ${lap} s ${s}: ${h.toFixed(3)} h, sun ${sn.e.toFixed(2)} deg (dir.y ${sn.y.toFixed(4)}) at ${sn.c.toFixed(0)}`);
}
