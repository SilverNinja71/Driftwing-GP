// Context geometry for previews: terrain patches, the road (from the game's Track on the scratch copy), placeholder blocks.
import { Kit, V, grid, sbox, THREE } from './helpers';
import { H } from '../sim/src/world/heightHook';
import { Track } from '../sim/src/world/track';
import { madridHeight } from '../sim/madridTerrain';
import * as R from '../sim/madridRoutes';
H.fn = madridHeight;
export const sprint = new Track(R.paseoDorado());
export const circuit = new Track(R.anilloCaldera());

export function terrain(x0: number, z0: number, x1: number, z1: number, cell: number, colour: (x: number, y: number, z: number) => string) {
  const k = new Kit('terrain');
  for (let z = z0; z < z1; z += cell) for (let x = x0; x < x1; x += cell) {
    const p = [[x, z], [x + cell, z], [x, z + cell], [x + cell, z + cell]].map(([a, b]) => V(a, madridHeight(a, b), b));
    const g = grid([[p[0], p[1]], [p[2], p[3]]]);
    const c = colour(x + cell / 2, (p[0].y + p[3].y) / 2, z + cell / 2);
    k.add(g, c, 'F');
  }
  return k;
}
/** the road ribbon between samples i0..i1 (with shoulders), lifted 0.08 m */
export function road(t: Track, s0: number, s1: number) {
  const k = new Kit('road');
  const i0 = Math.max(0, Math.round(s0 / t.ds)), i1 = Math.min(t.n - 1, Math.round(s1 / t.ds));
  const L: THREE.Vector3[] = [], Rr: THREE.Vector3[] = [], L2: THREE.Vector3[] = [], R2: THREE.Vector3[] = [];
  for (let i = i0; i <= i1; i += 2) {
    const tx = t.tx[i], tz = t.tz[i], l = Math.hypot(tx, tz); const rx = -tz / l, rz = tx / l; const hw = t.halfW[i];
    L.push(V(t.x[i] - rx * hw, t.y[i] + 0.08, t.z[i] - rz * hw)); Rr.push(V(t.x[i] + rx * hw, t.y[i] + 0.08, t.z[i] + rz * hw));
    L2.push(V(t.x[i] - rx * (hw + 2.6), t.y[i] + 0.06, t.z[i] - rz * (hw + 2.6))); R2.push(V(t.x[i] + rx * (hw + 2.6), t.y[i] + 0.06, t.z[i] + rz * (hw + 2.6)));
  }
  k.add(grid([L, Rr]), '#3b3a38');
  k.add(grid([L2, L]), '#8f8577'); k.add(grid([Rr, R2]), '#8f8577');
  return k;
}
/** placeholder Madrid blocks: perimeter rings of buildings (heights h0..h1) in a rectangle, avoiding a test */
export function blocks(x0: number, z0: number, x1: number, z1: number, avoid: (x: number, z: number, r: number) => boolean, seed = 1) {
  const k = new Kit('blocks');
  let s = seed;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const cols = ['#d9b98c', '#c98a5a', '#e2cfae', '#b8704f', '#d8c3a0', '#c9a27a', '#e6dccb'];
  for (let bz = z0; bz < z1; bz += 115) for (let bx = x0; bx < x1; bx += 115) {
    // a 95 m perimeter block of 8-12 buildings round a courtyard
    const cx = bx + 57, cz = bz + 57;
    if (avoid(cx, cz, 70)) continue;
    const side = 95, depth = 16;
    for (let e = 0; e < 4; e++) {
      let along = -side / 2;
      while (along < side / 2 - 1) {
        const w = Math.min(side / 2 - along, 14 + rnd() * 16);
        const h = 22 + rnd() * 8;
        const c = cols[Math.floor(rnd() * cols.length)];
        const mid = along + w / 2;
        const [x, z, ww, dd] = e === 0 ? [cx + mid, cz - side / 2 + depth / 2, w, depth] : e === 1 ? [cx + side / 2 - depth / 2, cz + mid, depth, w] : e === 2 ? [cx - mid, cz + side / 2 - depth / 2, w, depth] : [cx - side / 2 + depth / 2, cz - mid, depth, w];
        const y = madridHeight(x, z);
        k.add(sbox(ww, h, dd, x, y - 1, z), c);
        k.add(sbox(ww + 0.6, 0.8, dd + 0.6, x, y - 1 + h, z), '#e9dfcc');
        k.add(sbox(ww - 2, 2.6, dd - 2, x, y - 0.2 + h, z), rnd() < 0.5 ? '#a9583a' : '#5a6068');
        along += w;
      }
    }
  }
  return k;
}
/** distance from (x,z) to a track's corridor edge (m) */
export function corridorGap(t: Track, x: number, z: number) { const i = t.nearestGlobal(x, z); return Math.hypot(t.x[i] - x, t.z[i] - z) - (t.halfW[i] + t.shoulder); }
