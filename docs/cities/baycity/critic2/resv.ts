// Critic: the geometry of Hydrangea Bends (Lantern s 2,150-2,640) from the real Track: centreline, radius, grade.
import { Track } from '/home/user/driftwing-gp/src/world/track.ts';
import { engineFields, lantern } from '../critic/bay.ts';
engineFields(true);
const t = new Track(lantern({ gradeBrake: false }));
const rows: string[] = [];
for (let s = 1470; s <= 1840; s += 8) {
  const i = t.idx(Math.round(s / t.ds));
  const k = t.curv[i];
  rows.push(`${s} (${t.x[i].toFixed(1)}, ${t.z[i].toFixed(1)}) y ${t.y[i].toFixed(1)} g ${(t.grade[i] * 100).toFixed(1)}% R ${Math.abs(k) > 1e-4 ? (Math.sign(k) / k * Math.sign(k) * (k > 0 ? 1 : -1)).toFixed(1) : 'inf'} hw ${t.halfW[i].toFixed(2)} v ${t.speed[i].toFixed(1)} line ${t.lineOff[i].toFixed(1)}`);
}
console.log(rows.join('\n'));
