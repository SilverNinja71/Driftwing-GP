// Scratch (GAMEPLAY.md): which side of each route an item stands on, and how far from the road (for the kora rule
// near the moved Serac Kicker and the new Snout Kicker).
import { Track } from '../scripts/track';
import { EVEREST_ROUTES } from '../scripts/everestRoutes';
const items: [string, number, number][] = [['chorten moved east', 215, -1374], ['chorten moved east 2', 222, -1395], ['Snout Hairpin chorten', 147.5, -1374], ['helipad', 295, -1215], ['puja mast', 232, -1075], ['snout portal', -55, -1395], ['pinnacles centre', 85, -1580]];
for (const id of ['windhorse', 'basecamp']) {
  const t = new Track(EVEREST_ROUTES[id]()) as any;
  for (const [n, x, z] of items) {
    let best = 1e9, bi = 0;
    for (let i = 0; i < t.n; i++) { const p = t.pointAt(i); const d = Math.hypot(p.x - x, p.z - z); if (d < best) { best = d; bi = i; } }
    const p = t.pointAt(bi);
    // Vehicle heading: forward = (sin h, cos h); right = (cos h, -sin h) in the game's frame (x east, z south)
    const fx = Math.sin(p.heading), fz = Math.cos(p.heading);
    const rx = -fz, rz = fx; // right-hand side for a car facing (fx, fz) with y up and z south
    const lat = (x - p.x) * rx + (z - p.z) * rz;
    console.log(`${id}: ${n} nearest s ${(bi * t.ds).toFixed(0)}, ${best.toFixed(1)} m, ${lat > 0 ? 'right' : 'left'} (${lat.toFixed(1)})`);
  }
}
