(globalThis as any).__CITY = 'amazon';
(globalThis as any).__OPEN_EDGES = true;
import { Track } from '../sim/src/world/track';
import { sprint } from '../sim/routesAmazon';
const t = new Track(sprint());
for (const s of [700, 790, 1300, 2090, 2400, 2800]) {
  const i = Math.round(s / t.ds), p = t.pointAt(i);
  const near = t.wallsNear(p.x, p.z).filter((w) => { const wl = t.walls[w]; return Math.hypot((wl.x1 + wl.x2) / 2 - p.x, (wl.z1 + wl.z2) / 2 - p.z) < 12; });
  console.log(`road ${s}: barrier ${t.barrierAt ? (t as any).barrierAt(i) : '?'}, walls within 12 m: ${near.length}`);
}
