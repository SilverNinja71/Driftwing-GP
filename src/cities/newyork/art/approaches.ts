// New York art module: approaches (P3, CITY.md 7.1; LANDMARKS 3.1 and 4). Under every dressed
// span the supports New York draws itself (the engine draws no pillars there, E10):
//  - `newyork-arches`: granite arch bays (about 24 m along the road, extruded between the road's own
//    sample frames, so they wedge on the Anchorage Curve), walled where the deck is under 12 m above
//    the ground, open arches elsewhere;
//  - `newyork-bastion`: one battered granite block under the exit ramp's tight turn, a lamp on each
//    corner;
//  - `newyork-trestle`: the Flyover's riveted steel bents every 18 m, plate girders and a steel deck
//    plate between them;
//  - `newyork-suspended` and `newyork-bascule`: nothing here (granite.ts and bascule.ts).
// Both routes show every structure: the supports are built from each route's own track and keyed by
// world position (a circuit bay that the sprint's bays already cover is skipped), and where the
// current route doesn't drive a structure its road deck is built too (an asphalt slab with kerbs,
// parapets and lamps at the other route's heights), clipped out of the driven road's corridor.
// Stone and steel go into the L0 tiles (near) and the L1 sectors (far, hidden where the tile shows).
//
// This file also holds P3's small shared helpers (colours, the trace the audit reads, the deck slab,
// the twin-globe lamp), used by granite.ts and bascule.ts.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import { routePlacements, RAMP } from '../../../world/placements';
import { nyNaturalHeight } from '../land';
import type { ArtModule, Kit, NyCtx, PartOpts } from './core';

export const SPRINT = 'newyork-rainlight';
export const CIRCUIT = 'newyork-lumen';

/** P3's palette (sRGB): rain-dark granite, its darker wet courses and pale dressings, the steels. */
export const P3C = {
  granite: '#6a6660', graniteDark: '#4b4845', granitePale: '#8d887e', graniteWet: '#3d3b39',
  steelBlack: '#1e2022', steelBlue: '#3b4a57', steelGreen: '#2f4b3d', copper: '#3e6e5f',
  concrete: '#86837e', asphalt: '#2b2c2e', kerb: '#77746e', rail: '#7c848a', brick: '#7a3d2c',
  lamp: '#ffc98a', glass: '#e0b070', red: '#b3261e', white: '#d8d6d0', iron: '#1b1c1d',
};

// --------------------------------------------------------------------------------------------
// the trace: every part's world bounding box, by kind (read by audit/p3.ts; off in the game)

export interface P3Part { kind: string; x0: number; y0: number; z0: number; x1: number; y1: number; z1: number; /** a quad's four corners (xyz) */ q?: number[] }
export const P3_TRACE = { on: false, parts: [] as P3Part[] };

/** Record a part's bounding box from a flat list of xyz points (only when tracing). */
export function trace(kind: string, pts: ArrayLike<number>, quad = false) {
  if (!P3_TRACE.on) return;
  let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
  for (let i = 0; i + 2 < pts.length; i += 3) {
    x0 = Math.min(x0, pts[i]); x1 = Math.max(x1, pts[i]);
    y0 = Math.min(y0, pts[i + 1]); y1 = Math.max(y1, pts[i + 1]);
    z0 = Math.min(z0, pts[i + 2]); z1 = Math.max(z1, pts[i + 2]);
  }
  if (x0 <= x1) P3_TRACE.parts.push({ kind, x0, y0, z0, x1, y1, z1, q: quad ? Array.from(pts) : undefined });
}

/** kit.box, traced */
export function tbox(k: Kit, kind: string, w: number, h: number, d: number, x: number, y: number, z: number, yaw = 0, o: PartOpts = {}, bottom = false) {
  k.box(w, h, d, x, y, z, yaw, o, bottom);
  if (!P3_TRACE.on) return;
  const c = Math.cos(yaw), s = Math.sin(yaw), pts: number[] = [];
  // bottom corners then top corners, each round the rim (an oriented box for the audit)
  for (const dy of [0, h]) for (const [lx, lz] of [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]]) pts.push(x + lx * c + lz * s, y + dy, z - lx * s + lz * c);
  trace(kind, pts, true);
}

/** kit.quad, traced; with `out` (a rough outward direction) it turns itself to face that way. */
export function tquad(k: Kit, kind: string, a: THREE.Vector3Like, b: THREE.Vector3Like, c: THREE.Vector3Like, d: THREE.Vector3Like, o: PartOpts = {}, out?: THREE.Vector3Like) {
  if (out) {
    const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z, vx = c.x - a.x, vy = c.y - a.y, vz = c.z - a.z;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (nx * out.x + ny * out.y + nz * out.z < 0) { const tmp = b; b = d; d = tmp; }
  }
  k.quad(a, b, c, d, o);
  if (P3_TRACE.on) trace(kind, [a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, d.x, d.y, d.z], true);
}

/** kit.beam, traced */
export function tbeam(k: Kit, kind: string, a: THREE.Vector3Like, b: THREE.Vector3Like, w: number, h: number, o: PartOpts = {}) {
  k.beam(a, b, w, h, o);
  if (!P3_TRACE.on) return;
  const r = Math.max(w, h) / 2;
  trace(kind, [Math.min(a.x, b.x) - r, Math.min(a.y, b.y) - r, Math.min(a.z, b.z) - r, Math.max(a.x, b.x) + r, Math.max(a.y, b.y) + r, Math.max(a.z, b.z) + r]);
}

/** kit.geo, traced (its real bounding box, unless `as` gives logical boxes instead) */
export function tgeo(k: Kit, kind: string, g: THREE.BufferGeometry, m: THREE.Matrix4 | undefined, o: PartOpts = {}, as?: number[][]) {
  k.geo(g, m, o);
  if (!P3_TRACE.on) return;
  if (as) { for (const b of as) trace(kind, b); return; }
  const p = g.getAttribute('position');
  const v = new THREE.Vector3(), pts: number[] = [];
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (m) v.applyMatrix4(m); pts.push(v.x, v.y, v.z); }
  trace(kind, pts);
}

// --------------------------------------------------------------------------------------------
// the road

/** What a kicker adds to the road at road metre s (linear over its slope; the leaf is a straight
 *  plate). On the base the engine draws no kicker yet: the structures follow the design's surface. */
export function kickH(t: Track, s: number): number {
  let h = 0;
  for (const r of routePlacements(t.def).ramps) {
    if (r.kind !== 'kicker') continue;
    const len = r.len ?? RAMP.len, top = r.h ?? RAMP.h;
    if (s > r.s - len && s <= r.s) h = Math.max(h, (top * (s - (r.s - len))) / len);
  }
  return h;
}

/** The road's surface height at sample i, lateral lat (bank and kicker included; `after` takes
 *  the height just past the sample, so a kicker's lip reads as the road beyond it). */
export function roadTop(t: Track, i: number, lat = 0, after = false): number {
  const k = t.idx(i);
  return t.y[k] - Math.tan(t.bank[k]) * lat + kickH(t, k * t.ds + (after ? 0.01 : 0));
}

/** Kicker lips (sample indices) of track t. */
function lipSamples(t: Track): number[] {
  return routePlacements(t.def).ramps.filter((r) => r.kind === 'kicker').map((r) => Math.round(r.s / t.ds));
}

/** A point at sample i, lat to the right, at height y. */
export function at3(t: Track, i: number, lat: number, y: number) {
  const k = t.idx(i);
  return new THREE.Vector3(t.x[k] + t.rx[k] * lat, y, t.z[k] + t.rz[k] * lat);
}

/** Sample index range of road metres [from, to] (open routes clamp; closed routes may wrap past n). */
export function spanIdx(t: Track, from: number, to: number): [number, number] {
  const a = Math.max(0, Math.round(from / t.ds));
  let b = Math.round(to / t.ds);
  if (!t.closed) b = Math.min(b, t.n - 1);
  return [a, b];
}

/** Is (x, z) at height y inside track t's race corridor (road half-width + shoulder + pad)? */
export function inCorridor(t: Track, x: number, z: number, y: number, pad = 0.6, dy = 8): boolean {
  let hit = false;
  t.forEachSampleNear(x, z, 24, (i) => {
    if (hit) return;
    const dx = x - t.x[i], dz = z - t.z[i];
    const along = dx * t.tx[i] + dz * t.tz[i];
    if (Math.abs(along) > t.ds * 0.75) return;
    const lat = dx * t.rx[i] + dz * t.rz[i];
    if (Math.abs(lat) < t.halfW[i] + t.shoulder + pad && Math.abs(t.y[i] - y) < dy) hit = true;
  });
  return hit;
}

/** Where a part goes: the L0 tile holding (x, z), or the L1 sector with the tile's hide centre. */
export function tileKit(c: NyCtx, x: number, z: number, far: boolean): { kit: Kit; hide?: [number, number, 1 | 2 | 3] } {
  if (!far) return { kit: c.tiles.nearAt(x, z) };
  const [cx, cz] = c.tiles.tileCentre(x, z);
  return { kit: c.tiles.farAt(x, z), hide: [cx, cz, 1] };
}

// --------------------------------------------------------------------------------------------
// lamps

/** A twin-globe standard (5.5 m): a post, a crossbar along `yaw`, two globes. Returns the globes. */
export function twinGlobe(k: Kit, x: number, y: number, z: number, yaw: number, hide?: [number, number, 1 | 2 | 3], far = false): [number, number, number][] {
  const o: PartOpts = { colour: P3C.steelGreen, rough: 0.5, metal: 0.6, hide };
  const ca = Math.sin(yaw), sa = Math.cos(yaw);
  const globes: [number, number, number][] = [[x - ca * 0.9, y + 5.55, z - sa * 0.9], [x + ca * 0.9, y + 5.55, z + sa * 0.9]];
  if (far) {
    tbox(k, 'lamp', 0.3, 5.6, 0.3, x, y, z, 0, o);
    return globes;
  }
  tbox(k, 'lamp', 0.55, 1.0, 0.55, x, y, z, yaw, o);
  tbox(k, 'lamp', 0.22, 4.3, 0.22, x, y + 1.0, z, yaw, o);
  tbox(k, 'lamp', 0.12, 0.12, 1.9, x, y + 5.05, z, yaw, o);
  const g = new THREE.SphereGeometry(0.3, 6, 4);
  for (const [gx, gy, gz] of globes) tgeo(k, 'lamp', g, new THREE.Matrix4().makeTranslation(gx, gy, gz), { colour: P3C.lamp, glow: 2.2, rough: 0.3, hide });
  g.dispose();
  return globes;
}

/** A trestle standard: a post on the parapet with a lantern 7 m up. Returns the head. */
export function trestleLamp(k: Kit, x: number, y: number, z: number, hide?: [number, number, 1 | 2 | 3]): [number, number, number] {
  tbox(k, 'lamp', 0.24, 6.6, 0.24, x, y, z, 0, { colour: P3C.steelBlue, rough: 0.5, metal: 0.6, hide });
  tbox(k, 'lamp', 0.55, 0.7, 0.55, x, y + 6.6, z, 0, { colour: '#ffb060', glow: 2.2, hide });
  return [x, y + 7.0, z];
}

/** Lamp glows and light sources (the lights module draws the sprites). */
export function lampLight(c: NyCtx, heads: [number, number, number][], colour: string, size = 0.9) {
  for (const [x, y, z] of heads) c.glows.push({ x, y, z, colour, size, intensity: 2.5, kind: 'lamp' });
  if (heads.length) {
    let x = 0, y = 0, z = 0;
    for (const h of heads) { x += h[0]; y += h[1]; z += h[2]; }
    c.lights.push({ x: x / heads.length, y: y / heads.length, z: z / heads.length, colour, radius: 16, gain: 1 });
  }
}


// --------------------------------------------------------------------------------------------
// directions (outward hints for tquad)

/** the road's right at sample i, times sd */
export function rightOf(t: Track, i: number, sd = 1) { const k = t.idx(i); return new THREE.Vector3(t.rx[k] * sd, 0, t.rz[k] * sd); }
/** the road's forward at sample i, times sd */
export function fwdOf(t: Track, i: number, sd = 1) { const k = t.idx(i); return new THREE.Vector3(t.tx[k] * sd, 0, t.tz[k] * sd); }
export const UP = new THREE.Vector3(0, 1, 0);
export const DOWN = new THREE.Vector3(0, -1, 0);

// --------------------------------------------------------------------------------------------
// the road deck of a structure the current route doesn't drive

export interface SlabOpts {
  /** parapet style: granite (arches, bastion) or steel rail (the bridge, the Flyover, the leaf) */
  style: 'stone' | 'steel';
  /** where each piece goes */
  kitFor: (x: number, z: number, far: boolean) => { kit: Kit; hide?: [number, number, 1 | 2 | 3] };
  lamps?: 'twin' | 'trestle';
  /** lamp spacing (m) */
  lampEvery?: number;
  /** build the far version too */
  far?: boolean;
}

/**
 * The deck of route t from sample i0 to i1 (t isn't the driven route): asphalt, kerbs, parapets,
 * a fascia and an underside, every 3 samples; strips inside the driven road's corridor are dropped.
 */
export function deckSlab(c: NyCtx, t: Track, i0: number, i1: number, o: SlabOpts) {
  const drive = c.track;
  const lats = [-1, -0.5, 0, 0.5, 1];
  const lips = lipSamples(t);
  const stone = o.style === 'stone';
  const ph = stone ? 1.05 : 0.85, pw = 0.5;
  let lampAcc = 0, side = 1;
  for (let i = i0, j = i0; i < i1; i = j) {
    // 6 m pieces, 2 m on tight corners
    j = Math.min(i + (Math.abs(t.curv[t.idx(i)]) > 0.015 ? 1 : 3), i1);
    for (const l of lips) if (l > i && l < j) j = l; // a piece ends at a kicker's lip
    const after = lips.includes(i);
    const mx = (t.x[t.idx(i)] + t.x[t.idx(j)]) / 2, mz = (t.z[t.idx(i)] + t.z[t.idx(j)]) / 2;
    const { kit: k, hide } = o.kitFor(mx, mz, false);
    const e0 = t.halfW[t.idx(i)] + t.shoulder, e1 = t.halfW[t.idx(j)] + t.shoulder;
    const A = (lat: number, dy: number) => at3(t, i, lat, roadTop(t, i, lat, after) + dy);
    const B = (lat: number, dy: number) => at3(t, j, lat, roadTop(t, j, lat) + dy);
    const R = rightOf(t, i);
    /** is the strip from u0 to u1 (fractions of the half-width) clear of the driven corridor? */
    const free = (u0: number, u1 = u0) => {
      for (const u of [u0, (u0 + u1) / 2, u1]) for (const p of [A(u * e0, 0), B(u * e1, 0), A(u * e0, 0).lerp(B(u * e1, 0), 0.5)]) {
        if (inCorridor(drive, p.x, p.z, p.y, 0.4, 6)) return false;
      }
      return true;
    };
    const asph: PartOpts = { colour: P3C.asphalt, rough: 0.55, hide };
    const under: PartOpts = { colour: stone ? P3C.graniteDark : P3C.steelBlue, rough: 0.8, metal: stone ? 0 : 0.4, hide };
    for (let s = 0; s + 1 < lats.length; s++) {
      const u0 = lats[s], u1 = lats[s + 1];
      if (!free(u0, u1)) continue;
      tquad(k, 'deck', A(u0 * e0, -0.02), B(u0 * e1, -0.02), B(u1 * e1, -0.02), A(u1 * e0, -0.02), asph, UP);
      tquad(k, 'deck-under', A(u0 * e0, -1.3), B(u0 * e1, -1.3), B(u1 * e1, -1.3), A(u1 * e0, -1.3), under, DOWN);
    }
    const col = stone ? P3C.granitePale : P3C.rail;
    const po: PartOpts = { colour: col, rough: stone ? 0.85 : 0.4, metal: stone ? 0 : 0.5, hide };
    const kp: PartOpts = { colour: P3C.kerb, rough: 0.8, hide };
    for (const sd of [-1, 1]) {
      if (!free(sd * 0.9, sd * (1 + (pw + 0.3) / e0))) continue;
      const out = R.clone().multiplyScalar(sd), inn = R.clone().multiplyScalar(-sd);
      // kerb: a 0.13 m step along the asphalt's edge
      tquad(k, 'kerb', A(sd * (e0 - 0.35), 0.13), B(sd * (e1 - 0.35), 0.13), B(sd * (e1 + 0.25), 0.13), A(sd * (e0 + 0.25), 0.13), kp, UP);
      tquad(k, 'kerb', A(sd * (e0 - 0.35), 0), B(sd * (e1 - 0.35), 0), B(sd * (e1 - 0.35), 0.13), A(sd * (e0 - 0.35), 0.13), kp, inn);
      // parapet: inner face, top, outer face down past the fascia, its underside
      const ia = sd * (e0 + 0.25), ib = sd * (e1 + 0.25), oa = sd * (e0 + 0.25 + pw), ob = sd * (e1 + 0.25 + pw);
      tquad(k, 'parapet', A(ia, 0), B(ib, 0), B(ib, ph), A(ia, ph), po, inn);
      tquad(k, 'parapet', A(ia, ph), B(ib, ph), B(ob, ph), A(oa, ph), po, UP);
      tquad(k, 'parapet', A(oa, -1.3), B(ob, -1.3), B(ob, ph), A(oa, ph), po, out);
      tquad(k, 'parapet', A(ia, -1.3), B(ib, -1.3), B(ob, -1.3), A(oa, -1.3), po, DOWN);
    }
    // the far version: the asphalt and the two outer faces
    if (o.far) {
      const f = o.kitFor(mx, mz, true);
      const fo: PartOpts = { colour: col, hide: f.hide };
      const ea = e0 + 0.25 + pw, eb = e1 + 0.25 + pw;
      if (free(-1, 0) && free(0, 1)) tquad(f.kit, 'deck', A(-e0, -0.05), B(-e1, -0.05), B(e1, -0.05), A(e0, -0.05), { colour: P3C.asphalt, hide: f.hide }, UP);
      for (const sd of [-1, 1]) {
        if (!free(sd * 0.9, sd)) continue;
        tquad(f.kit, 'parapet', A(sd * ea, -1.3), B(sd * eb, -1.3), B(sd * eb, ph), A(sd * ea, ph), fo, R.clone().multiplyScalar(sd));
      }
    }
    // lamps, staggered side to side
    if (o.lamps) {
      lampAcc += (j - i) * t.ds;
      if (lampAcc >= (o.lampEvery ?? 28)) {
        lampAcc = 0;
        side = -side;
        const lat = side * (e0 + 0.5);
        const p = A(lat, ph);
        if (!inCorridor(drive, p.x, p.z, p.y, 1.0, 6)) {
          const yaw = Math.atan2(t.tx[t.idx(i)], t.tz[t.idx(i)]);
          if (o.lamps === 'twin') lampLight(c, twinGlobe(k, p.x, p.y, p.z, yaw, hide), '#ffc98a');
          else lampLight(c, [trestleLamp(k, p.x, p.y, p.z, hide)], '#ffa64a');
        }
      }
    }
  }
}

// --------------------------------------------------------------------------------------------
// the supports

const GR: PartOpts = { colour: P3C.granite, rough: 0.82 };
const GP: PartOpts = { colour: P3C.granitePale, rough: 0.8 };
const GD: PartOpts = { colour: P3C.graniteDark, rough: 0.85 };
const GW: PartOpts = { colour: P3C.graniteWet, rough: 0.6 };

/** The deck underside's height at sample i: the lowest road over it of either route, so a shared
 *  bay never pokes through the other route's asphalt where the two merge. */
const UNDER = new WeakMap<Track, Map<number, number>>();
function underside(c: NyCtx, t: Track, i: number): number {
  const k = t.idx(i);
  let memo = UNDER.get(t);
  if (!memo) { memo = new Map(); UNDER.set(t, memo); }
  const m = memo.get(k);
  if (m !== undefined) return m;
  let y = roadTop(t, i) - 1.3;
  for (const other of Object.values(c.tracks)) {
    if (other === t || other.def.id === t.def.id) continue;
    other.forEachSampleNear(t.x[k], t.z[k], 24, (j) => {
      const dx = t.x[k] - other.x[j], dz = t.z[k] - other.z[j];
      if (Math.abs(dx * other.tx[j] + dz * other.tz[j]) > other.ds) return;
      const lat = dx * other.rx[j] + dz * other.rz[j];
      if (Math.abs(lat) < other.halfW[j] + other.shoulder + 1.5 && Math.abs(other.y[j] - t.y[k]) < 4) y = Math.min(y, other.y[j] - 1.3);
    });
  }
  memo.set(k, y);
  return y;
}

/** Is sample i of the circuit already supported by the sprint's structure (the same family)? */
function coveredBySprint(c: NyCtx, t: Track, i: number, family: string[]): boolean {
  if (t.def.id === SPRINT) return false;
  const S = c.tracks[SPRINT];
  if (!S) return false;
  const k = t.idx(i);
  let hit = false;
  S.forEachSampleNear(t.x[k], t.z[k], 24, (j) => {
    if (hit) return;
    const dx = t.x[k] - S.x[j], dz = t.z[k] - S.z[j];
    if (Math.abs(dx * S.tx[j] + dz * S.tz[j]) > S.ds) return;
    const lat = dx * S.rx[j] + dz * S.rz[j];
    if (Math.abs(lat) > S.halfW[j] + S.shoulder || Math.abs(S.y[j] - t.y[k]) > 3) return;
    const s = j * S.ds;
    if ((S.def.dressedSpans ?? []).some((d) => family.includes(d.dress) && s >= d.from - 1 && s <= d.to + 1)) hit = true;
  });
  return hit;
}

const ground = (x: number, z: number) => Math.max(nyNaturalHeight(x, z), -9);

/** y, lowered under any other route's road over (x, z) within 4 m of it in height, so a support's
 *  face never pokes through the asphalt where two decks merge. */
function capUnder(c: NyCtx, t: Track, x: number, z: number, y: number): number {
  for (const o of Object.values(c.tracks)) {
    if (o.def.id === t.def.id) continue;
    o.forEachSampleNear(x, z, 20, (j) => {
      const dx = x - o.x[j], dz = z - o.z[j];
      if (Math.abs(dx * o.tx[j] + dz * o.tz[j]) > o.ds) return;
      const lat = dx * o.rx[j] + dz * o.rz[j];
      const ry = o.y[j] - Math.tan(o.bank[j]) * lat;
      if (Math.abs(lat) < o.halfW[j] + o.shoulder + 0.8 && ry - y > -4 && ry - y < 3) y = Math.min(y, ry - 1.3);
    });
  }
  return y;
}

/** One arch bay (or walled bay) from sample a to sample b of track t. */
function archBay(c: NyCtx, t: Track, a: number, b: number, endA: boolean, endB: boolean) {
  const mid = Math.round((a + b) / 2), km = t.idx(mid);
  const cx = t.x[km], cz = t.z[km];
  const near = tileKit(c, cx, cz, false), far = tileKit(c, cx, cz, true);
  const k = near.kit, f = far.kit;
  const W = (i: number) => t.halfW[t.idx(i)] + t.shoulder + 1.2;
  const gMid = Math.max(ground(cx, cz), 0);
  const hMid = underside(c, t, mid) + 0.1 - gMid;
  if (hMid < 0.8) return;
  const L = (b - a) * t.ds;
  const open = hMid >= 12;
  const pier = 3, span = L - 2 * pier, r = span / 2, spring = hMid - 2 - r;
  /** the opening's top over the ground at u (metres from a), or -1 in a pier */
  const openTop = (u: number) => {
    if (!open || u <= pier + 1e-3 || u >= L - pier - 1e-3) return -1;
    const d = u - L / 2;
    return spring + Math.sqrt(Math.max(0, r * r - d * d));
  };
  const us: number[] = [];
  for (let i = a; i <= b; i++) us.push((i - a) * t.ds);
  if (open) { us.push(pier, L - pier); for (let q = 1; q < 10; q++) us.push(pier + (span * q) / 10); }
  const uniq = [...new Set(us.map((u) => +u.toFixed(3)))].sort((p, q) => p - q);
  const frame = (u: number) => { const fi = a + u / t.ds; const i = Math.min(Math.floor(fi), b); return { i, f: fi - i }; };
  const Wu = (u: number) => { const { i, f } = frame(u); return i < b ? W(i) + (W(i + 1) - W(i)) * f : W(i); };
  const Tu = (u: number) => { const { i, f } = frame(u); return (i < b ? underside(c, t, i) + (underside(c, t, i + 1) - underside(c, t, i)) * f : underside(c, t, i)) + 0.1; };
  /** a point at u along, at side s of the half-width plus `add` metres, height y */
  const P = (u: number, s: number, add: number, y: number) => {
    const { i, f } = frame(u);
    const p = at3(t, i, s * (W(i) + add), y);
    if (f > 1e-4 && i < b) p.lerp(at3(t, i + 1, s * (W(i + 1) + add), y), f);
    return p;
  };
  const Gu = (u: number, s: number) => { const p = P(u, s, 0, 0); return ground(p.x, p.z) - 0.3; };
  /** the face's top at u on side s, kept under any other road there */
  const Ts = (u: number, s: number) => { const p = P(u, s, 0.2, 0); return capUnder(c, t, p.x, p.z, Tu(u)); };
  const fwd = fwdOf(t, mid);
  for (let q = 0; q + 1 < uniq.length; q++) {
    const u0 = uniq[q], u1 = uniq[q + 1];
    const isOpen = openTop((u0 + u1) / 2) >= 0;
    const out = (s: number) => rightOf(t, a + Math.round((u0 + u1) / 2 / t.ds), s);
    for (const s of [-1, 1]) {
      const b0 = isOpen ? gMid + openTop(u0) : Gu(u0, s), b1 = isOpen ? gMid + openTop(u1) : Gu(u1, s);
      const t0 = Ts(u0, s), t1 = Ts(u1, s);
      tquad(k, 'support', P(u0, s, 0, b0), P(u1, s, 0, b1), P(u1, s, 0, t1), P(u0, s, 0, t0), GR, out(s));
      // the string course under the deck, 0.15 proud
      tquad(k, 'support', P(u0, s, 0.15, t0 - 0.9), P(u1, s, 0.15, t1 - 0.9), P(u1, s, 0.15, t1), P(u0, s, 0.15, t0), GP, out(s));
      // the voussoir ring: a pale band round the opening, 0.2 proud
      if (isOpen) tquad(k, 'support', P(u0, s, 0.2, b0), P(u1, s, 0.2, b1), P(u1, s, 0.2, b1 + 1.3), P(u0, s, 0.2, b0 + 1.3), GP, out(s));
    }
    if (isOpen) tquad(k, 'support', P(u0, -1, 0, gMid + openTop(u0)), P(u0, 1, 0, gMid + openTop(u0)), P(u1, 1, 0, gMid + openTop(u1)), P(u1, -1, 0, gMid + openTop(u1)), GD, DOWN);
  }
  if (open) {
    // the jambs (the piers' faces into the opening) and a dark wet course at the piers' feet
    for (const [u, sg] of [[pier, 1], [L - pier, -1]] as const) {
      tquad(k, 'support', P(u, -1, 0, gMid - 0.3), P(u, 1, 0, gMid - 0.3), P(u, 1, 0, gMid + spring), P(u, -1, 0, gMid + spring), GR, fwd.clone().multiplyScalar(sg));
    }
    for (const s of [-1, 1]) for (const [ua, ub] of [[0, pier], [L - pier, L]]) {
      tquad(k, 'support', P(ua, s, 0.05, gMid - 0.3), P(ub, s, 0.05, gMid - 0.3), P(ub, s, 0.05, gMid + 1.2), P(ua, s, 0.05, gMid + 1.2), GW, rightOf(t, mid, s));
    }
  }
  // the market under the Brooklyn arches: three stalls each side of the aisle in every open bay
  if (open && t.def.id === SPRINT && cx > 425 && cx < 720) stalls(c, k, t, mid, gMid);
  // end faces where a run of bays starts or stops
  for (const [u, end, sg] of [[0, endA, -1], [L, endB, 1]] as const) {
    if (!end) continue;
    tquad(k, 'support', P(u, -1, 0, Gu(u, -1)), P(u, 1, 0, Gu(u, 1)), P(u, 1, 0, Ts(u, 1)), P(u, -1, 0, Ts(u, -1)), GR, fwd.clone().multiplyScalar(sg));
    tquad(f, 'support', P(u, -1, 0, Gu(u, -1)), P(u, 1, 0, Gu(u, 1)), P(u, 1, 0, Ts(u, 1)), P(u, -1, 0, Ts(u, -1)), { ...GR, hide: far.hide }, fwd.clone().multiplyScalar(sg));
  }
  // the far version: the piers and a four-sided arch on each face, or one wall
  const fo: PartOpts = { ...GR, hide: far.hide };
  for (const s of [-1, 1]) {
    const pts: [number, number][] = [];
    if (open) {
      pts.push([0, gMid - 0.3], [pier, gMid - 0.3], [pier, gMid + spring]);
      for (let q = 1; q < 4; q++) { const ang = Math.PI - (Math.PI * q) / 4; pts.push([L / 2 + r * Math.cos(ang), gMid + spring + r * Math.sin(ang)]); }
      pts.push([L - pier, gMid + spring], [L - pier, gMid - 0.3], [L, gMid - 0.3]);
    } else pts.push([0, Gu(0, s)], [L, Gu(L, s)]);
    for (let q = 0; q + 1 < pts.length; q++) {
      const [ua, ba] = pts[q], [ub, bb] = pts[q + 1];
      if (Math.abs(ua - ub) < 1e-3) continue;
      tquad(f, 'support', P(ua, s, 0, ba), P(ub, s, 0, bb), P(ub, s, 0, Ts(ub, s)), P(ua, s, 0, Ts(ua, s)), fo, rightOf(t, mid, s));
    }
  }
  if (open) {
    tquad(f, 'support', P(pier, -1, 0, gMid), P(pier, 1, 0, gMid), P(pier, 1, 0, gMid + spring), P(pier, -1, 0, gMid + spring), fo, fwd);
    tquad(f, 'support', P(L - pier, -1, 0, gMid), P(L - pier, 1, 0, gMid), P(L - pier, 1, 0, gMid + spring), P(L - pier, -1, 0, gMid + spring), fo, fwd.clone().negate());
    tquad(f, 'support', P(pier, -1, 0, gMid + hMid - 2), P(pier, 1, 0, gMid + hMid - 2), P(L - pier, 1, 0, gMid + hMid - 2), P(L - pier, -1, 0, gMid + hMid - 2), fo, DOWN);
  }
}

const AWNINGS = ['#b2503a', '#2f7d78', '#c8a03a', '#3a5a8c', '#8c3a5e', '#5d7a32'];

/** Six market stalls in the opening at sample `mid`, their awnings sloping to the aisle. */
function stalls(c: NyCtx, k: Kit, t: Track, mid: number, g: number) {
  const yaw = Math.atan2(t.tx[t.idx(mid)], t.tz[t.idx(mid)]);
  const timber: PartOpts = { colour: '#6b4a2e', rough: 0.8 };
  const iron: PartOpts = { colour: P3C.iron, rough: 0.5, metal: 0.6 };
  for (const s of [-1, 1]) for (const du of [-5.4, 0, 5.4]) {
    const i = mid + Math.round(du / t.ds);
    const pc = at3(t, i, s * 5.2, g);
    tbox(k, 'stall', 3.6, 1.0, 1.6, pc.x, g, pc.z, yaw, timber);
    for (const e of [-1.75, 1.75]) {
      const pp = at3(t, i, s * 6.0, g).add(fwdOf(t, i, e));
      tbox(k, 'stall', 0.08, 2.6, 0.08, pp.x, g, pp.z, yaw, iron);
    }
    const awn: PartOpts = { colour: AWNINGS[(((mid * 3 + (s > 0 ? 1 : 0) + Math.round(du)) % AWNINGS.length) + AWNINGS.length) % AWNINGS.length], rough: 0.7 };
    const F = fwdOf(t, i, 1.9);
    const back = at3(t, i, s * 6.1, g + 2.6), front = at3(t, i, s * 4.0, g + 2.15);
    tquad(k, 'stall', back.clone().sub(F), back.clone().add(F), front.clone().add(F), front.clone().sub(F), awn, UP);
    tquad(k, 'stall', back.clone().sub(F), back.clone().add(F), front.clone().add(F), front.clone().sub(F), awn, DOWN);
    const lp = at3(t, i, s * 4.3, g + 2.0);
    tbox(k, 'stall', 0.3, 0.3, 0.3, lp.x, lp.y - 0.15, lp.z, yaw, { colour: '#ffcf80', glow: 2 });
    c.glows.push({ x: lp.x, y: lp.y, z: lp.z, colour: '#ffcf80', size: 0.6, intensity: 2, kind: 'lantern' });
  }
  const pc = at3(t, mid, 0, g + 2.5);
  c.lights.push({ x: pc.x, y: pc.y, z: pc.z, colour: '#ffcf80', radius: 12, gain: 0.8 });
}

/** Arch bays along samples [i0, i1] of track t. */
function arches(c: NyCtx, t: Track, i0: number, i1: number) {
  const nb = Math.max(1, Math.round(((i1 - i0) * t.ds) / 24));
  const edge = (q: number) => i0 + Math.round(((i1 - i0) * q) / nb);
  const fam = ['newyork-arches', 'newyork-bastion'];
  const skip = (q: number) => q < 0 || q >= nb || coveredBySprint(c, t, Math.round((edge(q) + edge(q + 1)) / 2), fam);
  for (let q = 0; q < nb; q++) {
    if (skip(q) || edge(q + 1) <= edge(q)) continue;
    archBay(c, t, edge(q), edge(q + 1), q === 0 || skip(q - 1), q === nb - 1 || skip(q + 1));
  }
}

/** The bastion: one battered granite block under samples [i0, i1], a lamp on each corner. */
function bastion(c: NyCtx, t: Track, i0: number, i1: number) {
  const mid = t.idx(Math.round((i0 + i1) / 2));
  if (coveredBySprint(c, t, mid, ['newyork-bastion', 'newyork-arches'])) return;
  const near = tileKit(c, t.x[mid], t.z[mid], false), far = tileKit(c, t.x[mid], t.z[mid], true);
  const W = (i: number) => t.halfW[t.idx(i)] + t.shoulder + 1.8;
  const g = (i: number) => Math.max(ground(t.x[t.idx(i)], t.z[t.idx(i)]), 0) - 0.3;
  const yT = (i: number) => underside(c, t, i) + 0.1;
  const batter = 0.12;
  const foot = (i: number, s: number) => at3(t, i, s * (W(i) + batter * (yT(i) - g(i))), g(i));
  const head = (i: number, s: number, add = 0, dy = 0) => at3(t, i, s * (W(i) + add), yT(i) + dy);
  for (let i = i0; i < i1; i++) for (const s of [-1, 1]) {
    tquad(near.kit, 'support', foot(i, s), foot(i + 1, s), head(i + 1, s), head(i, s), GR, rightOf(t, i, s));
    tquad(near.kit, 'support', head(i, s, 0.2, -0.8), head(i + 1, s, 0.2, -0.8), head(i + 1, s, 0.2), head(i, s, 0.2), GP, rightOf(t, i, s));
  }
  for (let i = i0; i < i1; i += 4) for (const s of [-1, 1]) {
    const j = Math.min(i + 4, i1);
    tquad(far.kit, 'support', foot(i, s), foot(j, s), head(j, s), head(i, s), { ...GR, hide: far.hide }, rightOf(t, i, s));
  }
  for (const [i, sg] of [[i0, -1], [i1, 1]] as const) {
    tquad(near.kit, 'support', foot(i, -1), foot(i, 1), head(i, 1), head(i, -1), GR, fwdOf(t, i, sg));
    tquad(far.kit, 'support', foot(i, -1), foot(i, 1), head(i, 1), head(i, -1), { ...GR, hide: far.hide }, fwdOf(t, i, sg));
  }
  // the lamps on its corners (the start's pair set 6 m back, behind the Leap's lip)
  for (const i of [Math.max(0, i0 - 3), i1]) for (const s of [-1, 1]) {
    const lat = s * (W(i) - 0.4);
    const p = at3(t, i, lat, roadTop(t, i, lat));
    lampLight(c, twinGlobe(near.kit, p.x, p.y, p.z, Math.atan2(t.tx[t.idx(i)], t.tz[t.idx(i)])), '#ffc98a');
  }
}

/** The Flyover's steel: bents every 18 m, plate girders and the deck plate between them. */
function trestle(c: NyCtx, t: Track, i0: number, i1: number) {
  const step = Math.round(18 / t.ds);
  const blue: PartOpts = { colour: P3C.steelBlue, rough: 0.55, metal: 0.55 };
  let prev = -1;
  for (let i = i0; i <= i1; i += step) {
    const k = t.idx(i);
    const near = tileKit(c, t.x[k], t.z[k], false), far = tileKit(c, t.x[k], t.z[k], true);
    const fb: PartOpts = { ...blue, hide: far.hide };
    const hw = t.halfW[k];
    const gb = roadTop(t, i) - 1.3 - 1.8; // the plate girders' bottom
    const gnd = Math.max(ground(t.x[k], t.z[k]), 0);
    const h = gb - gnd;
    const top = hw - 1.2;
    const lean = (y: number) => top + 0.08 * (gb - y); // a column's offset at height y
    if (h > 1.5) {
      for (const s of [-1, 1]) {
        const a = at3(t, i, s * lean(gnd), gnd - 0.3), b = at3(t, i, s * top, gb - 1.0);
        tbeam(near.kit, 'support', a, b, 0.9, 0.7, blue);
        tbeam(far.kit, 'support', a, b, 0.9, 0.7, fb);
        tbox(near.kit, 'support', 1.8, 0.8, 1.8, a.x, gnd - 0.3, a.z, Math.atan2(t.tx[k], t.tz[k]), { colour: P3C.concrete, rough: 0.9 });
      }
      // the cap girder and the X bracing (lattice, in the bent's plane)
      tbeam(near.kit, 'support', at3(t, i, -(top + 0.8), gb - 0.5), at3(t, i, top + 0.8, gb - 0.5), 1.0, 1.0, blue);
      tbeam(far.kit, 'support', at3(t, i, -(top + 0.8), gb - 0.5), at3(t, i, top + 0.8, gb - 0.5), 1.0, 1.0, fb);
      if (h > 4) {
        const yb = gnd + 0.6, yt = gb - 1.2;
        tquad(c.lattice, 'support', at3(t, i, -lean(yb), yb), at3(t, i, lean(yb), yb), at3(t, i, lean(yt), yt), at3(t, i, -lean(yt), yt), { colour: P3C.steelBlue, metal: 0.5, rough: 0.5, pattern: 1 });
      }
    }
    if (prev >= 0) {
      // plate girders under the deck edges, and the deck's steel underside in 3 pieces
      for (const s of [-1, 1]) {
        const pa = at3(t, prev, s * (t.halfW[t.idx(prev)] - 1.2), roadTop(t, prev) - 1.3 - 0.9), pb = at3(t, i, s * top, roadTop(t, i) - 1.3 - 0.9);
        tbeam(near.kit, 'support', pa, pb, 0.45, 1.8, blue);
        tbeam(far.kit, 'support', pa, pb, 0.45, 1.8, fb);
      }
      for (let q = 0; q < 3; q++) {
        const a = prev + Math.round(((i - prev) * q) / 3), b = prev + Math.round(((i - prev) * (q + 1)) / 3);
        const ea = t.halfW[t.idx(a)] + t.shoulder, eb = t.halfW[t.idx(b)] + t.shoulder;
        tquad(near.kit, 'support', at3(t, a, -ea, roadTop(t, a, -ea) - 1.3), at3(t, a, ea, roadTop(t, a, ea) - 1.3), at3(t, b, eb, roadTop(t, b, eb) - 1.3), at3(t, b, -eb, roadTop(t, b, -eb) - 1.3), { colour: P3C.steelBlue, rough: 0.7, metal: 0.4 }, DOWN);
      }
    }
    prev = i;
  }
}

/** The supports for one dressed span of track t. */
function dress(c: NyCtx, t: Track, d: { from: number; to: number; dress: string }) {
  const [i0, i1] = spanIdx(t, d.from, d.to);
  if (d.dress === 'newyork-arches') arches(c, t, i0, i1);
  else if (d.dress === 'newyork-bastion') bastion(c, t, i0, i1);
  else if (d.dress === 'newyork-trestle') trestle(c, t, i0, i1);
}

/** A non-driven route's deck over its dressed spans (and the embankment either side). */
function otherDecks(c: NyCtx, t: Track) {
  const spans = (t.def.dressedSpans ?? []).filter((d) => d.dress !== 'newyork-suspended' && d.dress !== 'newyork-bascule');
  for (const d of spans) {
    const [s0, s1] = spanIdx(t, d.from, d.to);
    let i0 = s0, i1 = s1;
    // carry on over the embankment either side while the road stands off the ground
    const off = (i: number) => t.y[t.idx(i)] - nyNaturalHeight(t.x[t.idx(i)], t.z[t.idx(i)]) > 0.4;
    const inSpan = (i: number) => (t.def.dressedSpans ?? []).some((q) => i * t.ds >= q.from && i * t.ds <= q.to);
    for (let n = 0; n < 40 && i0 > 0 && off(i0 - 1) && !inSpan(i0 - 1); n++) i0--;
    for (let n = 0; n < 40 && (t.closed || i1 < t.n - 1) && off(i1 + 1) && !inSpan(i1 + 1); n++) i1++;
    const trest = d.dress === 'newyork-trestle';
    deckSlab(c, t, i0, i1, {
      style: trest ? 'steel' : 'stone', far: true, lamps: trest ? 'trestle' : 'twin', lampEvery: trest ? 30 : 28,
      kitFor: (x, z, far) => tileKit(c, x, z, far),
    });
    // walls down to the ground where this route rides an embankment the terrain doesn't build here
    for (const [a, b] of [[i0, s0], [s1, i1]]) {
      for (let i = a; i < b; i += 2) {
        const j = Math.min(i + 2, b);
        const k = tileKit(c, t.x[t.idx(i)], t.z[t.idx(i)], false).kit;
        for (const s of [-1, 1]) {
          const e = (q: number) => s * (t.halfW[t.idx(q)] + t.shoulder + 0.5);
          const g = (q: number) => { const p = at3(t, q, e(q), 0); return ground(p.x, p.z) - 0.3; };
          tquad(k, 'support', at3(t, i, e(i), g(i)), at3(t, j, e(j), g(j)), at3(t, j, e(j), roadTop(t, j) - 1.3), at3(t, i, e(i), roadTop(t, i) - 1.3), GR, rightOf(t, i, s));
        }
      }
    }
  }
}

export const approaches: ArtModule = (c) => {
  const order = [SPRINT, CIRCUIT].filter((id) => c.tracks[id]);
  for (const id of order) for (const d of c.tracks[id].def.dressedSpans ?? []) dress(c, c.tracks[id], d);
  for (const id of order) if (id !== c.route) otherDecks(c, c.tracks[id]);
  return [];
};
