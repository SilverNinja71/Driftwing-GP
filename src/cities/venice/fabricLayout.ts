// Venice's city fabric (CITY.md §8.2) and its campanili (§8.3): lots laid out along the canals and
// streets near the route, deterministic, never overlapping. Pure TS (no three.js). P4b's file.
//
// How the lots are laid (in this order, each lot tested against everything placed before it):
// 1. the 12 campanili, hashed candidates kept well apart;
// 2. canal frontages: both banks of the Grand Canal and every rio, each front 0.05 m out over the
//    water (so the palazzi rise straight from it), palazzi on the Grand Canal;
// 3. street frontages: both sides of the route, 4 m beyond the corridor edge;
// 4. up to three rows of case behind every frontage lot, across calli of 2.5-6 m;
// 5. a jittered grid of case filling the land left over, each aligned to its nearest canal or road.
// Every lot is an oriented box, tested against the others through a 20 m spatial hash, and against
// the exclusions: every LM box + 6 m, OPEN_ZONES, water and anything but the city's own biome (no
// gardens, parks, mainland, Lido or islets), the corridor + 4 m and GATE_DRESS + 3 m. Near the Volo
// lines and the ramps' flight spans the height rules cap lots at 9.5 m (CITY.md §5.1, §8.2).
// The layout is per route (its own corridor), cached per Track.

import type { Track } from '../../world/track';
import type { FixedProp } from '../types';
import type { ClearItem } from './checks';
import { CLEAR, GATE_DRESS, LM, OPEN_ZONES, VOLO_LINES, inLm, voloDist, type LmBox } from './places';
import { CITY, GIUDECCA, GRAND, RII, SAN_GIORGIO, inPoly, naturalHeight, SHAPES, canalDepth, type Canal } from './region';

/** One lot: an oriented box (centre, frontage w along its local x, depth d, yaw rot), its height
 *  and what stands on it. */
export interface FabricLot {
  x: number; z: number; w: number; d: number; rot: number; h: number;
  type: 'palazzo' | 'casa' | 'warehouse';
  style: 'gothic' | 'renaissance' | 'house';
  /** 0..1 plaster tint pick */
  tint: number;
  /** what its front (local +z) faces: a canal (the front stands 0.05 m out over the water), the
   *  route, or neither (rows behind and the fill) */
  front?: 'canal' | 'street';
}

/** One campanile: its foot's centre, its shaft's width, its height and its top. */
export interface CampanileSpot {
  x: number; z: number; w: number; h: number;
  top: 'pyramid' | 'cone' | 'octcone' | 'cupola';
}

// ---------------------------------------------------------------- the numbers

export const FABRIC = {
  /** lots go within this of the route (the largest scenery distance a preset draws fabric to) */
  reach: 720,
  /** the spatial hash's cell (m) */
  hash: 20,
  /** gap kept between neighbouring lots (m): row houses nearly touch, without coplanar walls */
  gap: 0.3,
  /** exclusions: LM boxes + this, GATE_DRESS + that */
  lmPad: 6,
  dressPad: 3,
  /** canal fronts stand this far out over the water from the quay wall line */
  waterFront: 0.05,
  /** height cap near the Volo lines and beside the flight spans (CITY.md §8.2) */
  lowH: 9.5,
  /** lots and campanili within this of a corridor are registered for the checks */
  register: 40,
  /** campanili */
  towers: 12,
  towerFromBT: 120,
  /** the fill's grid (m) */
  fill: 30,
  /** rows of case behind each frontage */
  rows: 2,
  /** the fill takes every grid point within this of the route, and only a share beyond */
  farFrom: 120,
  /** about how many lots a route gets */
  target: 2250,
} as const;

// ---------------------------------------------------------------- small helpers

/** A deterministic hash of two numbers and a salt, 0..1. */
export function hash3(a: number, b: number, salt: number): number {
  let h = Math.imul(Math.round(a * 8) | 0, 374761393) ^ Math.imul(Math.round(b * 8) | 0, 668265263) ^ Math.imul(salt | 0, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  h = Math.imul(h, 2654435761);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** An oriented box in plan: centre, half sizes along its local x (hw) and z (hd), and the yaw's
 *  cos and sin (the local +x turns to (c, -s), the local +z to (s, c), as places.ts's lmCorners). */
export interface Obb { x: number; z: number; hw: number; hd: number; c: number; s: number }

export const lotObb = (l: { x: number; z: number; w: number; d: number; rot: number }): Obb =>
  ({ x: l.x, z: l.z, hw: l.w / 2, hd: l.d / 2, c: Math.cos(l.rot), s: Math.sin(l.rot) });

export const lmObb = (b: LmBox, pad: number): Obb =>
  ({ x: b.x, z: b.z, hw: b.w / 2 + pad, hd: b.d / 2 + pad, c: Math.cos(b.rot ?? 0), s: Math.sin(b.rot ?? 0) });

/** A box's corners in plan. */
export function obbCorners(o: Obb): [number, number][] {
  const out: [number, number][] = [];
  for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const lx = u * o.hw, lz = v * o.hd;
    out.push([o.x + lx * o.c + lz * o.s, o.z - lx * o.s + lz * o.c]);
  }
  return out;
}

/** Do two boxes come closer than `gap` (m) along every separating axis? (SAT: true = overlap) */
export function obbOverlap(a: Obb, b: Obb, gap = 0): boolean {
  const dx = b.x - a.x, dz = b.z - a.z;
  return !sep(a, b, dx, dz, a.c, -a.s, gap) && !sep(a, b, dx, dz, a.s, a.c, gap)
    && !sep(a, b, dx, dz, b.c, -b.s, gap) && !sep(a, b, dx, dz, b.s, b.c, gap);
}
function sep(a: Obb, b: Obb, dx: number, dz: number, ax: number, az: number, gap: number): boolean {
  const ra = a.hw * Math.abs(a.c * ax - a.s * az) + a.hd * Math.abs(a.s * ax + a.c * az);
  const rb = b.hw * Math.abs(b.c * ax - b.s * az) + b.hd * Math.abs(b.s * ax + b.c * az);
  return Math.abs(dx * ax + dz * az) >= ra + rb + gap;
}

/** Distance (m) from (x, z) to a box (0 inside). */
export function obbDist(o: Obb, x: number, z: number): number {
  const dx = x - o.x, dz = z - o.z;
  const lx = dx * o.c - dz * o.s, lz = dx * o.s + dz * o.c;
  const ex = Math.max(0, Math.abs(lx) - o.hw), ez = Math.max(0, Math.abs(lz) - o.hd);
  return Math.hypot(ex, ez);
}

/** Half extents of a box's axis-aligned bounds. */
const obbExt = (o: Obb): [number, number] =>
  [o.hw * Math.abs(o.c) + o.hd * Math.abs(o.s), o.hw * Math.abs(o.s) + o.hd * Math.abs(o.c)];

/** Two circles covering a lot: its two halves along its longer side, each by its half-diagonal.
 *  The check-only props and the clearance items use them. */
export function lotCircles(l: { x: number; z: number; w: number; d: number; rot: number }): { x: number; z: number; r: number }[] {
  const c = Math.cos(l.rot), s = Math.sin(l.rot);
  if (l.w >= l.d) {
    const r = Math.hypot(l.w / 2, l.d) / 2, o = l.w / 4;
    return [{ x: l.x - o * c, z: l.z + o * s, r }, { x: l.x + o * c, z: l.z - o * s, r }];
  }
  const r = Math.hypot(l.w, l.d / 2) / 2, o = l.d / 4;
  return [{ x: l.x - o * s, z: l.z - o * c, r }, { x: l.x + o * s, z: l.z + o * c, r }];
}

function polyDepth(c: Canal, x: number, z: number): number {
  const p = c.pts;
  let best = -Infinity;
  for (let i = 1; i < p.length; i++) {
    const [ax, az, aw] = p[i - 1], [bx, bz, bw] = p[i];
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
    best = Math.max(best, aw + (bw - aw) * t - Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}

/** How far into a canal (m): positive in the water, negative on the bank side. */
export function waterDepth(x: number, z: number): number {
  let best = -Infinity;
  for (const s of SHAPES) best = Math.max(best, canalDepth(s, x, z));
  return best;
}

/** The San Marco quarter: the Piazza, the Piazzetta and the Molo's head. */
const SAN_MARCO = { x0: -190, x1: 62, z0: -106, z1: 131 };
function sanMarcoDist(x: number, z: number) {
  const dx = Math.max(SAN_MARCO.x0 - x, 0, x - SAN_MARCO.x1), dz = Math.max(SAN_MARCO.z0 - z, 0, z - SAN_MARCO.z1);
  return Math.hypot(dx, dz);
}

/** The district's style (CITY.md §8.2): Gothic within 80 m of the Grand Canal, Renaissance within
 *  150 m of San Marco, houses elsewhere. */
export function styleAt(x: number, z: number): FabricLot['style'] {
  if (-polyDepth(GRAND, x, z) <= 80) return 'gothic';
  if (sanMarcoDist(x, z) <= 150) return 'renaissance';
  return 'house';
}

/** The warehouse quarters: the Zattere's strip and the Giudecca's east end. */
function warehouseZone(x: number, z: number) {
  if (x > -1000 && x < -330 && z > 150 && z < 200) return true;
  return x > -450 && z > 370 && z < 470 && inPoly(GIUDECCA, x, z);
}

function nearOpenZone(x: number, z: number, d: number) {
  return OPEN_ZONES.some((o) => x >= o.x0 - d && x <= o.x1 + d && z >= o.z0 - d && z <= o.z1 + d);
}

// ---------------------------------------------------------------- the route's index

/** The route's samples hashed on a 20 m grid, its distance field on 40 m blocks, and its flight spans. */
export class RouteIndex {
  readonly cell = 20;
  private grid = new Map<number, number[]>();
  readonly edge: Float32Array;
  readonly maxEdge: number;
  // coarse distance blocks
  readonly B = 40;
  bx0 = 0; bz0 = 0; bnx = 0; bnz = 0;
  block!: Float32Array;
  /** each block's nearest sample (of every 5th) */
  blockAt!: Int32Array;
  /** the ramp flight spans' samples */
  spans: { i0: number; i1: number; x0: number; x1: number; z0: number; z1: number }[] = [];

  constructor(readonly track: Track) {
    const n = track.n;
    this.edge = new Float32Array(n);
    let me = 0;
    for (let i = 0; i < n; i++) {
      this.edge[i] = track.halfW[i] + track.shoulder;
      me = Math.max(me, this.edge[i]);
      const k = this.key(Math.floor(track.x[i] / this.cell), Math.floor(track.z[i] / this.cell));
      let a = this.grid.get(k);
      if (!a) this.grid.set(k, (a = []));
      a.push(i);
    }
    this.maxEdge = me;
    // distance blocks (every 5th sample; a block's value is the distance from its centre)
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < n; i++) {
      x0 = Math.min(x0, track.x[i]); x1 = Math.max(x1, track.x[i]);
      z0 = Math.min(z0, track.z[i]); z1 = Math.max(z1, track.z[i]);
    }
    const R = FABRIC.reach + 2 * this.B;
    this.bx0 = Math.floor((x0 - R) / this.B) * this.B; this.bz0 = Math.floor((z0 - R) / this.B) * this.B;
    this.bnx = Math.ceil((x1 + R - this.bx0) / this.B); this.bnz = Math.ceil((z1 + R - this.bz0) / this.B);
    this.block = new Float32Array(this.bnx * this.bnz).fill(Infinity);
    this.blockAt = new Int32Array(this.bnx * this.bnz);
    const sx: number[] = [], sz: number[] = [];
    for (let i = 0; i < n; i += 5) { sx.push(track.x[i]); sz.push(track.z[i]); }
    for (let j = 0; j < this.bnz; j++) {
      const cz = this.bz0 + (j + 0.5) * this.B;
      for (let i = 0; i < this.bnx; i++) {
        const cx = this.bx0 + (i + 0.5) * this.B;
        let best = Infinity, at = 0;
        for (let k = 0; k < sx.length; k++) {
          const dx = sx[k] - cx, dz = sz[k] - cz, d = dx * dx + dz * dz;
          if (d < best) { best = d; at = k; }
        }
        this.block[j * this.bnx + i] = Math.sqrt(best);
        this.blockAt[j * this.bnx + i] = at * 5;
      }
    }
    for (const [from, to] of CLEAR.flightSpans[track.def.id] ?? []) {
      const i0 = Math.max(0, Math.floor(from / track.ds)), i1 = Math.min(n - 1, Math.ceil(to / track.ds));
      let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity;
      for (let i = i0; i <= i1; i++) {
        a = Math.min(a, track.x[i]); b = Math.max(b, track.x[i]); c = Math.min(c, track.z[i]); d = Math.max(d, track.z[i]);
      }
      this.spans.push({ i0, i1, x0: a, x1: b, z0: c, z1: d });
    }
  }

  private key(i: number, j: number) { return (i + 4096) * 8192 + (j + 4096); }

  /** About how far (m) from the route's centre line: the 40 m block's value (± 30 m). */
  roughDist(x: number, z: number): number {
    const i = Math.floor((x - this.bx0) / this.B), j = Math.floor((z - this.bz0) / this.B);
    if (i < 0 || j < 0 || i >= this.bnx || j >= this.bnz) return Infinity;
    return this.block[j * this.bnx + i];
  }

  /** About the nearest sample to (x, z) (the 40 m block's), or -1 out of range. */
  roughNearest(x: number, z: number): number {
    const i = Math.floor((x - this.bx0) / this.B), j = Math.floor((z - this.bz0) / this.B);
    if (i < 0 || j < 0 || i >= this.bnx || j >= this.bnz) return -1;
    return this.blockAt[j * this.bnx + i];
  }

  /** The smallest gap (m) from a circle to the corridor edge, searched within `reach` of it
   *  (Infinity when nothing is that near). The samples' own distances, as clearFailures measures. */
  gap(x: number, z: number, r: number, reach: number): number {
    const R = r + reach + this.maxEdge;
    const i0 = Math.floor((x - R) / this.cell), i1 = Math.floor((x + R) / this.cell);
    const j0 = Math.floor((z - R) / this.cell), j1 = Math.floor((z + R) / this.cell);
    const t = this.track;
    let best = Infinity;
    for (let i = i0; i <= i1; i++) {
      for (let j = j0; j <= j1; j++) {
        const a = this.grid.get(this.key(i, j));
        if (!a) continue;
        for (const k of a) {
          const g = Math.hypot(t.x[k] - x, t.z[k] - z) - this.edge[k] - r;
          if (g < best) best = g;
        }
      }
    }
    return best;
  }

  /** The nearest sample within `reach` of (x, z), or -1. */
  nearest(x: number, z: number, reach: number): number {
    const i0 = Math.floor((x - reach) / this.cell), i1 = Math.floor((x + reach) / this.cell);
    const j0 = Math.floor((z - reach) / this.cell), j1 = Math.floor((z + reach) / this.cell);
    const t = this.track;
    let best = reach * reach, at = -1;
    for (let i = i0; i <= i1; i++) {
      for (let j = j0; j <= j1; j++) {
        const a = this.grid.get(this.key(i, j));
        if (!a) continue;
        for (const k of a) {
          const dx = t.x[k] - x, dz = t.z[k] - z, d = dx * dx + dz * dz;
          if (d < best) { best = d; at = k; }
        }
      }
    }
    return at;
  }

  /** The smallest gap (m) from a circle to the corridor edge along any flight span (Infinity when none near). */
  spanGap(x: number, z: number, r: number): number {
    const t = this.track;
    let best = Infinity;
    for (const s of this.spans) {
      const m = r + this.maxEdge + 40;
      if (x < s.x0 - m || x > s.x1 + m || z < s.z0 - m || z > s.z1 + m) continue;
      for (let i = s.i0; i <= s.i1; i++) {
        const g = Math.hypot(t.x[i] - x, t.z[i] - z) - r - this.edge[i];
        if (g < best) best = g;
      }
    }
    return best;
  }
}

// ---------------------------------------------------------------- the layout

interface Placed { o: Obb; minx: number; maxx: number; minz: number; maxz: number }

const STATIC_OBBS: Obb[] = Object.values(LM).map((b) => lmObb(b, FABRIC.lmPad));
const ZONE_OBBS: Obb[] = OPEN_ZONES.map((z) => ({ x: (z.x0 + z.x1) / 2, z: (z.z0 + z.z1) / 2, hw: (z.x1 - z.x0) / 2, hd: (z.z1 - z.z0) / 2, c: 1, s: 0 }));
/** the tall named towers the campanili keep away from */
const TALL_LM = Object.values(LM).filter((b) => b.h >= 35);

interface Layout { lots: FabricLot[]; towers: CampanileSpot[]; index: RouteIndex; ms: number }

class Packer {
  private grid = new Map<number, Placed[]>();
  constructor(readonly cell: number) {}
  private key(i: number, j: number) { return (i + 4096) * 8192 + (j + 4096); }
  private cells(p: { minx: number; maxx: number; minz: number; maxz: number }, f: (k: number) => boolean | void) {
    const i0 = Math.floor(p.minx / this.cell), i1 = Math.floor(p.maxx / this.cell);
    const j0 = Math.floor(p.minz / this.cell), j1 = Math.floor(p.maxz / this.cell);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) if (f(this.key(i, j)) === true) return true;
    return false;
  }
  bounds(o: Obb, pad: number): Placed {
    const [ex, ez] = obbExt(o);
    return { o, minx: o.x - ex - pad, maxx: o.x + ex + pad, minz: o.z - ez - pad, maxz: o.z + ez + pad };
  }
  hits(o: Obb, gap: number): boolean {
    const p = this.bounds(o, gap);
    return this.cells(p, (k) => {
      const a = this.grid.get(k);
      if (!a) return false;
      for (const q of a) {
        if (q.maxx < p.minx || q.minx > p.maxx || q.maxz < p.minz || q.minz > p.maxz) continue;
        if (obbOverlap(o, q.o, gap)) return true;
      }
      return false;
    });
  }
  add(o: Obb) {
    const p = this.bounds(o, 0);
    this.cells(p, (k) => {
      let a = this.grid.get(k);
      if (!a) this.grid.set(k, (a = []));
      a.push(p);
    });
  }
}

/** land.ts's gardens (the Giardini di Castello and Sant'Elena), copied: the tests hold isFabric
 *  equal to baseBiome(x, z) === 'fabric'. */
const GARDEN_BOXES = [
  { x0: 700, x1: 950, z0: 20, z1: 125 },
  { x0: 950, x1: 1040, z0: -60, z1: 60 },
];
const bboxOf = (p: [number, number][]) => ({
  x0: Math.min(...p.map((q) => q[0])), x1: Math.max(...p.map((q) => q[0])),
  z0: Math.min(...p.map((q) => q[1])), z1: Math.max(...p.map((q) => q[1])),
});
const CITY_BOX = bboxOf(CITY), GIU_BOX = bboxOf(GIUDECCA), SG_BOX = bboxOf(SAN_GIORGIO);
const inB = (b: { x0: number; x1: number; z0: number; z1: number }, x: number, z: number) => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1;

/** baseBiome(x, z) === 'fabric', faster: the city's own built-up land (not water, a campo, a
 *  garden or another island's ground). */
export function isFabric(x: number, z: number): boolean {
  for (const o of OPEN_ZONES) if (inB(o, x, z)) return false;
  for (const g of GARDEN_BOXES) if (inB(g, x, z)) return false;
  if (inLm(LM.GR, x, z)) return false;
  let poly: 'city' | 'giu' | 'sg' | null = null;
  if (inB(CITY_BOX, x, z) && inPoly(CITY, x, z)) poly = 'city';
  else if (inB(GIU_BOX, x, z) && inPoly(GIUDECCA, x, z)) poly = z > 468 ? null : 'giu';
  else if (inB(SG_BOX, x, z) && inPoly(SAN_GIORGIO, x, z)) poly = 'sg';
  if (!poly) return false;
  return !inCanalFast(x, z);
}

/** The canals' segments on a 40 m grid: [ax, az, aw, bx, bz, bw] for every segment whose water
 *  reaches the cell. Built on first use. */
const CG = 40;
let canalGrid: Map<number, Float64Array[]> | null = null;
function inCanalFast(x: number, z: number): boolean {
  if (!canalGrid) {
    canalGrid = new Map();
    for (const c of [GRAND, ...RII]) {
      for (let i = 1; i < c.pts.length; i++) {
        const [ax, az, aw] = c.pts[i - 1], [bx, bz, bw] = c.pts[i];
        const m = Math.max(aw, bw) + 1, seg = new Float64Array([ax, az, aw, bx, bz, bw]);
        for (let gi = Math.floor((Math.min(ax, bx) - m) / CG); gi <= Math.floor((Math.max(ax, bx) + m) / CG); gi++) {
          for (let gj = Math.floor((Math.min(az, bz) - m) / CG); gj <= Math.floor((Math.max(az, bz) + m) / CG); gj++) {
            const k = (gi + 4096) * 8192 + gj + 4096;
            let a = canalGrid.get(k);
            if (!a) canalGrid.set(k, (a = []));
            a.push(seg);
          }
        }
      }
    }
  }
  const a = canalGrid.get((Math.floor(x / CG) + 4096) * 8192 + Math.floor(z / CG) + 4096);
  if (!a) return false;
  for (const g of a) {
    const ax = g[0], az = g[1], dx = g[3] - ax, dz = g[4] - az, l2 = dx * dx + dz * dz;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
    const ex = x - ax - dx * t, ez = z - az - dz * t, w = g[2] + (g[5] - g[2]) * t;
    if (ex * ex + ez * ez < w * w) return true;
  }
  return false;
}

/** The land test: every sample of the box (inset `inset` m, at most `step` m apart) lies in the
 *  city's own built-up biome. */
export function onFabricLand(o: Obb, inset: number, step: number): boolean {
  const hw = o.hw - inset, hd = o.hd - inset;
  const nu = Math.max(1, Math.ceil((2 * hw) / step)), nv = Math.max(1, Math.ceil((2 * hd) / step));
  if (!isFabric(o.x, o.z)) return false;
  // the perimeter first (where water shows up), then the inside
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i <= nu; i++) {
      for (let j = 0; j <= nv; j++) {
        const edge = i === 0 || j === 0 || i === nu || j === nv;
        if ((pass === 0) !== edge) continue;
        const lx = -hw + (2 * hw * i) / nu, lz = -hd + (2 * hd * j) / nv;
        const x = o.x + lx * o.c + lz * o.s, z = o.z - lx * o.s + lz * o.c;
        if (!isFabric(x, z)) return false;
      }
    }
  }
  return true;
}

class Builder {
  readonly lots: FabricLot[] = [];
  readonly towers: CampanileSpot[] = [];
  readonly pack = new Packer(FABRIC.hash);
  constructor(readonly ix: RouteIndex) {}

  /** The exclusions that don't depend on other lots: LM + 6, open zones, gate dress + 3. */
  excluded(o: Obb): boolean {
    for (const b of STATIC_OBBS) if (obbOverlap(o, b, 0)) return true;
    for (const z of ZONE_OBBS) if (obbOverlap(o, z, 0)) return true;
    for (const d of GATE_DRESS) if (obbDist(o, d.x, d.z) < d.r + FABRIC.dressPad) return true;
    return false;
  }

  /** The corridor, Volo and flight-span rules for a footprint's circles: null when it must not
   *  stand, else the height cap. */
  heightCap(circles: { x: number; z: number; r: number }[]): number | null {
    let cap = Infinity;
    for (const c of circles) {
      if (this.ix.gap(c.x, c.z, c.r, CLEAR.corridor + 2) < CLEAR.corridor + 0.15) return null;
      let glide = Infinity;
      for (const l of VOLO_LINES) glide = Math.min(glide, voloDist(l, c.x, c.z) - c.r);
      if (glide < CLEAR.glide + 0.2) return null;
      if (glide < CLEAR.tall + 0.2) cap = Math.min(cap, FABRIC.lowH);
      if (this.ix.spanGap(c.x, c.z, c.r) < CLEAR.beside + 0.2) cap = Math.min(cap, FABRIC.lowH);
    }
    return cap;
  }

  /** Try to place a lot; true when it stands. */
  tryLot(l: FabricLot, inset = 0.4): boolean {
    if (this.ix.roughDist(l.x, l.z) > FABRIC.reach) return false;
    const o = lotObb(l);
    if (this.pack.hits(o, FABRIC.gap)) return false;
    if (this.excluded(o)) return false;
    const cap = this.heightCap(lotCircles(l));
    if (cap === null) return false;
    if (!onFabricLand(o, inset, 8)) return false;
    if (l.h > cap) l.h = cap;
    l.style = styleAt(l.x, l.z);
    this.pack.add(o);
    this.lots.push(l);
    return true;
  }

  // ---- 1. the campanili
  campanili() {
    const ix = this.ix;
    const cands: { x: number; z: number; k: number }[] = [];
    const G = 50;
    const ni = Math.ceil((ix.bnx * ix.B) / G), nj = Math.ceil((ix.bnz * ix.B) / G);
    for (let j = 0; j < nj; j++) {
      for (let i = 0; i < ni; i++) {
        const x = ix.bx0 + (i + 0.2 + 0.6 * hash3(i, j, 11)) * G, z = ix.bz0 + (j + 0.2 + 0.6 * hash3(i, j, 12)) * G;
        const d = ix.roughDist(x, z);
        if (d < 40 || d > 560) continue;
        cands.push({ x, z, k: hash3(i, j, 13) });
      }
    }
    cands.sort((a, b) => a.k - b.k);
    const tops: CampanileSpot['top'][] = ['pyramid', 'cone', 'octcone', 'cupola'];
    for (const spacing of [230, 180, 140, 110]) {
      for (const c of cands) {
        if (this.towers.length >= FABRIC.towers) return;
        if (this.towers.some((t) => Math.hypot(t.x - c.x, t.z - c.z) < spacing)) continue;
        if (Math.hypot(c.x - LM.BT.x, c.z - LM.BT.z) < FABRIC.towerFromBT) continue;
        if (TALL_LM.some((b) => Math.hypot(c.x - b.x, c.z - b.z) < 90)) continue;
        const h = Math.round(lerp(35, 60, hash3(c.x, c.z, 14)));
        const w = Math.round(lerp(6, 8.5, hash3(c.x, c.z, 15)) * 2) / 2;
        const top = tops[Math.floor(hash3(c.x, c.z, 16) * 4) % 4];
        // the belfry's cornice reaches out to about w/2 + 0.4
        const o: Obb = { x: c.x, z: c.z, hw: w / 2 + 0.4, hd: w / 2 + 0.4, c: 1, s: 0 };
        const r = Math.SQRT2 * o.hw;
        if (this.excluded(o) || this.pack.hits(o, 4)) continue;
        // every campanile is tall: 28.6 m + r from the Volo lines, 20 m beside the flight spans
        let glide = Infinity;
        for (const l of VOLO_LINES) glide = Math.min(glide, voloDist(l, c.x, c.z) - r);
        if (glide < CLEAR.tall + 1) continue;
        if (ix.spanGap(c.x, c.z, r) < CLEAR.beside + 1) continue;
        if (ix.gap(c.x, c.z, r, 20) < 14) continue;
        if (!onFabricLand({ ...o, hw: o.hw + 3, hd: o.hd + 3 }, 0, 3)) continue;
        this.pack.add(o);
        this.towers.push({ x: c.x, z: c.z, w, h, top });
      }
    }
  }

  // ---- 2. canal frontages
  canalFronts() {
    const out: FabricLot[] = [];
    for (const canal of [GRAND, ...RII]) {
      const grand = canal === GRAND;
      const p = canal.pts;
      for (let si = 1; si < p.length; si++) {
        const [ax, az, aw] = p[si - 1], [bx, bz, bw] = p[si];
        const L = Math.hypot(bx - ax, bz - az);
        const tx = (bx - ax) / L, tz = (bz - az) / L;
        for (const side of [-1, 1]) {
          // n: from the canal's centre out to this bank; the lot's front looks back along -n
          const nx = -tz * side, nz = tx * side;
          let u = 2 + 3 * hash3(si, side, canal.id.length);
          let k = 0;
          while (u < L - 4) {
            const hsh = hash3(ax + u * tx, az + u * tz, 21 + side);
            const palazzo = grand || hsh < 0.5;
            const w = palazzo ? (grand ? lerp(16, 24, hash3(u, si, 22)) : lerp(13, 19, hash3(u, si, 22))) : lerp(7, 12, hash3(u, si, 23));
            const d = palazzo ? (grand ? lerp(14, 20, hash3(u, si, 24)) : lerp(12, 16, hash3(u, si, 24))) : lerp(9, 12, hash3(u, si, 25));
            if (u + w > L - 1) break;
            const um = u + w / 2;
            const hwm = lerp(aw, bw, um / L);
            const off = hwm - FABRIC.waterFront + d / 2;
            const cx = ax + tx * um + nx * off, cz = az + tz * um + nz * off;
            // front (local +z, which turns to (sin, cos)) = -n
            const rot = Math.atan2(-nx, -nz);
            const lot: FabricLot = {
              x: cx, z: cz, w, d, rot,
              h: palazzo ? lerp(16, 22, hash3(cx, cz, 26)) : lerp(10, 14, hash3(cx, cz, 26)),
              type: palazzo ? 'palazzo' : 'casa', style: 'house', tint: hash3(cx, cz, 27), front: 'canal',
            };
            // the front's middle must sit on the quay wall line (± 0.1 m)
            const fx = cx - nx * (d / 2), fz = cz - nz * (d / 2);
            const ok = Math.abs(waterDepth(fx, fz) - FABRIC.waterFront) <= 0.08 && this.tryLot(lot, 0.6);
            if (ok) out.push(lot);
            u += ok ? w + FABRIC.gap + 0.05 + (hash3(u, k, 28) < 0.15 ? 3 + 3 * hash3(u, k, 29) : 0) : 3;
            k++;
          }
        }
      }
    }
    return out;
  }

  // ---- 3. street frontages
  streetFronts() {
    const t = this.ix.track;
    const out: FabricLot[] = [];
    const n = t.n, last = t.closed ? n : t.raceEnd + 1;
    for (const side of [-1, 1]) {
      let s = 4 * hash3(side, 1, 31);
      let k = 0;
      while (s < last * t.ds - 6) {
        const i = Math.min(n - 1, Math.floor(s / t.ds));
        const x0 = t.x[i], z0 = t.z[i];
        const px = x0 + t.rx[i] * side * 30, pz = z0 + t.rz[i] * side * 30;
        if (naturalHeight(px, pz) < 0 && naturalHeight(x0 + t.rx[i] * side * 16, z0 + t.rz[i] * side * 16) < 0) { s += 6; continue; }
        const hsh = hash3(x0, z0, 32 + side);
        const wz = warehouseZone(px, pz);
        const nearWater = waterDepth(px, pz) > -25;
        const campo = nearOpenZone(x0 + t.rx[i] * side * 25, z0 + t.rz[i] * side * 25, 20);
        const type: FabricLot['type'] = wz && hsh < 0.6 ? 'warehouse' : hsh < ((nearWater || campo) ? 0.55 : 0.3) ? 'palazzo' : 'casa';
        const w = type === 'casa' ? lerp(7, 12, hash3(s, k, 34)) : lerp(14, 20, hash3(s, k, 33));
        const d = type === 'palazzo' ? lerp(13, 18, hash3(s, k, 35)) : type === 'warehouse' ? lerp(20, 26, hash3(s, k, 35)) : lerp(9, 12, hash3(s, k, 36));
        const im = Math.min(n - 1, Math.floor((s + w / 2) / t.ds));
        const edge = t.halfW[im] + t.shoulder;
        const circ = w >= d ? Math.hypot(w / 2, d) / 2 : Math.hypot(w, d / 2) / 2 + d / 4;
        const off = edge + CLEAR.corridor + 0.4 + circ + 0.4 * hash3(s, k, 37);
        const rx = t.rx[im] * side, rz = t.rz[im] * side;
        const cx = t.x[im] + rx * off, cz = t.z[im] + rz * off;
        const rot = Math.atan2(-rx, -rz);
        const lot: FabricLot = {
          x: cx, z: cz, w, d, rot,
          h: type === 'palazzo' ? lerp(16, 22, hash3(cx, cz, 38)) : type === 'warehouse' ? lerp(10, 13, hash3(cx, cz, 38)) : lerp(10, 14, hash3(cx, cz, 38)),
          type, style: 'house', tint: hash3(cx, cz, 39), front: 'street',
        };
        const ok = this.tryLot(lot);
        if (ok) out.push(lot);
        s += ok ? w + FABRIC.gap + 0.1 : 3;
        k++;
      }
    }
    return out;
  }

  // ---- 4. rows behind the fronts
  rowsBehind(fronts: FabricLot[], rows: number) {
    let layer = fronts;
    for (let r = 0; r < rows; r++) {
      const next: FabricLot[] = [];
      for (const f of layer) {
        const c = Math.cos(f.rot), s = Math.sin(f.rot);
        const alley = r % 2 === 0 ? lerp(2.5, 3.5, hash3(f.x, f.z, 41)) : lerp(4, 6, hash3(f.x, f.z, 42));
        // split a wide front into two houses behind
        const parts = f.w > 15 ? 2 : 1;
        for (let p = 0; p < parts; p++) {
          const w = (f.w - FABRIC.gap * (parts - 1)) / parts - 0.1;
          const d = lerp(8.5, 12, hash3(f.x + p, f.z, 43 + r));
          const along = parts === 1 ? 0 : (p === 0 ? -1 : 1) * (w / 2 + FABRIC.gap / 2);
          const back = f.d / 2 + alley + d / 2;
          // local +x = (c, -s); local +z (the front) = (s, c): behind is -(s, c)
          const cx = f.x + c * along - s * back, cz = f.z - s * along - c * back;
          const wz = warehouseZone(cx, cz);
          const lot: FabricLot = {
            x: cx, z: cz, w, d, rot: f.rot,
            h: lerp(10, 14, hash3(cx, cz, 44)),
            type: wz && hash3(cx, cz, 45) < 0.4 ? 'warehouse' : 'casa',
            style: 'house', tint: hash3(cx, cz, 46),
          };
          if (lot.type === 'warehouse') lot.h = lerp(10, 12.5, hash3(cx, cz, 47));
          if (this.tryLot(lot)) next.push(lot);
        }
      }
      layer = next;
    }
  }

  // ---- 5. the fill: every grid point within farFrom m of the route, then a share of the points
  // beyond, so the lots come to about FABRIC.target (CITY.md §8.2, §17.2: fewer lots far out)
  fill(spacing: number) {
    const ix = this.ix;
    const nx = Math.ceil((ix.bnx * ix.B) / spacing), nz = Math.ceil((ix.bnz * ix.B) / spacing);
    const near: [number, number, number, number][] = [], far: [number, number, number, number][] = [];
    for (let j = 0; j < nz; j++) {
      for (let i = 0; i < nx; i++) {
        const x = ix.bx0 + (i + 0.5) * spacing + (hash3(i, j, 51) - 0.5) * spacing * 0.35;
        const z = ix.bz0 + (j + 0.5) * spacing + (hash3(i, j, 52) - 0.5) * spacing * 0.35;
        const rd = ix.roughDist(x, z);
        if (rd > FABRIC.reach) continue;
        if (!isFabric(x, z)) continue;
        (rd > FABRIC.farFrom ? far : near).push([x, z, i, j]);
      }
    }
    for (const p of near) this.fillAt(...p);
    // about 80 % of the far points that reach this far take a lot
    const keep = Math.max(0.08, Math.min(1, (FABRIC.target - this.lots.length) / (0.8 * Math.max(1, far.length))));
    for (const p of far) if (hash3(p[2], p[3], 50) < keep) this.fillAt(...p);
  }

  private fillAt(x: number, z: number, i: number, j: number) {
    const rot = this.alignAt(x, z) + (hash3(i, j, 53) < 0.5 ? 0 : Math.PI / 2);
    const wz = warehouseZone(x, z);
    const campo = nearOpenZone(x, z, 22);
    for (let tryk = 0; tryk < 3; tryk++) {
      const big = tryk === 0;
      const type: FabricLot['type'] = wz && big && hash3(x, z, 54) < 0.4 ? 'warehouse' : campo && big && hash3(x, z, 55) < 0.5 ? 'palazzo' : 'casa';
      const w = type !== 'casa' ? lerp(14, 18, hash3(x, z, 56)) : big ? lerp(9, 13, hash3(x, z, 57)) : tryk === 1 ? lerp(7, 9, hash3(x, z, 58)) : 6;
      const d = type === 'palazzo' ? lerp(13, 17, hash3(x, z, 59)) : type === 'warehouse' ? lerp(18, 24, hash3(x, z, 59)) : big ? lerp(10, 13, hash3(x, z, 60)) : tryk === 1 ? lerp(8, 10, hash3(x, z, 61)) : 7;
      const lot: FabricLot = {
        x, z, w, d, rot,
        h: type === 'palazzo' ? lerp(16, 20, hash3(x, z, 62)) : type === 'warehouse' ? lerp(10, 12.5, hash3(x, z, 62)) : lerp(10, 14, hash3(x, z, 62)),
        type, style: 'house', tint: hash3(x, z, 63),
      };
      if (this.tryLot(lot)) return;
    }
  }

  /** The yaw that lines a lot up with its nearest canal (within 120 m) or else the route. */
  alignAt(x: number, z: number): number {
    const y = canalYaw(x, z, 120);
    if (y !== null) return y;
    const k = this.ix.roughNearest(x, z);
    // local +x along the road's tangent: (cos, -sin) = (tx, tz)
    return k >= 0 ? Math.atan2(-this.ix.track.tz[k], this.ix.track.tx[k]) : 0;
  }
}

/** The yaw that lines a box up with its nearest canal within `reach` m (its local +x along the
 *  canal), or null. */
export function canalYaw(x: number, z: number, reach: number): number | null {
  let best = reach, dir: [number, number] | null = null;
  for (const s of SHAPES) {
    if (x < s.minx - reach || x > s.maxx + reach || z < s.minz - reach || z > s.maxz + reach) continue;
    const p = s.c.pts;
    for (let i = 1; i < p.length; i++) {
      const [ax, az, aw] = p[i - 1], [bx, bz] = p[i];
      const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
      const d = Math.hypot(x - ax - dx * t, z - az - dz * t) - aw;
      if (d < best) { best = d; const l = Math.sqrt(l2); dir = [dx / l, dz / l]; }
    }
  }
  return dir ? Math.atan2(-dir[1], dir[0]) : null;
}

const cache = new WeakMap<Track, Layout>();
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

function layout(track: Track): Layout {
  let l = cache.get(track);
  if (l) return l;
  const t0 = now();
  const ix = new RouteIndex(track);
  const b = new Builder(ix);
  b.campanili();
  const canal = b.canalFronts();
  const street = b.streetFronts();
  b.rowsBehind([...canal, ...street], FABRIC.rows);
  b.fill(FABRIC.fill);
  l = { lots: b.lots, towers: b.towers, index: ix, ms: now() - t0 };
  cache.set(track, l);
  return l;
}

/** Milliseconds the layout took for this track (0 until it has run). */
export function fabricLayoutMs(track: Track): number {
  return cache.get(track)?.ms ?? 0;
}

/** The route's index the layout used (for the art and the tests). */
export function fabricIndex(track: Track): RouteIndex {
  return layout(track).index;
}

export function fabricLots(track: Track): FabricLot[] {
  return layout(track).lots;
}

export function campanili(track: Track): CampanileSpot[] {
  return layout(track).towers;
}

/** The circle a campanile's footprint fits in (its belfry's cornice included). */
export const towerRadius = (t: CampanileSpot) => Math.SQRT2 * (t.w / 2 + 0.4);

/** Is a lot within `FABRIC.register` m of the corridor? (its circles' gap to the corridor edge) */
export function lotNearRoad(ix: RouteIndex, l: FabricLot, d: number = FABRIC.register): boolean {
  return lotCircles(l).some((c) => ix.gap(c.x, c.z, c.r, d + 1) <= d);
}

/** The lots and campanili within 40 m of a corridor, as check-only props (kinds `fabric` and
 *  `campanile`): two circles a lot, with its real height. */
export function fabricChecks(track: Track): FixedProp[] {
  const L = layout(track);
  const out: FixedProp[] = [];
  for (const l of L.lots) {
    if (!lotNearRoad(L.index, l)) continue;
    for (const c of lotCircles(l)) out.push({ kind: 'fabric', x: c.x, z: c.z, rot: l.rot, radius: c.r, height: l.h });
  }
  for (const t of L.towers) {
    const r = towerRadius(t);
    if (L.index.gap(t.x, t.z, r, FABRIC.register + 1) > FABRIC.register) continue;
    out.push({ kind: 'campanile', x: t.x, z: t.z, rot: 0, radius: r, height: t.h });
  }
  return out;
}

/** Everything fabricLayout.ts places, for the clearance rules: every lot's two circles and every
 *  campanile, registered where fabricChecks registers them. */
export function clearItems(track: Track): ClearItem[] {
  const L = layout(track);
  const out: ClearItem[] = [];
  L.lots.forEach((l, k) => {
    const registered = lotNearRoad(L.index, l);
    for (const c of lotCircles(l)) out.push({ name: `lot ${k}`, x: c.x, z: c.z, r: c.r, h: l.h, ...(registered ? { registered } : {}) });
  });
  L.towers.forEach((t, k) => {
    const r = towerRadius(t);
    const registered = L.index.gap(t.x, t.z, r, FABRIC.register + 1) <= FABRIC.register;
    out.push({ name: `campanile ${k}`, x: t.x, z: t.z, r, h: t.h, ...(registered ? { registered } : {}) });
  });
  return out;
}
