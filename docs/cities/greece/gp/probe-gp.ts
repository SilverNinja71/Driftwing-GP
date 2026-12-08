// Road profile dump for gameplay notes: s, x, y, z, heading (deg), speed profile (km/h), halfW, grade.
// usage: tsx probe-gp.ts <routeId> <from> <to> [step]
import { GREECE_ROUTES } from '../tools/greece-routes';
import { Track } from '../tools/track-gr';
import { naturalHeight } from '../tools/greece-region';
import { convert } from './check-gp-lib';
const [id, a, b, st] = process.argv.slice(2);
const t = new Track(convert(GREECE_ROUTES[id]()) as never);
for (let s = Number(a); s <= Number(b); s += Number(st ?? 10)) {
  const i = t.idx(Math.round(s / t.ds));
  const p = t.pointAt(i);
  const lx = t.x[i] - t.rx[i] * (t.halfW[i] + 12), lz = t.z[i] - t.rz[i] * (t.halfW[i] + 12);
  const rx = t.x[i] + t.rx[i] * (t.halfW[i] + 12), rz = t.z[i] + t.rz[i] * (t.halfW[i] + 12);
  console.log(`s ${s} (${t.x[i].toFixed(0)}, ${t.y[i].toFixed(1)}, ${t.z[i].toFixed(0)}) hd ${(p.heading * 180 / Math.PI).toFixed(0)} v ${(t.speed[i] * 3.6).toFixed(0)} hw ${t.halfW[i].toFixed(1)} gr ${(t.grade[i] * 100).toFixed(0)}% ground L+12 ${naturalHeight(lx, lz).toFixed(0)} R+12 ${naturalHeight(rx, rz).toFixed(0)}`);
}
