// Madrid's building fabric, laid out (CITY.md 8.1, LANDMARKS 10.1-10.3): about 3,000 buildings in
// five families (Ensanche perimeter blocks, the old city, 1950s-70s slabs, offices, rail sheds), the
// Ensanche's corner turrets and 14 churches with slate chapiteles. Pure TS (no three.js): the art
// module draws it, the tests check it, and furniture.ts / trees.ts may read it (church sites,
// occupied ground). Deterministic, the same for both routes, and clear of both: every footprint
// keeps 8 m (the rule is 4) from both corridors, 29.6 m (the rule is 28.6) from both gate lines,
// 21 m from both routes' ramp flight zones, off the water, out of every landmark's footprint and
// its plaza, and no building within 120 m of a landmark rises over 26 m.

import { Track } from '../../../../world/track';
import { rampFlightZones } from '../../../../world/placements';
import { mulberry32 } from '../../../../core/rng';
import { ROUTES, ROUTE_ORDER } from '../../routes';
import { LM, RAIL, type Place } from '../../places';
import { biomeAt, bluffTopX, madridHeight, waterAt } from '../../land';

export type Family = 'ensanche' | 'old' | 'slab' | 'office' | 'shed';
type Region = Family | 'none';
/** roof variants of the building geometry */
export const ROOF = { MANSARD: 0, TILES: 1, FLAT: 2 } as const;
/** how far each roof rises over the wall top (m) */
export const ROOF_RISE = [3.5, 3.2, 1.0];
/** the ground floor's height (atlas A row 1's tile) */
export const GROUND_H = 4.6;

/** A footprint: centre, half sizes along its own x and z, yaw (rad, as three's rotation.y). */
export interface Rect { x: number; z: number; hw: number; hd: number; yaw: number }

export interface Building extends Rect {
  family: Family;
  /** base (the lowest ground under the footprint, the walls run 4 m deeper) */
  y: number;
  /** wall height to the cornice top */
  h: number;
  /** total height over the base: walls + roof (+ turret) */
  top: number;
  roof: number;
  /** atlas A cells: typical storey, ground floor; the walls' material class */
  storey: number; ground: number; cls: number;
  /** 0..255: which windows light */
  seed: number;
  /** 0..1: the instance tint */
  tint: number;
  /** a round corner turret (Ensanche corners): centre, radius, top over the base */
  turret?: { x: number; z: number; r: number; top: number };
}

export interface Church extends Rect {
  y: number;
  /** the chapitel's tip over the base */
  top: number;
  seed: number;
}

export interface FabricLayout {
  buildings: Building[];
  churches: Church[];
}

// atlas A cells and material classes (atlas.ts CELL_A, materials.ts MAT), as plain numbers so this
// file stays free of three.js
const C = {
  OCHRE: 0, MUDEJAR: 1, CREAM: 2, ROSE: 3, RIBBON60: 4, BRICK50: 5, TIMBER: 6, GRAND: 7,
  G_SHOP: 8, G_ARCADE: 9, G_RUSTIC: 10, G_DOORS: 11, G_CAFE: 12, G_BRONZE: 14,
  STONE_RIBS: 27, SAND_VERT: 28, OFFICE: 29,
};
const K = { STONE: 0, BRICK: 1, STUCCO: 2, GLASS_OFFICE: 8 };

// ---------------------------------------------------------------------------------------------
// geometry helpers (exported for the tests)

/** The footprint's four corners [x, z]. */
export function corners(r: Rect): [number, number][] {
  const c = Math.cos(r.yaw), s = Math.sin(r.yaw);
  // three's rotation.y: local (x, z) -> world (x c + z s, -x s + z c)
  const p = (lx: number, lz: number): [number, number] => [r.x + lx * c + lz * s, r.z - lx * s + lz * c];
  return [p(-r.hw, -r.hd), p(r.hw, -r.hd), p(r.hw, r.hd), p(-r.hw, r.hd)];
}

/** Plan distance from (x, z) to the footprint (0 inside). */
export function pointGap(r: Rect, x: number, z: number) {
  const c = Math.cos(r.yaw), s = Math.sin(r.yaw);
  const dx = x - r.x, dz = z - r.z;
  const lx = dx * c - dz * s, lz = dx * s + dz * c;
  return Math.hypot(Math.max(0, Math.abs(lx) - r.hw), Math.max(0, Math.abs(lz) - r.hd));
}

function segGap(px: number, pz: number, ax: number, az: number, bx: number, bz: number) {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
  const t = l2 > 0 ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2)) : 0;
  return Math.hypot(px - ax - dx * t, pz - az - dz * t);
}

/** Plan gap between two footprints (0 when they touch or overlap). */
export function rectGap(a: Rect, b: Rect) {
  const A = corners(a), B = corners(b);
  for (const [x, z] of A) if (pointGap(b, x, z) === 0) return 0;
  for (const [x, z] of B) if (pointGap(a, x, z) === 0) return 0;
  let best = Infinity;
  for (let i = 0; i < 4; i++) {
    const [ax, az] = A[i], [bx, bz] = A[(i + 1) & 3];
    const [cx, cz] = B[i], [dx, dz] = B[(i + 1) & 3];
    for (const [x, z] of B) best = Math.min(best, segGap(x, z, ax, az, bx, bz));
    for (const [x, z] of A) best = Math.min(best, segGap(x, z, cx, cz, dx, dz));
  }
  // edges crossing without a corner inside (a thin cross): the corner tests miss it, the gap is ~0 then
  return best < 1e-6 ? 0 : best;
}

/** A landmark's footprint as a Rect (its plan w by d, turned by its rot). */
export function landmarkRect(p: Place): Rect {
  return { x: p.x, z: p.z, hw: p.w / 2, hd: p.d / 2, yaw: p.rot };
}

/** Points round a footprint's edge, every `step` m (and its centre). */
export function perimeter(r: Rect, step = 1): [number, number][] {
  const out: [number, number][] = [[r.x, r.z]];
  const cs = corners(r);
  for (let i = 0; i < 4; i++) {
    const [ax, az] = cs[i], [bx, bz] = cs[(i + 1) & 3];
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / step));
    for (let k = 0; k < n; k++) out.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]);
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// what the fabric keeps clear of

/** Margins the layout keeps (the tested rules are 4 m, 28.6 m, 20 m). */
export const KEEP = { corridor: 8, gate: 29.6, flight: 21, landmarkHeight: 120, capTop: 26 };

/** Extra open ground round some landmarks (their plazas), m beyond the footprint. */
const PLAZA: Partial<Record<keyof typeof LM, number>> = {
  lumbre: 24, abanico: 24, celosia: 24, gnomon: 24, gemelasW: 18, gemelasE: 18, caldera: 6,
  diosa: 40, puerta: 26, telegrafo: 12, ave: 4, columna: 8, globo: 8, cine: 10, jinetes: 10,
  torrePlaza: 14, arcos: 14, templo: 10, ocaso: 14, basilica: 18, telefericoEast: 10,
};

/** The Avenida de las Luces' line (its frontages are D5's): no fabric within 46 m of it. */
const AVENIDA_LINE: [number, number][] = [[-120, 48], [-130, 48], [-220, 47], [-300, 46], [-350, 50], [-400, 60], [-450, 58],
  [-495, 40], [-545, 14], [-600, -14], [-660, -44], [-725, -72], [-790, -96], [-846, -88]];
const AVENIDA_KEEP = 46;

interface Disc { x: number; z: number; r: number }

/** A spatial hash of keep-out discs. */
class Discs {
  private cells = new Map<number, Disc[]>();
  private maxR = 0;
  constructor(private cell = 32) {}
  private key(ix: number, iz: number) { return ix * 73856093 ^ iz * 19349663; }
  add(d: Disc) {
    this.maxR = Math.max(this.maxR, d.r);
    const k = this.key(Math.floor(d.x / this.cell), Math.floor(d.z / this.cell));
    let a = this.cells.get(k);
    if (!a) this.cells.set(k, (a = []));
    a.push(d);
  }
  /** true when no disc reaches the footprint */
  clear(r: Rect) {
    const R = Math.hypot(r.hw, r.hd) + this.maxR;
    const x0 = Math.floor((r.x - R) / this.cell), x1 = Math.floor((r.x + R) / this.cell);
    const z0 = Math.floor((r.z - R) / this.cell), z1 = Math.floor((r.z + R) / this.cell);
    for (let ix = x0; ix <= x1; ix++) for (let iz = z0; iz <= z1; iz++) {
      const a = this.cells.get(this.key(ix, iz));
      if (a) for (const d of a) if (pointGap(r, d.x, d.z) < d.r) return false;
    }
    return true;
  }
}

/** Footprints already placed, by owner block (buildings of one block may touch). */
class Placed {
  private cells = new Map<number, { r: Rect; owner: number; R: number }[]>();
  constructor(private cell = 64) {}
  private key(ix: number, iz: number) { return ix * 73856093 ^ iz * 19349663; }
  add(r: Rect, owner: number) {
    const R = Math.hypot(r.hw, r.hd);
    const x0 = Math.floor((r.x - R) / this.cell), x1 = Math.floor((r.x + R) / this.cell);
    const z0 = Math.floor((r.z - R) / this.cell), z1 = Math.floor((r.z + R) / this.cell);
    for (let ix = x0; ix <= x1; ix++) for (let iz = z0; iz <= z1; iz++) {
      const k = this.key(ix, iz);
      let a = this.cells.get(k);
      if (!a) this.cells.set(k, (a = []));
      a.push({ r, owner, R });
    }
  }
  free(r: Rect, owner: number, gap: number) {
    const R = Math.hypot(r.hw, r.hd);
    const x0 = Math.floor((r.x - R) / this.cell), x1 = Math.floor((r.x + R) / this.cell);
    const z0 = Math.floor((r.z - R) / this.cell), z1 = Math.floor((r.z + R) / this.cell);
    for (let ix = x0; ix <= x1; ix++) for (let iz = z0; iz <= z1; iz++) {
      const a = this.cells.get(this.key(ix, iz));
      if (!a) continue;
      for (const o of a) {
        if (o.owner === owner) continue;
        if (Math.hypot(o.r.x - r.x, o.r.z - r.z) > o.R + R + gap) continue;
        if (rectGap(o.r, r) < gap) return false;
      }
    }
    return true;
  }
}

/** Nearest point within a radius (a spatial hash of points). */
class Nearest {
  private cells = new Map<number, number[]>();
  private key(ix: number, iz: number) { return ix * 73856093 ^ iz * 19349663; }
  add(x: number, z: number) {
    const k = this.key(Math.floor(x / 50), Math.floor(z / 50));
    let a = this.cells.get(k);
    if (!a) this.cells.set(k, (a = []));
    a.push(x, z);
  }
  nearest(x: number, z: number, maxR: number) {
    let best = maxR;
    const n = Math.ceil(maxR / 50);
    const ix = Math.floor(x / 50), iz = Math.floor(z / 50);
    for (let a = ix - n; a <= ix + n; a++) for (let b = iz - n; b <= iz + n; b++) {
      const p = this.cells.get(this.key(a, b));
      if (p) for (let i = 0; i < p.length; i += 2) best = Math.min(best, Math.hypot(p[i] - x, p[i + 1] - z));
    }
    return best;
  }
}

let tracksCache: Track[] | null = null;
/** Both routes' tracks (built once; a track the caller already has for one of them is reused). */
export function fabricTracks(have?: Track): Track[] {
  return (tracksCache ??= ROUTE_ORDER.map((id) => (have && have.def.id === id ? have : new Track(ROUTES[id]()))));
}

function keepOut(tracks: Track[]) {
  const d = new Discs();
  for (const t of tracks) {
    const zones = rampFlightZones(t.def);
    const total = t.closed ? t.length : Infinity;
    const inFlight = (s: number) => zones.some((z) => (s >= z.from && s <= z.to) || (s + total >= z.from && s + total <= z.to));
    for (let i = 0; i < t.n; i++) {
      const edge = t.halfW[i] + t.shoulder;
      d.add({ x: t.x[i], z: t.z[i], r: edge + (inFlight(i * t.ds) ? KEEP.flight : KEEP.corridor) });
    }
    for (const g of t.gates) {
      const L = Math.hypot(g.target[0] - g.start[0], g.target[2] - g.start[2]);
      const n = Math.ceil(L);
      for (let k = 0; k <= n; k++) {
        const f = k / n;
        d.add({ x: g.start[0] + (g.target[0] - g.start[0]) * f, z: g.start[2] + (g.target[2] - g.start[2]) * f, r: KEEP.gate });
      }
    }
  }
  // the railway cutting (its walls and the train's room)
  for (let x = RAIL.x0 - 20; x <= 2200; x += 4) d.add({ x, z: RAIL.z, r: RAIL.halfW + 7 });
  for (let i = 0; i + 1 < AVENIDA_LINE.length; i++) {
    const [ax, az] = AVENIDA_LINE[i], [bx, bz] = AVENIDA_LINE[i + 1];
    const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 4);
    for (let k = 0; k <= n; k++) d.add({ x: ax + ((bx - ax) * k) / n, z: az + ((bz - az) * k) / n, r: AVENIDA_KEEP });
  }
  return d;
}

const LANDMARKS = (Object.keys(LM) as (keyof typeof LM)[]).map((k) => ({ key: k, rect: landmarkRect(LM[k]), plaza: PLAZA[k] ?? 8 }));

/** The plan gap from a footprint to the nearest landmark's footprint (exact up to `upTo`, else a value >= upTo). */
export function landmarkGap(r: Rect, upTo = Infinity) {
  let best = upTo;
  const R = Math.hypot(r.hw, r.hd);
  for (const l of LANDMARKS) {
    if (Math.hypot(l.rect.x - r.x, l.rect.z - r.z) - Math.hypot(l.rect.hw, l.rect.hd) - R >= best) continue;
    best = Math.min(best, rectGap(l.rect, r));
  }
  return best;
}

/** The ground under a footprint: the lowest of its centre and corners, and whether all of it is buildable plaza. */
function groundOf(r: Rect): { y: number; ok: boolean } {
  let y = Infinity, ok = true;
  const pts = corners(r);
  pts.push([r.x, r.z]);
  // also mid-edges on big footprints
  if (r.hw > 12 || r.hd > 12) {
    const cs = corners(r);
    for (let i = 0; i < 4; i++) pts.push([(cs[i][0] + cs[(i + 1) & 3][0]) / 2, (cs[i][1] + cs[(i + 1) & 3][1]) / 2]);
  }
  for (const [x, z] of pts) {
    const h = madridHeight(x, z);
    if (h < 0 || waterAt(x, z) !== null || biomeAt(x, z) !== 'plaza' || x < bluffTopX(z) + 6) ok = false;
    y = Math.min(y, h);
  }
  return { y, ok };
}

// ---------------------------------------------------------------------------------------------
// the layout

let cache: FabricLayout | null = null;

/** Madrid's buildings and churches (built once, the same for both routes). */
export function fabricLayout(have?: Track): FabricLayout {
  return (cache ??= build(fabricTracks(have)));
}

/** The Avenida's line z at x (west of x -130), for the old city's north edge. */
function avenidaZ(x: number) {
  for (let i = 0; i + 1 < AVENIDA_LINE.length; i++) {
    const [ax, az] = AVENIDA_LINE[i], [bx, bz] = AVENIDA_LINE[i + 1];
    if (x <= ax && x >= bx) return az + ((bz - az) * (x - ax)) / (bx - ax);
  }
  return -88;
}

function familyAt(x: number, z: number): Region {
  if (Math.abs(z - RAIL.z) < 75 && x > RAIL.x0) return 'shed';
  if (z < -1450 && Math.abs(x) < 720) return 'office';
  if (x > 760) return x < 1160 && z < 420 ? 'slab' : 'none';
  if ((x > -130 && z > -60) || (x <= -130 && z > avenidaZ(x) + 20)) return z < 440 && x < 640 ? 'old' : 'none';
  return x > -940 && x < 620 ? 'ensanche' : 'none';
}

/** The fabric's extent (the plateau round both routes). */
const BOUNDS = { x0: -1060, x1: 1240, z0: -1960, z1: 780 };

function build(tracks: Track[]): FabricLayout {
  const keep = keepOut(tracks);
  const placed = new Placed();
  const rnd = mulberry32(0x6d616472);
  const buildings: Building[] = [];
  const churches: Church[] = [];

  /** whether a footprint may stand here (ground, keep-outs, landmarks and their plazas) */
  const site = (r: Rect, owner: number, gap = 2) => {
    if (!keep.clear(r)) return null;
    for (const l of LANDMARKS) {
      if (Math.hypot(l.rect.x - r.x, l.rect.z - r.z) > l.plaza + Math.hypot(l.rect.hw, l.rect.hd) + Math.hypot(r.hw, r.hd)) continue;
      if (rectGap(l.rect, r) < l.plaza) return null;
    }
    if (!placed.free(r, owner, gap)) return null;
    const g = groundOf(r);
    return g.ok ? g.y : null;
  };

  // ---- churches first: 14, 300-600 m apart, beside a road (15-70 m from its edge), never near a landmark
  {
    const cands: { r: Rect; score: number }[] = [];
    const centres = new Nearest();
    for (const t of tracks) for (let i = 0; i < t.n; i += 3) centres.add(t.x[i], t.z[i]);
    for (let z = BOUNDS.z0 + 100; z < BOUNDS.z1; z += 22) for (let x = BOUNDS.x0; x < BOUNDS.x1; x += 22) {
      const f = familyAt(x, z);
      if (f !== 'ensanche' && f !== 'old') continue;
      const yaw = ((Math.floor(x / 22) + Math.floor(z / 22)) & 1) * (Math.PI / 2) + (f === 'old' ? (rnd() - 0.5) * 0.4 : 0);
      const r: Rect = { x, z, hw: 12, hd: 20, yaw };
      if (landmarkGap(r, KEEP.landmarkHeight + 4) < KEEP.landmarkHeight + 4) continue;
      // the road beside it: distance from the footprint to the nearest corridor centre
      const near = centres.nearest(x, z, 200) - Math.hypot(r.hw, r.hd);
      cands.push({ r, score: near < 45 ? 0 : near < 120 ? 1 : 2 + rnd() });
    }
    cands.sort((a, b) => a.score - b.score || a.r.x - b.r.x || a.r.z - b.r.z);
    for (const pass of [0, 1, 2]) {
      for (const c of cands) {
        if (churches.length >= 14) break;
        if (Math.floor(Math.min(c.score, 2)) !== pass) continue;
        if (churches.some((o) => Math.hypot(o.x - c.r.x, o.z - c.r.z) < 300)) continue;
        // a small plaza round it: 8 m clear of everything
        const plaza: Rect = { ...c.r, hw: c.r.hw + 8, hd: c.r.hd + 8 };
        if (site(plaza, -1, 0.01) === null) continue;
        const y = site(c.r, -1, 0.01)!;
        churches.push({ ...c.r, y: y - 0.3, top: 48.6, seed: Math.floor(rnd() * 256) });
        placed.add(plaza, -2 - churches.length);
      }
    }
  }

  let owner = 0;
  const add = (r: Rect, family: Family, storeys: number, st: number, style: { storey: number; ground: number; cls: number; roof: number }, turretFrom: [number, number] | null = null) => {
    const turret = turretFrom !== null;
    const y = site(r, owner);
    if (y === null) return false;
    let n = storeys;
    let h = GROUND_H + (n - 1) * st;
    const rise = ROOF_RISE[style.roof];
    const near = landmarkGap(r, KEEP.landmarkHeight) < KEEP.landmarkHeight;
    const tr = turret ? 2.6 : 0;
    const turretTop = (hh: number) => hh + rise + 2.2;
    const topOf = (hh: number) => (turret ? Math.max(hh + rise, turretTop(hh)) : hh + rise);
    if (near) while (n > 2 && topOf(h) > KEEP.capTop) { n--; h = GROUND_H + (n - 1) * st; }
    if (near && topOf(h) > KEEP.capTop) return false;
    const b: Building = {
      ...r, family, y: y - 0.2, h, top: topOf(h), roof: style.roof, storey: style.storey, ground: style.ground, cls: style.cls,
      seed: Math.floor(rnd() * 256), tint: rnd(),
    };
    if (turretFrom) {
      // at the footprint's corner farthest from the block's centre (the street corner), set in 1 m: it stands proud by 1.6 m
      const cs = corners(r);
      let best = cs[0], bd = -1;
      for (const q of cs) { const d = Math.hypot(q[0] - turretFrom[0], q[1] - turretFrom[1]); if (d > bd) { bd = d; best = q; } }
      const k = 1 / Math.max(1e-6, Math.hypot(best[0] - r.x, best[1] - r.z));
      const t = { x: best[0] - (best[0] - r.x) * k * 1.4, z: best[1] - (best[1] - r.z) * k * 1.4, r: tr, top: turretTop(h) };
      const disc: Rect = { x: t.x, z: t.z, hw: tr, hd: tr, yaw: 0 };
      if (keep.clear(disc) && landmarkGap(disc, 4) >= 4 && groundOf(disc).ok) b.turret = t;
      else b.top = h + rise;
    }
    buildings.push(b);
    placed.add(r, owner);
    return true;
  };

  const ENS_STYLES = [
    { storey: C.OCHRE, ground: C.G_SHOP, cls: K.STUCCO }, { storey: C.MUDEJAR, ground: C.G_RUSTIC, cls: K.BRICK },
    { storey: C.CREAM, ground: C.G_CAFE, cls: K.STONE }, { storey: C.ROSE, ground: C.G_DOORS, cls: K.STUCCO },
    { storey: C.GRAND, ground: C.G_ARCADE, cls: K.STONE },
  ];
  const OLD_STYLES = [
    { storey: C.TIMBER, ground: C.G_DOORS, cls: K.STUCCO }, { storey: C.OCHRE, ground: C.G_SHOP, cls: K.STUCCO },
    { storey: C.ROSE, ground: C.G_CAFE, cls: K.STUCCO }, { storey: C.MUDEJAR, ground: C.G_DOORS, cls: K.BRICK },
  ];
  const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length) % a.length];

  /** a perimeter block: buildings `depth` deep round a courtyard, plots w0..w1 wide */
  const perimeterBlock = (cx: number, cz: number, W: number, D: number, yaw: number, family: 'ensanche' | 'old') => {
    owner++;
    const old = family === 'old';
    const depth = old ? 10 + rnd() * 3 : 14 + rnd() * 4;
    const [w0, w1] = old ? [9, 17] : [14, 26];
    const base = old ? 4 + Math.floor(rnd() * 2) : 6 + Math.floor(rnd() * 3);
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const toWorld = (lx: number, lz: number): [number, number] => [cx + lx * c + lz * s, cz - lx * s + lz * c];
    // four sides: north and south run the full width, east and west fit between them
    for (let e = 0; e < 4; e++) {
      const along = e < 2 ? W : D - 2 * depth;
      if (along < 6) continue;
      let a = -along / 2;
      while (a < along / 2 - 0.5) {
        let w = w0 + rnd() * (w1 - w0);
        if (along / 2 - a - w < w0) w = along / 2 - a;
        const mid = a + w / 2;
        // local centre and size (hw along the street, hd deep) per side
        let lx: number, lz: number, ry: number;
        if (e === 0) { lx = mid; lz = -D / 2 + depth / 2; ry = 0; }
        else if (e === 1) { lx = -mid; lz = D / 2 - depth / 2; ry = Math.PI; }
        else if (e === 2) { lx = W / 2 - depth / 2; lz = mid; ry = -Math.PI / 2; }
        else { lx = -W / 2 + depth / 2; lz = -mid; ry = Math.PI / 2; }
        const [x, z] = toWorld(lx, lz);
        const style = old ? pick(OLD_STYLES) : pick(ENS_STYLES);
        const roof = old ? ROOF.TILES : rnd() < 0.7 ? ROOF.MANSARD : ROOF.FLAT;
        const storeys = Math.max(old ? 3 : 5, base + Math.floor(rnd() * 3) - 1);
        const corner = e < 2 && (a <= -along / 2 + 0.01 || a + w >= along / 2 - 0.01);
        const r: Rect = { x, z, hw: w / 2, hd: depth / 2, yaw: yaw + ry };
        add(r, family, storeys, 3.6, { ...style, roof }, !old && corner && rnd() < 0.1 ? [cx, cz] : null);
        a += w;
      }
    }
  };

  // ---- rail sheds along the cutting
  for (const side of [-1, 1]) {
    for (let x = RAIL.x0 + 40; x < BOUNDS.x1; x += 72 + rnd() * 20) {
      owner++;
      const z = RAIL.z + side * (RAIL.halfW + 7 + 18 + rnd() * 6);
      add({ x, z, hw: 28 + rnd() * 6, hd: 14, yaw: 0 }, 'shed', 2, 3.6, { storey: C.BRICK50, ground: C.G_DOORS, cls: K.BRICK, roof: ROOF.TILES });
    }
  }

  // ---- lattices of cells, family by the cell's centre
  const PX = 140, PZ = 925 / 7, Z0 = -725;
  for (let iz = Math.floor((BOUNDS.z0 - Z0) / PZ); Z0 + iz * PZ < BOUNDS.z1; iz++) {
    for (let ix = Math.floor(BOUNDS.x0 / PX); ix * PX < BOUNDS.x1; ix++) {
      // the cell between street lines x = ix PX .. (ix + 1) PX, z = Z0 + iz PZ ..
      const cx = ix * PX + PX / 2, cz = Z0 + iz * PZ + PZ / 2;
      const f = familyAt(cx, cz);
      if (f === 'ensanche') perimeterBlock(cx, cz, PX - 24, PZ - 24, 0, 'ensanche');
      else if (f === 'office') {
        owner++;
        const n = rnd() < 0.5 ? 1 : 2;
        for (let k = 0; k < n; k++) {
          const hw = n === 1 ? 26 + rnd() * 10 : 18 + rnd() * 6, hd = n === 1 ? 26 + rnd() * 8 : 40 + rnd() * 6;
          const x = n === 1 ? cx : cx + (k ? 1 : -1) * (hw + 6);
          const glass = rnd() < 0.6;
          const style = glass ? { storey: C.OFFICE, ground: C.G_BRONZE, cls: K.GLASS_OFFICE, roof: ROOF.FLAT }
            : { storey: rnd() < 0.5 ? C.STONE_RIBS : C.SAND_VERT, ground: C.G_ARCADE, cls: K.STONE, roof: ROOF.FLAT };
          add({ x, z: cz, hw, hd, yaw: 0 }, 'office', 8 + Math.floor(rnd() * 5), 4, style);
        }
      } else if (f === 'slab') {
        owner++;
        const alongZ = ((ix + iz) & 1) === 0;
        for (let k = -1; k <= 1; k++) {
          const off = k * 36 + (rnd() - 0.5) * 6;
          const len = 20 + rnd() * 15;
          const r: Rect = alongZ ? { x: cx + off, z: cz, hw: 6, hd: len, yaw: 0 } : { x: cx, z: cz + off, hw: len, hd: 6, yaw: 0 };
          const style = rnd() < 0.5 ? { storey: C.BRICK50, ground: C.G_DOORS, cls: K.BRICK, roof: ROOF.FLAT }
            : { storey: C.RIBBON60, ground: C.G_SHOP, cls: K.STUCCO, roof: ROOF.FLAT };
          add(r, 'slab', 10 + Math.floor(rnd() * 5), 3.6, style);
        }
      }
    }
  }
  // the old city: a finer, bent lattice
  const PO = 70;
  for (let z = BOUNDS.z0; z < BOUNDS.z1; z += PO) for (let x = BOUNDS.x0; x < BOUNDS.x1; x += PO) {
    const bend = Math.sin(x * 0.0061 + 1.3) * 0.2 + Math.sin(z * 0.0047 - 0.7) * 0.16 + (rnd() - 0.5) * 0.12;
    const cx = x + PO / 2 + (rnd() - 0.5) * 6, cz = z + PO / 2 + (rnd() - 0.5) * 6;
    if (familyAt(cx, cz) !== 'old') continue;
    perimeterBlock(cx, cz, 50 + rnd() * 8, 48 + rnd() * 8, bend, 'old');
  }
  return { buildings, churches };
}

/** Whether (x, z) lies inside a building or church footprint, or within `r` of one (for tree pickers). */
export function fabricOccupied(x: number, z: number, r = 0): boolean {
  const L = fabricLayout();
  grid ??= gridOf(L);
  const ix = Math.floor(x / 64), iz = Math.floor(z / 64);
  for (let a = ix - 1; a <= ix + 1; a++) for (let b = iz - 1; b <= iz + 1; b++) {
    const list = grid.get(a * 73856093 ^ b * 19349663);
    if (list) for (const f of list) if (pointGap(f, x, z) <= r) return true;
  }
  return false;
}
let grid: Map<number, Rect[]> | null = null;
function gridOf(L: FabricLayout) {
  const g = new Map<number, Rect[]>();
  for (const f of [...L.buildings, ...L.churches]) {
    const k = Math.floor(f.x / 64) * 73856093 ^ Math.floor(f.z / 64) * 19349663;
    let a = g.get(k);
    if (!a) g.set(k, (a = []));
    a.push(f);
  }
  return g;
}
