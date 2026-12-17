// New York's city lots (P2: CITY.md 8.1, LANDMARKS 2.4 and 5). Seeded: every run and both routes
// build the same city. Two passes: first the frontage rows along both race roads (a common building
// line a few metres behind the corridor, facing the road: the canyon), then the zone grids behind
// them (18 m streets, two rows of lots per block). Every lot passes the nine rules below (P2's audit
// re-checks them with the engine's own corridor distance). Lots within 900 m of a road get full L0
// detail; beyond that, out to 1.6 km, only L1 boxes (the far skyline does the rest).
// Pure TS (no three.js): trees.ts reads it for the ground-use grid.

import { Track } from '../../world/track';
import { mulberry32, hash2 } from '../../core/rng';
import { nyNaturalHeight, nyZoneAt, manhattanLand, brooklynLand, type NyZone } from './land';
import { ROUTES } from './routes';
import { CHECK_RECTS } from './checks';
import { BEDS, CROWD_GROUPS, EL, LUMEN_GATE, PLACES } from './places';
import { skylinePlan } from './art/skyline';

export interface Lot {
  /** centre (m) */
  x: number; z: number;
  /** street face width and depth (m) */
  frontage: number; depth: number;
  /** yaw of the street face's outward normal (rad, atan2(dx, dz)) */
  heading: number;
  zone: NyZone;
  /** roof height above the ground (m) */
  height: number;
  /** a wharf yard left unbuilt */
  open?: boolean;
  /** faces a race road (gets the frontage detail; no tree pit in front) */
  facesRace?: boolean;
  /** archetype name (P2's recipes) */
  type?: string;
  seed?: number;
  /** ground under the lot (m; the lowest corner, so nothing floats) */
  y?: number;
  /** plan distance from the lot's centre to the nearer race road's centre line (m) */
  roadDist?: number;
  /** the canyon: a Ropewalk Street frontage lot (sprint s 0-502) */
  canyon?: boolean;
}

export type Archetype = 'warehouse' | 'tenement' | 'castiron' | 'brownstone' | 'limestone' | 'deco' | 'glass' | 'shop' | 'yard';

export const LOT_RULES = { street: 18, raceClear: 4, glideClear: 12.6, tallGlideClear: 31, structureClear: 6, bedClear: 2 };

/** Detail reach: L0 lots within `l0` of either road's centre line, L1 boxes out to `l1`. */
export const LOT_REACH = { l0: 900, l1: 1600 };
/** The canyon's building line: this far behind the corridor edge (rule 4 wants 4-6 m). */
const CANYON_LINE = 5;
/** Elsewhere the frontage rows stand this far behind the corridor edge. */
const FRONT_LINE = 5.5;
/** Ropewalk Street: sprint s 0-502, lots east to x 820. */
export const CANYON = { route: 'newyork-rainlight', from: 0, to: 502, east: 820 };
/** Iron Avenue (under the El): shops of two to four storeys. */
export const IRON_AVENUE = { x: EL.x, half: 45, z0: EL.z0, z1: EL.z1, hmin: 7.5, hmax: 15 };

interface ZoneRule { block: [number, number]; lot: number; hmin: number; hmax: number; mix: [Archetype, number][]; keep: number }
const ZONES: Partial<Record<NyZone, ZoneRule>> = {
  wharf: { block: [120, 90], lot: 30, hmin: 12, hmax: 34, mix: [['warehouse', 1]], keep: 1 },
  brooklyn: { block: [90, 70], lot: 24, hmin: 12, hmax: 30, mix: [['tenement', 6], ['warehouse', 3], ['brownstone', 2]], keep: 0.9 },
  heights: { block: [110, 60], lot: 36, hmin: 13, hmax: 17, mix: [['brownstone', 4], ['tenement', 1]], keep: 1 },
  civic: { block: [110, 80], lot: 50, hmin: 30, hmax: 80, mix: [['limestone', 3], ['deco', 2]], keep: 1 },
  manhattan: { block: [80, 200], lot: 30, hmin: 18, hmax: 80, mix: [['tenement', 4], ['castiron', 4], ['limestone', 2]], keep: 0.95 },
  midtown: { block: [80, 200], lot: 50, hmin: 80, hmax: 330, mix: [['deco', 4], ['glass', 4], ['limestone', 3]], keep: 0.9 },
  downtown: { block: [90, 140], lot: 50, hmin: 60, hmax: 300, mix: [['glass', 5], ['limestone', 4], ['deco', 2]], keep: 0.9 },
};
/** The share of wharf yards left open (LANDMARKS 5 keeps 45 %). */
export const WHARF_OPEN = 0.55;

// --------------------------------------------------------------------------------------------
// geometry helpers (oriented rectangles: local +z is the street face, yaw = heading)

export interface Rect { x: number; z: number; hw: number; hd: number; c: number; s: number }
export const rectOf = (l: { x: number; z: number; frontage: number; depth: number; heading: number }, grow = 0): Rect =>
  ({ x: l.x, z: l.z, hw: l.frontage / 2 + grow, hd: l.depth / 2 + grow, c: Math.cos(l.heading), s: Math.sin(l.heading) });

/** The rectangle's four corners (world x, z). */
export function corners(r: Rect): [number, number][] {
  const out: [number, number][] = [];
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const lx = a * r.hw, lz = b * r.hd;
    out.push([r.x + lx * r.c + lz * r.s, r.z - lx * r.s + lz * r.c]);
  }
  return out;
}

/** Signed plan distance from a point to the rectangle (negative inside). */
export function rectDist(r: Rect, px: number, pz: number): number {
  const dx = px - r.x, dz = pz - r.z;
  const lx = Math.abs(dx * r.c - dz * r.s), lz = Math.abs(dx * r.s + dz * r.c);
  const ex = lx - r.hw, ez = lz - r.hd;
  if (ex <= 0 && ez <= 0) return Math.max(ex, ez);
  return Math.hypot(Math.max(ex, 0), Math.max(ez, 0));
}

function segPoint(ax: number, az: number, bx: number, bz: number, px: number, pz: number) {
  const vx = bx - ax, vz = bz - az, l2 = vx * vx + vz * vz;
  const t = l2 > 0 ? Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / l2)) : 0;
  return Math.hypot(px - ax - vx * t, pz - az - vz * t);
}
function segsCross(a: [number, number], b: [number, number], c: [number, number], d: [number, number]) {
  const o = (p: [number, number], q: [number, number], r: [number, number]) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
}
/** Plan distance from a segment to the rectangle (0 when they touch). */
export function rectSegDist(r: Rect, a: [number, number], b: [number, number]): number {
  let best = Math.max(0, Math.min(rectDist(r, a[0], a[1]), rectDist(r, b[0], b[1])));
  if (best === 0) return 0;
  const k = corners(r);
  for (let i = 0; i < 4; i++) {
    if (segsCross(a, b, k[i], k[(i + 1) % 4])) return 0;
    best = Math.min(best, segPoint(a[0], a[1], b[0], b[1], k[i][0], k[i][1]));
  }
  return best;
}

/** Do two rectangles overlap (separating-axis test)? */
export function rectsOverlap(p: Rect, q: Rect): boolean {
  const axes: [number, number][] = [[p.c, -p.s], [p.s, p.c], [q.c, -q.s], [q.s, q.c]];
  const dx = q.x - p.x, dz = q.z - p.z;
  for (const [ax, az] of axes) {
    const rp = p.hw * Math.abs(ax * p.c - az * p.s) + p.hd * Math.abs(ax * p.s + az * p.c);
    const rq = q.hw * Math.abs(ax * q.c - az * q.s) + q.hd * Math.abs(ax * q.s + az * q.c);
    if (Math.abs(dx * ax + dz * az) >= rp + rq) return false;
  }
  return true;
}

/** An axis-aligned keep-out (w along x, d along z) as a Rect. */
const box = (x: number, z: number, w: number, d: number): Rect => ({ x, z, hw: w / 2, hd: d / 2, c: 1, s: 0 });

// --------------------------------------------------------------------------------------------
// the roads, the glides and the keep-outs (shared with the audit)

export interface RoadIndex {
  tracks: Track[];
  /** samples: x, z, corridor half-width (halfW + shoulder), bridge flag, track index, s */
  sx: Float32Array; sz: Float32Array; corr: Float32Array; br: Uint8Array; ti: Uint8Array; ss: Float32Array;
  cells: Map<number, number[]>;
  glides: [[number, number], [number, number]][];
  /** coarse distance to the nearest road centre line, 40 m cells */
  far: { x0: number; z0: number; nx: number; nz: number; d: Float32Array };
}
const CELL = 32;
const key = (i: number, j: number) => i * 65536 + j;

let ROADS: RoadIndex | null = null;
/** Both routes' samples in a hash (built once). */
export function roadIndex(): RoadIndex {
  if (ROADS) return ROADS;
  const tracks = Object.keys(ROUTES).map((id) => new Track(ROUTES[id]()));
  const n = tracks.reduce((s, t) => s + t.n, 0);
  const sx = new Float32Array(n), sz = new Float32Array(n), corr = new Float32Array(n), ss = new Float32Array(n);
  const br = new Uint8Array(n), ti = new Uint8Array(n);
  const cells = new Map<number, number[]>();
  let k = 0;
  tracks.forEach((t, it) => {
    for (let i = 0; i < t.n; i++, k++) {
      sx[k] = t.x[i]; sz[k] = t.z[i]; corr[k] = t.halfW[i] + t.shoulder; br[k] = t.bridge[i]; ti[k] = it; ss[k] = i * t.ds;
      const kk = key(Math.floor(t.x[i] / CELL), Math.floor(t.z[i] / CELL));
      let a = cells.get(kk);
      if (!a) cells.set(kk, (a = []));
      a.push(k);
    }
  });
  const glides: RoadIndex['glides'] = [];
  for (const t of tracks) for (const g of t.gates) glides.push([[g.start[0], g.start[2]], [g.target[0], g.target[2]]]);
  // coarse distance grid over everything within reach of a road
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let i = 0; i < n; i++) { x0 = Math.min(x0, sx[i]); x1 = Math.max(x1, sx[i]); z0 = Math.min(z0, sz[i]); z1 = Math.max(z1, sz[i]); }
  const R = LOT_REACH.l1 + 100, G = 40;
  x0 -= R; z0 -= R; x1 += R; z1 += R;
  const nx = Math.ceil((x1 - x0) / G), nz = Math.ceil((z1 - z0) / G);
  const d = new Float32Array(nx * nz).fill(Infinity);
  const sub: number[] = [];
  for (let i = 0; i < n; i += 5) sub.push(i);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const px = x0 + (i + 0.5) * G, pz = z0 + (j + 0.5) * G;
    let b = Infinity;
    for (const q of sub) { const dd = (sx[q] - px) ** 2 + (sz[q] - pz) ** 2; if (dd < b) b = dd; }
    d[j * nx + i] = Math.sqrt(b);
  }
  ROADS = { tracks, sx, sz, corr, br, ti, ss, cells, glides, far: { x0, z0, nx, nz, d } };
  return ROADS;
}

/** About how far (x, z) is from the nearer road's centre line (m; ±30 m). */
export function roadDistance(x: number, z: number): number {
  const f = roadIndex().far;
  const i = Math.floor((x - f.x0) / 40), j = Math.floor((z - f.z0) / 40);
  if (i < 0 || j < 0 || i >= f.nx || j >= f.nz) return Infinity;
  return f.d[j * f.nx + i];
}

/** Each road sample near the rectangle (within `reach` of its bounding circle). */
function forSamplesNear(r: Rect, reach: number, fn: (k: number) => void) {
  const R = roadIndex();
  const rad = Math.hypot(r.hw, r.hd) + reach;
  const i0 = Math.floor((r.x - rad) / CELL), i1 = Math.floor((r.x + rad) / CELL);
  const j0 = Math.floor((r.z - rad) / CELL), j1 = Math.floor((r.z + rad) / CELL);
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
    const a = R.cells.get(key(i, j));
    if (a) for (const k of a) fn(k);
  }
}

/** The smallest gap from the rectangle to either road's corridor edge (m), exact for gaps under
 *  about `reach` (beyond it a lower bound or Infinity); `bridgeExtra` is added to the corridor on
 *  bridge samples (decks and arches). */
export function corridorGap(r: Rect, bridgeExtra = 0, reach = 24): number {
  const R = roadIndex();
  let best = Infinity;
  forSamplesNear(r, reach, (k) => {
    const g = rectDist(r, R.sx[k], R.sz[k]) - R.corr[k] - (R.br[k] ? bridgeExtra : 0);
    if (g < best) best = g;
  });
  return best;
}

/** The structures' footprints (w along x, d along z), each kept `structureClear` away. */
export const KEEP_OUT: { name: string; r: Rect; rad?: number }[] = [
  ...CHECK_RECTS.map((c) => ({ name: c.kind, r: box(c.x, c.z, c.w, c.d) })),
  ...PLACES.filter((p) => p.id !== 'lighthouse').map((p) => ({ name: p.id, r: box(p.x, p.z, p.w, p.d) })),
  { name: 'lumen-gate-n', r: box(LUMEN_GATE.x, LUMEN_GATE.z + LUMEN_GATE.towerZ[0], LUMEN_GATE.tower, LUMEN_GATE.tower) },
  { name: 'lumen-gate-s', r: box(LUMEN_GATE.x, LUMEN_GATE.z + LUMEN_GATE.towerZ[1], LUMEN_GATE.tower, LUMEN_GATE.tower) },
  { name: 'the El', r: box(EL.x, (EL.z0 + EL.z1) / 2, 34, EL.z1 - EL.z0) },
  { name: 'the bridge and approaches', r: box(135, 0, 1310, 40) },
  { name: 'the Quay spur', r: box(285, 30, 10, 120) },
  { name: 'Cedar Lane cab queues', r: box(-840, 300, 10, 80) },
];
/** The crowds' standing room (kept clear by `crowdClear`; they stand on the sidewalks). */
export const CROWD_KEEP: { name: string; r: Rect }[] = CROWD_GROUPS.filter((g) => g.y === undefined && !g.onFerry).map((g) => ({ name: `crowd ${g.id}`, r: box(g.x, g.z, g.w, g.d) }));
const CROWD_CLEAR = 0.5;
/** Lots keep this far from the far skyline's towers. */
const SKY_CLEAR = 3;

const ZONE_NAMES: NyZone[] = ['river', 'wharf', 'heights', 'brooklyn', 'civic', 'lumen', 'midtown', 'downtown', 'manhattan', 'cliffs', 'farshore'];
let ZONE_GRID: Int8Array | null = null;
/** The zone at (x, z), looked up on a lazily filled 40 m grid (the grid fill's block test only). */
function zoneCached(x: number, z: number): NyZone {
  const f = roadIndex().far;
  const i = Math.floor((x - f.x0) / 40), j = Math.floor((z - f.z0) / 40);
  if (i < 0 || j < 0 || i >= f.nx || j >= f.nz) return nyZoneAt(x, z);
  if (!ZONE_GRID) ZONE_GRID = new Int8Array(f.nx * f.nz).fill(-1);
  const k = j * f.nx + i;
  if (ZONE_GRID[k] < 0) ZONE_GRID[k] = ZONE_NAMES.indexOf(nyZoneAt(f.x0 + (i + 0.5) * 40, f.z0 + (j + 0.5) * 40));
  return ZONE_NAMES[ZONE_GRID[k]];
}

let BED_PTS: [number, number][] | null = null;
let BED_HASH: Map<number, [number, number][]> | null = null;
/** The bed squares within reach of (x, z). */
function bedsNear(x: number, z: number): [number, number][] {
  if (!BED_HASH) {
    BED_HASH = new Map();
    for (const p of bedPoints()) {
      const k = key(Math.floor(p[0] / 64), Math.floor(p[1] / 64));
      let a = BED_HASH.get(k);
      if (!a) BED_HASH.set(k, (a = []));
      a.push(p);
    }
  }
  const out: [number, number][] = [];
  const i0 = Math.floor(x / 64), j0 = Math.floor(z / 64);
  for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) { const a = BED_HASH.get(key(i, j)); if (a) out.push(...a); }
  return out;
}
/** The beds' 3 m squares (centres), as trees.ts stamps them. */
export function bedPoints(): [number, number][] {
  if (BED_PTS) return BED_PTS;
  const R = roadIndex();
  const out: [number, number][] = [];
  for (const bed of BEDS) {
    const t = R.tracks.find((tr) => tr.def.id === bed.route)!;
    for (let s = bed.from; s <= bed.to; s += 2) {
      const i = Math.round(s / t.ds) % t.n;
      for (const side of bed.side === 0 ? [-1, 1] : [bed.side]) {
        for (let lat = bed.lat[0]; lat <= bed.lat[1]; lat += 2) out.push([t.x[i] + t.rx[i] * lat * side, t.z[i] + t.rz[i] * lat * side]);
      }
    }
  }
  BED_PTS = out;
  return out;
}

/** Land under the rectangle and `pad` around it: true if every probe is dry (height >= 0.5). */
export function onLand(r: Rect, pad: number): boolean {
  // well inland (the shores are the only water): nothing to probe
  if (Math.max(manhattanLand(r.x, r.z), brooklynLand(r.x, r.z)) > Math.hypot(r.hw, r.hd) + pad + 5) return true;
  const g = { ...r, hw: r.hw + pad, hd: r.hd + pad };
  const probes: [number, number][] = [[r.x, r.z], ...corners(r), ...corners(g)];
  // the grown rectangle's edge midpoints too (narrow canals)
  for (const [a, b] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
    probes.push([g.x + a * g.hw * g.c + b * g.hd * g.s, g.z - a * g.hw * g.s + b * g.hd * g.c]);
  }
  for (const [x, z] of probes) if (nyNaturalHeight(x, z) < 0.5) return false;
  return true;
}

/** Sightline cones (LANDMARKS 5 rule 3): eye, target, half-angle, the floor's height at the target. */
export const CONES = [
  { name: 'grid to the Aurelian', eye: [774, 6.5, -480], to: [-1500, -300], half: 2.5, floor: 290 },
  { name: 'crown to the Lumen Gate', eye: [0, 31.2, 0], to: [-690, 0], half: 4.31, floor: 5.5 },
  { name: 'Lantern Avenue to the Clockworks', eye: [-1000, 7.5, 120], to: [-1035, 335], half: 3, floor: 45 },
  { name: 'Lantern Avenue to Vela', eye: [-1000, 7.5, 120], to: [-1100, 1000], half: 3, floor: 200 },
] as const;

/** The tallest a lot standing at (x, z) may be under the cones (Infinity if in none). */
export function coneCap(x: number, z: number): number {
  let cap = Infinity;
  for (const c of CONES) {
    const dx = c.to[0] - c.eye[0], dz = c.to[1] - c.eye[2];
    const L = Math.hypot(dx, dz);
    const along = ((x - c.eye[0]) * dx + (z - c.eye[2]) * dz) / L;
    if (along <= 0 || along >= L) continue;
    const across = Math.abs((x - c.eye[0]) * dz - (z - c.eye[2]) * dx) / L;
    if (across > along * Math.tan((c.half * Math.PI) / 180) + 15) continue;
    const floor = c.eye[1] + (c.floor - c.eye[1]) * (along / L);
    cap = Math.min(cap, floor - 5);
  }
  return cap;
}

/** Why a lot breaks a rule (null when it passes). Used while placing and by the audit. */
export function lotProblem(l: Lot): string | null {
  const r = rectOf(l);
  const R = roadIndex();
  if (corridorGap(r) < LOT_RULES.raceClear) return 'race corridor';
  if (corridorGap(r, LOT_RULES.structureClear) < LOT_RULES.raceClear) return 'deck or arches';
  const gClear = l.height > 10 ? LOT_RULES.tallGlideClear : LOT_RULES.glideClear;
  for (const [a, b] of R.glides) if (rectSegDist(r, a, b) < gClear) return 'glide line';
  if (!onLand(r, LOT_RULES.structureClear)) return 'water, quay or canal';
  const grown = rectOf(l, LOT_RULES.structureClear), gr = Math.hypot(grown.hw, grown.hd);
  for (const k of KEEP_OUT) {
    const kr = k.rad ?? (k.rad = Math.hypot(k.r.hw, k.r.hd));
    if (Math.abs(k.r.x - l.x) > gr + kr || Math.abs(k.r.z - l.z) > gr + kr) continue;
    if (rectsOverlap(grown, k.r)) return `structure ${k.name}`;
  }
  // the far skyline's towers (art/skyline.ts) stand from ~1.26 km out: no lot on their footprints
  if ((l.roadDist ?? roadDistance(l.x, l.z)) > 1000) {
    const sr = rectOf(l, SKY_CLEAR);
    for (const t of skylinePlan().towers) {
      if (Math.abs(t.x - l.x) > 120 || Math.abs(t.z - l.z) > 120) continue;
      if (rectsOverlap(sr, box(t.x, t.z, t.w, t.d))) return 'a skyline tower';
    }
  }
  const cg = rectOf(l, CROWD_CLEAR);
  for (const k of CROWD_KEEP) if (rectsOverlap(cg, k.r)) return k.name;
  const bed = rectOf(l, LOT_RULES.bedClear + 1.5);
  for (const [x, z] of bedsNear(l.x, l.z)) if (rectDist(bed, x, z) < 0) return 'bed';
  if (!l.open && l.height > coneCap(l.x, l.z) + 0.01) return 'sightline';
  return null;
}

// --------------------------------------------------------------------------------------------
// the generator

const SEED = 1624;
let CACHE: Lot[] | null = null;

/** Every lot in the city (P2), cached. */
export function lots(): Lot[] {
  if (!CACHE) CACHE = build();
  return CACHE;
}

class LotHash {
  cells = new Map<number, number[]>();
  all: { r: Rect }[] = [];
  private span(r: Rect, f: (k: number) => boolean | void) {
    const rad = Math.hypot(r.hw, r.hd);
    for (let i = Math.floor((r.x - rad) / 50); i <= Math.floor((r.x + rad) / 50); i++) {
      for (let j = Math.floor((r.z - rad) / 50); j <= Math.floor((r.z + rad) / 50); j++) if (f(key(i, j)) === true) return true;
    }
    return false;
  }
  hits(r: Rect): boolean {
    return this.span(r, (k) => (this.cells.get(k) ?? []).some((q) => rectsOverlap(r, this.all[q].r)));
  }
  add(r: Rect) {
    const id = this.all.length;
    this.all.push({ r });
    this.span(r, (k) => { let a = this.cells.get(k); if (!a) this.cells.set(k, (a = [])); a.push(id); });
  }
}

function groundOf(r: Rect): [number, number] {
  const rad = Math.hypot(r.hw, r.hd);
  const inBluff = r.x > 260 - rad && r.x < 560 + rad && r.z > 320 - rad && r.z < 950 + rad;
  if (!inBluff && r.x > -3200 && Math.max(manhattanLand(r.x, r.z), brooklynLand(r.x, r.z)) > rad + 10) {
    // inland the ground rises a few metres over kilometres: the centre will do
    const h = nyNaturalHeight(r.x, r.z);
    return [h - 0.2, h];
  }
  let lo = Infinity, hi = -Infinity;
  for (const [x, z] of [[r.x, r.z] as [number, number], ...corners(r)]) {
    const h = nyNaturalHeight(x, z);
    lo = Math.min(lo, h); hi = Math.max(hi, h);
  }
  return [lo, hi];
}

const inIron = (x: number, z: number) => Math.abs(x - IRON_AVENUE.x) < IRON_AVENUE.half && z > IRON_AVENUE.z0 - 20 && z < IRON_AVENUE.z1 + 20;

function build(): Lot[] {
  const rnd = mulberry32(SEED);
  const R = roadIndex();
  const out: Lot[] = [];
  const taken = new LotHash();
  const pickType = (rule: ZoneRule): Archetype => {
    const tot = rule.mix.reduce((s, [, q]) => s + q, 0);
    let p = rnd() * tot;
    for (const [m, q] of rule.mix) if ((p -= q) < 0) return m;
    return rule.mix[0][0];
  };
  const heightOf = (rule: ZoneRule) => rule.hmin + Math.pow(rnd(), 1.6) * (rule.hmax - rule.hmin);
  /** finish a candidate: ground, caps, rules, overlap; push it if it passes */
  const tryLot = (l: Lot, gap: number): boolean => {
    if (!l.open) {
      const cap = coneCap(l.x, l.z);
      if (l.height > cap) { if (cap < 8) return false; l.height = cap; }
    }
    if (taken.hits(rectOf(l, gap / 2))) return false;
    const [lo, hi] = groundOf(rectOf(l));
    if (hi - lo > 3) return false; // the bluff's face
    l.y = lo - 0.3;
    const why = lotProblem(l);
    if (why) return false;
    l.roadDist = roadDistance(l.x, l.z);
    l.seed = Math.floor(hash2(Math.round(l.x), Math.round(l.z)) * 1e6);
    taken.add(rectOf(l, gap / 2));
    out.push(l);
    return true;
  };

  // 1. frontage rows along both roads, both sides: the building line a few metres behind the corridor
  R.tracks.forEach((t) => {
    const end = t.closed ? t.n : t.n - 1;
    for (const side of [-1, 1] as const) {
      let i = 0, run = 0, prev: Lot | null = null;
      while (i < end) {
        const s = i * t.ds;
        const canyon = t.def.id === CANYON.route && s >= CANYON.from && s <= CANYON.to;
        const px = t.x[i], pz = t.z[i];
        const probeX = px + t.rx[i] * side * 30, probeZ = pz + t.rz[i] * side * 30;
        const zone = nyZoneAt(probeX, probeZ);
        const rule = ZONES[zone];
        const iron = inIron(probeX, probeZ);
        if (!rule || t.bridge[i]) { i += 4; run = 0; prev = null; continue; }
        let F = iron ? 12 + rnd() * 6 : rule.lot * (0.8 + rnd() * 0.4);
        const D = iron ? 16 : Math.min(30, rule.block[1] / 2 - 1);
        let placed = false;
        for (let attempt = 0; attempt < 2 && !placed; attempt++) {
          const corr = t.halfW[i] + t.shoulder;
          // Iron Avenue's shops stand clear of the El's columns (and 2 m further back than elsewhere)
          const line = canyon ? CANYON_LINE : iron ? Math.max(FRONT_LINE + 2, 17 + LOT_RULES.structureClear + 0.5 - corr) : FRONT_LINE;
          const off = corr + line + D / 2;
          const j = Math.min(end, i + Math.round(F / 2 / t.ds));
          const cx = t.x[j] + t.rx[j] * side * off, cz = t.z[j] + t.rz[j] * side * off;
          if (canyon && cx > CANYON.east - F / 2) break;
          const heading = Math.atan2(-side * t.rx[j], -side * t.rz[j]);
          const shopHere = iron || inIron(cx, cz);
          const type: Archetype = shopHere ? 'shop' : canyon ? 'warehouse' : pickType(rule);
          let height = shopHere ? IRON_AVENUE.hmin + rnd() * (IRON_AVENUE.hmax - IRON_AVENUE.hmin) : heightOf(rule);
          if (type === 'brownstone') height = Math.min(height, 17);
          if (prev && prev.type === type && Math.abs(prev.height - height) < 0.1 * height) height *= 1.18;
          if (shopHere) height = Math.min(height, IRON_AVENUE.hmax);
          const lot: Lot = { x: cx, z: cz, frontage: F, depth: D, heading, zone, height, facesRace: true, type, canyon: canyon || undefined };
          if (tryLot(lot, 1)) {
            // the canyon's building line must sit 4-6 m behind the corridor
            placed = true; prev = lot;
          } else F *= 0.6;
        }
        if (placed) {
          i += Math.max(1, Math.round((F + 1) / t.ds));
          run += F + 1;
          // a cross street every block or so (not in the canyon: its walls run unbroken)
          if (!canyon && run > rule.block[0] * 0.9) { i += Math.round(LOT_RULES.street / t.ds); run = 0; prev = null; }
        } else i += 2;
      }
    }
  });

  // 2. the zone grids behind them
  const f = R.far;
  const X0 = f.x0, Z0 = f.z0, X1 = f.x0 + f.nx * 40, Z1 = f.z0 + f.nz * 40;
  for (const [zone, rule] of Object.entries(ZONES) as [NyZone, ZoneRule][]) {
    const [bx, bz] = rule.block;
    const long = bx >= bz ? 'x' : 'z', L = Math.max(bx, bz), S = Math.min(bx, bz);
    const n = Math.max(1, Math.round(L / rule.lot)), rows = S >= 40 ? 2 : 1;
    for (let x0 = X0; x0 < X1; x0 += bx + LOT_RULES.street) for (let z0 = Z0; z0 < Z1; z0 += bz + LOT_RULES.street) {
      const cxB = x0 + bx / 2, czB = z0 + bz / 2;
      if (roadDistance(cxB, czB) > LOT_REACH.l1 + 120) continue;
      for (let k = 0; k < n; k++) for (let rr = 0; rr < rows; rr++) {
        const u = (k + 0.5) * (L / n), v = (rr + 0.5) * (S / rows);
        const x = x0 + (long === 'x' ? u : v), z = z0 + (long === 'x' ? v : u);
        const keep = rnd(), openRoll = rnd();
        if (keep > rule.keep || roadDistance(x, z) > LOT_REACH.l1 || zoneCached(x, z) !== zone || nyZoneAt(x, z) !== zone) continue;
        const w = L / n - 1, d = S / rows - 1;
        // each row faces its block's outer long street
        const outward = rr === 0 ? -1 : 1;
        const heading = long === 'x' ? (outward > 0 ? 0 : Math.PI) : (outward > 0 ? Math.PI / 2 : -Math.PI / 2);
        const iron = inIron(x, z);
        const open = zone === 'wharf' && openRoll < WHARF_OPEN;
        let type: Archetype = open ? 'yard' : iron ? 'shop' : pickType(rule);
        let height = open ? 0 : iron ? IRON_AVENUE.hmin + rnd() * (IRON_AVENUE.hmax - IRON_AVENUE.hmin) : heightOf(rule);
        if (type === 'brownstone') height = Math.min(height, 17);
        if (iron && type !== 'shop') type = 'shop';
        tryLot({ x, z, frontage: w, depth: d, heading, zone, height, type, open: open || undefined }, 1);
      }
    }
  }
  return out;
}
