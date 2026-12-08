// The east site (CITY.md 7.3): the Lion Arches viaduct, the Agora dig and the palaestra; and the
// four marble lions' shape (EAST_SHAPES.lion, placed by sites.ts, CITY.md 6.1).
//
// The viaduct is data-driven from the Akropolis Ring's Track (its bridge flags and road heights):
// 14 piers 3.2 m along x 15 m across at s 984.3 + 12k, two abutments, semicircular arches between
// them springing 1.2 + R below the deck, a solid bay with a blind arch where the deck is under 4 m
// above the ground. Each race draws only its own road, so on a Helios race this site also draws the
// viaduct's deck slab and stone parapets. Everything stays within 7.5 m of the Akropolis centre line
// (the vertex sweep's exemption).

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { QualityPreset } from '../../../render/quality';
import { GREECE_LAND } from '../land';
import { DIG, PALAESTRA, VIADUCT, VIADUCT_PIERS } from '../places';
import { roadTrack } from '../roadGrid';
import { CELL, type Baker, type BakeOpts } from './geo';
import type { SiteDef } from './site';
import type { Shape } from './props';

// ---------------------------------------------------------------------------------------------
// Small builders shared by P3's three sites (theatre.ts and cape.ts import them)
// ---------------------------------------------------------------------------------------------

const _p = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _t = new THREE.Vector3();
const _e = new THREE.Euler();

export type V3 = THREE.Vector3 | [number, number, number];
const vec = (k: number, v: V3) => (Array.isArray(v) ? _p[k].set(v[0], v[1], v[2]) : _p[k].copy(v));

/** A quad a-b-c-d, counter-clockwise seen from its front. */
export function quad(b: Baker, a: V3, bb: V3, c: V3, d: V3, colour: string, o?: BakeOpts) {
  const A = vec(0, a), B = vec(1, bb), C = vec(2, c), D = vec(3, d);
  b.tri(A, B, C, colour, o);
  b.tri(A, C, D, colour, o);
}

/** A quad wound so its front faces the point `toward`. */
export function quadToward(b: Baker, a: V3, bb: V3, c: V3, d: V3, toward: V3, colour: string, o?: BakeOpts) {
  const A = vec(0, a), B = vec(1, bb), C = vec(2, c), D = vec(3, d);
  const nx = (B.y - A.y) * (C.z - A.z) - (B.z - A.z) * (C.y - A.y);
  const ny = (B.z - A.z) * (C.x - A.x) - (B.x - A.x) * (C.z - A.z);
  const nz = (B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x);
  const T = Array.isArray(toward) ? toward : [toward.x, toward.y, toward.z];
  const dot = nx * (T[0] - A.x) + ny * (T[1] - A.y) + nz * (T[2] - A.z);
  if (dot >= 0) { b.tri(A, B, C, colour, o); b.tri(A, C, D, colour, o); }
  else { b.tri(A, C, B, colour, o); b.tri(A, D, C, colour, o); }
}

let unitBox: THREE.BufferGeometry | null = null;
const cyls = new Map<string, THREE.BufferGeometry>();

/** A box w x h x d whose base centre stands at (x, y, z), turned `yaw` about y, tilted by `pitch`
 *  (about its own x) and `roll` (about its own z). */
export function block(b: Baker, w: number, h: number, d: number, x: number, y: number, z: number, colour: string, o?: BakeOpts, yaw = 0, pitch = 0, roll = 0) {
  if (!unitBox) unitBox = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  _q.setFromEuler(_e.set(pitch, yaw, roll, 'YXZ'));
  _m.compose(_t.set(x, y, z), _q, _s.set(w, h, d));
  b.add(unitBox, colour, _m, o);
}

/** A cylinder (radius r0 at the foot, r1 at the top, `sides` facets) standing on (x, y, z), turned
 *  and tilted like `block`. `caps`: 0 none, 1 the top, 2 both. */
export function drum(b: Baker, r0: number, r1: number, h: number, sides: number, x: number, y: number, z: number, colour: string, o?: BakeOpts, caps = 1, yaw = 0, pitch = 0, roll = 0) {
  const key = `${sides}|${(r1 / Math.max(r0, 1e-6)).toFixed(3)}|${caps}`;
  let g = cyls.get(key);
  if (!g) {
    const c = new THREE.CylinderGeometry(r1 / Math.max(r0, 1e-6), 1, 1, sides, 1, caps === 0).translate(0, 0.5, 0);
    if (caps === 1) {
      // drop the bottom cap
      const n = c.getAttribute('normal');
      const idx = c.getIndex()!;
      const keep: number[] = [];
      for (let k = 0; k < idx.count; k += 3) {
        const a = idx.getX(k), bb = idx.getX(k + 1), cc = idx.getX(k + 2);
        if (n.getY(a) < -0.99 && n.getY(bb) < -0.99 && n.getY(cc) < -0.99) continue;
        keep.push(a, bb, cc);
      }
      c.setIndex(keep);
    }
    cyls.set(key, (g = c));
  }
  _q.setFromEuler(_e.set(pitch, yaw, roll, 'YXZ'));
  _m.compose(_t.set(x, y, z), _q, _s.set(r0, h, r0));
  b.add(g, colour, _m, o);
}

/** The ground under (x, z). */
export const gnd = (x: number, z: number) => GREECE_LAND.height(x, z);

/** The lowest ground under a w x d footprint centred on (x, z), turned `yaw`. */
export function lowestGround(x: number, z: number, w: number, d: number, yaw = 0): number {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  let lo = Infinity;
  for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) {
    const lx = (i / 4 - 0.5) * w, lz = (j / 4 - 0.5) * d;
    lo = Math.min(lo, gnd(x + lx * c + lz * s, z - lx * s + lz * c));
  }
  return lo;
}

/** A deterministic 0..1 hash of two integers. */
export function hash2(a: number, b: number) {
  let h = (a * 374761393 + b * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// ---------------------------------------------------------------------------------------------
// The Lion Arches viaduct
// ---------------------------------------------------------------------------------------------

const ASHLAR = '#c9a97e', RING = '#d8bc92', COURSE = '#bb9a6e', BLIND = '#9c7e58', SOFFIT = '#a98b64';
const STONE: BakeOpts = { cell: CELL.ASHLAR, uvScale: 2 };

/** Half widths: the piers (15 m across), the spandrel faces and the string course. */
export const VIADUCT_HALF = { pier: 7.5, face: 7.2, course: 7.5 };
/** The parapets drawn on a Helios race. */
const DECK = { parapet: 1.0, wall: 0.5 };

interface Frame { x: number; z: number; y: number; rx: number; rz: number; bank: number }
function frameAt(t: Track, s: number, out: Frame): Frame {
  const f = s / t.ds, i = Math.floor(f), u = f - i;
  const a = t.idx(i), c = t.idx(i + 1);
  const L = (arr: Float32Array) => arr[a] + (arr[c] - arr[a]) * u;
  out.x = L(t.x); out.z = L(t.z); out.y = L(t.y);
  out.rx = L(t.rx); out.rz = L(t.rz); out.bank = L(t.bank);
  const rl = Math.hypot(out.rx, out.rz); out.rx /= rl; out.rz /= rl;
  return out;
}
const _f: Frame = { x: 0, z: 0, y: 0, rx: 0, rz: 0, bank: 0 };
/** A point at s along the Akropolis Ring, `lat` to its right, at height y. */
function P(t: Track, s: number, lat: number, y: number): [number, number, number] {
  const f = frameAt(t, s, _f);
  return [f.x + f.rx * lat, y, f.z + f.rz * lat];
}
/** The road surface's height at (s, lat). */
export function roadYAt(t: Track, s: number, lat: number) {
  const f = frameAt(t, s, _f);
  return f.y - Math.tan(f.bank) * lat;
}
function groundAt(t: Track, s: number, lat: number) {
  const p = P(t, s, lat, 0);
  return gnd(p[0], p[2]);
}

/** The viaduct's solid blocks along the road ([s0, s1]): the west abutment, the 14 piers and the
 *  east abutment. */
export function viaductBlocks(): [number, number][] {
  return [
    VIADUCT.abutments[0],
    ...VIADUCT_PIERS.map((s) => [s - 1.6, s + 1.6] as [number, number]),
    VIADUCT.abutments[1],
  ];
}

/** The top of the masonry under the road at s (just under the road surface). */
export function viaductTop(t: Track, s: number) {
  return Math.min(roadYAt(t, s, -VIADUCT_HALF.face), roadYAt(t, s, VIADUCT_HALF.face)) - 0.15;
}

/** A wall face along the road from s0 to s1 at lateral `lat`, from `bot(s)` to `top(s)`, facing
 *  away from the centre line. */
function sideFace(b: Baker, t: Track, s0: number, s1: number, lat: number, bot: (s: number) => number, top: (s: number) => number, segs: number, colour: string, o: BakeOpts) {
  const side = Math.sign(lat);
  for (let k = 0; k < segs; k++) {
    const sa = s0 + ((s1 - s0) * k) / segs, sb = s0 + ((s1 - s0) * (k + 1)) / segs;
    const a0 = P(t, sa, lat, bot(sa)), b0 = P(t, sb, lat, bot(sb)), b1 = P(t, sb, lat, top(sb)), a1 = P(t, sa, lat, top(sa));
    quadToward(b, a0, b0, b1, a1, P(t, (sa + sb) / 2, lat + side * 10, (bot(sa) + top(sa)) / 2), colour, o);
  }
}

/** A face across the road at s from -half to +half, between heights lo and hi, facing `dir` (+1:
 *  towards increasing s). */
function endFace(b: Baker, t: Track, s: number, half: number, lo: number, hi: number, dir: number, colour: string, o: BakeOpts) {
  if (hi - lo < 0.05) return;
  quadToward(b, P(t, s, -half, lo), P(t, s, half, lo), P(t, s, half, hi), P(t, s, -half, hi), P(t, s + dir * 10, 0, (lo + hi) / 2), colour, o);
}

/** Per bay: its ends, springing and whether it is solid (deck under 4 m above the ground). */
export function viaductBays(t: Track) {
  const blocks = viaductBlocks();
  const out: { sA: number; sB: number; R: number; spring: number; solid: boolean }[] = [];
  for (let k = 0; k + 1 < blocks.length; k++) {
    const sA = blocks[k][1], sB = blocks[k + 1][0];
    const R = (sB - sA) / 2;
    const top = viaductTop(t, (sA + sB) / 2);
    let lowG = Infinity;
    for (let j = 0; j <= 4; j++) lowG = Math.min(lowG, groundAt(t, sA + ((sB - sA) * j) / 4, 0));
    out.push({ sA, sB, R, spring: top - 1.2 - R, solid: top - lowG < 4 });
  }
  return out;
}

function viaduct(lod: 0 | 1, b: Baker, track: Track) {
  const t = track.def.id === 'greece-akropolis' ? track : roadTrack('greece-akropolis');
  const H = VIADUCT_HALF;
  const top = (s: number) => viaductTop(t, s);
  const foot = (s: number) => Math.min(groundAt(t, s, -H.pier), groundAt(t, s, 0), groundAt(t, s, H.pier)) - 1.5;
  const blocks = viaductBlocks();
  const first = blocks[0][0], last = blocks[blocks.length - 1][1];
  // the solid blocks: piers and abutments
  for (const [s0, s1] of blocks) {
    const long = s1 - s0 > 5;
    const segs = long ? Math.max(2, Math.round((s1 - s0) / (lod ? 7 : 3.5))) : 1;
    const half = long ? H.face : H.pier;
    for (const side of [-1, 1]) sideFace(b, t, s0, s1, side * half, foot, top, segs, ASHLAR, STONE);
    // the end faces show under the arches; the abutments' outer ends are buried in the embankments
    if (s0 !== first) endFace(b, t, s0, half, foot(s0), top(s0), -1, ASHLAR, STONE);
    if (s1 !== last) endFace(b, t, s1, half, foot(s1), top(s1), 1, ASHLAR, STONE);
  }
  // the bays between them
  const N = lod ? 6 : 10;
  for (const bay of viaductBays(t)) {
    const { sA, sB, R, spring, solid } = bay;
    const span = sB - sA;
    const intra = (u: number) => spring + Math.sqrt(Math.max(0, R * R - (u - R) ** 2));
    const ring = (u: number) => spring + Math.sqrt(Math.max(0, (R + 0.6) ** 2 - (u - R) ** 2));
    for (const side of [-1, 1]) {
      const lat = side * H.face;
      for (let j = 0; j < N; j++) {
        const u0 = (span * j) / N, u1 = (span * (j + 1)) / N;
        const sa = sA + u0, sb = sA + u1;
        const out = P(t, (sa + sb) / 2, lat + side * 10, spring);
        // a solid bay: a darker blind infill from the ground to the intrados
        if (solid) quadToward(b, P(t, sa, lat, foot(sa)), P(t, sb, lat, foot(sb)), P(t, sb, lat, intra(u1)), P(t, sa, lat, intra(u0)), out, BLIND, STONE);
        if (lod === 0) {
          quadToward(b, P(t, sa, lat, intra(u0)), P(t, sb, lat, intra(u1)), P(t, sb, lat, ring(u1)), P(t, sa, lat, ring(u0)), out, RING, STONE);
          quadToward(b, P(t, sa, lat, ring(u0)), P(t, sb, lat, ring(u1)), P(t, sb, lat, top(sb)), P(t, sa, lat, top(sa)), out, ASHLAR, STONE);
        } else {
          quadToward(b, P(t, sa, lat, intra(u0)), P(t, sb, lat, intra(u1)), P(t, sb, lat, top(sb)), P(t, sa, lat, top(sa)), out, ASHLAR, STONE);
        }
      }
    }
    if (!solid) {
      // the soffit, facing down
      for (let j = 0; j < N; j++) {
        const u0 = (span * j) / N, u1 = (span * (j + 1)) / N;
        quadToward(b, P(t, sA + u0, -H.face, intra(u0)), P(t, sA + u1, -H.face, intra(u1)), P(t, sA + u1, H.face, intra(u1)), P(t, sA + u0, H.face, intra(u0)),
          P(t, sA + (u0 + u1) / 2, 0, spring - 10), SOFFIT, STONE);
      }
    }
  }
  // the string course along both faces, 0.4 m deep, its top 0.9 m under the masonry's top
  const segs = Math.round((last - first) / (lod ? 12 : 3));
  const lo = (s: number) => top(s) - 1.3, hi = (s: number) => top(s) - 0.9;
  for (const side of [-1, 1]) {
    sideFace(b, t, first, last, side * H.course, lo, hi, segs, COURSE, STONE);
    if (lod === 0) {
      for (let k = 0; k < segs; k++) {
        const sa = first + ((last - first) * k) / segs, sb = first + ((last - first) * (k + 1)) / segs;
        quadToward(b, P(t, sa, side * H.face, hi(sa)), P(t, sb, side * H.face, hi(sb)), P(t, sb, side * H.course, hi(sb)), P(t, sa, side * H.course, hi(sa)), P(t, sa, side * 7.3, hi(sa) + 10), COURSE, STONE);
        quadToward(b, P(t, sa, side * H.face, lo(sa)), P(t, sb, side * H.face, lo(sb)), P(t, sb, side * H.course, lo(sb)), P(t, sa, side * H.course, lo(sa)), P(t, sa, side * 7.3, lo(sa) - 10), COURSE, STONE);
      }
    }
  }
  // on a Helios race: the deck slab and the stone parapets the Akropolis road would have drawn
  if (track.def.id !== 'greece-akropolis') {
    const ds = Math.round((last - first) / (lod ? 12 : 4));
    const w = H.course - DECK.wall;
    for (let k = 0; k < ds; k++) {
      const sa = first + ((last - first) * k) / ds, sb = first + ((last - first) * (k + 1)) / ds;
      const ya = (lat: number) => roadYAt(t, sa, lat), yb = (lat: number) => roadYAt(t, sb, lat);
      quadToward(b, P(t, sa, -w, ya(-w)), P(t, sb, -w, yb(-w)), P(t, sb, w, yb(w)), P(t, sa, w, ya(w)), P(t, sa, 0, ya(0) + 10), '#8d8479', { cell: CELL.PAVING, uvScale: 3 });
      for (const side of [-1, 1]) {
        const i = side * w, o = side * H.course, p = DECK.parapet;
        quadToward(b, P(t, sa, i, ya(i)), P(t, sb, i, yb(i)), P(t, sb, i, yb(i) + p), P(t, sa, i, ya(i) + p), P(t, sa, 0, ya(0) + 0.5), ASHLAR, STONE);
        quadToward(b, P(t, sa, i, ya(i) + p), P(t, sb, i, yb(i) + p), P(t, sb, o, yb(o) + p), P(t, sa, o, ya(o) + p), P(t, sa, i, ya(i) + p + 10), RING, STONE);
        quadToward(b, P(t, sa, o, hi(sa)), P(t, sb, o, hi(sb)), P(t, sb, o, yb(o) + p), P(t, sa, o, ya(o) + p), P(t, sa, o + side * 10, ya(o)), ASHLAR, STONE);
      }
    }
  }
}

// ---------------------------------------------------------------------------------------------
// The Agora dig (LANDMARKS 3.7, CITY.md 7.3): entirely south of the circuit
// ---------------------------------------------------------------------------------------------

const RUBBLE = '#a39480', DRUM = '#ddd0b8', TIMBER = '#7a5a3c', CANVAS = '#f1ece0', IRON = '#3a3a3c';
const RUB: BakeOpts = { cell: CELL.RUBBLE, uvScale: 1.5, noBottom: true };
const MARB: BakeOpts = { cell: CELL.MARBLE_OLD, uvScale: 2 };
const MARB_NB: BakeOpts = { ...MARB, noBottom: true };
const WOOD: BakeOpts = { cell: CELL.PLANKS, uvScale: 1.5 };
const WOOD_NB: BakeOpts = { ...WOOD, noBottom: true };
const CLOTH: BakeOpts = { cell: CELL.WEAVE, uvScale: 2 };

/** The dig's working rectangle: the pit, its north edge 5.9 m beyond the circuit's corridor. */
export const DIG_SITE = { x0: DIG.x - DIG.w / 2, x1: DIG.x + DIG.w / 2, z0: DIG.z - DIG.d / 2 + 1, z1: DIG.z + DIG.d / 2 };

function dig(lod: 0 | 1, b: Baker) {
  const { x0, x1, z0, z1 } = DIG_SITE;
  const floor = DIG.y;
  // foundation walls: rubble boxes on a 6 m grid inside the pit (about 40)
  let n = 0;
  for (let i = 0; i < 9 && n < 40; i++) for (let j = 0; j < 6 && n < 40; j++) {
    if (hash2(i, j) < 0.22) continue;
    const x = x0 + 4 + i * 6.5, z = z0 + 4.5 + j * 6;
    const along = hash2(j, i) > 0.5;
    const len = 3 + 3.5 * hash2(i + 7, j);
    const hh = 0.5 + 1.0 * hash2(i, j + 11);
    block(b, along ? len : 0.7, hh + 0.3, along ? 0.7 : len, x, floor - 0.3, z, RUBBLE, RUB);
    n++;
  }
  // column drums laid out in rows (24), lying on their sides; LOD1: the rows as low blocks
  if (lod) {
    for (let r = 0; r < 3; r++) block(b, 25, 1.0, 1.1, x0 + 19.2, floor, z1 - 4 - r * 2.6, DRUM, MARB_NB);
  } else {
    for (let k = 0; k < 24; k++) {
      const x = x0 + 8 + (k % 8) * 3.2, z = z1 - 4 - Math.floor(k / 8) * 2.6;
      drum(b, 0.55, 0.55, 0.9, 8, x - 0.45, floor + 0.55, z, DRUM, MARB, 2, 0, 0, -Math.PI / 2);
    }
  }
  // three column stumps
  for (let k = 0; k < 3; k++) drum(b, 0.62, 0.58, 1.0 + 0.4 * k, lod ? 6 : 12, x1 - 10 - k * 5, floor - 0.1, z1 - 12, DRUM, MARB);
  // plank walkways across the pit on sleepers (1.2 m wide, 0.3 m up)
  const walks: [number, number, number, number][] = [[x0 + 14, z0 + 3, x0 + 14, z1 - 3], [x0 + 38, z0 + 3, x0 + 38, z1 - 3], [x0 + 3, z0 + 22, x1 - 3, z0 + 22]];
  for (const [ax, az, bx, bz] of walks) {
    const len = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(bx - ax, bz - az);
    block(b, 1.2, 0.08, len, (ax + bx) / 2, floor + 0.3, (az + bz) / 2, TIMBER, WOOD_NB, yaw);
    if (!lod) for (let k = 0; k <= len; k += 4) {
      const f = k / len;
      block(b, 0.25, 0.3, 1.6, ax + (bx - ax) * f, floor, az + (bz - az) * f, '#5c4632', WOOD_NB, yaw);
    }
  }
  // four canvas shades in the pit's south half: 4 posts and a sagging cloth each
  for (let k = 0; k < 4; k++) {
    const cx = x0 + 9 + k * 14, cz = 312 + (k % 2) * 4, y = floor;
    const hi = y + 2.6, sag = y + 2.3;
    if (!lod) for (const [dx, dz] of [[-2, -2], [2, -2], [2, 2], [-2, 2]]) block(b, 0.1, 2.6, 0.1, cx + dx, y, cz + dz, TIMBER, WOOD_NB);
    const up: V3 = [cx, hi + 20, cz], down: V3 = [cx, y - 20, cz];
    quadToward(b, [cx - 2, hi, cz - 2], [cx - 2, sag, cz], [cx + 2, sag, cz], [cx + 2, hi, cz - 2], up, CANVAS, CLOTH);
    quadToward(b, [cx - 2, sag, cz], [cx - 2, hi, cz + 2], [cx + 2, hi, cz + 2], [cx + 2, sag, cz], up, CANVAS, CLOTH);
    if (!lod) {
      quadToward(b, [cx - 2, hi, cz - 2], [cx - 2, sag, cz], [cx + 2, sag, cz], [cx + 2, hi, cz - 2], down, '#cfc8b8', CLOTH);
      quadToward(b, [cx - 2, sag, cz], [cx - 2, hi, cz + 2], [cx + 2, hi, cz + 2], [cx + 2, sag, cz], down, '#cfc8b8', CLOTH);
    }
  }
  // the perimeter fence on the pit's rim: posts every 3 m and two rails (boards, both faces)
  const sides: [number, number, number, number][] = [[x0, z0, x1, z0], [x1, z0, x1, z1], [x1, z1, x0, z1], [x0, z1, x0, z0]];
  for (const [ax, az, bx, bz] of sides) {
    const len = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(bx - ax, bz - az);
    const step = lod ? 9 : 3;
    for (let k = 0; k < len; k += step) {
      const x = ax + ((bx - ax) * k) / len, z = az + ((bz - az) * k) / len;
      block(b, 0.14, 1.25, 0.14, x, gnd(x, z) - 0.15, z, TIMBER, WOOD_NB, yaw);
    }
    const pieces = lod ? 2 : 6;
    const nx = (bz - az) / len, nz = -(bx - ax) / len;
    for (let k = 0; k < pieces; k++) {
      const fa = k / pieces, fb = (k + 1) / pieces;
      const pax = ax + (bx - ax) * fa, paz = az + (bz - az) * fa, pbx = ax + (bx - ax) * fb, pbz = az + (bz - az) * fb;
      for (const ry of lod ? [0.95] : [0.5, 0.95]) {
        const ya = gnd(pax, paz) + ry, yb = gnd(pbx, pbz) + ry;
        const a: V3 = [pax, ya, paz], bb: V3 = [pbx, yb, pbz], c: V3 = [pbx, yb + 0.12, pbz], d: V3 = [pax, ya + 0.12, paz];
        quadToward(b, a, bb, c, d, [pax + nx * 10, ya, paz + nz * 10], TIMBER, WOOD);
        if (!lod) quadToward(b, a, bb, c, d, [pax - nx * 10, ya, paz - nz * 10], TIMBER, WOOD);
      }
    }
  }
  // the site hut (4 x 3 x 2.6 m) on the south rim, two wheelbarrows and the sieve
  const hx = x1 - 8, hz = z1 + 4, hy = lowestGround(hx, hz, 4, 3) - 0.3;
  block(b, 4, 2.3 + 0.3, 3, hx, hy, hz, '#8a6a48', WOOD_NB);
  const ry = hy + 2.6, roof: BakeOpts = { cell: CELL.METAL, uvScale: 1 };
  quadToward(b, [hx - 2.2, ry, hz - 1.7], [hx + 2.2, ry, hz - 1.7], [hx + 2.2, ry + 0.4, hz], [hx - 2.2, ry + 0.4, hz], [hx, ry + 10, hz - 10], '#6e6a64', roof);
  quadToward(b, [hx - 2.2, ry, hz + 1.7], [hx + 2.2, ry, hz + 1.7], [hx + 2.2, ry + 0.4, hz], [hx - 2.2, ry + 0.4, hz], [hx, ry + 10, hz + 10], '#6e6a64', roof);
  if (!lod) {
    for (const [wx, wz, yaw] of [[x0 + 20, 306, 0.6], [x0 + 31, 309, -1.1]] as const) {
      block(b, 0.7, 0.4, 1.2, wx, floor + 0.35, wz, '#5d7a8a', { cell: CELL.METAL, uvScale: 1, noBottom: true }, yaw, 0.1);
      drum(b, 0.22, 0.22, 0.08, 8, wx + Math.sin(yaw) * 0.7, floor + 0.22, wz + Math.cos(yaw) * 0.7, IRON, { cell: CELL.METAL }, 2, yaw, 0, Math.PI / 2);
      for (const sd of [-0.3, 0.3]) block(b, 0.06, 0.06, 1.3, wx + Math.cos(yaw) * sd, floor + 0.55, wz - Math.sin(yaw) * sd, TIMBER, WOOD, yaw, -0.25);
    }
    // the sieve frame on two trestles
    const sx = x0 + 44, sz = 308;
    for (const dx of [-0.9, 0.9]) block(b, 0.1, 0.9, 1.0, sx + dx, floor, sz, TIMBER, WOOD_NB);
    block(b, 2.2, 0.12, 1.2, sx, floor + 0.9, sz, TIMBER, WOOD, 0, 0.15);
  }
}

// ---------------------------------------------------------------------------------------------
// The Lykeion palaestra (LANDMARKS 3.8, CITY.md 7.3): a 40 x 40 m court at (550, 120)
// ---------------------------------------------------------------------------------------------

const MARBLE = '#e3d6be', MARBLE_DK = '#cdbd9f';

function palaestra(lod: 0 | 1, b: Baker) {
  const { x: cx, z: cz, w, d } = PALAESTRA;
  const hw = w / 2, hd = d / 2;
  const sides = lod ? 4 : 8;
  // 44 stumps round the peristyle (11 a side, 3.64 m apart)
  const spots: [number, number][] = [];
  for (let k = 0; k < 11; k++) {
    const f = (k * d) / 11;
    spots.push([cx - hw, cz - hd + f], [cx - hw + f, cz + hd], [cx + hw, cz + hd - f], [cx + hw - f, cz - hd]);
  }
  // the north-east corner keeps three standing columns (5.5 m) under a short beam
  const corner = spots.map((p, k) => [k, Math.hypot(p[0] - (cx + hw), p[1] - (cz - hd))] as const).sort((a, c) => a[1] - c[1]);
  const standing = new Set(corner.slice(0, 3).map(([k]) => k));
  spots.forEach(([x, z], k) => {
    const y = gnd(x, z) - 0.25;
    if (standing.has(k)) {
      drum(b, 0.42, 0.34, 5.15, sides, x, y, z, MARBLE, MARB, lod ? 0 : 1);
      if (!lod) block(b, 1.05, 0.35, 1.05, x, y + 5.15, z, MARBLE, MARB_NB);
      return;
    }
    const h = 0.55 + 1.5 * hash2(k, 3);
    drum(b, 0.42, 0.4, h, sides, x, y, z, MARBLE_DK, MARB, 1, hash2(k, 5));
  });
  // the beam: an L over the corner column and its two neighbours
  const [c0] = corner[0];
  const cy = gnd(spots[c0][0], spots[c0][1]) - 0.25 + 5.5;
  for (const [k] of corner.slice(1, 3)) {
    const [ax, az] = spots[c0], [bx, bz] = spots[k];
    const len = Math.hypot(bx - ax, bz - az) + 1.0, yaw = Math.atan2(bx - ax, bz - az);
    block(b, 0.9, 0.75, len, (ax + bx) / 2, cy, (az + bz) / 2, MARBLE, MARB, yaw);
  }
  // the stylobate: a low step round the court
  if (!lod) {
    for (const [x, z, sw, sd] of [[cx, cz - hd, w + 1.4, 1.4], [cx, cz + hd, w + 1.4, 1.4], [cx - hw, cz, 1.4, d - 1.4], [cx + hw, cz, 1.4, d - 1.4]] as const) {
      block(b, sw, 0.55, sd, x, lowestGround(x, z, sw, sd) - 0.3, z, MARBLE_DK, MARB_NB);
    }
  }
  // low rubble walls marking rooms on the west and south sides
  const walls: [number, number, number, number][] = lod
    ? [[cx - hw - 6, cz, 0.8, d], [cx, cz + hd + 6, w, 0.8]]
    : [[cx - hw - 6, cz - 10, 0.8, 18], [cx - hw - 6, cz + 10, 0.8, 18], [cx - hw - 3, cz - 1, 6, 0.8], [cx - hw - 3, cz + 12, 6, 0.8],
       [cx - 10, cz + hd + 6, 18, 0.8], [cx + 10, cz + hd + 6, 18, 0.8], [cx - 2, cz + hd + 3, 0.8, 6], [cx + 12, cz + hd + 3, 0.8, 6]];
  for (const [x, z, sw, sd] of walls) {
    const h = 0.6 + 0.5 * hash2(Math.round(x), Math.round(z));
    block(b, sw, h + 0.4, sd, x, lowestGround(x, z, sw, sd) - 0.4, z, RUBBLE, RUB);
  }
  // the marble sill of a running track's start line, east of the court
  const sx = cx + hw + 7;
  block(b, 0.6, 0.7, 16, sx, lowestGround(sx, cz, 0.6, 16) - 0.3, cz, MARBLE, MARB_NB);
}

export const EAST_SITE: SiteDef = {
  id: 'east',
  build(lod: 0 | 1, b: Baker, track: Track, preset: QualityPreset) {
    viaduct(lod, b, track);
    if (preset.name !== 'low') dig(lod, b);
    palaestra(lod, b);
  },
};

/** The parts on their own, for the specs and the Node counts. */
export const EAST_PARTS = { viaduct, dig, palaestra };

// ---------------------------------------------------------------------------------------------
// The lion (LANDMARKS 3.6, CITY.md 6.1): a seated Naxian lion on its plinth, facing +z, 4 m tall
// ---------------------------------------------------------------------------------------------

const NAXIAN = '#dcd6c8', NAXIAN_DK = '#c4bcac', PLINTH = '#cfc6b2';
const NAX: BakeOpts = { cell: CELL.NAXIAN, uvScale: 1.2, noBottom: true };

/** Builds one lion in its own frame (origin at the plinth's foot, +z its front). */
export function lion(b: Baker) {
  // the plinth, 1.1 wide x 1.4 high x 2.6 long, with a 0.5 m skirt into the ground
  block(b, 1.1, 1.9, 2.6, 0, -0.5, 0, PLINTH, { cell: CELL.MARBLE_OLD, uvScale: 1.5, noBottom: true });
  const y0 = 1.4;
  // haunches at the back, the body rising forward at 35 degrees
  block(b, 0.95, 0.75, 1.1, 0, y0, -0.55, NAXIAN, NAX);
  block(b, 0.8, 0.9, 1.9, 0, y0 + 0.3, 0, NAXIAN, NAX, 0, -0.61);
  // the chest
  drum(b, 0.42, 0.36, 1.0, 6, 0, y0 + 1.0, 0.45, NAXIAN, NAX, 0);
  // straight forelegs
  for (const x of [-0.24, 0.24]) block(b, 0.2, 1.35, 0.24, x, y0, 0.72, NAXIAN_DK, NAX);
  // the mane: a collar round the long neck
  drum(b, 0.5, 0.36, 0.6, 7, 0, y0 + 1.7, 0.48, NAXIAN_DK, NAX, 1, 0, 0.25);
  // the head and the open jaw
  block(b, 0.5, 0.5, 0.62, 0, y0 + 2.1, 0.62, NAXIAN, NAX, 0, 0.1);
  block(b, 0.42, 0.16, 0.42, 0, y0 + 2.0, 0.92, NAXIAN_DK, NAX, 0, 0.35);
  // the tail, curled up the flank
  block(b, 0.1, 0.1, 0.9, 0.48, y0 + 0.3, -0.6, NAXIAN_DK, NAX, 0.2, -0.9);
}

export const EAST_SHAPES: Record<string, Shape> = { lion: (b) => lion(b) };
