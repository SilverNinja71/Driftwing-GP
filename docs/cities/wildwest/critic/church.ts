// Critic: where the loop's church-fence crowd point (12, 206) sits against the road (respect check, D34).
import { Track } from '/home/user/driftwing-gp/src/world/track';
import { goldspur } from './routes-real';
const t = new Track(goldspur());
for (const [name, x, z] of [['crowd point = church centre', 12, 206], ['church tower', 12, 194.4]] as const) {
  const gi = t.nearestGlobal(x, z);
  const s = t.sAt(gi);
  const dx = x - t.x[gi], dz = z - t.z[gi];
  const d = Math.hypot(dx, dz);
  console.log(`${name}: nearest road s ${s.toFixed(0)}, ${d.toFixed(1)} m from the centre line, road point (${t.x[gi].toFixed(1)}, ${t.z[gi].toFixed(1)})`);
}
