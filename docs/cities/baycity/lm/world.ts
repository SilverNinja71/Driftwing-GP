// Preview scenery for render.py: terrain from the layout's height function, the sea, both roads, and a
// flat fog deck standing in for the fog sheets (y 36) so the previews show "Above the Fog".
import * as THREE from 'three';
import { Kit, mesh } from './geo.ts';
import { bayHeight, bayBiome } from '../scripts/bayRegion.ts';
import { fog as F, lan as Lr } from './tracks.ts';

const BIOME: Record<string, string> = { headland: '#a19356', bluff: '#56643f', beach: '#d8c9a0', city: '#8e8b86', waterfront: '#a8a29a', park: '#6f8f4a', downtown: '#9a978f', island: '#857d6e', water: '#4d6a80' };
export function terrain(x0: number, x1: number, z0: number, z1: number, step: number) {
  const k = new Kit('terrain');
  const nx = Math.round((x1 - x0) / step), nz = Math.round((z1 - z0) / step);
  const H: number[][] = [];
  for (let i = 0; i <= nx; i++) { H.push([]); for (let j = 0; j <= nz; j++) H[i].push(bayHeight(x0 + i * step, z0 + j * step)); }
  const tris: number[][] = [];
  const cols: string[] = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const xa = x0 + i * step, za = z0 + j * step, xb = xa + step, zb = za + step;
    const a = [xa, H[i][j], za], b = [xb, H[i + 1][j], za], c = [xb, H[i + 1][j + 1], zb], d = [xa, H[i][j + 1], zb];
    if (Math.max(a[1], b[1], c[1], d[1]) < -0.5) continue;
    tris.push([...a, ...c, ...b], [...a, ...d, ...c]);
  }
  const g = mesh(tris);
  k.add(g, (x, y, z, nx_, ny) => (ny < 0.72 && y > 2 ? '#7d7466' : y < 0.6 ? '#8a8270' : BIOME[bayBiome(x, z)] ?? '#888'));
  return k;
}
export function water(x0: number, x1: number, z0: number, z1: number) {
  const k = new Kit('water');
  const tris: number[][] = [];
  const st = 150;
  for (let x = x0; x < x1; x += st) for (let z = z0; z < z1; z += st) tris.push([x, 0, z, x, 0, z + st, x + st, 0, z + st], [x, 0, z, x + st, 0, z + st, x + st, 0, z]);
  k.add(mesh(tris), '#46657c');
  return k;
}
export function roads(within?: (x: number, z: number) => boolean) {
  const k = new Kit('roads');
  for (const t of [F, Lr]) {
    const tris: number[][] = [];
    for (let i = 0; i < t.x.length - 1; i++) {
      if (within && !within(t.x[i], t.z[i])) continue;
      const w0 = t.halfW[i] + 2.6, w1 = t.halfW[i + 1] + 2.6;
      const p = (j: number, s: number, w: number) => [t.x[j] + t.rx[j] * s * w, t.y[j] + 0.05, t.z[j] + t.rz[j] * s * w];
      const a = p(i, -1, w0), b = p(i, 1, w0), c = p(i + 1, 1, w1), d = p(i + 1, -1, w1);
      tris.push([...a, ...b, ...c], [...a, ...c, ...d]);
    }
    k.add(mesh(tris), '#55565b');
  }
  return k;
}
/** the fog sea as a flat white deck over the strait (west of x -1300, north of the city shore - 60) */
export function fogDeck(y = 36) {
  const k = new Kit('fog');
  const tris: number[][] = [];
  for (let x = -2400; x < -1240; x += 40) for (let z = -1700; z < -760; z += 40) {
    const f = (xx: number, zz: number) => y + Math.sin(xx * 0.013 + zz * 0.007) * 2.2 + Math.sin(xx * 0.031 - zz * 0.02) * 1.1;
    const ok = (xx: number, zz: number) => bayHeight(xx, zz) < y - 6;
    if (!ok(x, z) || !ok(x + 40, z + 40)) continue;
    const a = [x, f(x, z), z], b = [x + 40, f(x + 40, z), z], c = [x + 40, f(x + 40, z + 40), z + 40], d = [x, f(x, z + 40), z + 40];
    tris.push([...a, ...c, ...b], [...a, ...d, ...c]);
  }
  k.add(mesh(tris), '#e9e6e3');
  return k;
}
