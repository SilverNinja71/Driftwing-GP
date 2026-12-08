// Control points: s on the track, land height, road height, and the slope to the next point.
import { PLATFORMS, naturalHeight } from '../tools/greece-region';
PLATFORMS[0] = { x: 62, z: 76, r: 36, y: 60, blend: 12 };
import { GREECE_ROUTES } from '../tools/greece-routes';
import { Track } from '../tools/track-gr';
for (const id of Object.keys(GREECE_ROUTES)) {
  const def: any = GREECE_ROUTES[id](); const t: any = new Track(def as never);
  console.log(id);
  let prev: any = null;
  def.points.forEach((p: any, k: number) => {
    const i = t.nearestGlobal(p.x, p.z), s = i * t.ds, y = Math.max(naturalHeight(p.x, p.z), def.minY ?? 2.5);
    const sl = prev ? ((y - prev.y) / Math.max(1, s - prev.s) * 100).toFixed(1) : '';
    console.log(`  ${k}: (${p.x}, ${p.z}) s ${s.toFixed(0)} land ${y.toFixed(1)} road ${t.y[i].toFixed(1)} slope-from-prev ${sl}%`);
    prev = { s, y };
  });
}
