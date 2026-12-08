// Prints route points (x, y, z, compass heading, right vector) at given road s, and the nearest
// road s, side and distance for given world spots. Run: tsx where.ts
import { Track } from '../scripts/track';
import { sundownRun, goldspurLoop, PORTALS, BENDS, BOOT_HILL } from '../scripts/wwRoutes';
import { naturalHeight } from '../scripts/wwTerrain';
const sOf = (t: Track, p: [number, number]) => Math.round(t.nearestGlobal(p[0], p[1]) * t.ds);
const pre = new Track(sundownRun());
const mid = Math.round((pre.nearestGlobal(PORTALS[0][0], PORTALS[0][1]) + pre.nearestGlobal(PORTALS[1][0], PORTALS[1][1])) / 2);
const cover = (i: number) => naturalHeight(pre.x[i], pre.z[i]) - pre.y[i];
let a = mid, b = mid; while (a > 0 && cover(a - 1) >= 9) a--; while (b < pre.n - 1 && cover(b + 1) >= 9) b++;
const sprint = new Track(sundownRun({ from: Math.round(a * pre.ds), to: Math.round(b * pre.ds) }, { from: sOf(pre, BENDS[0]), to: sOf(pre, BENDS[1]) }));
const preC = new Track(goldspurLoop());
const circuit = new Track(goldspurLoop({ from: sOf(preC, BOOT_HILL[0]), to: sOf(preC, BOOT_HILL[1]) }));
const f1 = (v: number) => v.toFixed(1);
const R: Record<string, Track> = { sprint, circuit };
const pt = (name: string, s: number) => {
  const t = R[name], i = t.idx(Math.round(s / t.ds));
  const hd = ((Math.atan2(t.tx[i], -t.tz[i]) * 180) / Math.PI + 360) % 360; // compass bearing: +x east, -z north
  console.log(`${name} s ${s}: (${f1(t.x[i])}, ${f1(t.y[i])}, ${f1(t.z[i])}) compass ${f1(hd)} right (${t.rx[i].toFixed(2)}, ${t.rz[i].toFixed(2)}) halfW ${f1(t.halfW[i])} speed ${Math.round(t.speed[i] * 3.6)} km/h grade ${(t.grade[i] * 100).toFixed(1)}%`);
};
const near = (name: string, label: string, x: number, z: number) => {
  const t = R[name], i = t.nearestGlobal(x, z);
  const dx = x - t.x[i], dz = z - t.z[i];
  const side = dx * t.rx[i] + dz * t.rz[i];
  console.log(`${label} (${x}, ${z}) on ${name}: nearest s ${f1(t.sAt(i))}, ${side > 0 ? 'right' : 'left'} ${f1(Math.abs(side))} m, ground ${f1(t.terrainHeight(x, z, i))}, road y ${f1(t.y[i])}`);
};
const args = process.argv.slice(2);
for (const q of args) {
  const [kind, ...rest] = q.split(':');
  if (kind === 'pt') pt(rest[0], Number(rest[1]));
  else if (kind === 'near') near(rest[0], rest[1], Number(rest[2]), Number(rest[3]));
}
