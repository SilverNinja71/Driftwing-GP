// The lot fill: Victorian rows along every street of the layout's grid, with the check-world exclusions
// (corridor + 4 m, the Cable Drop's crests 16 m, glide lines 20 m for anything over 10 m, parks, shores,
// downtown, landmarks). Each lot keeps its block (= its L0 tile) and its sector.
import { bayHeight, bayBiome, GRID, GRID_BOX, GRID_HOLES } from '../scripts/bayRegion.ts';
import { fog, lan } from './tracks.ts';
import { rng } from './geo.ts';

export interface Lot { x: number; z: number; yaw: number; w: number; d: number; y: number; plinth: number; floors: 2 | 3; type: 'gable' | 'flat'; bay: 'canted' | 'square'; side: 1 | -1; colour: string; stairs: 'front' | 'recessed'; block: string; sector: number; race: boolean }

// route samples bucketed on a 40 m grid for fast nearest-distance queries
type S = { x: number; z: number; hw: number; id: string; s: number };
const B = new Map<string, S[]>();
for (const [id, t] of [['fogline', fog], ['lantern', lan]] as [string, any][]) for (let i = 0; i < t.x.length; i++) {
  const key = `${Math.floor(t.x[i] / 40)},${Math.floor(t.z[i] / 40)}`;
  if (!B.has(key)) B.set(key, []);
  B.get(key)!.push({ x: t.x[i], z: t.z[i], hw: t.halfW[i], id, s: i * t.ds });
}
/** least (distance - required clearance) to any route sample near (x, z) */
export function routeMargin(x: number, z: number) {
  let m = 1e9;
  const bx = Math.floor(x / 40), bz = Math.floor(z / 40);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of B.get(`${bx + i},${bz + j}`) ?? []) {
    let need = p.hw + 2.6 + 4;
    if (p.id === 'lantern' && (Math.abs(p.s - 2681) < 60 || Math.abs(p.s - 2791) < 60)) need = Math.max(need, 16);
    if (p.id === 'fogline' && [2580, 2740, 2890].some((c) => Math.abs(p.s - c) < 60)) need = Math.max(need, 16);
    m = Math.min(m, Math.hypot(p.x - x, p.z - z) - need);
  }
  return m;
}
const GLIDES: [number, number, number, number][] = [[-1192, -1935.3, -1419.2, -1940], [-1438.4, -504.7, -1211.1, -500], [-300, -605, -150, -605], [-303.2, -75.5, -77.9, -80], [-300, -605, -440, -605]];
export function glideGap(x: number, z: number) {
  let m = 1e9;
  for (const [ax, az, bx, bz] of GLIDES) {
    const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz, u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
    m = Math.min(m, Math.hypot(x - ax - u * dx, z - az - u * dz));
  }
  return m;
}
/** hero footprints the fill keeps off (x0, x1, z0, z1) */
export const KEEP_OUT: [number, number, number, number][] = [
  [-26, 63, -116, -88], // Painted Row
  [288, 312, -32, -8], // Lantern Hill's lantern
  [-202, -188, -47, -33], // the reservoir's gatehouse
  [280, 320, -650, -615], // the turntable
];
const COLOURS = ['lavender', 'mint', 'butter', 'rose', 'sky', 'cream', 'sage', 'lavender', 'mint', 'butter', 'rose', 'sky', 'cream', 'sage', 'coral', 'teal', 'plum', 'ochre', 'slate'];

export function lots() {
  const out: Lot[] = [];
  const R = rng(1906);
  const F = 9, D = 18; // front setback from the street centreline, lot depth
  for (let ix = -8; ix <= 7; ix++) for (let iz = -5; iz <= 8; iz++) {
    const xa = GRID.x0 + ix * GRID.dx, xb = xa + GRID.dx, za = GRID.z0 + iz * GRID.dz, zb = za + GRID.dz;
    if (xb < GRID_BOX.x0 || xa > GRID_BOX.x1 || zb < GRID_BOX.z0 || za > GRID_BOX.z1) continue;
    const block = `${ix},${iz}`;
    const sector = Math.min(2, Math.max(0, Math.floor((xa - GRID_BOX.x0) / 580))) + 3 * Math.min(2, Math.max(0, Math.floor((za - GRID_BOX.z0) / 487)));
    // faces: [start, dir, length, front normal, yaw]
    const faces: { o: [number, number]; t: [number, number]; L: number; n: [number, number]; yaw: number }[] = [
      { o: [xa + 8, za + F], t: [1, 0], L: GRID.dx - 16, n: [0, -1], yaw: Math.PI },
      { o: [xb - 8, zb - F], t: [-1, 0], L: GRID.dx - 16, n: [0, 1], yaw: 0 },
      { o: [xa + F, zb - 8 - D], t: [0, -1], L: GRID.dz - 16 - 2 * D, n: [-1, 0], yaw: -Math.PI / 2 },
      { o: [xb - F, za + 8 + D], t: [0, 1], L: GRID.dz - 16 - 2 * D, n: [1, 0], yaw: Math.PI / 2 },
    ];
    for (const f of faces) {
      let u = 0;
      while (u < f.L - 5.5) {
        let w = 6.5 + R() * 2.5;
        if (f.L - u - w < 5.5) w = f.L - u;
        const cu = u + w / 2;
        u += w;
        // lot front-middle and centre
        let fx = f.o[0] + f.t[0] * cu, fz = f.o[1] + f.t[1] * cu;
        const bio = bayBiome(fx - f.n[0] * D / 2, fz - f.n[1] * D / 2);
        if (bio !== 'city') continue;
        if (GRID_HOLES.some((h) => fx > h.x0 - 4 && fx < h.x1 + 4 && fz > h.z0 - 4 && fz < h.z1 + 4)) continue;
        // corners of the footprint (front corners carry the stairs' 2.6 m)
        const corners = (depth: number, push: number) => [[-w / 2, 2.6 - push], [w / 2, 2.6 - push], [-w / 2, -depth - push], [w / 2, -depth - push], [0, 2.6 - push]].map(([a, b]) => [fx + f.t[0] * a - f.n[0] * -b, fz + f.t[1] * a - f.n[1] * -b]);
        let push = 0, race = false;
        const worst = (pts: number[][]) => Math.min(...pts.map(([x, z]) => routeMargin(x, z)));
        let m = worst(corners(D, 0));
        if (m < 0) { race = true; push = -m + 0.2; if (push > 7) continue; m = worst(corners(D - push, push)); if (m < 0) continue; }
        if (race && push < 2.7) push = Math.max(push, 0); // recessed stairs instead of running out front
        const depth = D - push;
        fx -= f.n[0] * push; fz -= f.n[1] * push;
        if (glideGap(fx - f.n[0] * depth / 2, fz - f.n[1] * depth / 2) < 20 + depth / 2) continue;
        if (KEEP_OUT.some(([x0, x1, z0, z1]) => fx > x0 && fx < x1 && fz > z0 && fz < z1)) continue;
        // the whole footprint (stairs to back wall) stays in the city biome and 4 m off the parks
        const foot = corners(depth, 0).slice(0, 4);
        if (foot.some(([x, z]) => GRID_HOLES.some((h) => x > h.x0 - 4 && x < h.x1 + 4 && z > h.z0 - 4 && z < h.z1 + 4))) continue;
        if (foot.some(([x, z]) => bayBiome(x, z) !== 'city')) continue;
        const y = bayHeight(fx, fz);
        const back = bayHeight(fx - f.n[0] * depth, fz - f.n[1] * depth);
        const plinth = Math.max(1.2, Math.min(4.5, 2.4 + (y - back) * 0.5));
        out.push({ x: fx, z: fz, yaw: f.yaw, w, d: depth, y, plinth, floors: R() < 0.72 ? 3 : 2, type: R() < 0.55 ? 'gable' : 'flat', bay: R() < 0.6 ? 'canted' : 'square', side: R() < 0.5 ? 1 : -1, colour: COLOURS[Math.floor(R() * COLOURS.length)], stairs: race ? 'recessed' : 'front', block, sector, race });
      }
    }
  }
  return out;
}

/** Fort Hill Steps (Fogline 2,600-3,050, off the grid, yaw about 104 deg): route-relative rows on both
 *  sides where the land is `city`, fronts parallel to the road, stairs kept outside the corridor + 4 m
 *  (16 m from the centreline within 60 m of the three crests). Same Lot records as the grid fill. */
export function fortHillRows(allowBluff = false) {
  const out: Lot[] = [];
  const R = rng(2890);
  const t = fog, D = 16;
  for (const side of [1, -1]) {
    let s = 2600;
    while (s < 3050) {
      const w = 6.5 + R() * 2.5;
      const i = Math.round((s + w / 2) / t.ds);
      const tx = t.tx[i], tz = t.tz[i], nx = -tz * side, nz = tx * side; // n points away from the road
      const crest = [2580, 2740, 2890].some((c) => Math.abs(s + w / 2 - c) < 60);
      const off = Math.max(crest ? 16 : 0, t.halfW[i] + 6.6) + 2.6; // the front line
      const fx = t.x[i] + nx * off, fz = t.z[i] + nz * off;
      s += w + 0.2;
      const foot = [[-w / 2, -2.6], [w / 2, -2.6], [-w / 2, D], [w / 2, D]].map(([a, b]) => [fx + tx * a + nx * b, fz + tz * a + nz * b]);
      if (foot.some(([x, z]) => { const b = bayBiome(x, z); return !(b === 'city' || (allowBluff && b === 'bluff' && s > 2650)); })) continue;
      if (Math.min(...foot.map(([x, z]) => routeMargin(x, z))) < 0) continue;
      if (glideGap(fx + nx * D / 2, fz + nz * D / 2) < 20 + D / 2) continue;
      const y = bayHeight(fx, fz), back = bayHeight(fx + nx * D, fz + nz * D);
      const plinth = Math.max(1.2, Math.min(4.5, 2.4 + (y - back) * 0.5));
      // the house's local +z (its front) faces the road: yaw = atan2(-nx, -nz)
      out.push({ x: fx, z: fz, yaw: Math.atan2(-nx, -nz), w, d: D, y, plinth, floors: R() < 0.72 ? 3 : 2, type: R() < 0.55 ? 'gable' : 'flat', bay: R() < 0.6 ? 'canted' : 'square', side: R() < 0.5 ? 1 : -1, colour: COLOURS[Math.floor(R() * COLOURS.length)], stairs: 'front', block: `fh${side}`, sector: 9, race: true });
    }
  }
  return out;
}
