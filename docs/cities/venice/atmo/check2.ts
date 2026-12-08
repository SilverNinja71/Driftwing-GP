// Spot checks for ATMOSPHERE.md: car headings (sprint Riva del Vin, circuit Zattere and glide), fireworks barges on water,
// and the canal mask test points. Run: cd /home/user/driftwing-gp && node_modules/.bin/tsx <this file>
import { Track } from '../sim/track';
import { ponteLungo, laguna } from '../sim/vroutes';
import { isWater, inCanal } from '../sim/veniceRegion';
const deg = (r: number) => (r * 180) / Math.PI;
const compassOf = (x: number, z: number) => (deg(Math.atan2(x, -z)) + 360) % 360;
const S = new Track(ponteLungo()), L = new Track(laguna());
const head = (T: Track, s: number) => { const i = Math.round(s / T.ds), j = Math.min(T.n - 1, i + 3), k = Math.max(0, i - 3); return compassOf(T.x[j] - T.x[k], T.z[j] - T.z[k]); };
for (const s of [200, 500, 800, 1054, 1300, 1450, 1600, 1700, 1800, 1930]) {
  const i = Math.round(s / S.ds);
  console.log(`sprint s ${s}: (${S.x[i].toFixed(0)}, ${S.z[i].toFixed(0)}) heading ${head(S, s).toFixed(1)}`);
}
for (const s of [0, 100, 240, 450, 700, 1100, 1270, 1900, 1950, 2026, 2500]) {
  const i = Math.round(s / L.ds);
  console.log(`circuit s ${s}: (${L.x[i].toFixed(0)}, ${L.z[i].toFixed(0)}) heading ${head(L, s).toFixed(1)}`);
}
const barges: [number, number][] = [[300, 330], [420, 340], [520, 300]];
for (const [bx, bz] of barges) {
  const out: string[] = [`barge (${bx}, ${bz}) water ${isWater(bx, bz)}`];
  for (const [name, T, s] of [['grid', L, 48], ['Zattere', L, 1950], ['glide', L, 2026], ['Riva', L, 240]] as [string, Track, number][]) {
    const i = Math.round(s / T.ds), dx = bx - T.x[i], dz = bz - T.z[i], d = Math.hypot(dx, dz), b = compassOf(dx, dz), rel = ((b - head(T, s) + 540) % 360) - 180;
    out.push(`${name}: ${b.toFixed(0)} deg, rel ${rel.toFixed(0)}, ${d.toFixed(0)} m, up ${deg(Math.atan2(110, d)).toFixed(1)}-${deg(Math.atan2(180, d)).toFixed(1)}`);
  }
  console.log(out.join(' | '));
}
console.log(`mask points: (-328, 40) canal ${inCanal(-328, 40)} water ${isWater(-328, 40)}; (0, 250) canal ${inCanal(0, 250)} water ${isWater(0, 250)}`);
