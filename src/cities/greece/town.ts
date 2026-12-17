// Kato Poli's and Asprochori's houses and the landmark props drawn by VILLAGE_SHAPES: the churches,
// the bell tower, the chapels, the windmill towers and the kamara (CITY.md 7.5 and 8.1). Pure TS (no
// three.js).
//
// The houses come from one fixed seed, the same list for both routes: a 6 m jittered grid over each
// district, filled nearest-the-street first, every house turned square to its nearest road. Each one
// keeps clear of both routes' corridors (measured on the real Tracks), of both routes' glide lines
// (except the Lion street's `underGlide` houses), of SITE_MASKS, of the landmark props and of the
// other houses.

import { hash2 } from '../../core/rng';
import { Track, glideShape } from '../../world/track';
import type { FixedProp } from '../types';
import { GREECE_LAND, greekBiome } from './land';
import { CHURCHES, CHAPELS, KAMARA, MILLS, SITE_MASKS } from './places';
import { distAny, roadTrack, ROAD_IDS } from './roadGrid';
import { harbourFixed, HARBOUR_SIZES } from './harbour';

/** Footprint radius and height (m) of each kind at scale 1 (the landmark heights as their shapes measure). */
export const TOWN_SIZES: Record<string, { radius: number; height: number }> = {
  house_cube: { radius: 3.6, height: 4.5 },
  house_stack: { radius: 3.8, height: 7.5 },
  house_vault: { radius: 3.6, height: 5.0 },
  house_neo: { radius: 4.2, height: 9.5 },
  /** a house_vault sunk into the caldera cliff so only its vaulted front shows (Asprochori) */
  house_cave: { radius: 3.6, height: 4.0 },
  /** the Church of the Balcony (r: its cross across the road; the arms run 9.75 m along it); Asprochori's
   *  two small churches are this at scale 0.7 */
  church: { radius: 9, height: 19.8 },
  /** Kato Poli's Byzantine church */
  church_byz: { radius: 8.4, height: 14.8 },
  bell_tower: { radius: 2.9, height: 14.4 },
  chapel: { radius: 5, height: 8.7 },
  /** the tower and its cap, up to the sail tips (the turning wheel is the millWheels extra) */
  mill_tower: { radius: 3.4, height: 15.1 },
  /** registered as an arch: { half: 14.4, clear: 8.6, post: 1.7 } */
  kamara: { radius: 20.1, height: 19.3 },
};

export const HOUSE_KINDS = ['house_cube', 'house_stack', 'house_vault', 'house_neo', 'house_cave'] as const;
export type HouseKind = (typeof HOUSE_KINDS)[number];

/** CITY.md 8.1's numbers. */
export const TOWN_RULES = {
  /** metres beyond both corridors, plus the house's radius */
  katoRoad: 9.4, asproRoad: 5.0,
  /** metres from every glide line, plus the radius: 12.6 by CITY.md, raised to 13.6 so placeProps
   *  (which drops anything under 4.5 m beyond the 8.6 m glide band) never drops a house */
  glide: 13.6,
  /** the Lion street: houses inside the band only between these t, top this far below the line */
  underT: [0.35, 0.65] as [number, number], underGap: 10.5, underMaxH: 8,
  /** houses within this of a ramp's flight zone are at most `rampMaxH` tall */
  rampNear: 20, rampMaxH: 8,
  /** gap between houses and between a house and a landmark prop */
  gap: 3,
  katoSlope: 0.35, asproSlope: 1.3, caveSlope: 0.6,
  katoMinH: 2.2,
  /** no house is taller (the tall-landmark rule starts at 10 m) */
  maxH: 9.9,
  /** no house's footprint is wider */
  maxR: 4.6,
};

/** The quay strip: no house on the Helios Run's left (the sea side) between these metres, where the
 *  tavernas and stalls stand (P5), within this many metres of the road. */
export const QUAY_STRIP = { from: 370, to: 640, reach: 90 };

/** On the quay strip: left of the Helios Run between s 370 and 640, near it. */
export function onQuayStrip(x: number, z: number): boolean {
  const t = roadTrack('greece-helios');
  let best = Infinity, k = -1;
  for (let i = Math.round(QUAY_STRIP.from / t.ds); i <= Math.round(QUAY_STRIP.to / t.ds); i++) {
    const d = (t.x[i] - x) ** 2 + (t.z[i] - z) ** 2;
    if (d < best) { best = d; k = i; }
  }
  if (Math.sqrt(best) > QUAY_STRIP.reach) return false;
  // only where this stretch is the nearest road (not a street beyond it)
  if (distAny(x, z) < Math.sqrt(best) - 6) return false;
  return (x - t.x[k]) * t.rx[k] + (z - t.z[k]) * t.rz[k] < 0;
}

/** The Theatre Straight (the Helios Run's grid and first 330 m): Kato Poli's houses within `reach`
 *  of it are never neoclassical, so the first frame reads whitewash (decisions/p4.md). */
export const THEATRE_STRAIGHT = { from: 0, to: 330, reach: 90 };

/** Within `reach` of the Theatre Straight's centre line. */
export function nearStraight(x: number, z: number): boolean {
  const t = roadTrack('greece-helios');
  for (let i = Math.round(THEATRE_STRAIGHT.from / t.ds); i <= Math.round(THEATRE_STRAIGHT.to / t.ds); i++) {
    if ((t.x[i] - x) ** 2 + (t.z[i] - z) ** 2 < THEATRE_STRAIGHT.reach ** 2) return true;
  }
  return false;
}

/** The grid chapel: a whitewashed, blue-domed chapel at scale 1.12 (9.7 m) on the outside of the
 *  bend at the Theatre Straight's end, dead ahead from the Helios Run's grid, framed by the start
 *  gantry (decisions/p4.md). Not in places.ts' SITE_MASKS: the houses keep
 *  clear of it as of every landmark prop. */
export const GRID_CHAPEL = { x: -266, z: 260, scale: 1.12 };

/** Ramp flight zones, metres along each route (CITY.md 8.1). */
export const RAMP_ZONES: Record<string, [number, number][]> = {
  'greece-helios': [[455, 575], [2395, 2515]],
  'greece-akropolis': [[1967, 2087]],
};

/** The districts' boxes and house counts (Kato Poli 300-380, Asprochori 190-240). */
export const DISTRICTS = {
  kato: { x0: -340, x1: 420, z0: -200, z1: 420, count: 330 },
  aspro: { x0: -1470, x1: -990, z0: -450, z1: -265, count: 212 },
};
const GRID = 6;
/** candidates no farther than this from a road (the districts fill up well inside it) */
const FAR = 110;

// ---------------------------------------------------------------------------------------------
// One house's measurements, shared with art/village.ts so the shape and the item agree
// ---------------------------------------------------------------------------------------------

export interface HouseDims {
  /** footprint across (x) and deep (z), wall top (m above the base) */
  w: number; d: number; wallH: number;
  /** the highest point (chimney, roof room, roof) */
  top: number;
  /** footprint radius (outside stair included) */
  radius: number;
  chimney: boolean; pergola: boolean; stair: boolean;
  /** neo only: storeys */
  storeys: number;
}

/** A house's own 0..1 hash number `k` from its seed. */
export const houseHash = (v: number, k: number) => hash2(Math.round(v * 1e6), k * 7919 + 13);

const NOMINAL: Record<HouseKind, { base: number; wall: number }> = {
  house_cube: { base: 5.0, wall: 4.25 },
  house_stack: { base: 5.3, wall: 4.0 },
  house_vault: { base: 5.0, wall: 3.6 },
  house_neo: { base: 5.9, wall: 7.55 },
  house_cave: { base: 5.0, wall: 3.0 },
};

/** A house's size from its seed (`variant`), its walls cut down so its top stays under `cap`. */
export function houseDims(kind: HouseKind, variant: number, cap = Infinity): HouseDims {
  const nom = NOMINAL[kind];
  const s = 0.75 + 0.5 * houseHash(variant, 1); // footprint +-25 %
  let w = nom.base * s * (0.9 + 0.2 * houseHash(variant, 2)), d = nom.base * s * (0.9 + 0.2 * houseHash(variant, 3));
  const hk = houseHash(variant, 4), h1 = houseHash(variant, 5), h3 = houseHash(variant, 6);
  const chimney = kind !== 'house_neo' && h3 > 0.55;
  const pergola = kind === 'house_stack' && h1 > 0.4;
  const stair = kind === 'house_stack' && h1 > 0.6;
  const rim = kind === 'house_neo' ? 0.35 : 0.1;
  const rad = () => Math.hypot(w / 2 + (stair ? 0.9 : rim), d / 2 + rim);
  // the rim does not scale with the walls: shrink until the whole footprint is inside maxR
  for (let i = 0; i < 6 && rad() > TOWN_RULES.maxR; i++) { const k = TOWN_RULES.maxR / rad() - 1e-4; w *= k; d *= k; }
  const chimneyUp = 0.8 + 0.6 * h1; // above the wall top
  let roofUp: number;
  switch (kind) {
    case 'house_cube': roofUp = Math.max(0.25, chimney ? chimneyUp : 0); break;
    case 'house_stack': roofUp = Math.max(2.9, pergola ? 2.42 : 0, chimney ? chimneyUp : 0); break;
    case 'house_neo': roofUp = 0.35 + 1.6; break;
    default: roofUp = Math.max(0.25, (w / 2) * 0.55, chimney ? chimneyUp : 0);
  }
  const lim = Math.min(cap, TOWN_RULES.maxH);
  let wallH = nom.wall * (0.8 + 0.4 * hk); // height +-20 %
  if (wallH + roofUp > lim + 1e-6) wallH = lim - roofUp;
  const storeys = kind === 'house_neo' ? (wallH >= 7.2 ? 3 : 2) : 1;
  return { w, d, wallH, top: wallH + roofUp, radius: rad(), chimney, pergola, stair, storeys };
}

// ---------------------------------------------------------------------------------------------
// Distances on the real Tracks
// ---------------------------------------------------------------------------------------------

/** Metres from (x, z) to the route's drivable corridor (asphalt plus shoulder), brute force. */
export function corridorGap(t: Track, x: number, z: number): number {
  const segs = t.closed ? t.n : t.n - 1;
  let best = Infinity;
  for (let i = 0; i < segs; i++) {
    const j = (i + 1) % t.n;
    const ax = t.x[i], az = t.z[i], dx = t.x[j] - ax, dz = t.z[j] - az, l2 = dx * dx + dz * dz;
    const ex = x - ax, ez = z - az;
    if (best < Infinity && ex * ex + ez * ez > (best + 40) ** 2) continue; // a segment is far shorter than 40 m
    const f = l2 > 0 ? Math.max(0, Math.min(1, (ex * dx + ez * dz) / l2)) : 0;
    const gap = Math.hypot(ex - dx * f, ez - dz * f) - (t.halfW[i] * (1 - f) + t.halfW[j] * f + t.shoulder);
    if (gap < best) best = gap;
  }
  return best;
}

export interface GlideHit { t: number; off: number; y: number }

/** Where (x, z) falls along a glide: t 0..1 from lip to landing, how far off the line, its height. */
export function alongGlide(g: Track['gates'][number], x: number, z: number): GlideHit {
  const ax = g.start[0], az = g.start[2], dx = g.target[0] - ax, dz = g.target[2] - az, l2 = dx * dx + dz * dz;
  const t = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
  const off = Math.hypot(x - (ax + dx * t), z - (az + dz * t));
  return { t, off, y: g.start[1] + (g.target[1] - g.start[1]) * t + g.apex * glideShape(t) };
}

/** The base height placeProps gives a fixed prop (the lowest of five ground points, minus 0.12). */
export function baseY(t: Track, x: number, z: number, r: number): number {
  const k = Math.min(r, 6) * 0.75;
  return Math.min(t.terrainHeight(x, z), t.terrainHeight(x + k, z), t.terrainHeight(x - k, z), t.terrainHeight(x, z + k), t.terrainHeight(x, z - k)) - 0.12;
}

/** Metres from (x, z) to a ramp's flight zone on any route (the zone's road band). */
export function rampGap(x: number, z: number): number {
  let best = Infinity;
  for (const id of ROAD_IDS) {
    const t = roadTrack(id);
    for (const [s0, s1] of RAMP_ZONES[id] ?? []) {
      for (let i = Math.round(s0 / t.ds); i <= Math.round(s1 / t.ds); i++) {
        const k = ((i % t.n) + t.n) % t.n;
        best = Math.min(best, Math.hypot(x - t.x[k], z - t.z[k]) - t.halfW[k]);
      }
    }
  }
  return best;
}

// ---------------------------------------------------------------------------------------------
// The landmark props (CITY.md 7.5)
// ---------------------------------------------------------------------------------------------

/** The nearest centre-line sample of either route: where it is and its right-hand normal. */
function nearestRoad(x: number, z: number) {
  let best = Infinity, bx = x, bz = z + 1, rx = 1, rz = 0;
  for (const id of ROAD_IDS) {
    const t = roadTrack(id);
    for (let i = 0; i < t.n; i++) {
      const d = (t.x[i] - x) ** 2 + (t.z[i] - z) ** 2;
      if (d < best) { best = d; bx = t.x[i]; bz = t.z[i]; rx = t.rx[i]; rz = t.rz[i]; }
    }
  }
  return { bx, bz, rx, rz };
}

/** Yaw that turns a prop's front (+z) square to the nearest road, facing it. */
function faceRoad(x: number, z: number): number {
  const { bx, bz, rx, rz } = nearestRoad(x, z);
  const side = (x - bx) * rx + (z - bz) * rz > 0 ? -1 : 1;
  return Math.atan2(rx * side, rz * side);
}

/** The churches, the bell tower, the chapels, the mill towers and the kamara. */
export function landmarkProps(): FixedProp[] {
  const out: FixedProp[] = [];
  // churches and chapels stand on the ground at their centre (their walls carry on 4 m below), not
  // on the lowest ground under their footprint, which on the rim's terraces is the cliff below
  for (const c of CHURCHES) {
    const rot = faceRoad(c.x, c.z), y = c.y - 0.12;
    if (c.id === 'balcony') out.push({ kind: 'church', x: c.x, z: c.z, y, rot, variant: 0.25 });
    else if (c.id === 'bell_tower') out.push({ kind: 'bell_tower', x: c.x, z: c.z, y, rot, variant: 0.5 });
    else if (c.id === 'kato_poli') out.push({ kind: 'church_byz', x: c.x, z: c.z, y, rot, variant: 0.5 });
    // the small churches: variant under 0.5 a blue dome, otherwise terracotta
    else out.push({ kind: 'church', x: c.x, z: c.z, y, rot, scale: 0.7, variant: c.id === 'aspro_blue' ? 0.3 : 0.8 });
  }
  // the cove chapel is 7 x 5 m, the Skala chapels 8 x 6
  for (const c of CHAPELS) out.push({ kind: 'chapel', x: c.x, z: c.z, y: c.y - 0.12, rot: faceRoad(c.x, c.z), variant: 0.5, ...(c.id === 'cove' ? { scale: 0.86 } : {}) });
  out.push({ kind: 'chapel', x: GRID_CHAPEL.x, z: GRID_CHAPEL.z, y: GREECE_LAND.height(GRID_CHAPEL.x, GRID_CHAPEL.z) - 0.12, rot: faceRoad(GRID_CHAPEL.x, GRID_CHAPEL.z), variant: 0.5, scale: GRID_CHAPEL.scale });
  // sails face south (+z)
  MILLS.forEach((m, k) => out.push({ kind: 'mill_tower', x: m.x, z: m.z, rot: 0, variant: (k + 0.5) / MILLS.length }));
  out.push({ kind: 'kamara', x: KAMARA.x, z: KAMARA.z, y: KAMARA.y, rot: KAMARA.rot, variant: 0.5, arch: { ...KAMARA.arch } });
  return out;
}

// ---------------------------------------------------------------------------------------------
// The houses (CITY.md 8.1)
// ---------------------------------------------------------------------------------------------

const land = GREECE_LAND;

export function slopeAt(x: number, z: number, h = land.height(x, z)) {
  const e = 2;
  const gx = (land.height(x + e, z) - h) / e;
  const gz = (land.height(x, z + e) - h) / e;
  return { slope: Math.hypot(gx, gz), down: Math.atan2(-gx, -gz) };
}

/** A footprint of radius r at (x, z) reaches into a SITE_MASKS circle. */
export function inMask(x: number, z: number, r: number) {
  for (const m of SITE_MASKS) if ((x - m.x) ** 2 + (z - m.z) ** 2 < (m.r + r) ** 2) return true;
  return false;
}

interface Circle { x: number; z: number; r: number }

function clearOf(list: Circle[], x: number, z: number, r: number, gap: number) {
  for (const o of list) if ((o.x - x) ** 2 + (o.z - z) ** 2 < (o.r + r + gap) ** 2) return false;
  return true;
}

type District = keyof typeof DISTRICTS;

function districtOk(dist: District, x: number, z: number, h: number, slope: number) {
  if (dist === 'kato') return greekBiome(x, z) === 'town' && h >= TOWN_RULES.katoMinH && slope <= TOWN_RULES.katoSlope;
  return greekBiome(x, z) === 'village' && slope <= TOWN_RULES.asproSlope;
}

/** Kinds handed out in proportion over `n` houses taken in seed order. */
function assignMix(n: number, mix: [HouseKind, number][]): HouseKind[] {
  const out: HouseKind[] = [];
  let acc = 0;
  for (const [k, share] of mix) {
    acc += share;
    while (out.length < Math.round(acc * n)) out.push(k);
  }
  while (out.length < n) out.push(mix[mix.length - 1][0]);
  return out;
}

/** The Lion street (CITY.md 6.1): a 17 m street straight under the Lion Leap's line, lined on both
 *  sides with low houses facing it between t 0.35 and 0.65 (the generator still checks each one). */
function lionStreet() {
  const g = roadTrack('greece-akropolis').gates[0];
  const dx = g.target[0] - g.start[0], dz = g.target[2] - g.start[2], L = Math.hypot(dx, dz);
  const ux = dx / L, uz = dz / L, nx = -uz, nz = ux;
  const out: { x: number; z: number; h: number; slope: number; pri: number; face: number }[] = [];
  const [t0, t1] = TOWN_RULES.underT;
  const half = 8.5 + TOWN_RULES.maxR;
  for (let s = t0 * L + 6; s <= t1 * L - 6; s += 2 * TOWN_RULES.maxR + TOWN_RULES.gap + 0.2) {
    for (const side of [-1, 1]) {
      const x = g.start[0] + ux * s + nx * half * side, z = g.start[2] + uz * s + nz * half * side;
      const h = land.height(x, z), slope = slopeAt(x, z, h).slope;
      if (!districtOk('kato', x, z, h, slope) || inMask(x, z, TOWN_RULES.maxR)) continue;
      out.push({ x, z, h, slope, pri: -1, face: Math.atan2(-nx * side, -nz * side) });
    }
  }
  return out;
}

interface Spot { x: number; z: number; ground: number; slope: number; v: number; under: boolean; cap: number; rot: number; district: District }

function generate(): FixedProp[] {
  const tracks = ROAD_IDS.map((id) => roadTrack(id));
  const gates = tracks.flatMap((t) => t.gates.map((g) => ({ g, t })));
  const lion = roadTrack('greece-akropolis').gates[0];
  const R = TOWN_RULES.maxR;
  // the widest corridor edge of each route, so far spots skip the exact measure
  const edge = tracks.map((t) => Math.max(...t.halfW) + t.shoulder);
  const placed: Circle[] = landmarkProps().map((p) => ({ x: p.x, z: p.z, r: TOWN_SIZES[p.kind].radius * (p.scale ?? 1) }));
  // the harbour's props (P5) are kept clear too
  for (const p of harbourFixed(tracks[0])) placed.push({ x: p.x, z: p.z, r: p.radius ?? HARBOUR_SIZES[p.kind].radius * (p.scale ?? 1) });
  const out: FixedProp[] = [];

  for (const dist of Object.keys(DISTRICTS) as District[]) {
    const D = DISTRICTS[dist];
    const roadMin = dist === 'kato' ? TOWN_RULES.katoRoad : TOWN_RULES.asproRoad;
    const seed = dist === 'kato' ? 101 : 202;
    // 1. candidates on a jittered grid, nearest the streets first (noise breaks up the rows)
    const cands: { x: number; z: number; h: number; slope: number; pri: number; face?: number }[] = [];
    if (dist === 'kato') cands.push(...lionStreet());
    for (let gz = 0; D.z0 + gz * GRID <= D.z1; gz++) for (let gx = 0; D.x0 + gx * GRID <= D.x1; gx++) {
      const x = D.x0 + gx * GRID + (hash2(gx * 3 + seed, gz) - 0.5) * 3;
      const z = D.z0 + gz * GRID + (hash2(gx + seed, gz * 5 + 1) - 0.5) * 3;
      if (inMask(x, z, R)) continue;
      if (dist === 'kato' && onQuayStrip(x, z)) continue;
      const road = distAny(x, z);
      if (road < roadMin + R + 4) continue; // every corridor edge is at least 4 m off its centre line
      if (road > FAR) continue; // the fill never reaches this far from a street
      const h = land.height(x, z);
      if (dist === 'kato' && h < TOWN_RULES.katoMinH) continue;
      const { slope } = slopeAt(x, z, h);
      if (!districtOk(dist, x, z, h, slope)) continue;
      cands.push({ x, z, h, slope, pri: road + 18 * hash2(gx * 7 + seed, gz * 11 + 3) });
    }
    cands.sort((a, b) => a.pri - b.pri);
    // 2. fill, each spot spaced for the widest house
    const mine: Spot[] = [];
    for (const c of cands) {
      if (mine.length >= D.count) break;
      if (!clearOf(placed, c.x, c.z, R, TOWN_RULES.gap)) continue;
      if (tracks.some((t, k) => distAny(c.x, c.z) - edge[k] - 3 < roadMin + R && corridorGap(t, c.x, c.z) < roadMin + R)) continue;
      // glide lines: only the Lion street stands in a band, low, between t 0.35 and 0.65
      let ok = true, under = false, cap: number = TOWN_RULES.maxH;
      for (const { g, t } of gates) {
        const a = alongGlide(g, c.x, c.z);
        if (a.off >= TOWN_RULES.glide + R) continue;
        if (g !== lion || a.t < TOWN_RULES.underT[0] || a.t > TOWN_RULES.underT[1]) { ok = false; break; }
        const room = Math.min(TOWN_RULES.underMaxH, a.y - TOWN_RULES.underGap - baseY(t, c.x, c.z, R));
        if (room < 4.5) { ok = false; break; }
        under = true;
        cap = Math.min(cap, room);
      }
      if (!ok) continue;
      if (rampGap(c.x, c.z) < TOWN_RULES.rampNear + R) cap = Math.min(cap, TOWN_RULES.rampMaxH);
      if (tracks.some((t) => t.terrainHeight(c.x, c.z) < 0.5)) continue; // dry on both routes' carved ground
      placed.push({ x: c.x, z: c.z, r: R });
      mine.push({
        x: c.x, z: c.z, ground: c.h, slope: c.slope, v: hash2(Math.round(c.x * 10) + seed, Math.round(c.z * 10)),
        under, cap, rot: c.face ?? faceRoad(c.x, c.z), district: dist,
      });
    }
    // 3. kinds: Kato Poli's lowest quarter (the waterfront row and the streets behind it) is
    // neoclassical; Asprochori's steepest quarter are vaults, sunk into the cliff as cave houses
    const kinds = new Map<Spot, HouseKind>();
    let rest: Spot[];
    let mix: [HouseKind, number][];
    if (dist === 'kato') {
      const low = mine.filter((m) => !m.under && !nearStraight(m.x, m.z)).sort((a, b) => a.ground - b.ground).slice(0, Math.round(mine.length * 0.15));
      for (const m of low) kinds.set(m, 'house_neo');
      // 15 % neoclassical (CITY.md said 25 %): fewer stucco-and-tile fronts, more whitewash (DECISIONS.md)
      mix = [['house_cube', 0.4 / 0.85], ['house_stack', 0.35 / 0.85], ['house_vault', 0.1 / 0.85]];
    } else {
      const steep = [...mine].sort((a, b) => b.slope - a.slope).slice(0, Math.round(mine.length * 0.25));
      for (const m of steep) kinds.set(m, m.slope > TOWN_RULES.caveSlope ? 'house_cave' : 'house_vault');
      mix = [['house_cube', 0.4 / 0.75], ['house_stack', 0.35 / 0.75]];
    }
    rest = mine.filter((m) => !kinds.has(m)).sort((a, b) => a.v - b.v);
    const handed = assignMix(rest.length, mix);
    rest.forEach((m, k) => kinds.set(m, handed[k]));
    // 4. the items, in placement order
    for (const m of mine) {
      const kind = kinds.get(m)!;
      const dims = houseDims(kind, m.v, m.cap);
      const p: FixedProp = {
        kind, x: m.x, z: m.z,
        // a cave house faces down the cliff, out of it
        rot: kind === 'house_cave' ? slopeAt(m.x, m.z).down : m.rot,
        variant: m.v, radius: dims.radius, height: dims.top,
      };
      if (m.under) p.underGlide = true;
      out.push(p);
    }
  }
  return out;
}

let cache: FixedProp[] | null = null;

/** The houses of both districts, from the fixed seed (built once). */
export function townHouses(): FixedProp[] {
  if (!cache) cache = generate();
  return cache;
}

/** Which district a house stands in. */
export function districtOf(p: { x: number; z: number }): District {
  return p.x < -700 ? 'aspro' : 'kato';
}

/** The landmark props and the houses: the same list on both routes. */
export function townFixed(_track: Track): FixedProp[] {
  return [...landmarkProps(), ...townHouses()].map((p) => (p.arch ? { ...p, arch: { ...p.arch } } : { ...p }));
}
