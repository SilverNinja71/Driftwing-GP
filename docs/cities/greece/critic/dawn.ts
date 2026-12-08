// Critic's check of the clear dawn (AEGEAN_SUNRISE) for Skala at Dawn: hour, sun height and bearing, and the
// sun's angle off the road's heading at key stations, for the chosen sweep 5.9 -> 7.1, sunYaw 0.25 (and 6.05 -> 7.25 and the old 5.55 -> 6.75).
import { TRACKS } from './verify';
import { sunDirection } from '/home/user/driftwing-gp/src/render/tod';
const t = TRACKS['greece-helios'];
const start = t.startIndex * t.ds, total = (t.finishIndex - t.startIndex) * t.ds;
const deg = (r: number) => (r * 180) / Math.PI;
const wrap = (a: number) => ((a + 540) % 360) - 180;
for (const [from, to, yaw] of [[5.9, 7.1, 0.25], [6.05, 7.25, 0.25], [5.55, 6.75, 0.25]]) {
  console.log(`\nsweep ${from} -> ${to}, sunYaw ${yaw}`);
  for (const [name, s] of [['grid', 36], ['Quay Steps lip', 470], ['Skala foot', 900], ['Skala leg A', 1000], ['hairpin 1', 1154], ['Skala leg B', 1300], ['hairpin 2', 1438], ['Skala leg C', 1560], ['Mill Ridge', 1800], ['Asprochori', 2222], ['Icarus lip', 2664], ['finish', 3250]] as [string, number][]) {
    const p = Math.min(1, Math.max(0, (s - start) / total));
    const hour = from + (to - from) * p;
    const d = sunDirection(hour, yaw);
    const elev = deg(Math.asin(d.y)), bearing = deg(Math.atan2(d.x, d.z));
    const i = Math.round(s / t.ds), j = i + 4;
    const heading = deg(Math.atan2(t.x[j] - t.x[i], t.z[j] - t.z[i]));
    console.log(`  ${name.padEnd(15)} s ${String(s).padStart(4)} hour ${hour.toFixed(2)} sun ${elev.toFixed(1)} deg up, bearing ${bearing.toFixed(1)}; road heading ${heading.toFixed(1)}; sun ${wrap(bearing - heading).toFixed(0)} deg off the nose (+ = left, - = right; 0 = straight ahead)`);
  }
}
