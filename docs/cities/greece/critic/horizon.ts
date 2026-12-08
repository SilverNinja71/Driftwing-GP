// Critic's check: is the low dawn sun hidden by the island itself? From the chase camera's eye at key stations,
// march along the sun's bearing over the land (tools/greece-region.ts naturalHeight, 6 km, as the sea ring's crest
// table does) and compare the land's highest elevation angle with the sun's.
import { TRACKS } from './verify';
import { naturalHeight } from '../tools/greece-region';
import { sunDirection } from '/home/user/driftwing-gp/src/render/tod';
const t = TRACKS['greece-helios'];
const start = t.startIndex * t.ds, total = (t.finishIndex - t.startIndex) * t.ds;
const deg = (r: number) => (r * 180) / Math.PI;
const from = Number(process.env.FROM ?? 5.9), to = from + 1.2, yaw = Number(process.env.YAW ?? 0.25);
for (const [name, s] of [['Quay Steps lip', 470], ['beach', 650], ['old port', 760], ['Skala foot', 900], ['hairpin 1', 1154], ['hairpin 1 out', 1190], ['leg B 1220', 1220], ['leg B 1260', 1260], ['leg B 1300', 1300], ['leg B 1340', 1340], ['leg B 1380', 1380], ['hairpin 2', 1438], ['Mill Ridge', 1800], ['Icarus lip', 2664]] as [string, number][]) {
  const p = (s - start) / total, hour = from + (to - from) * p;
  const d = sunDirection(hour, yaw);
  const sunEl = deg(Math.asin(d.y));
  const i = Math.round(s / t.ds), j = i + 4;
  const hx = t.x[j] - t.x[i], hz = t.z[j] - t.z[i], hl = Math.hypot(hx, hz);
  // chase camera: 6.5 m behind, 2.6 m above the car
  const ex = t.x[i] - (hx / hl) * 6.5, ez = t.z[i] - (hz / hl) * 6.5, ey = t.y[i] + 2.6;
  const ux = d.x / Math.hypot(d.x, d.z), uz = d.z / Math.hypot(d.x, d.z);
  let best = -90, at = 0;
  for (let r = 20; r <= 6000; r += 10) {
    const h = Math.max(0, naturalHeight(ex + ux * r, ez + uz * r));
    const el = deg(Math.atan2(h - ey, r));
    if (el > best) { best = el; at = r; }
  }
  console.log(`${name.padEnd(15)} s ${String(s).padStart(4)} hour ${hour.toFixed(2)} sun ${sunEl.toFixed(1)} deg; land along the sun's bearing peaks at ${best.toFixed(1)} deg (${at} m away) -> ${sunEl > best ? 'SUN VISIBLE' : 'sun behind land'}`);
}
