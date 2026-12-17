// Venice: the region. Canals, land polygons and the natural ground (CITY.md §3.2), ported from the
// design's sim/veniceRegion.ts with its two edits (the Rio di San Polo under R3's straightened road;
// canal beds at -2.6 and the lagoon floor at -3.4), and the quay edges P5 builds its walls on (§3.5).
// +x east, +z south (towards the open lagoon), y up. Water (canals and lagoon) is the sea plane,
// y = 0. Land is a few polygons at QUAY_Y; canals are cut out of it as capsule chains.
// Pure TS (no three.js).

import { CANAL_BED, LAGOON_BED, MAINLAND_Y, QUAY_Y } from './places';

type P = [number, number];

/** A canal: centre line points [x, z, halfWidth]. Water wherever the distance to the line is under the
 *  half width (interpolated along each segment), plus round ends. */
export interface Canal { id: string; name: string; pts: [number, number, number][]; }

/** The Grand Canal, from the station reach (north-west) to its mouth into the Bacino (south-east). */
export const GRAND: Canal = {
  id: 'grand', name: 'Grand Canal',
  pts: [
    [-1500, -905, 38], [-1300, -890, 36], [-1100, -855, 34], [-880, -770, 32], [-700, -650, 30],
    [-565, -530, 29], [-460, -400, 28], [-385, -270, 28], [-345, -150, 29], [-330, -60, 30],
    [-328, 40, 30], [-328, 95, 31], [-328, 160, 32], [-328, 240, 34],
  ],
};

/** Side canals (rii) the routes run along or cross. */
export const RII: Canal[] = [
  // San Marco / Castello side
  { id: 'palazzo', name: 'Rio di Palazzo', pts: [[147, 140, 6.5], [146, 60, 6.5], [141, -30, 6], [137, -100, 6], [134, -185, 6]] },
  { id: 'greci', name: 'Rio dei Greci', pts: [[372, 140, 7], [372, 40, 7], [375, -60, 7], [380, -170, 7], [392, -330, 7]] },
  { id: 'lorenzo', name: 'Rio di San Lorenzo', pts: [[378, -172, 6], [290, -172, 6], [210, -174, 6], [134, -176, 6]] },
  { id: 'fava', name: 'Rio della Fava', pts: [[134, -185, 5.5], [60, -215, 5.5], [-40, -240, 5.5], [-150, -252, 5.5], [-260, -258, 5.5], [-352, -230, 5.5]] },
  { id: 'barcaroli', name: 'Rio dei Barcaroli', pts: [[-290, -246, 5.5], [-262, -180, 5.5], [-246, -135, 5.5], [-240, -102, 5.5]] }, // ends in a rio terà north of the Piazza road
  { id: 'arsenale', name: 'Rio dell\'Arsenale', pts: [[600, 140, 9], [610, 20, 9], [640, -120, 10], [700, -250, 14]] },
  // San Polo / Dorsoduro side (the Rio di San Polo's west end bent to pass under R3's hump top)
  { id: 'polo', name: 'Rio di San Polo', pts: [[-360, -170, 6], [-460, -170, 6], [-560, -152, 6], [-700, -142, 6], [-820, -132, 6]] },
  { id: 'foscari', name: 'Rio Foscari', pts: [[-358, -25, 6], [-450, -22, 6], [-540, -15, 6], [-660, -5, 6], [-800, -15, 6]] },
  { id: 'trovaso', name: 'Rio di San Trovaso', pts: [[-530, -15, 5.5], [-538, 60, 5.5], [-545, 140, 5.5], [-548, 212, 5.5]] },
  { id: 'carmini', name: 'Rio dei Carmini', pts: [[-800, -15, 6], [-765, 50, 6], [-745, 140, 6], [-742, 212, 6]] },
  // Cannaregio (sprint)
  { id: 'cannaregio', name: 'Canale di Cannaregio', pts: [[-1180, -860, 14], [-1160, -980, 14], [-1130, -1120, 16]] },
  { id: 'misericordia', name: 'Rio della Misericordia', pts: [[-980, -820, 6], [-900, -900, 6], [-780, -960, 6], [-620, -990, 6]] },
  { id: 'noale', name: 'Rio di Noale', pts: [[-760, -705, 6], [-720, -800, 6], [-650, -900, 6], [-600, -1000, 6]] },
  { id: 'santi', name: 'Rio dei Santi Apostoli', pts: [[-575, -560, 6], [-520, -660, 6], [-430, -760, 6], [-360, -880, 6]] },
];

/** Land polygons. The city outline is cut by the canals; the rest are islands seen across the water. */
export const CITY: P[] = [
  [-1560, -1000], [-1250, -1140], [-800, -1170], [-300, -1140], [200, -1020], [620, -820], [930, -560],
  [1050, -250], [1040, 40], [930, 150], [760, 131], [-330, 131], [-330, 200], [-1000, 200], [-1160, 170], [-1300, 0], [-1420, -300], [-1500, -650],
];
export const GIUDECCA: P[] = [[-1250, 400], [-900, 388], [-600, 382], [-380, 386], [-230, 400], [-190, 460], [-320, 510], [-700, 520], [-1200, 510]];
export const SAN_GIORGIO: P[] = [[40, 395], [170, 380], [260, 392], [285, 465], [210, 515], [70, 510], [25, 455]];
/** the long barrier island to the east (Lido) */
export const LIDO: P[] = [[1900, -1600], [2050, -1500], [2400, 600], [2600, 2200], [2450, 2300], [2200, 700], [1850, -1400]];
/** the mainland: far west, the causeway lands on it */
export const MAINLAND: P[] = [[-4300, -4000], [-2700, -4000], [-2350, -2000], [-2300, -1300], [-2350, -700], [-2450, 0], [-2700, 1800], [-3000, 4000], [-4300, 4000]];
/** small lagoon islands for the horizon: [x, z, radius] */
export const ISLETS: [number, number, number][] = [
  [-200, -1900, 260], [500, -1700, 120], [1400, 900, 90], [700, 1300, 110], [-1300, 1400, 140], [-2000, 700, 100], [-2050, -770, 40],
];

export function inPoly(poly: P[], x: number, z: number) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

export interface CanalShape { c: Canal; minx: number; maxx: number; minz: number; maxz: number }
export const SHAPES: CanalShape[] = [GRAND, ...RII].map((c) => {
  const xs = c.pts.map((p) => p[0]), zs = c.pts.map((p) => p[1]), w = Math.max(...c.pts.map((p) => p[2]));
  return { c, minx: Math.min(...xs) - w, maxx: Math.max(...xs) + w, minz: Math.min(...zs) - w, maxz: Math.max(...zs) + w };
});

/** How far inside a canal (m, positive = in the water), or -Infinity when well clear. */
export function canalDepth(s: CanalShape, x: number, z: number) {
  if (x < s.minx || x > s.maxx || z < s.minz || z > s.maxz) return -Infinity;
  const p = s.c.pts;
  let best = -Infinity;
  for (let i = 1; i < p.length; i++) {
    const [ax, az, aw] = p[i - 1], [bx, bz, bw] = p[i];
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
    const d = Math.hypot(x - ax - dx * t, z - az - dz * t);
    best = Math.max(best, aw + (bw - aw) * t - d);
  }
  return best;
}

/** Each canal segment with its bounding box grown by its width, for a fast inside test. */
const SEGS = (() => {
  const out: number[] = []; // ax, az, aw, bx, bz, bw, minx, maxx, minz, maxz per segment
  for (const s of SHAPES) {
    const p = s.c.pts;
    for (let i = 1; i < p.length; i++) {
      const [ax, az, aw] = p[i - 1], [bx, bz, bw] = p[i], w = Math.max(aw, bw);
      out.push(ax, az, aw, bx, bz, bw, Math.min(ax, bx) - w, Math.max(ax, bx) + w, Math.min(az, bz) - w, Math.max(az, bz) + w);
    }
  }
  return Float64Array.from(out);
})();

/** Is (x, z) inside any canal? The same answer as some `canalDepth(s, x, z) > 0`, faster (load time). */
function inAnyCanal(x: number, z: number) {
  for (let o = 0; o < SEGS.length; o += 10) {
    if (x < SEGS[o + 6] || x > SEGS[o + 7] || z < SEGS[o + 8] || z > SEGS[o + 9]) continue;
    const ax = SEGS[o], az = SEGS[o + 1], aw = SEGS[o + 2], dx = SEGS[o + 3] - ax, dz = SEGS[o + 4] - az, l2 = dx * dx + dz * dz;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
    if (aw + (SEGS[o + 5] - aw) * t - Math.hypot(x - ax - dx * t, z - az - dz * t) > 0) return true;
  }
  return false;
}

/** A polygon's bounding box, so most points skip the full crossing test. */
const BOX = new Map<P[], [number, number, number, number]>();
function inPolyFast(poly: P[], x: number, z: number) {
  let b = BOX.get(poly);
  if (!b) {
    b = [Infinity, -Infinity, Infinity, -Infinity];
    for (const [px, pz] of poly) { b[0] = Math.min(b[0], px); b[1] = Math.max(b[1], px); b[2] = Math.min(b[2], pz); b[3] = Math.max(b[3], pz); }
    BOX.set(poly, b);
  }
  return x >= b[0] && x <= b[1] && z >= b[2] && z <= b[3] && inPoly(poly, x, z);
}

/** Is (x, z) water? (canal or lagoon) */
export function isWater(x: number, z: number) {
  return naturalHeight(x, z) < 0;
}

export function inCanal(x: number, z: number): string | null {
  for (const s of SHAPES) if (canalDepth(s, x, z) > 0) return s.c.id;
  return null;
}

/** Natural ground: quays at QUAY_Y, the mainland at MAINLAND_Y, and on water the canal bed (in a
 *  canal) or the lagoon floor, with a vertical step at every water edge. */
export function naturalHeight(x: number, z: number): number {
  if (inPolyFast(MAINLAND, x, z)) return MAINLAND_Y;
  const canal = inAnyCanal(x, z);
  let land = !canal && inPolyFast(CITY, x, z);
  if (!land) land = inPolyFast(GIUDECCA, x, z) || inPolyFast(SAN_GIORGIO, x, z) || inPolyFast(LIDO, x, z);
  if (!land) for (const [ix, iz, r] of ISLETS) if (Math.hypot(x - ix, z - iz) < r) { land = true; break; }
  if (land) return QUAY_Y;
  return canal ? CANAL_BED : LAGOON_BED;
}

// ---------- quay edges (CITY.md §3.5) ----------

/** A land-water boundary as a polyline: land on the left of the direction of travel, water on the
 *  right ("left" seen from above with +x east and +z south: heading east, the left is north).
 *  `closed`: the line comes back to its first point (an island, a whole canal end). */
export interface QuayEdge { pts: [number, number][]; closed: boolean }

/**
 * Every land-water boundary within `reach` metres of the points `near` (dense route samples), as
 * polylines (marching squares on a `step` m grid, each crossing found to a few centimetres by
 * bisection, then thinned to 0.15 m). Deterministic. Lines that leave the reach are cut there.
 */
export function quayEdges(near: [number, number][], reach = 720, step = 2): QuayEdge[] {
  if (near.length === 0) return [];
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const [x, z] of near) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  x0 = Math.floor((x0 - reach) / step) * step; z0 = Math.floor((z0 - reach) / step) * step;
  const nx = Math.ceil((x1 + reach - x0) / step) + 1, nz = Math.ceil((z1 + reach - z0) / step) + 1;
  // a coarse mask of 40 m blocks within reach of a near point
  const B = 40, bx = Math.ceil((nx * step) / B) + 1, bz = Math.ceil((nz * step) / B) + 1;
  const mask = new Uint8Array(bx * bz);
  const rb = Math.ceil(reach / B) + 1;
  for (const [x, z] of near) {
    const ci = Math.floor((x - x0) / B), cj = Math.floor((z - z0) / B);
    for (let j = Math.max(0, cj - rb); j <= Math.min(bz - 1, cj + rb); j++) {
      for (let i = Math.max(0, ci - rb); i <= Math.min(bx - 1, ci + rb); i++) {
        if (mask[j * bx + i]) continue;
        const cx = x0 + (i + 0.5) * B, cz = z0 + (j + 0.5) * B;
        if (Math.hypot(cx - x, cz - z) < reach + B) mask[j * bx + i] = 1;
      }
    }
  }
  const inMask = (i: number, j: number) => mask[Math.floor((j * step) / B) * bx + Math.floor((i * step) / B)] === 1;
  // node values: 1 land, 0 water, 255 outside the mask
  const val = new Uint8Array(nx * nz).fill(255);
  const land = (i: number, j: number) => (naturalHeight(x0 + i * step, z0 + j * step) >= 0 ? 1 : 0);
  // two passes, for load time: every second node first (a 2·step lattice; every rio and canal is wider
  // than its covering diameter), then the full grid only in blocks round a land-water change; elsewhere
  // a node takes its block's value
  const S = 2, cx = Math.ceil((nx - 1) / S) + 1, cz = Math.ceil((nz - 1) / S) + 1;
  const coarse = new Uint8Array(cx * cz).fill(255);
  for (let J = 0; J < cz; J++) {
    for (let I = 0; I < cx; I++) {
      const i = Math.min(nx - 1, I * S), j = Math.min(nz - 1, J * S);
      if (inMask(i, j)) coarse[J * cx + I] = land(i, j);
    }
  }
  const C = (I: number, J: number) => coarse[Math.max(0, Math.min(cz - 1, J)) * cx + Math.max(0, Math.min(cx - 1, I))];
  for (let J = 0; J < cz - 1; J++) {
    for (let I = 0; I < cx - 1; I++) {
      const v = C(I, J);
      let mixed = false;
      for (let dj = -1; dj <= 2 && !mixed; dj++) for (let di = -1; di <= 2 && !mixed; di++) if (C(I + di, J + dj) !== v) mixed = true;
      for (let j = J * S; j <= Math.min(nz - 1, J * S + S); j++) {
        for (let i = I * S; i <= Math.min(nx - 1, I * S + S); i++) {
          const k = j * nx + i;
          if (val[k] !== 255 || !inMask(i, j)) continue;
          val[k] = mixed ? land(i, j) : v;
        }
      }
    }
  }
  const crossing = (ax: number, az: number, bx2: number, bz2: number, aLand: boolean): [number, number] => {
    let lo = 0, hi = 1;
    for (let k = 0; k < 8; k++) {
      const m = (lo + hi) / 2;
      const land = naturalHeight(ax + (bx2 - ax) * m, az + (bz2 - az) * m) >= 0;
      if (land === aLand) lo = m; else hi = m;
    }
    const m = (lo + hi) / 2;
    return [ax + (bx2 - ax) * m, az + (bz2 - az) * m];
  };
  // the cell edges' crossing points, by key
  const pts = new Map<string, [number, number]>();
  const edgePoint = (key: string, i: number, j: number, horiz: boolean): [number, number] => {
    let p = pts.get(key);
    if (!p) {
      const ax = x0 + i * step, az = z0 + j * step;
      const bx2 = horiz ? ax + step : ax, bz2 = horiz ? az : az + step;
      p = crossing(ax, az, bx2, bz2, val[j * nx + i] === 1);
      pts.set(key, p);
    }
    return p;
  };
  type Seg = { a: string; b: string };
  const segs: Seg[] = [];
  for (let j = 0; j < nz - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      const v00 = val[j * nx + i], v10 = val[j * nx + i + 1], v11 = val[(j + 1) * nx + i + 1], v01 = val[(j + 1) * nx + i];
      if (v00 === 255 || v10 === 255 || v11 === 255 || v01 === 255) continue;
      if (v00 === v10 && v10 === v11 && v11 === v01) continue;
      // edges: 0 along z = j, 1 along x = i + 1, 2 along z = j + 1, 3 along x = i
      const keys = [`h${i},${j}`, `v${i + 1},${j}`, `h${i},${j + 1}`, `v${i},${j}`];
      const node: [number, number, boolean][] = [[i, j, true], [i + 1, j, false], [i, j + 1, true], [i, j, false]];
      const cut = [v00 !== v10, v10 !== v11, v01 !== v11, v00 !== v01];
      const pairs: [number, number][] = [];
      const on = [0, 1, 2, 3].filter((e) => cut[e]);
      if (on.length === 2) pairs.push([on[0], on[1]]);
      else {
        const c = naturalHeight(x0 + (i + 0.5) * step, z0 + (j + 0.5) * step) >= 0 ? 1 : 0;
        if (c === v00) pairs.push([0, 1], [2, 3]);
        else pairs.push([0, 3], [1, 2]);
      }
      for (const [ea, eb] of pairs) {
        const pa = edgePoint(keys[ea], ...node[ea]), pb = edgePoint(keys[eb], ...node[eb]);
        // orient: land on the left
        const dx = pb[0] - pa[0], dz = pb[1] - pa[1], l = Math.hypot(dx, dz) || 1;
        const mx = (pa[0] + pb[0]) / 2, mz = (pa[1] + pb[1]) / 2;
        const leftLand = naturalHeight(mx + (dz / l) * 0.3, mz - (dx / l) * 0.3) >= 0;
        segs.push(leftLand ? { a: keys[ea], b: keys[eb] } : { a: keys[eb], b: keys[ea] });
      }
    }
  }
  // link the segments into polylines
  const byStart = new Map<string, number>(), byEnd = new Map<string, number>();
  segs.forEach((s, k) => { byStart.set(s.a, k); byEnd.set(s.b, k); });
  const used = new Uint8Array(segs.length);
  const out: QuayEdge[] = [];
  const walk = (k0: number) => {
    const keys = [segs[k0].a];
    let k = k0, closed = false;
    while (true) {
      used[k] = 1;
      keys.push(segs[k].b);
      const nk = byStart.get(segs[k].b);
      if (nk === undefined) break;
      if (nk === k0) { closed = true; break; }
      if (used[nk]) break;
      k = nk;
    }
    out.push({ pts: thin(keys.map((key) => pts.get(key)!), 0.15), closed });
  };
  // open lines first, from their starts; then the loops
  segs.forEach((s, k) => { if (!used[k] && !byEnd.has(s.a)) walk(k); });
  segs.forEach((_s, k) => { if (!used[k]) walk(k); });
  return out;
}

/** Douglas-Peucker thinning of a polyline (keeps its ends). */
function thin(p: [number, number][], tol: number): [number, number][] {
  if (p.length < 3) return p;
  const keep = new Uint8Array(p.length);
  keep[0] = keep[p.length - 1] = 1;
  const stack: [number, number][] = [[0, p.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    const [ax, az] = p[a], [bx, bz] = p[b];
    const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1;
    let worst = -1, at = -1;
    for (let k = a + 1; k < b; k++) {
      // a closed loop's ends coincide: measure from the point itself, or the whole loop collapses
      const d = dx === 0 && dz === 0 ? Math.hypot(p[k][0] - ax, p[k][1] - az) : Math.abs((p[k][0] - ax) * dz - (p[k][1] - az) * dx) / l;
      if (d > worst) { worst = d; at = k; }
    }
    if (worst > tol) { keep[at] = 1; stack.push([a, at], [at, b]); }
  }
  return p.filter((_q, k) => keep[k]);
}
