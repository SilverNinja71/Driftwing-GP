// Lap profile: every N m, the position, road height, compass heading, signed radius and grade.
import { Track } from './romeTrack';
import { ROME_ROUTES } from './romeRoutes';
const t = new Track(ROME_ROUTES[process.argv[2] ?? 'rome-anello']());
const step = Number(process.argv[3] ?? 10);
const rows: string[] = [];
for (let i = 0; i < t.n; i += Math.round(step / t.ds)) {
  const cmp = (Math.atan2(t.tx[i], -t.tz[i]) * 180 / Math.PI + 360) % 360;
  const r = Math.abs(t.curv[i]) > 1e-5 ? (1 / t.curv[i]) : Infinity;
  rows.push(`${(i * t.ds).toFixed(0).padStart(5)} (${t.x[i].toFixed(0)}, ${t.z[i].toFixed(0)}) y ${t.y[i].toFixed(1)} hdg ${cmp.toFixed(0)} r ${Number.isFinite(r) ? r.toFixed(0) : 'inf'} g ${(t.grade[i] * 100).toFixed(1)}% v ${(t.speed[i] * 3.6).toFixed(0)}`);
}
console.log(rows.join('\n'));
