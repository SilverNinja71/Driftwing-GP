// The golden sprint's sun (sweep 17 -> 20 h over the race, tod.ts's sun path): which sunYaw puts a
// rainbow in the falls' spray during the Leap, front-lights the falls from the grid, and how much of
// the race drives into a low sun. Run: npx tsx sun.ts [yaw]
(globalThis as any).__CITY = 'amazon';
import { Track } from '../sim/src/world/track';
import { sprint } from '../sim/routesAmazon';
import { sunDir } from './view';

const t = new Track(sprint());
const START = 36, END = 3840, FROM = 17, TO = 20;
const hourAt = (s: number) => FROM + (TO - FROM) * Math.min(1, Math.max(0, (s - START) / (END - START)));
const deg = (r: number) => (r * 180) / Math.PI;
const idx = (s: number) => Math.min(t.n - 1, Math.max(0, Math.round(s / t.ds)));
// the Leap: lip 1962 m at (56, -425), landing 2234 m at (254, -425), apex 7.8 m over the chord
const lipY = t.y[idx(1962)], landY = t.y[idx(2234)];
const spray: number[][] = [];
for (let a = 0; a < 12; a++) for (const y of [4, 9, 14, 19, 24]) for (const r of [4, 10, 16]) spray.push([150 + Math.cos(a / 12 * 2 * Math.PI) * r * 1.6, y, -458 + Math.sin(a / 12 * 2 * Math.PI) * r * 0.7]);
function bowDuringLeap(yaw: number) {
  let frames = 0, seen = 0, best = 180;
  for (let k = 0; k <= 40; k++) {
    const f = k / 40, s = 1962 + f * (2234 - 1962);
    const x = 56 + f * 198, z = -425, y = lipY + (landY - lipY) * f + 4 * 7.8 * f * (1 - f) + 0.6;
    const cam = [x - 7, y + 2.6, z];
    const sun = sunDir(hourAt(s), yaw);
    frames++;
    if (sun[1] <= 0.01) continue;
    const anti = [-sun[0], -sun[1], -sun[2]];
    let hit = false;
    for (const p of spray) {
      const d = [p[0] - cam[0], p[1] - cam[1], p[2] - cam[2]], l = Math.hypot(d[0], d[1], d[2]);
      const u = d.map((v) => v / l);
      // in frame: camera looks east, pitched 4 deg down; 60 deg vertical fov, 16:9
      const fwd = [Math.cos(0.07), -Math.sin(0.07), 0];
      const along = u[0] * fwd[0] + u[1] * fwd[1];
      if (along <= 0) continue;
      const horiz = Math.abs(Math.atan2(u[2], u[0])), vert = Math.abs(Math.atan2(u[1] + Math.sin(0.07), Math.hypot(u[0], u[2])));
      if (horiz > 0.78 || vert > 0.52) continue;
      const ang = deg(Math.acos(Math.max(-1, Math.min(1, u[0] * anti[0] + u[1] * anti[1] + u[2] * anti[2]))));
      best = Math.min(best, Math.abs(ang - 41.5));
      if (ang > 40.5 && ang < 42.5) hit = true;
    }
    if (hit) seen++;
  }
  return { share: seen / frames, nearest: best };
}
function race(yaw: number) {
  let glare = 0, n = 0;
  const lines: string[] = [];
  for (let s = START; s <= END; s += 20) {
    const i = idx(s), sun = sunDir(hourAt(s), yaw);
    const e = deg(Math.asin(sun[1]));
    const sunAz = Math.atan2(sun[2], sun[0]), carAz = Math.atan2(t.tz[i], t.tx[i]);
    let rel = deg(sunAz - carAz); rel = ((rel + 540) % 360) - 180;
    n++;
    if (e > -1 && e < 16 && Math.abs(rel) < 25) glare++;
    if ((s - START) % 300 < 20) lines.push(`  ${String(s).padStart(4)} m ${hourAt(s).toFixed(2)} h: sun ${e.toFixed(1)} deg up, ${rel > 0 ? 'right' : 'left'} ${Math.abs(rel).toFixed(0)} deg of the nose`);
  }
  return { glare: glare / n, lines };
}
const fixed = process.argv[2] !== undefined ? Number(process.argv[2]) : null;
if (fixed === null) {
  const rows: [number, number, number, number, number][] = [];
  for (let yaw = -Math.PI; yaw < Math.PI; yaw += 0.05) {
    const b = bowDuringLeap(yaw), r = race(yaw), g = sunDir(17, yaw);
    rows.push([yaw, b.share, b.nearest, g[2], r.glare]);
  }
  rows.sort((a, b) => b[1] - a[1] || a[4] - b[4]);
  console.log('yaw    bow share of the Leap  nearest to 41.5 deg  falls lit from grid (sun z)  glare share');
  for (const r of rows.slice(0, 14)) console.log(`${r[0].toFixed(2).padStart(5)}  ${r[1].toFixed(2).padStart(6)}  ${r[2].toFixed(1).padStart(6)}  ${r[3].toFixed(2).padStart(6)}  ${r[4].toFixed(2)}`);
} else {
  const b = bowDuringLeap(fixed), r = race(fixed);
  console.log(`yaw ${fixed}: bow in ${(b.share * 100).toFixed(0)} % of the Leap; glare ${(r.glare * 100).toFixed(0)} % of the race; lip ${lipY.toFixed(1)} m, landing ${landY.toFixed(1)} m`);
  for (const l of r.lines) console.log(l);
  const g = sunDir(17, fixed); console.log(`  grid at 17 h: sun (${g.map((v) => v.toFixed(2)).join(', ')}): falls face south, lit ${g[2] > 0 ? 'from the front' : 'from behind'}`);
}
