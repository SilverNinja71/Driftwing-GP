(globalThis as any).__CITY = 'amazon';
(globalThis as any).__OPEN_EDGES = true;
import { Track } from '../sim/src/world/track';
import { sprint } from '../sim/routesAmazon';
console.log('flag', (globalThis as any).__OPEN_EDGES);
const t = new Track(sprint());
const i = 395;
console.log('barrierAt', (t as any).barrierAt(i), (t as any).barrierAt(i + 1), 'inGap', (t as any).inGap?.(i, 1));
// walls whose endpoints are exactly samples i..i+1 on either side
const p = t.pointAt(i);
const hits = t.walls.filter((w) => Math.hypot(w.x1 - p.x, w.z1 - p.z) < 10 || Math.hypot(w.x2 - p.x, w.z2 - p.z) < 10);
console.log('walls with an end within 10 m of sample', i, ':', hits.length, hits.slice(0, 4).map((w) => JSON.stringify({ x1: +w.x1.toFixed(1), z1: +w.z1.toFixed(1), y: +w.y.toFixed(1), top: w.top, gate: w.gate, land: w.land })).join(' '));
console.log('point', p.x.toFixed(1), p.z.toFixed(1), 'y', p.y.toFixed(1));
const before = t.walls.length;
(t as any).computeWalls();
const p2 = t.pointAt(395);
console.log('walls before', before, 'after recompute', t.walls.length, 'near 395 now', t.walls.filter((w) => Math.hypot(w.x1 - p2.x, w.z1 - p2.z) < 10).length);
console.log('ds', t.ds, 'sample 395 s', 395 * t.ds, 'zones', JSON.stringify(t.def.barrierZones));
