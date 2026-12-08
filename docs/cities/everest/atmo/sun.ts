// Sun and moon for each Everest event (tod.ts formula), and "valley shade": where along each race the
// car sits below the line where the terrain toward the sun lets the sun through (the engine's shadow
// map only covers 45-90 m round the car, so it cannot shade a valley floor from a 36-degree wall).
import { tracks } from '../scripts/place';
import { naturalHeight, SUMMIT } from '../scripts/everestTerrain';
const D = Math.PI / 180;
function sun(hour: number, yaw: number) {
  const dayT = (hour - 6.2) / 12.9, el = Math.sin(dayT * Math.PI) * 0.95, az = dayT * Math.PI + yaw;
  return { el, az, x: Math.cos(az) * Math.cos(el), y: Math.sin(el), z: Math.sin(az) * Math.cos(el) };
}
function moon(hour: number, yaw: number) {
  const mt = Math.min(1, Math.max(0, (hour + 12 - 6.2) / 12.9));
  const el = Math.max(0.35, Math.sin(mt * Math.PI) * 0.9), az = mt * Math.PI + yaw + 0.4;
  return { el, az, x: Math.cos(az) * Math.cos(el), y: Math.sin(el), z: Math.sin(az) * Math.cos(el) };
}
const bearing = (x: number, z: number) => (((Math.atan2(x, -z) / D) % 360) + 360) % 360;
/** the height above which a point at (x, z) sees the sun: the shade line */
export function shadeLine(x: number, z: number, s: { el: number; x: number; z: number }) {
  if (s.el <= 0) return Infinity;
  const hl = Math.hypot(s.x, s.z), dx = s.x / hl, dz = s.z / hl, t = Math.tan(s.el);
  let line = -Infinity;
  for (let d = 15; d < 9000; d += Math.max(15, d * 0.02)) line = Math.max(line, naturalHeight(x + dx * d, z + dz * d) - d * t);
  return line;
}
interface Ev { name: string; route: 'windhorse' | 'basecamp'; laps: number; from: number; to: number; yaw: number }
const EVS: Ev[] = [
  { name: 'Base Camp Dawn', route: 'basecamp', laps: 3, from: 5.9, to: 7.1, yaw: -0.35 },
  { name: 'Windhorse Ascent', route: 'windhorse', laps: 1, from: 17.3, to: 18.6, yaw: 0 },
  { name: 'The Blue Cathedral', route: 'windhorse', laps: 1, from: 12.0, to: 12.6, yaw: 0 },
  { name: 'Yak Bends Drift', route: 'basecamp', laps: 2, from: 14.8, to: 15.6, yaw: 0 },
  { name: 'Last Light on the Roof', route: 'windhorse', laps: 1, from: 18.4, to: 19.1, yaw: 0 },
  { name: 'Starlight Ascent', route: 'windhorse', laps: 1, from: 21.2, to: 22.0, yaw: 0 },
  { name: 'Windhorse Ascent (proposed yaw +0.31)', route: 'windhorse', laps: 1, from: 17.3, to: 18.6, yaw: 0.31 },
  { name: 'Starlight Ascent (proposed yaw -1.53)', route: 'windhorse', laps: 1, from: 21.2, to: 22.0, yaw: -1.53 },
];
const out: string[] = [];
const log = (s: string) => { out.push(s); console.log(s); };
for (const e of EVS) {
  const T = tracks[e.route];
  const sprint = e.route === 'windhorse';
  const s0 = sprint ? 36 : 0, s1 = sprint ? 4280 : T.length * e.laps;
  log(`\n${e.name} (${e.route}, ${e.from} -> ${e.to} h, sunYaw ${e.yaw})`);
  let shaded = 0, n = 0, glowN = 0;
  for (let k = 0; k <= 40; k++) {
    const p = k / 40, hour = e.from + (e.to - e.from) * p;
    let s = s0 + (s1 - s0) * p;
    if (!sprint) s = ((s % T.length) + T.length) % T.length;
    const i = Math.min(T.n - 1, Math.round(s / T.ds));
    const x = T.x[i], z = T.z[i], y = T.y[i] + 1.2;
    const S = sun(hour, e.yaw), M = moon(hour, e.yaw);
    const line = shadeLine(x, z, S);
    const inShade = S.el <= 0 || y < line;
    n++; if (inShade) shaded++;
    const elDeg = S.el / D;
    if (elDeg > -3 && elDeg < 6) glowN++;
    // the summit's lit faces: the sun on the SW (225), SE (135) and N (0) faces
    const faces = [['SW', 225], ['SE', 135], ['N', 0]].map(([f, b]) => {
      const nb = (b as number) * D, nx = Math.sin(nb) * 0.8, nz = -Math.cos(nb) * 0.8, ny = 0.6;
      return `${f}${Math.max(0, nx * S.x + ny * S.y + nz * S.z).toFixed(2)}`;
    }).join(' ');
    if (k % 4 === 0) log(`  p ${p.toFixed(2)} h ${hour.toFixed(2)} s ${s.toFixed(0).padStart(4)} car (${x.toFixed(0)}, ${y.toFixed(0)}, ${z.toFixed(0)}) sun el ${elDeg.toFixed(1).padStart(5)} brg ${bearing(S.x, S.z).toFixed(0).padStart(3)}  line ${Number.isFinite(line) ? line.toFixed(0).padStart(5) : '  sun'} ${inShade ? 'SHADE' : 'sun  '}  summit faces ${faces}${S.el < 0 ? `  moon el ${(M.el / D).toFixed(1)} brg ${bearing(M.x, M.z).toFixed(0)}` : ''}`);
  }
  log(`  -> car in valley shade for ${Math.round((shaded / n) * 100)} % of the race; sun within -3..+6 deg (alpenglow) for ${Math.round((glowN / n) * 100)} %`);
  // summit visible above its foreground from the start?
  const sl = shadeLine(SUMMIT.x, SUMMIT.z, sun(e.from, e.yaw));
  log(`  summit at the start: ${sl < SUMMIT.y ? 'sunlit' : 'in shade or night'}; at the end: ${shadeLine(SUMMIT.x, SUMMIT.z, sun(e.to, e.yaw)) < SUMMIT.y ? 'sunlit' : 'in shade or night'}`);
}
// key moments
const key: [string, number, number, number, number][] = [
  ['Sky Gate lip, Windhorse Ascent 85 %', 168.2, 292.4, -2873.0, 18.4],
  ['Sky Gate lip, Windhorse Ascent 85 %, yaw +0.31', 168.2, 292.4, -2873.0, 18.4],
  ['Sky Ledge s 3820, 18.47 h, yaw +0.31', 288, 291, -2957, 18.47],
  ['Roof Col finish 18.6, yaw +0.31', 127.6, 301, -3282.4, 18.6],
  ['Roof Col finish, Last Light end', 127.6, 300, -3282.4, 19.0],
  ['Base camp line, sunrise 6.2 (yaw -0.35)', 197.5, 125.5, -960, 6.2],
  ['Base camp line, 7.1 (yaw -0.35)', 197.5, 125.5, -960, 7.1],
  ['Grid, Windhorse start 17.3', 0, 102, 24, 17.3],
];
log('\nKey moments');
for (const [name, x, y, z, h] of key) {
  const yaw = name.includes('-0.35') ? -0.35 : name.includes('+0.31') ? 0.31 : 0, S = sun(h, yaw), line = shadeLine(x, z, S);
  log(`  ${name}: sun el ${(S.el / D).toFixed(1)} brg ${bearing(S.x, S.z).toFixed(0)}, shade line ${line.toFixed(0)} m, car ${y < line ? 'in shade' : 'in sun'}`);
}
// moon bearings for candidate yaws
log('\nMoon at 21.2-22.0 h (fixed): elevation 20.1 deg');
for (const yaw of [0, 1.17, -1.53, -1.2]) { const M = moon(21.5, yaw); log(`  yaw ${yaw}: bearing ${bearing(M.x, M.z).toFixed(0)}`); }
import { writeFileSync } from 'node:fs';
writeFileSync(new URL('./out-sun.txt', import.meta.url), out.join('\n') + '\n');
