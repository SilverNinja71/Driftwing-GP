import { Track } from './src/world/track';
import { L, S } from './defs';
const t = new Track(process.argv[2] === 'laguna' ? L : S); const a = +process.argv[3], b = +process.argv[4];
let head0 = 0;
for (let s = a; s <= b; s += 10) { const i = Math.round(s / t.ds); const hd = Math.atan2(t.tx[i], -t.tz[i]);
  if (s === a) head0 = hd;
  console.log(`s ${s} (${t.x[i].toFixed(0)}, ${t.z[i].toFixed(0)}) y ${t.y[i].toFixed(2)} curvR ${(1 / Math.max(1e-6, Math.abs(t.curv[i]))).toFixed(0)}${t.curv[i] > 0 ? 'R' : 'L'} turned ${((hd - head0) * 180 / Math.PI).toFixed(1)}° speed ${(t.speed[i] * 3.6).toFixed(0)} bridge ${t.bridge[i]} halfW ${t.halfW[i].toFixed(1)}`); }
