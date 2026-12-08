// Sumaúma Falls' river and its people (CITY.md section 9): the two riverboats, the stands and their
// crowd groups, the caimans on their sandbars, the lilies in Lily Lagoon, the macaw flocks, the lamps
// and the small searched props (canoes, driftwood, net racks, ruin blocks, stelae, snags). Pure TS (no
// three.js): the placer, scripts/check-world.ts and the tests read it; art/river.ts, art/stands.ts,
// art/props.ts, art/crowd.ts and art/creatures.ts draw it.
//
// Positions are world metres (x east, z south, y up; the river at y 0). Yaws are FixedProp's: a
// model's front (+z) turns to (sin rot, cos rot), its local +x to (cos rot, −sin rot).

import type { Track } from '../../world/track';
import type { FixedProp, PropWant } from '../types';
import { GATE_LINES, LAGOON, SANDBARS, CAIMAN_CROSSING, SUN_TERRACE, FLOODED, type GateLine } from './places';
import { AMZ_LAMPS } from './sky';
import { land } from './land';
import { GATE_DRESS } from './checks';

const CANOPY = 'amazon-canopy', VARZEA = 'amazon-varzea';
/** The 4 m rule plus the placer's own half-metre margin (propsLayout keeps fixed props only past it). */
export const CLEAR = 4.5;

// ---------------------------------------------------------------------------------------------
// Clearance (check-world's brute-force measure; sceneryLayout is not imported, because it imports
// every city, and this file is part of the Amazon's kit)

const GLIDE_HALF = 8.6;

/** Smallest gap (m) from a disc to the road's drivable corridor (asphalt plus shoulder). */
export function roadGap(t: Track, x: number, z: number, r: number): number {
  const segs = t.closed ? t.n : t.n - 1;
  let best = Infinity;
  for (let i = 0; i < segs; i++) {
    const ax = t.x[i], az = t.z[i];
    if (Math.abs(ax - x) > 60 || Math.abs(az - z) > 60) { best = Math.min(best, Math.hypot(ax - x, az - z) - 15 - r); continue; }
    const j = (i + 1) % t.n;
    const dx = t.x[j] - ax, dz = t.z[j] - az, l2 = dx * dx + dz * dz;
    const u = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
    const edge = t.halfW[i] * (1 - u) + t.halfW[j] * u + t.shoulder;
    best = Math.min(best, Math.hypot(x - (ax + dx * u), z - (az + dz * u)) - edge - r);
  }
  return best;
}

/** Smallest gap (m) from a disc to a glide corridor of the route. */
export function glideGap(t: Track, x: number, z: number, r: number): number {
  let best = Infinity;
  for (const g of t.gates) {
    const ax = g.start[0], az = g.start[2], dx = g.target[0] - ax, dz = g.target[2] - az, l2 = dx * dx + dz * dz;
    const u = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
    best = Math.min(best, Math.hypot(x - (ax + dx * u), z - (az + dz * u)) - GLIDE_HALF - r);
  }
  return best;
}

/** check-world's clearance: the smaller of the two gaps. */
export const clearance = (t: Track, x: number, z: number, r: number) => Math.min(roadGap(t, x, z, r), glideGap(t, x, z, r));

// ---------------------------------------------------------------------------------------------
// Sizes

/** Footprint radius and height (m) of each river prop kind at scale 1. `stand` and `riverboat` are
 *  check-only entries (the districts draw them). The caimans' entries (art/creatures.ts draws them)
 *  carry their own radius; the kind's size is checks.ts's. */
export const RIVER_SIZES: Record<string, { radius: number; height: number }> = {
  riverboat: { radius: 12.3, height: 8.2 },
  stand: { radius: 3, height: 6 },
  canoe: { radius: 3.3, height: 0.6 },
  driftwood: { radius: 3.0, height: 0.8 },
  'net-rack': { radius: 1.8, height: 2.4 },
  'ruin-block': { radius: 1.0, height: 1.3 },
  stele: { radius: 1.0, height: 2.6 },
  snag: { radius: 1.5, height: 7 },
};

/** The kinds art/props.ts draws (every other kind is drawn by a district or an extra). */
export const DRAWN_PROPS: ReadonlySet<string> = new Set(['canoe', 'driftwood', 'net-rack', 'ruin-block', 'stele', 'snag']);

// ---------------------------------------------------------------------------------------------
// The riverboats (one model, placed twice; LANDMARKS 13)

export interface Boat { x: number; z: number; rot: number; district: 'start' | 'finish' }
/** Riverboat 1 moored nose-in at the finish beach (bow north, a gangway to the sand); riverboat 2
 *  anchored broadside off the start. */
export const BOATS: Boat[] = [
  { x: 1360, z: 405, rot: Math.PI, district: 'finish' },
  { x: 60, z: 672, rot: Math.PI / 2, district: 'start' },
];

// ---------------------------------------------------------------------------------------------
// The stands (LANDMARKS 16) and their crowds (CITY.md 9.2)

export type StandKind = 'benches' | 'stilt' | 'sunshades' | 'forest-deck' | 'rim-deck' | 'platform';
export interface Stand {
  id: string;
  kind: StandKind;
  /** centre, and the ground (or the water's floor) under it */
  x: number; y: number; z: number;
  /** its front (+z) faces the road or the view */
  rot: number;
  /** along its local x, and front to back */
  len: number; depth: number;
  /** its floor over `y` (the figures stand on it) */
  floor: number;
  routes: string[];
  district: 'start' | 'finish' | 'plateau' | 'lagoon';
  /** how many figures stand on it */
  figures: number;
  water?: boolean;
}

export const STANDS: Stand[] = [
  { id: 'start-west', kind: 'benches', x: 70, y: 3, z: 478, rot: Math.PI / 2, len: 30, depth: 8, floor: 0, routes: [CANOPY, VARZEA], district: 'start', figures: 14 },
  // 0.8 m east of LAYOUT's 108, so its footprint keeps the placer's 4.5 m from the grid
  { id: 'start-east', kind: 'stilt', x: 108.8, y: 4.28, z: 540, rot: -Math.PI / 2, len: 30, depth: 6, floor: 0.6, routes: [CANOPY, VARZEA], district: 'start', figures: 12 },
  { id: 'finish-beach', kind: 'sunshades', x: 1295, y: 0.58, z: 384, rot: Math.PI, len: 50, depth: 5, floor: 0, routes: [CANOPY], district: 'finish', figures: 16 },
  { id: 'finish-forest', kind: 'forest-deck', x: 1295, y: 3.46, z: 345, rot: 0, len: 30, depth: 4, floor: 0.8, routes: [CANOPY], district: 'finish', figures: 10 },
  { id: 'leap-rim', kind: 'rim-deck', x: 230, y: 51.07, z: -398, rot: -Math.PI / 2, len: 16, depth: 6, floor: 0.7, routes: [CANOPY], district: 'plateau', figures: 10 },
  { id: 'lagoon-platform', kind: 'platform', x: -235, y: -0.7, z: 518, rot: 0, len: 18, depth: 8, floor: 1.9, routes: [VARZEA], district: 'lagoon', figures: 10, water: true },
];

/** A point in a stand's own frame (x along, z to the front) in the world. */
export function standPoint(s: { x: number; z: number; rot: number }, lx: number, lz: number): [number, number] {
  const c = Math.cos(s.rot), n = Math.sin(s.rot);
  return [s.x + lx * c + lz * n, s.z - lx * n + lz * c];
}

/** A stand's footprint as a chain of discs along its length (the check-only `stand` entries). */
export function standDiscs(s: Stand): { x: number; z: number; r: number }[] {
  const r = s.depth / 2 + 0.3;
  const n = Math.max(2, Math.ceil(s.len / r) + 1);
  const out: { x: number; z: number; r: number }[] = [];
  for (let k = 0; k < n; k++) {
    const lx = -s.len / 2 + r * 0.7 + ((s.len - r * 1.4) * k) / (n - 1);
    const [x, z] = standPoint(s, lx, 0);
    out.push({ x, z, r });
  }
  return out;
}

/** One figure of the crowd: where its feet are and which way it faces. */
export interface Figure { x: number; y: number; z: number; rot: number }
export interface CrowdGroup { id: string; figures: Figure[] }

const facing = (fx: number, fz: number, tx: number, tz: number) => Math.atan2(tx - fx, tz - fz);
const terraced = (s: Stand) => s.kind === 'benches' || s.kind === 'stilt';

/** The figures on a stand, in rows from the front, on its floor (terraced stands step up a row). */
function standFigures(s: Stand): Figure[] {
  const rows = terraced(s) ? 3 : 2;
  const per = Math.ceil(s.figures / rows);
  const out: Figure[] = [];
  const usable = s.len * 0.84;
  for (let k = 0; k < s.figures; k++) {
    const row = k % rows, i = Math.floor(k / rows);
    const lx = -usable / 2 + (usable * (i + 0.5 + (row % 2) * 0.3)) / (per + 0.3) + Math.sin(k * 12.9898) * 0.3;
    const lz = s.depth / 2 - 1.0 - row * ((s.depth - 2) / (rows - 1));
    const [x, z] = standPoint(s, lx, lz);
    out.push({ x, y: s.y + s.floor + 0.2 + (terraced(s) ? row * 0.45 : 0), z, rot: s.rot });
  }
  return out;
}

/** `n` figures on the ground beside the road from road metre `s0` to `s1`, `beyond` metres past the
 *  corridor's edge on `side` (+1 the road's right), facing the road. */
function roadFigures(t: Track, s0: number, s1: number, side: 1 | -1, beyond: number, n: number, deep = 3): Figure[] {
  const out: Figure[] = [];
  for (let k = 0; k < n; k++) {
    const s = s0 + ((s1 - s0) * (k + 0.5)) / n;
    const i = Math.min(t.n - 1, Math.round(s / t.ds));
    const lat = t.halfW[i] + t.shoulder + beyond + (k % 2) * deep * 0.6 + Math.abs(Math.sin(k * 7.1)) * deep * 0.4;
    const x = t.x[i] + t.rx[i] * lat * side, z = t.z[i] + t.rz[i] * lat * side;
    out.push({ x, y: t.terrainHeight(x, z), z, rot: facing(x, z, t.x[i], t.z[i]) });
  }
  return out;
}

/** The visible crowd groups on a route (CITY.md 9.2: 104 figures on the two routes together). */
export function crowdGroups(t: Track): CrowdGroup[] {
  const id = t.def.id;
  const out: CrowdGroup[] = [];
  for (const s of STANDS) if (s.routes.includes(id)) out.push({ id: s.id, figures: standFigures(s) });
  if (id === CANOPY) {
    out.push({ id: 'hollow-jump', figures: roadFigures(t, 600, 620, 1, 5.6, 6) });
    out.push({ id: 'turnstile-launch', figures: roadFigures(t, 878, 894, 1, 5.5, 8) });
    // the Leap's lip: on checks.ts's six discs, lateral +20…+26 (the south side), x 40–55
    const g = t.gates[0];
    const lip: Figure[] = [];
    if (g) {
      GATE_DRESS.crowd.xs.forEach((x0, n) => {
        let best = g.launch, d = Infinity;
        for (let k = -30; k <= 30; k++) {
          const i = t.idx(g.launch + k);
          if (Math.abs(t.x[i] - x0) < d) { d = Math.abs(t.x[i] - x0); best = i; }
        }
        const p = t.pointAt(best, GATE_DRESS.crowd.lats[n]);
        lip.push({ x: p.x, y: t.terrainHeight(p.x, p.z), z: p.z, rot: facing(p.x, p.z, g.start[0] + 30, g.start[2]) });
      });
    }
    out.push({ id: 'leap-lip', figures: lip });
    out.push({ id: 'causeway', figures: roadFigures(t, 2567, 2583, 1, 5.6, 6) });
  } else if (id === VARZEA) {
    out.push({ id: 'root-hop', figures: roadFigures(t, 742, 760, 1, 6, 6) });
  }
  return out;
}

/** Every figure the route shows: on Low every other figure of each group. */
export function crowdFigures(t: Track, low: boolean): Figure[] {
  const out: Figure[] = [];
  for (const g of crowdGroups(t)) g.figures.forEach((f, k) => { if (!low || k % 2 === 0) out.push(f); });
  return out;
}

// ---------------------------------------------------------------------------------------------
// The caimans (CITY.md 9.3; LANDMARKS 15): basking on the sandbars, heads to the water, plus a few
// swimmers with only their backs and eyes out of the water

export interface Caiman {
  x: number; y: number; z: number;
  rot: number;
  /** length over the model's 3.4 m */
  scale: number;
  /** which sandbar (SANDBARS index) */
  bar: number;
  /** in the water, only its back and eyes showing */
  swim?: boolean;
  /** in the falls pool, under the Leap's glide */
  underGlide?: boolean;
}

/** Basking and swimming caimans per sandbar (SANDBARS order; the island last). */
const PER_BAR: [bask: number, swim: number][] = [[5, 1], [3, 1], [6, 2], [0, 5], [4, 0], [4, 1], [3, 1]];

/** A hash of two numbers, 0..1. */
export const hashN = (a: number, b: number) => {
  const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return s - Math.floor(s);
};

/** A caiman's check radius (m) at its scale. */
export const caimanRadius = (scale: number) => 1.9 * scale;

/** Every caiman (deterministic): `ok` turns a spot down (a route's clearance). */
export function allCaimans(ok: (c: Caiman) => boolean = () => true): Caiman[] {
  const out: Caiman[] = [];
  SANDBARS.forEach((b, bi) => {
    const [bask, swim] = PER_BAR[bi] ?? [0, 0];
    const c = Math.cos(b.rot), s = Math.sin(b.rot);
    const mine: Caiman[] = [];
    const cross = bi === 2 ? CAIMAN_CROSSING.caimans : null;
    // basking: on sand (over 0.25 m) toward the bar's rim, facing out to the water
    for (let k = 0; k < 600 && mine.length < bask; k++) {
      let x: number, z: number, ox: number, oz: number;
      if (cross) {
        x = cross.x0 + hashN(k, bi) * (cross.x1 - cross.x0);
        z = cross.z0 + hashN(bi, k + 0.5) * (cross.z1 - cross.z0);
        // the creek runs either side of this bar's tail: face the nearer bank, downstream
        ox = x < -357.5 ? -1 : 1; oz = -0.5;
      } else {
        const a = hashN(k, bi * 3.1) * Math.PI * 2, rr = 0.35 + 0.45 * hashN(bi * 1.7, k);
        const u = Math.cos(a) * b.rx * rr, v = Math.sin(a) * b.rz * rr;
        x = b.x + u * c - v * s; z = b.z + u * s + v * c;
        // outward, in the bar's own normalised frame
        const nu = Math.cos(a) / b.rx, nv = Math.sin(a) / b.rz;
        ox = nu * c - nv * s; oz = nu * s + nv * c;
      }
      const rot = Math.atan2(ox, oz) + (hashN(k, 9) - 0.5) * 0.6;
      const hx = Math.sin(rot) * 1.6, hz = Math.cos(rot) * 1.6;
      const y = land.height(x, z);
      if (y < 0.25 || land.height(x + hx, z + hz) < 0.02 || land.height(x - hx, z - hz) < 0.02) continue;
      if (mine.some((o) => Math.hypot(o.x - x, o.z - z) < 3.2)) continue;
      const cm: Caiman = { x, y, z, rot, scale: 0.9 + 0.3 * hashN(k, bi + 4), bar: bi, underGlide: bi === 4 || undefined };
      if (ok(cm)) mine.push(cm);
    }
    // swimmers: just off the bar's rim, in water at least 0.6 m deep, heading along the bank
    for (let k = 0; k < 400 && mine.length < bask + swim; k++) {
      const a = hashN(k + 50, bi) * Math.PI * 2, rr = 1.2 + (k < 150 ? 0.5 : 1.6) * hashN(bi, k + 50);
      const u = Math.cos(a) * b.rx * rr, v = Math.sin(a) * b.rz * rr;
      const x = b.x + u * c - v * s, z = b.z + u * s + v * c;
      if (land.height(x, z) > -0.6) continue;
      if (mine.some((o) => Math.hypot(o.x - x, o.z - z) < 4)) continue;
      // along the bar's rim (its tangent in plan)
      const tu = -Math.sin(a) * b.rx, tv = Math.cos(a) * b.rz;
      const rot = Math.atan2(tu * c - tv * s, tu * s + tv * c);
      const cm: Caiman = { x, y: -0.38, z, rot, scale: 1.0 + 0.2 * hashN(k, bi), bar: bi, swim: true, underGlide: bi === 4 || undefined };
      if (ok(cm)) mine.push(cm);
    }
    out.push(...mine);
  });
  return out;
}

/** The caimans a route shows: every one at least 4.5 m beyond its corridor, and beyond its glide
 *  bands too, except the falls pool's, which lie 40 m and more under the Leap's line. */
export function caimans(t: Track): Caiman[] {
  return allCaimans((c) => {
    const r = caimanRadius(c.scale);
    return roadGap(t, c.x, c.z, r) >= CLEAR && (c.underGlide || glideGap(t, c.x, c.z, r) >= CLEAR);
  });
}

// ---------------------------------------------------------------------------------------------
// Lily Lagoon's pads (CITY.md 9.3; LANDMARKS 14)

/** How far (x, z) lies off a gate's glide line, in plan (m). */
export function glideOff(g: GateLine, x: number, z: number) {
  const ax = g.start[0], az = g.start[2];
  const dx = g.target[0] - ax, dz = g.target[2] - az;
  const l2 = dx * dx + dz * dz;
  const t = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
  return Math.hypot(x - (ax + dx * t), z - (az + dz * t));
}

export interface Pad { x: number; z: number; r: number; rot: number; flower: boolean }
export const LILY_GLIDE: GateLine = GATE_LINES.find((g) => g.route === VARZEA)!;
/** The pads keep this far (m) from the glide line, plus their own radius. */
export const LILY_KEEP = 8.6;

/** About 300 pads of 1.5–2.5 m across in the lagoon (water over 0.9 m deep), none within 8.6 m of
 *  the glide line; one in twelve flowers. Low takes every other pad. */
export function lilyPads(count = 300): Pad[] {
  const out: Pad[] = [];
  for (let k = 0; k < 8000 && out.length < count; k++) {
    const a = hashN(k, 31) * Math.PI * 2, rr = Math.sqrt(hashN(77, k));
    const x = LAGOON.x + Math.cos(a) * LAGOON.rx * rr, z = LAGOON.z + Math.sin(a) * LAGOON.rz * rr;
    const r = 0.75 + 0.5 * hashN(k, 5);
    if (land.height(x, z) > -0.9) continue;
    if (glideOff(LILY_GLIDE, x, z) < LILY_KEEP + r) continue;
    if (out.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + r + 0.15)) continue;
    out.push({ x, z, r, rot: hashN(k, 8) * Math.PI * 2, flower: out.length % 12 === 5 });
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// Macaws (CITY.md 9.3; ATMOSPHERE 8): three flocks flying loops

export interface Flock {
  id: string;
  /** the loop's centre and height, its radii and its turn (rad) */
  x: number; y: number; z: number; rx: number; rz: number; rot: number;
  /** birds, and whether it is the blue-and-yellow flock */
  birds: number; blue: boolean;
  /** seconds a lap, and the phase (rad) at time 0 */
  lap: number; phase: number;
}
export const FLOCKS: Flock[] = [
  // across the start straight (road 120 m, x 92), between the creek and the forest
  { id: 'start', x: 92, y: 36, z: 430, rx: 150, rz: 46, rot: 0.15, birds: 8, blue: false, lap: 48, phase: 2.6 },
  // over the gorge, crossing the Leap's view in front of the falls
  { id: 'gorge', x: 160, y: 78, z: -440, rx: 105, rz: 55, rot: -0.2, birds: 6, blue: false, lap: 36, phase: 0.4 },
  // over the finish beach
  { id: 'finish', x: 1300, y: 24, z: 392, rx: 130, rz: 32, rot: 0.05, birds: 7, blue: true, lap: 44, phase: 1.2 },
];

// ---------------------------------------------------------------------------------------------
// Lamps (the RouteDefs' lampZones): the beach torches (sprint) and the boardwalk lanterns (circuit)

export interface Lamp { x: number; y: number; z: number; post: number; kind: 'torch' | 'lantern' }

/** The route's lamps along its lamp zones (the causeway's fire bowls are P3's). Torches stand 4.5 m
 *  past the corridor; the boardwalk lanterns on posts out of the water 1.2 m past its edge, and none
 *  within 12.6 m of the Lily glide's line. */
export function lamps(t: Track): Lamp[] {
  const out: Lamp[] = [];
  const zones = t.def.lampZones ?? [];
  for (const zn of zones) {
    if (zn.colour === AMZ_LAMPS.fireBowl) continue; // the causeway's fire bowls (P3)
    const torch = zn.colour === AMZ_LAMPS.torch;
    for (let s = zn.from; s <= zn.to + 0.01; s += zn.spacing) {
      const i = Math.min(t.n - 1, Math.round(s / t.ds));
      for (const side of zn.side === 0 ? [-1, 1] : [zn.side]) {
        const lat = t.halfW[i] + t.shoulder + (torch ? CLEAR + 0.6 : 1.2);
        const x = t.x[i] + t.rx[i] * lat * side, z = t.z[i] + t.rz[i] * lat * side;
        if (!torch && glideOff(LILY_GLIDE, x, z) < LILY_KEEP + 4) continue;
        const ground = t.terrainHeight(x, z);
        const y = torch ? ground : Math.max(ground, -0.7);
        out.push({ x, y, z, post: torch ? 2.4 : t.y[i] + 1.9 - y, kind: torch ? 'torch' : 'lantern' });
      }
    }
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// The kit's entries: the check-only fixed props and the searched ones

/** The river's props at exact spots: the boats, the stands' footprints and the caimans, all held by
 *  check-world (the boats, the lagoon platform and the swimmers stand in water; the falls pool's
 *  caimans lie under the glide). buildProps draws none of them. */
export function riverFixed(t: Track): FixedProp[] {
  const out: FixedProp[] = [];
  for (const b of BOATS) out.push({ kind: 'riverboat', x: b.x, z: b.z, y: -1.2, rot: b.rot, water: true });
  for (const s of STANDS) {
    if (!s.routes.includes(t.def.id)) continue;
    for (const d of standDiscs(s)) {
      out.push({ kind: 'stand', x: d.x, z: d.z, y: s.y, rot: s.rot, radius: d.r, height: s.floor + 5.5, water: s.water });
    }
  }
  for (const c of caimans(t)) {
    out.push({ kind: 'caiman', x: c.x, z: c.z, y: c.y, rot: c.rot, radius: caimanRadius(c.scale), height: 0.6, water: c.swim, underGlide: c.underGlide });
  }
  return out;
}

/** The searched props (LANDMARKS 13, 14 and 19). */
export function riverWants(t: Track): PropWant[] {
  const out: PropWant[] = [
    // canoes pulled up on the start beach, in pairs and threes, and two drifting off it
    { kind: 'canoe', at: [40, 625], reach: 50, ground: 'shore', count: 6, spacing: 0.4, facing: 'sea', level: 1.4 },
    { kind: 'canoe', at: [30, 655], reach: 30, ground: 'water', count: 2, spacing: 14, facing: 'random' },
    // driftwood along the start's river edge
    { kind: 'driftwood', at: [10, 628], reach: 50, ground: 'shore', count: 6, spacing: 9, facing: 'random', level: 1.5 },
    // snags in the flooded forest
    { kind: 'snag', at: [LAGOON.x - 45, LAGOON.z + 5], reach: 30, ground: 'water', count: 3, spacing: 14, facing: 'random' },
    { kind: 'snag', at: [FLOODED.x + 110, FLOODED.z + 25], reach: 40, ground: 'water', count: 3, spacing: 20, facing: 'random' },
  ];
  if (t.def.id === CANOPY) {
    out.push(
      // the finish beach: driftwood, and two canoes beside the beach stand
      { kind: 'driftwood', at: [1200, 384], reach: 60, ground: 'shore', count: 8, spacing: 12, facing: 'random', level: 1.5 },
      { kind: 'driftwood', at: [1420, 386], reach: 50, ground: 'shore', count: 6, spacing: 12, facing: 'random', level: 1.5 },
      { kind: 'canoe', at: [1335, 386], reach: 20, ground: 'shore', count: 2, spacing: 0.4, facing: 'sea', level: 1.4 },
      // ruin blocks round the Sun Terrace, stelae on the plateau east of it
      { kind: 'ruin-block', at: [SUN_TERRACE.x - 4, SUN_TERRACE.z + 30], reach: 30, ground: 'land', count: 6, spacing: 4, facing: 'random', level: 1.5 },
      { kind: 'stele', at: [SUN_TERRACE.x + 40, SUN_TERRACE.z + 5], reach: 30, ground: 'land', count: 4, spacing: 5, facing: 'road', level: 1.2 },
    );
  } else {
    out.push(
      // the lagoon platform's two net racks on the bank behind it, and two half-sunk dugouts
      { kind: 'net-rack', at: [-235, 498], reach: 40, ground: 'shore', count: 2, spacing: 5, facing: 'random', level: 1.5 },
      { kind: 'canoe', at: [-290, 560], reach: 40, ground: 'water', count: 2, spacing: 12, facing: 'random' },
    );
  }
  return out;
}
