// Sun-window distance check and the temple-steps finish camera. usage: tsx cams2.ts
import { GREECE_ROUTES } from '../tools/greece-routes';
import { Track } from '../tools/track-gr';
import { naturalHeight } from '../tools/greece-region';
import { sun } from './sunf';
import { convert } from './check-gp-lib';
const D = 180 / Math.PI;
const t = new Track(convert(GREECE_ROUTES['greece-helios']()) as never);
const C = [-1960, 66, -258], axis = -79.9 / D, ax = [Math.sin(axis), Math.cos(axis)];
const stylo = 66 + 1.26, lintel = stylo + 9.15;
const westBay = [C[0] + ax[0] * 22.35, stylo + 4.6, C[2] + ax[1] * 22.35];
const ground = (x: number, z: number) => Math.max(0, naturalHeight(x, z));
for (const hour of [19.03, 19.055, 19.08]) {
  const s = sun(hour, -0.156), b = s.bearing / D, e = s.elev / D;
  for (const d of [45, 50, 55, 60, 80, 107]) {
    const cam = [westBay[0] - d * Math.sin(b), westBay[1] - d * Math.tan(e), westBay[2] - d * Math.cos(b)];
    const along = (cam[0] - C[0]) * ax[0] + (cam[2] - C[2]) * ax[1];
    const lo = Math.atan2(stylo - cam[1], d) * D, hi = Math.atan2(lintel - cam[1], d) * D, half = Math.atan2(1.2, d) * D;
    console.log(`hour ${hour} sun ${s.bearing.toFixed(1)}/${s.elev.toFixed(2)} d ${d}: cam (${cam.map((v) => v.toFixed(1)).join(', ')}), ${(cam[1] - ground(cam[0], cam[2])).toFixed(1)} m above ground, ${(-along).toFixed(1)} m ${along < 0 ? 'west' : 'east'} of the centre on the axis; west bay spans ${lo.toFixed(1)}..${hi.toFixed(1)} deg up, +-${half.toFixed(2)} deg across`);
  }
}
const finish = [t.x[t.finishIndex], t.y[t.finishIndex], t.z[t.finishIndex]];
console.log(`finish (${finish.map((v) => v.toFixed(1)).join(', ')})`);
for (const cam of [[-1952, 0, -283], [-1935, 0, -290], [-1975, 0, -285]]) {
  cam[1] = ground(cam[0], cam[2]) + 1.6;
  const look = [finish[0] + 45, finish[1] + 1, finish[2]];
  const b = Math.atan2(look[0] - cam[0], look[2] - cam[2]) * D;
  const rel = (p: number[]) => { const bb = Math.atan2(p[0] - cam[0], p[2] - cam[2]) * D; return (-(((bb - b + 540) % 360) - 180)).toFixed(0); };
  console.log(`temple-steps cam (${cam.map((v) => v.toFixed(1)).join(', ')}) looking ${b.toFixed(0)}: finish line ${rel(finish)} right, lip ${rel([-1541, 96, -333])} right, Asprochori ${rel([-1150, 112, -300])} right, sun ${(((sun(19.07, -0.156).bearing - b + 540) % 360) - 180).toFixed(0)} from the axis; road ${Math.hypot(finish[0] - cam[0], finish[2] - cam[2]).toFixed(0)} m to the line`);
}
