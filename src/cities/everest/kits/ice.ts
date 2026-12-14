// The glacier: the snout, the pinnacles, the crevasse platform, the ladder bridge and the icefall (CITY.md 8),
// with the Serac and Snout Kickers' dress and the Stairs' cairns. P5b. Pure TS (no three.js).
//
// Every spot is computed from the route plan, the land and places.ts, never from a built Track, so the
// art draws the same glacier whichever route is raced. Zone-drawn (check-only) props must survive the
// placer on both routes; the P5b test block proves it on the built tracks.

import type { Track } from '../../../world/track';
import type { FixedProp, PropWant } from '../../types';
import { GATES, LM, RAMPS } from '../places';
import { PLAN, CREVASSE } from '../shape';
import { EVEREST_LAND } from '../land';

/** Every kind this group places: check-only (its zone draws it; buildProps draws nothing). The
 *  kickers' banner poles and the Stairs' cairns are `banner-pole` and `cairn` (drawn by buildProps). */
export const ICE_KINDS: string[] = [
  'snout-cliff', 'pinnacle', 'icefall-serac', 'kicker-ice', 'kicker-marker', 'crevasse-platform', 'ladder-bridge',
];

/** Footprint radius and height (m) of each kind. */
export const SIZES: Record<string, { radius: number; height: number }> = {
  'snout-cliff': { radius: 14, height: 22 },       // one per 24 m of cliff; height per segment
  'pinnacle': { radius: 2.6, height: 10 },          // scaled 0.6-1.5
  'icefall-serac': { radius: 3.6, height: 8.5 },    // scaled 0.6-2
  'kicker-ice': { radius: 1.3, height: 1.9 },
  'kicker-marker': { radius: 0.2, height: 2.2 },
  'crevasse-platform': { radius: 5.8, height: 2.2 },
  'ladder-bridge': { radius: 6.5, height: 1.5 },
};

// ---------------------------------------------------------------- shared pure geometry (also used by furniture)

/** Placer clearance (SCENERY_CLEARANCE 4 plus its 0.5 margin) and the glide band's half width
 *  (sceneryLayout's GLIDE_HALF_WIDTH), copied: kits must not import the scenery layout (an import
 *  cycle through the city registry). */
export const PLACER_GAP = 4.5;
export const GLIDE_HALF = 8.6;
/** The widest corridor edge (half width plus shoulder) either route reaches, hairpins included. */
export const EDGE_MAX = 12.6;
/** How far the plan's centreline may stray from the built track's (m). */
const PLAN_SLACK = 1;

/** A deterministic 0-1 random stream. */
export function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

interface Line { x: Float64Array; z: Float64Array; x0: number; x1: number; z0: number; z1: number }
let lines: Line[] | null = null;
function planLines(): Line[] {
  if (lines) return lines;
  lines = [PLAN.sprint.t.dense, PLAN.circuit.t.dense].map((d) => {
    const n = d.length;
    const x = new Float64Array(n), z = new Float64Array(n);
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < n; i++) {
      x[i] = d[i].x; z[i] = d[i].z;
      x0 = Math.min(x0, x[i]); x1 = Math.max(x1, x[i]); z0 = Math.min(z0, z[i]); z1 = Math.max(z1, z[i]);
    }
    return { x, z, x0, x1, z0, z1 };
  });
  return lines;
}

/** Distance (m) from (x, z) to the nearer route's centreline (the plan, every metre). */
export function planDistance(x: number, z: number): number {
  let best2 = Infinity;
  for (const l of planLines()) {
    const b = Math.sqrt(best2);
    if (x < l.x0 - b || x > l.x1 + b || z < l.z0 - b || z > l.z1 + b) continue;
    for (let i = 0; i < l.x.length; i++) {
      const d = (l.x[i] - x) ** 2 + (l.z[i] - z) ** 2;
      if (d < best2) best2 = d;
    }
  }
  return Math.sqrt(best2);
}

/** The sprint's plan point nearest (x, z): its s, position, heading `a` (rad, from +x toward +z). */
export function sprintNearest(x: number, z: number) {
  const d = PLAN.sprint.t.dense;
  let k = 0, best = Infinity;
  for (let i = 0; i < d.length; i++) {
    const e = (d[i].x - x) ** 2 + (d[i].z - z) ** 2;
    if (e < best) { best = e; k = i; }
  }
  return { ...d[k], dist: Math.sqrt(best) };
}

/** Distance (m) from (x, z) to the nearest wing gate's glide line (lip to landing). */
export function gateLineDistance(x: number, z: number): number {
  let best = Infinity;
  for (const g of GATES) {
    const [ax, az] = g.launch, [bx, bz] = g.land;
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
    best = Math.min(best, Math.hypot(x - (ax + dx * t), z - (az + dz * t)));
  }
  return best;
}

/** True when a footprint of radius r at (x, z) keeps `gap` m from either route's corridor (measured
 *  conservatively on the plan) and from every glide band. */
export function clearOfRoads(x: number, z: number, r: number, gap = PLACER_GAP + PLAN_SLACK) {
  return planDistance(x, z) - EDGE_MAX - r >= gap && gateLineDistance(x, z) - GLIDE_HALF - r >= gap;
}

const H = (x: number, z: number) => EVEREST_LAND.height(x, z);
const DEG = Math.PI / 180;

// ---------------------------------------------------------------- the snout (LANDMARKS 8.1)

/** The snout's line: the cliff's foot runs west to east here, buried in the moraine; the glacier's
 *  step rises behind it to SNOUT.topZ. */
export const SNOUT = { x0: -250, x1: 140, footZ: -1396, topZ: -1424, every: 6, portalX: -55 } as const;

/** One column of the ice cliff every 6 m: its foot (x, z, y), its height (the terrain's step, 0 where
 *  the glacier has none), and the ground behind its top. */
export function snoutColumns() {
  const out: { x: number; z: number; y: number; h: number; topY: number }[] = [];
  const r = rng(1410);
  for (let x = SNOUT.x0; x <= SNOUT.x1 + 1e-6; x += SNOUT.every) {
    const wob = 3 * Math.sin(x * 0.031) + 1.6 * Math.sin(x * 0.11 + 1.3) + (r() - 0.5) * 1.2;
    const z = SNOUT.footZ + wob;
    const low = H(x, SNOUT.footZ + 4), high = H(x, SNOUT.topZ - 2);
    const step = Math.max(0, high - low);
    // the cliff follows the step; it fades out where the step is under 2 m, and over the last 30 m
    // before x 140 (the sprint ramps onto the glacier there without a wall)
    const fade = Math.min(1, Math.max(0, (SNOUT.x1 - x) / 30)) * Math.min(1, Math.max(0, (step - 1) / 3));
    out.push({ x, z, y: low - 2, h: (step + 2) * fade, topY: high });
  }
  return out;
}

// ---------------------------------------------------------------- the Pinnacle Slalom (LANDMARKS 8.2)

export const PINNACLE_CAP = { low: 20, medium: 40, high: 40, ultra: 40 } as const;
export interface IceSpot { x: number; z: number; scale: number; yaw: number; lean: number; leanDir: number }

let pinnacles: IceSpot[] | null = null;
/** 40 pinnacles round (85, -1580), r 55, x 20-150, each clear of both routes; ordered so that any
 *  prefix (Low keeps 20) is spread over the whole field. */
export function pinnacleSpots(): IceSpot[] {
  if (pinnacles) return pinnacles;
  const r = rng(1580);
  const c = LM.pinnacles;
  const got: IceSpot[] = [];
  for (let tries = 0; got.length < 40 && tries < 4000; tries++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * c.r;
    const x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d;
    const scale = 0.6 + 0.9 * r();
    if (x < 20 || x > 150) continue;
    const rad = SIZES.pinnacle.radius * scale;
    if (!clearOfRoads(x, z, rad)) continue;
    if (got.some((p) => Math.hypot(p.x - x, p.z - z) < rad + SIZES.pinnacle.radius * p.scale + 1.5)) continue;
    got.push({ x, z, scale, yaw: r() * Math.PI * 2, lean: r() * 8 * DEG, leanDir: r() * Math.PI * 2 });
  }
  return (pinnacles = got);
}

// ---------------------------------------------------------------- the icefall (LANDMARKS 8.4)

export const SERAC_CAP = { low: 30, medium: 60, high: 60, ultra: 80 } as const;

let seracs: IceSpot[] | null = null;
/** 80 seracs round (-40, -2230), r 160 (Low keeps the first 30, Medium and High 60). */
export function icefallSpots(): IceSpot[] {
  if (seracs) return seracs;
  const r = rng(2230);
  const c = LM.icefall;
  const got: IceSpot[] = [];
  for (let tries = 0; got.length < 80 && tries < 6000; tries++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * c.r;
    const x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d * 0.8;
    const scale = 0.6 + 1.4 * r() * r();
    const rad = SIZES['icefall-serac'].radius * scale;
    if (!clearOfRoads(x, z, rad)) continue;
    if (got.some((p) => Math.hypot(p.x - x, p.z - z) < rad + SIZES['icefall-serac'].radius * p.scale)) continue;
    got.push({ x, z, scale, yaw: r() * Math.PI * 2, lean: (6 + 14 * r()) * DEG, leanDir: r() * Math.PI * 2 });
  }
  return (seracs = got);
}

/** The icefall's 12 ladders (six up serac faces, six across gaps between seracs) and its fixed
 *  ropes: indices into icefallSpots()'s first 30 (kept on every preset). */
export function icefallRigging() {
  const s = icefallSpots().slice(0, 30);
  const ladders: { a: number; b: number | null }[] = [];
  const ropes: [number, number][] = [];
  for (let i = 0; i < 6; i++) ladders.push({ a: i * 4, b: null });
  // across gaps: the nearest neighbour of six other seracs
  for (let i = 0; i < 6; i++) {
    const a = 2 + i * 4;
    let b = -1, best = Infinity;
    for (let j = 0; j < s.length; j++) {
      if (j === a) continue;
      const d = Math.hypot(s[j].x - s[a].x, s[j].z - s[a].z);
      if (d < best) { best = d; b = j; }
    }
    ladders.push({ a, b });
  }
  // fixed ropes: each of the first 14 seracs to its nearest neighbour up the icefall (north)
  for (let i = 0; i < 14; i++) {
    let b = -1, best = Infinity;
    for (let j = 0; j < s.length; j++) {
      if (j === i || s[j].z > s[i].z) continue;
      const d = Math.hypot(s[j].x - s[i].x, s[j].z - s[i].z);
      if (d < best) { best = d; b = j; }
    }
    if (b >= 0 && best < 45) ropes.push([i, b]);
  }
  return { ladders, ropes };
}

// ---------------------------------------------------------------- the Stairs' cairns (LANDMARKS 8.5)

/** The three hairpins' turn centres and outward directions (from the plan's marks). */
export function hairpins() {
  const R = 24;
  const marks = PLAN.sprint.t.marks.filter((m) => m.name.startsWith('hairpin'));
  return marks.map((m) => {
    const sigma = m.name.includes('left') ? -1 : 1;
    const right = (a: number) => [-Math.sin(a), Math.cos(a)];
    const [rx, rz] = right(m.a);
    const cx = m.x + sigma * R * rx, cz = m.z + sigma * R * rz;
    const [mx, mz] = right(m.a + sigma * 65 * DEG);
    return { cx, cz, ox: -sigma * mx, oz: -sigma * mz, R };
  });
}

/** 12 cairns, four on the outside of each hairpin (1-1.8 m: scale 0.75-1.25 of the 1.4 m stack). */
export function stairsCairns() {
  const out: { x: number; z: number; scale: number; hairpin: number }[] = [];
  const r = rng(2541);
  hairpins().forEach((h, k) => {
    for (const th of [-52, -22, 22, 52]) {
      const c = Math.cos(th * DEG), s = Math.sin(th * DEG);
      const dx = h.ox * c - h.oz * s, dz = h.ox * s + h.oz * c;
      const R = h.R + EDGE_MAX + PLACER_GAP + PLAN_SLACK + 1.2;
      out.push({ x: h.cx + dx * R, z: h.cz + dz * R, scale: 0.75 + 0.5 * r(), hairpin: k });
    }
  });
  return out;
}

// ---------------------------------------------------------------- kicker dress (CITY.md 8.2 changes 5 and 6)

/** How far each kicker's banner poles stand from the road's centre, left and right: the corridor's
 *  edge there + 4.6 m + the pole (CITY.md's nominal ±14 m). The Serac Kicker's right side is wider:
 *  the circuit's Snout Hairpin opens there, 3 m right of the sprint and 1 m wider. */
export const KICKER_LAT = { serac: { left: 15.0, right: 20.0 }, snout: { left: 16.2, right: 16.2 } } as const;

/** A kicker's frame: its lip, forward and right (compass heading: 0 north, 90 east). */
function kickerFrame(id: 'serac' | 'snout') {
  const k = RAMPS.find((r) => r.id === id)!;
  const h = k.heading * DEG;
  return { lip: k.lip, fx: Math.sin(h), fz: -Math.cos(h), rx: Math.cos(h), rz: Math.sin(h) };
}

/** The Serac Kicker's dress (two banner poles, four blue-ice blocks) and the Snout Kicker's (two
 *  banner poles, four marker poles), all beside the road at KICKER_LAT. */
export function kickerDress() {
  const at = (id: 'serac' | 'snout', back: number, lat: number) => {
    const f = kickerFrame(id);
    return { x: f.lip.x - f.fx * back + f.rx * lat, z: f.lip.z - f.fz * back + f.rz * lat, yaw: Math.atan2(f.fx, f.fz) };
  };
  const S = KICKER_LAT.serac, N = KICKER_LAT.snout;
  const b = SIZES['kicker-ice'].radius + 0.3;
  return {
    poles: [at('serac', 0, S.right), at('serac', 0, -S.left), at('snout', 0, N.right), at('snout', 0, -N.left)],
    blocks: [at('serac', 5, S.right + b), at('serac', 5, -S.left - b), at('serac', 11, S.right + b + 0.4), at('serac', 11, -S.left - b - 0.4)],
    markers: [at('snout', 6, N.right), at('snout', 6, -N.left), at('snout', 12, N.right), at('snout', 12, -N.left)],
  };
}

// ---------------------------------------------------------------- the crevasse (LANDMARKS 8.3)

/** The crowd platform by the Crevasse Gate, its front toward the road. */
export function crevassePlatformSpec() {
  const p = LM.crevassePlatform;
  const n = sprintNearest(p.x, p.z);
  return { x: p.x, z: p.z, y: H(p.x, p.z), yaw: Math.atan2(n.x - p.x, n.z - p.z) + Math.PI };
}

/** The ladder bridge across the crevasse's west end: the rims at x, the number of 3.2 m ladders that
 *  span the gap with 0.5 m of bearing at each lip, and the deck height. */
export function ladderSpec() {
  const x = LM.ladderBridge.x;
  // the crevasse's axis at x (its from-to line)
  const [ax, az] = CREVASSE.from, [bx, bz] = CREVASSE.to;
  const zc = az + ((x - ax) / (bx - ax)) * (bz - az);
  const rimY = H(x, zc - 30) - 2;
  let zs = zc, zn = zc;
  while (H(x, zs) < rimY && zs < zc + 30) zs += 0.25;
  while (H(x, zn) < rimY && zn > zc - 30) zn -= 0.25;
  const gap = zs - zn;
  const n = Math.max(3, Math.ceil((gap + 1) / 3.2));
  const len = n * 3.2;
  const mid = (zs + zn) / 2;
  return { x, z: mid, zS: mid + len / 2, zN: mid - len / 2, y: Math.min(H(x, zs + 0.5), H(x, zn - 0.5)) + 0.1, n, gap };
}

/** The group's props at exact spots. */
export function iceFixed(track: Track): FixedProp[] {
  void track;
  const out: FixedProp[] = [];
  // the cliff, as 24 m segments
  const cols = snoutColumns();
  for (let i = 2; i < cols.length; i += 4) {
    const c = cols[i];
    if (c.h < 1) continue;
    out.push({ kind: 'snout-cliff', x: c.x, z: c.z - 6, rot: 0, y: c.y, height: c.h });
  }
  for (const p of pinnacleSpots()) out.push({ kind: 'pinnacle', x: p.x, z: p.z, rot: p.yaw, scale: p.scale });
  for (const s of icefallSpots()) out.push({ kind: 'icefall-serac', x: s.x, z: s.z, rot: s.yaw, scale: s.scale });
  const d = kickerDress();
  for (const p of d.poles) out.push({ kind: 'banner-pole', x: p.x, z: p.z, rot: p.yaw });
  for (const b of d.blocks) out.push({ kind: 'kicker-ice', x: b.x, z: b.z, rot: b.yaw });
  for (const m of d.markers) out.push({ kind: 'kicker-marker', x: m.x, z: m.z, rot: m.yaw });
  const cp = crevassePlatformSpec();
  out.push({ kind: 'crevasse-platform', x: cp.x, z: cp.z, rot: cp.yaw });
  const lb = ladderSpec();
  out.push({ kind: 'ladder-bridge', x: lb.x, z: lb.z, rot: 0, y: lb.y - 1 });
  for (const c of stairsCairns()) out.push({ kind: 'cairn', x: c.x, z: c.z, rot: c.x * 0.37, scale: c.scale });
  return out;
}

/** Props the placer searches for. */
export function wants(track: Track): PropWant[] {
  void track;
  return [];
}
