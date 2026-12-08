// Where on the Caiman Crossing sandbar a caiman prop may lie: at least 4 m beyond the sprint's
// corridor (rule 1.9 a) and on dry sand (rule 1.9 d).
(globalThis as any).__CITY = 'amazon';
import { Track } from './src/world/track';
import { sprint, circuit } from './routesAmazon';
import { naturalHeight, SANDBARS } from './src/world/amazon';
import { corridorDistance } from './src/world/sceneryLayout';
const S = new Track(sprint()), C = new Track(circuit());
const b = SANDBARS[2];
let n = 0, ok = 0, zmin = Infinity, zmax = -Infinity, xmin = Infinity, xmax = -Infinity, best = -Infinity;
for (let x = b.x - 30; x <= b.x + 30; x += 1) for (let z = b.z - 30; z <= b.z + 30; z += 1) {
  if (naturalHeight(x, z) < 0.1) continue; // under water
  const d = Math.min(corridorDistance(S, x, z), corridorDistance(C, x, z));
  const dx = x - b.x, dz = z - b.z, c = Math.cos(b.rot), sn = Math.sin(b.rot);
  if (Math.hypot((dx * c - dz * sn) / b.rx, (dx * sn + dz * c) / b.rz) > 1) continue; // on the sandbar itself
  n++;
  best = Math.max(best, d);
  if (d >= 4 + 1.2) { ok++; zmin = Math.min(zmin, z); zmax = Math.max(zmax, z); xmin = Math.min(xmin, x); xmax = Math.max(xmax, x); }
}
console.log(`the sandbar at (${b.x}, ${b.z}): ${n} m²; ${ok} m² at least 4 m (+1.2 m caiman radius) beyond the corridors, x ${xmin}..${xmax}, z ${zmin}..${zmax}; farthest ${best.toFixed(1)} m`);
