// The city fabric's lots: every Victorian house on the grid and on Fort Hill Steps, with its block
// and tile (CITY.md 8.1 and 8.2; LANDMARKS 4.3 and 4.4, ported from lm/city.ts). The fill is the
// same for both routes (it keeps clear of both corridors), so it is built once and cached. Pure TS.

import { Track } from '../../world/track';
import { bayHeight, cityInland, headInland, GRID, GRID_BOX, GRID_HOLES, ISLAND } from './region';
import { FLIGHT_ZONES, NO_SCATTER, inFortHillStrip } from './places';
import { ROUTES } from './routes';
import { checkProps } from './checks';

export interface Lot {
  /** the front's middle at the sidewalk (after any push back) */
  x: number; z: number;
  /** the house's local +z (its front) faces the street: world = R_y(yaw) * local + (x, y, z) */
  yaw: number;
  /** frontage width, depth (m) */
  w: number; d: number;
  floors: 2 | 3; gabled: boolean;
  /** canted bay (else square) */
  bay: boolean;
  /** the bay's side in the house's local x */
  side: 1 | -1;
  stairs: 'front' | 'recessed';
  /** body colour (sRGB hex); `pastel` when it is one of the 12 pastels (else a muted body) */
  body: string; pastel: boolean;
  /** fabric block id (1-511; CITY.md 8.2) and tile index (TILE) */
  block: number; tile: number;
  /** ground at the front (the sidewalk), plinth height, lowest ground under it */
  y: number; plinth: number; ground: number;
  /** pushed back off a race street (recessed stairs) */
  race: boolean;
  /** beside a flight zone: two floors and a flat front (CITY.md 8.1) */
  flight: boolean;
  /** 3 x 3 sector of the grid box (9: Fort Hill) */
  sector: number;
  /** its local -x and +x side walls are exposed (no neighbour within about 1 m: a row's end, a
   *  corner, a gap, a neighbour pushed back); set once the fabric is built, absent means exposed */
  open?: [boolean, boolean];
}

// ---------------------------------------------------------------- colours (CITY.md 3.1)

/** Body shares: 60 % muted, 40 % pastel (the first seven pastels 4.2 % each, the rest 2.1 %). */
export const BODY_SHARES: { colour: string; share: number; pastel: boolean }[] = [
  { colour: '#e8e2d8', share: 19, pastel: false }, { colour: '#d8c8a8', share: 12, pastel: false },
  { colour: '#9aa6b0', share: 8.5, pastel: false }, { colour: '#c2cba8', share: 7, pastel: false },
  { colour: '#d9a690', share: 5, pastel: false }, { colour: '#8e96a0', share: 5, pastel: false },
  { colour: '#c9a86a', share: 3.5, pastel: false },
  ...['#b9a9d6', '#a8d8c0', '#f0dc8c', '#e8a9a9', '#a9c8e8', '#f2e6c8', '#b5c4a0'].map((colour) => ({ colour, share: 4.2, pastel: true })),
  ...['#e08a6a', '#5e9c9a', '#8c6a8c', '#d7a64e', '#7f93a8'].map((colour) => ({ colour, share: 2.1, pastel: true })),
];
const SHARE_SUM = BODY_SHARES.reduce((a, b) => a + b.share, 0);
function pickBody(u: number) {
  let v = u * SHARE_SUM;
  for (const b of BODY_SHARES) { if (v < b.share) return b; v -= b.share; }
  return BODY_SHARES[BODY_SHARES.length - 1];
}
/** A second hash of the lot's colour draw (the seed-1906 sequence stays the prototype's). */
function hash01(u: number) {
  let h = (Math.floor(u * 4294967296) ^ 0x5bd1e995) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** The prototypes' generator (mulberry32). */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- tiles and blocks (CITY.md 8.2)

/** The 240 x 220 m tile lattice, edges on the grid's streets. Tile index = (kx + 8) + 16 (kz + 4). */
export const TILE = { x0: 300, dx: 240, z0: -80, dz: 220, kx0: -8, kz0: -4, nx: 16, nz: 10 };
export const TILE_COUNT = TILE.nx * TILE.nz;
export function tileOf(x: number, z: number): number {
  const kx = Math.min(TILE.nx - 1, Math.max(0, Math.floor((x - TILE.x0) / TILE.dx) - TILE.kx0));
  const kz = Math.min(TILE.nz - 1, Math.max(0, Math.floor((z - TILE.z0) / TILE.dz) - TILE.kz0));
  return kx + TILE.nx * kz;
}
/** A tile's bounds. */
export function tileBox(tile: number) {
  const kx = (tile % TILE.nx) + TILE.kx0, kz = Math.floor(tile / TILE.nx) + TILE.kz0;
  const x0 = TILE.x0 + kx * TILE.dx, z0 = TILE.z0 + kz * TILE.dz;
  return { x0, x1: x0 + TILE.dx, z0, z1: z0 + TILE.dz };
}
/** Block ids: grid blocks from 1, Fort Hill's two rows next, each tile's street block from 200
 *  (`streetBlock(tile)`, for street dress outside a lot block). 0 is "not fabric". */
export const FIRST_STREET_BLOCK = 200;
export function streetBlock(tile: number): number { return FIRST_STREET_BLOCK + tile; }
export const MAX_BLOCK = 511;

export interface Block {
  id: number; tile: number;
  /** grid block 'ix,iz', or Fort Hill's 'fh+1' / 'fh-1' */
  key: string;
  /** bounds of its lots' footprints (x, z) */
  x0: number; x1: number; z0: number; z1: number;
  lots: Lot[];
}

// ---------------------------------------------------------------- the corridors

/** Both routes, built once (a given track is reused). */
const tracks = new Map<string, Track>();
function routeTrack(id: string, given?: Track): Track {
  if (given && given.def.id === id) { tracks.set(id, given); return given; }
  let t = tracks.get(id);
  if (!t) { t = new Track(ROUTES[id]()); tracks.set(id, t); }
  return t;
}

interface Sample { x: number; z: number; hw: number; fog: boolean; s: number; need: number }
interface Corridors {
  buckets: Map<number, Sample[]>;
  glides: [number, number, number, number][];
  checks: { x: number; z: number; r: number }[];
  flights: Sample[];
}
const FOG_CRESTS = [2580, 2740, 2890], LAN_CRESTS = [2681, 2791];
const BK = 40;
const bkey = (i: number, j: number) => (i + 1000) * 4096 + (j + 1000);

function corridors(given?: Track): Corridors {
  const buckets = new Map<number, Sample[]>();
  const glides: [number, number, number, number][] = [];
  const checks: { x: number; z: number; r: number }[] = [];
  const flights: Sample[] = [];
  for (const id of ['baycity-fogline', 'baycity-lantern']) {
    const t = routeTrack(id, given);
    const fog = id === 'baycity-fogline';
    const zones = FLIGHT_ZONES[fog ? 'fogline' : 'lantern'];
    for (let i = 0; i < t.n; i++) {
      const s = i * t.ds;
      // the corridor + 4 m, 16 m from the centreline within 60 m of the crests
      let need = t.halfW[i] + 2.6 + 4;
      if ((fog ? FOG_CRESTS : LAN_CRESTS).some((c) => Math.abs(s - c) < 60)) need = Math.max(need, 16);
      const p: Sample = { x: t.x[i], z: t.z[i], hw: t.halfW[i], fog, s, need };
      const k = bkey(Math.floor(p.x / BK), Math.floor(p.z / BK));
      let b = buckets.get(k);
      if (!b) buckets.set(k, (b = []));
      b.push(p);
      if (zones.some((z) => p.s >= z.from && p.s <= z.to)) flights.push(p);
    }
    for (const g of t.gates) glides.push([g.start[0], g.start[2], g.target[0], g.target[2]]);
    for (const c of checkProps(t)) checks.push({ x: c.x, z: c.z, r: (c.radius ?? 0) + 2 });
  }
  return { buckets, glides, checks, flights };
}

/** Least (distance - required clearance) from (x, z) to either route: the corridor + 4 m (hw + 6.6),
 *  16 m from the centreline within 60 m of the crests. */
function routeMargin(C: Corridors, x: number, z: number) {
  let m = 1e9;
  const bx = Math.floor(x / BK), bz = Math.floor(z / BK);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const b = C.buckets.get(bkey(bx + i, bz + j));
    if (!b) continue;
    for (const p of b) {
      const dx = p.x - x, dz = p.z - z;
      m = Math.min(m, Math.sqrt(dx * dx + dz * dz) - p.need);
    }
  }
  return m;
}
function glideGap(C: Corridors, x: number, z: number) {
  let m = 1e9;
  for (const [ax, az, bx, bz] of C.glides) {
    const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz, u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
    m = Math.min(m, Math.hypot(x - ax - u * dx, z - az - u * dz));
  }
  return m;
}
/** Least distance from a footprint's points to the corridor edge (hw + 2.6) inside a flight span. */
function flightGap(C: Corridors, pts: number[][]) {
  let m = 1e9;
  for (const p of C.flights) {
    if (Math.abs(p.x - pts[0][0]) > 80 || Math.abs(p.z - pts[0][1]) > 80) continue;
    for (const [x, z] of pts) m = Math.min(m, Math.hypot(p.x - x, p.z - z) - p.hw - 2.6);
  }
  return m;
}

/** Keep-out boxes (rule 6): Painted Row and the gatehouse (x0, x1, z0, z1); the lantern garden and
 *  the turntable plaza are NO_SCATTER's circles; every check entry grown by 2 m joins them. */
export const KEEP_OUT: [number, number, number, number][] = [
  [-26, 63, -116, -88], // Painted Row
  [-202, -188, -47, -33], // the reservoir's gatehouse
];
export const KEEP_CIRCLES = [NO_SCATTER.circles[1], NO_SCATTER.circles[3]]; // the lantern garden, the turntable plaza

/** A lot's footprint corners (from `front` m in front of the facade to the back wall), as (x, z). */
export function footprint(l: Pick<Lot, 'x' | 'z' | 'yaw' | 'w' | 'd'>, front = 2.6): number[][] {
  const c = Math.cos(l.yaw), s = Math.sin(l.yaw);
  // local (a across, b out of the front) -> world: R_y(yaw) (a, 0, b)
  return [[-l.w / 2, front], [l.w / 2, front], [l.w / 2, -l.d], [-l.w / 2, -l.d]].map(([a, b]) => [l.x + a * c + b * s, l.z - a * s + b * c]);
}
/** Whether a footprint touches a keep-out box or circle (`checks`: the check entries grown by 2 m). */
export function hitsKeepOut(foot: number[][], checks: { x: number; z: number; r: number }[]) {
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const [x, z] of foot) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  if (KEEP_OUT.some(([a, b, c, d]) => x1 > a && x0 < b && z1 > c && z0 < d)) return true;
  for (const k of [...KEEP_CIRCLES, ...checks]) {
    if (k.x < x0 - k.r || k.x > x1 + k.r || k.z < z0 - k.r || k.z > z1 + k.r) continue;
    if (distToQuad(foot, k.x, k.z) < k.r) return true;
  }
  return false;
}
function distToQuad(q: number[][], x: number, z: number) {
  let inside = true, m = 1e9, sign = 0;
  for (let i = 0; i < 4; i++) {
    const [ax, az] = q[i], [bx, bz] = q[(i + 1) % 4];
    const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
    const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
    m = Math.min(m, Math.hypot(x - ax - u * dx, z - az - u * dz));
    const cr = Math.sign(dx * (z - az) - dz * (x - ax));
    if (cr !== 0) { if (sign === 0) sign = cr; else if (cr !== sign) inside = false; }
  }
  return inside ? 0 : m;
}
/** The check entries of both routes, grown by 2 m (for tests). */
export function keepOutChecks(): { x: number; z: number; r: number }[] { return corridors().checks; }

// ---------------------------------------------------------------- heights

export const FLOOR_H = 3.5;
/** A gable's height over the eaves. */
export const gableH = (w: number) => Math.min(4.2, w * 0.5);
/** Height of a house's top above its front ground (the gable's ridge or the flat front's cornice). */
export function houseTop(l: Pick<Lot, 'plinth' | 'floors' | 'gabled' | 'w'>): number {
  const top = l.plinth + (l.floors - 1) * FLOOR_H;
  return l.gabled ? top + gableH(l.w) + 0.2 : top + 1.4;
}
const plinthOf = (y: number, back: number) => Math.max(1.2, Math.min(4.5, 2.4 + (y - back) * 0.5));
function lowest(foot: number[][]) { let m = Infinity; for (const [x, z] of foot) m = Math.min(m, bayHeight(x, z)); return m; }

/** Beside a flight zone (within 20 m of the corridor edge): two floors and a flat front, its top at
 *  most 10 m above the lowest ground under it. False when it can't fit (the lot is dropped). */
function flightRule(C: Corridors, l: Lot, foot: number[][]): boolean {
  if (flightGap(C, foot) >= 20) return true;
  l.flight = true; l.floors = 2; l.gabled = false;
  const over = l.y + houseTop(l) - l.ground - 10;
  if (over > 0) l.plinth = Math.max(1.2, l.plinth - over);
  return l.y + houseTop(l) - l.ground <= 10 + 1e-6;
}

// ---------------------------------------------------------------- the fill

const wet = (x: number, z: number) => bayHeight(x, z) < 0.3;
/** Water within 4 m of (x, z) (the four points 4 m away). */
const nearWater = (x: number, z: number) => wet(x + 4, z) || wet(x - 4, z) || wet(x, z + 4) || wet(x, z - 4);

/** bayBiome(x, z) === 'city', with the height (the costly part) tested last. */
export function isCity(x: number, z: number): boolean {
  if (x < -1900 || (x < -950 && z < -150) || (x > 700 && z > -300)) return false;
  if (Math.hypot((x - ISLAND.x) / ISLAND.rx, (z - ISLAND.z) / ISLAND.rz) < 1.3) return false;
  if (headInland(x, z) > 0 || cityInland(x, z) < 45) return false;
  for (const r of GRID_HOLES) if (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1) return false;
  return bayHeight(x, z) >= 0.3;
}

export interface Fabric { lots: Lot[]; blocks: Block[] }
let cache: Fabric | null = null;

function gridLots(C: Corridors, out: Lot[], blockOf: Map<string, number>) {
  const R = rng(1906);
  const F = 9, D = 18; // front setback from the street centreline, lot depth
  const inHole = (x: number, z: number) => GRID_HOLES.some((h) => x > h.x0 - 4 && x < h.x1 + 4 && z > h.z0 - 4 && z < h.z1 + 4);
  for (let ix = -8; ix <= 7; ix++) for (let iz = -5; iz <= 8; iz++) {
    const xa = GRID.x0 + ix * GRID.dx, xb = xa + GRID.dx, za = GRID.z0 + iz * GRID.dz, zb = za + GRID.dz;
    if (xb < GRID_BOX.x0 || xa > GRID_BOX.x1 || zb < GRID_BOX.z0 || za > GRID_BOX.z1) continue;
    const key = `${ix},${iz}`;
    const tile = tileOf((xa + xb) / 2, (za + zb) / 2);
    const sector = Math.min(2, Math.max(0, Math.floor((xa - GRID_BOX.x0) / 580))) + 3 * Math.min(2, Math.max(0, Math.floor((za - GRID_BOX.z0) / 487)));
    // faces: start, direction, length, front normal, yaw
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
        let fx = f.o[0] + f.t[0] * cu, fz = f.o[1] + f.t[1] * cu;
        if (!isCity(fx - f.n[0] * D / 2, fz - f.n[1] * D / 2)) continue;
        if (inHole(fx, fz)) continue;
        // the footprint's corners (the front ones carry the stairs' 2.6 m) and the front middle
        const corners = (depth: number, push: number) => [[-w / 2, 2.6 - push], [w / 2, 2.6 - push], [-w / 2, -depth - push], [w / 2, -depth - push], [0, 2.6 - push]]
          .map(([a, b]) => [fx + f.t[0] * a + f.n[0] * b, fz + f.t[1] * a + f.n[1] * b]);
        let push = 0, race = false;
        const worst = (pts: number[][]) => { let m = 1e9; for (const [x, z] of pts) m = Math.min(m, routeMargin(C, x, z)); return m; };
        let m = worst(corners(D, 0));
        if (m < 0) { race = true; push = -m + 0.2; if (push > 7) continue; m = worst(corners(D - push, push)); if (m < 0) continue; }
        const depth = D - push;
        fx -= f.n[0] * push; fz -= f.n[1] * push;
        if (glideGap(C, fx - f.n[0] * depth / 2, fz - f.n[1] * depth / 2) < 20 + depth / 2) continue;
        const lot0 = { x: fx, z: fz, yaw: f.yaw, w, d: depth };
        const foot = footprint(lot0, race ? 0 : 2.6);
        if (hitsKeepOut(foot, C.checks)) continue;
        // the whole footprint (stairs to back wall) stays in the city biome and 4 m off the parks
        if (foot.some(([x, z]) => inHole(x, z) || !isCity(x, z))) continue;
        if (foot.some(([x, z]) => nearWater(x, z))) continue;
        const y = bayHeight(fx, fz);
        const back = bayHeight(fx - f.n[0] * depth, fz - f.n[1] * depth);
        const floors: 2 | 3 = R() < 0.72 ? 3 : 2, gabled = R() < 0.55, bay = R() < 0.6, side: 1 | -1 = R() < 0.5 ? 1 : -1;
        const body = pickBody(hash01(R()));
        const l: Lot = {
          x: fx, z: fz, yaw: f.yaw, w, d: depth, floors, gabled, bay, side, stairs: race ? 'recessed' : 'front',
          body: body.colour, pastel: body.pastel, block: 0, tile, y, plinth: plinthOf(y, back),
          ground: Math.min(y, lowest(footprint(lot0, 0))), race, flight: false, sector,
        };
        if (!flightRule(C, l, foot)) continue;
        let id = blockOf.get(key);
        if (id === undefined) { id = blockOf.size + 1; blockOf.set(key, id); }
        l.block = id;
        out.push(l);
      }
    }
  }
}

/** Fort Hill Steps (Fogline s 2,650-3,050): route-relative rows on both sides, on FORT_HILL_STRIP,
 *  fronts parallel to the road at hw + 9.2 (16 + 2.6 within 60 m of the crests), 16 m deep. A lot
 *  is dropped when any corner's ground is under 1 m or within 4 m of water. */
function fortHillRows(C: Corridors, out: Lot[], blockOf: Map<string, number>) {
  const R = rng(2890);
  const t = routeTrack('baycity-fogline');
  const D = 16;
  for (const side of [1, -1] as const) {
    let s = 2650;
    while (s < 3050) {
      const w = 6.5 + R() * 2.5;
      const i = Math.round((s + w / 2) / t.ds);
      const tx = t.tx[i], tz = t.tz[i], nx = -tz * side, nz = tx * side; // n points away from the road
      const crest = FOG_CRESTS.some((c) => Math.abs(s + w / 2 - c) < 60);
      const off = Math.max(crest ? 16 : 0, t.halfW[i] + 6.6) + 2.6; // the front line
      const fx = t.x[i] + nx * off, fz = t.z[i] + nz * off;
      s += w + 0.2;
      // the house's local +z (its front) faces the road
      const yaw = Math.atan2(-nx, -nz);
      const lot0 = { x: fx, z: fz, yaw, w, d: D };
      const foot = footprint(lot0, 2.6);
      if (foot.some(([x, z]) => !(inFortHillStrip(x, z) || isCity(x, z)))) continue;
      if (foot.some(([x, z]) => bayHeight(x, z) < 1 || nearWater(x, z))) continue;
      if (Math.min(...foot.map(([x, z]) => routeMargin(C, x, z))) < 0) continue;
      if (glideGap(C, fx + nx * D / 2, fz + nz * D / 2) < 20 + D / 2) continue;
      if (hitsKeepOut(foot, C.checks)) continue;
      const y = bayHeight(fx, fz), back = bayHeight(fx + nx * D, fz + nz * D);
      const floors: 2 | 3 = R() < 0.72 ? 3 : 2, gabled = R() < 0.55, bay = R() < 0.6, sd: 1 | -1 = R() < 0.5 ? 1 : -1;
      const body = pickBody(hash01(R()));
      const l: Lot = {
        x: fx, z: fz, yaw, w, d: D, floors, gabled, bay, side: sd, stairs: 'front', body: body.colour, pastel: body.pastel,
        block: 0, tile: tileOf(fx + nx * D / 2, fz + nz * D / 2), y, plinth: plinthOf(y, back),
        ground: Math.min(y, lowest(footprint(lot0, 0))), race: true, flight: false, sector: 9,
      };
      if (!flightRule(C, l, foot)) continue;
      const key = side > 0 ? 'fh+1' : 'fh-1';
      let id = blockOf.get(key);
      if (id === undefined) { id = blockOf.size + 1; blockOf.set(key, id); }
      l.block = id;
      out.push(l);
    }
  }
}

/** Mark each lot's exposed sides: a side is a party wall when a neighbour's facing front corner
 *  is within 1.2 m of its own (the same row, abutting or nearly so). */
export function neighbours(row: Lot[]): void {
  const corner = (l: Lot, sx: number): [number, number] => {
    const c = Math.cos(l.yaw), s = Math.sin(l.yaw), h = sx * l.w / 2;
    return [l.x + c * h, l.z - s * h];
  };
  const cs = row.map((l) => [corner(l, -1), corner(l, 1)]);
  row.forEach((l, i) => {
    const open: [boolean, boolean] = [true, true];
    for (let j = 0; j < row.length; j++) {
      if (j === i) continue;
      for (let e = 0; e < 2; e++) {
        const a = cs[i][e], b = cs[j][1 - e];
        if (Math.abs(a[0] - b[0]) < 1.2 && Math.abs(a[1] - b[1]) < 1.2 && Math.hypot(a[0] - b[0], a[1] - b[1]) < 1.2) open[e] = false;
      }
    }
    l.open = open;
  });
}

function build(given?: Track): Fabric {
  const C = corridors(given);
  const all: Lot[] = [];
  const blockOf = new Map<string, number>();
  gridLots(C, all, blockOf);
  fortHillRows(C, all, blockOf);
  const blocks: Block[] = [];
  for (const [key, id] of blockOf) blocks[id - 1] = { id, tile: 0, key, x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity, lots: [] };
  for (const l of all) {
    const b = blocks[l.block - 1];
    b.lots.push(l);
    for (const [x, z] of footprint(l, 0)) { b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.z0 = Math.min(b.z0, z); b.z1 = Math.max(b.z1, z); }
  }
  for (const b of blocks) b.tile = b.lots[0].tile;
  for (const b of blocks) neighbours(b.lots);
  return { lots: all, blocks };
}

/** The whole fabric: every lot and block (both routes see the same city). */
export function fabric(track?: Track): Fabric { return (cache ??= build(track)); }
/** Every lot (the grid and Fort Hill), each with its block and tile. */
export function lots(track: Track): Lot[] { return fabric(track).lots; }
/** Lots that carry a neon blade (Tier 1b; none yet). */
export function bladeLots(_track: Track): Lot[] { return []; }
