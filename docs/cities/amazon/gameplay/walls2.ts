(globalThis as any).__CITY = 'amazon';
(globalThis as any).__OPEN_EDGES = true;
import { Track } from '../sim/src/world/track';
import { sprint } from '../sim/routesAmazon';
const t = new Track(sprint());
for (const s of [700, 790, 1300, 2800]) {
  const i = Math.round(s / t.ds), p = t.pointAt(i);
  const near = t.wallsNear(p.x, p.z).map((w) => t.walls[w]).filter((wl) => Math.hypot((wl.x1 + wl.x2) / 2 - p.x, (wl.z1 + wl.z2) / 2 - p.z) < 12);
  const d = near.map((wl) => { const mx = (wl.x1 + wl.x2) / 2 - p.x, mz = (wl.z1 + wl.z2) / 2 - p.z; return `${(mx * Math.cos(p.heading) - mz * Math.sin(p.heading)).toFixed(1)}${wl.gate !== undefined ? 'g' : ''}${wl.land !== undefined ? 'L' : ''}`; });
  console.log(`road ${s}: ${near.length} walls; lateral offsets (approx): ${d.join(' ')}`);
}
let open = 0; for (let i = 0; i < t.n; i++) if ((t as any).barrierAt(i) === 'none') open++;
console.log('samples with barrier none:', open, '; total walls', t.walls.length);
