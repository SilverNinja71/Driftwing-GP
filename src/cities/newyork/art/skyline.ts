// New York art module: the far skyline (P5; CITY.md 8.5, LANDMARKS 2.4 and 4, LAYOUT 4.3).
//
// Everything beyond the districts' lots (which reach about 1.6 km from the race roads) in ONE mesh:
// Midtown's towers, Downtown's towers, Downtown Brooklyn, plain low blocks filling the rest of
// Manhattan and Brooklyn to the horizon, the Riveter Bridge, the Northgate Arch, the harbour's eight
// container cranes and a container ship, the lighthouse on its star fort, and the far cliffs' and
// far shore's lights. 1 draw, no shadow, no frustum culling.
//
// Depth (the critic's fix): the skyline keeps its real depth. Only vertices farther from the camera
// than 0.9 x the far plane are pulled in along their view ray, onto 0.9 .. 0.99 x far:
//   d' = 0.9 f + 0.09 f (1 - exp(-(d - 0.9 f) / f))
// which keeps the order of everything it moves and never clips. Fog still uses the true distance.
// No depth slab: a slab would draw the skyline over every nearer building.

import * as THREE from 'three';
import { mulberry32 } from '../../../core/rng';
import { clamp } from '../../../core/math';
import { Kit, extra, nyUniforms, type ArtModule, type PartOpts } from './core';
import { ROUTES } from '../routes';
import { manhattanLand, brooklynLand, nyNaturalHeight, cliffs, farShore, BROOKLYN_SHORE } from '../land';
import { PLACES } from '../places';

// --------------------------------------------------------------------------------------------
// where things may stand

/** Nothing in the skyline stands nearer the race roads' corridors than this (m), except the
 *  Riveter Bridge, which LANDMARKS 4 fixes at z -1,650 (about 1.16 km from Ropewalk Street). */
export const SKYLINE_CLEAR = 1200;
/** Towers keep this far off the corridors (m); the plain blocks keep to beyond the districts' lots. */
export const TOWER_CLEAR = 1260;
export const BLOCK_CLEAR = 1600;

/** The Riveter Bridge and the Northgate Arch (LANDMARKS 4). */
export const RIVETER = { z: -1650, towerX: 200, top: 110, deck: 40, anchorX: 560 };
export const NORTHGATE = { z: -3600, half: 260, top: 95, deck: 44 };
/** The lighthouse on its star fort (PLACES 'lighthouse'). */
const LH = PLACES.find((p) => p.id === 'lighthouse')!;
export const LIGHTHOUSE = { x: LH.x, z: LH.z, tower: 26, fortTop: 6 };

let SEGS: Float64Array | null = null;
/** Both routes' centre-line segments: ax, az, bx, bz, corridor half-width (road + shoulder). */
function segments(): Float64Array {
  if (SEGS) return SEGS;
  const out: number[] = [];
  for (const make of Object.values(ROUTES)) {
    const d = make();
    const half = (d.width ?? 12) / 2 + (d.shoulder ?? 2);
    const p = d.points;
    for (let i = 1; i < p.length; i++) out.push(p[i - 1].x, p[i - 1].z, p[i].x, p[i].z, half);
    if (d.closed) out.push(p[p.length - 1].x, p[p.length - 1].z, p[0].x, p[0].z, half);
  }
  SEGS = new Float64Array(out);
  return SEGS;
}

/** Plan distance from (x, z) to the nearer race road's corridor edge (m). */
export function roadClearance(x: number, z: number): number {
  const s = segments();
  let best = Infinity;
  for (let i = 0; i < s.length; i += 5) {
    const ax = s[i], az = s[i + 1], dx = s[i + 2] - ax, dz = s[i + 3] - az;
    const l2 = dx * dx + dz * dz || 1;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1);
    const d = Math.hypot(x - ax - dx * t, z - az - dz * t) - s[i + 4];
    if (d < best) best = d;
  }
  return best;
}

/** Keep clear of the two far bridges' approaches. */
function onApproach(x: number, z: number, r: number) {
  if (Math.abs(z - RIVETER.z) < 45 + r && Math.abs(x) < RIVETER.anchorX + 200 + r) return true;
  if (Math.abs(z - NORTHGATE.z) < 35 + r && Math.abs(x) < NORTHGATE.half + 220 + r) return true;
  return false;
}

// --------------------------------------------------------------------------------------------
// the plan (pure, seeded: both routes build the same skyline)

export type TowerStyle = 'deco' | 'glass' | 'slab';
export interface SkyTower { x: number; z: number; w: number; d: number; h: number; style: TowerStyle; district: 'midtown' | 'downtown' | 'dtbrooklyn' }
export interface SkyBlock { x: number; z: number; w: number; d: number; h: number; brooklyn: boolean }

let PLAN: { towers: SkyTower[]; blocks: SkyBlock[] } | null = null;

/** The towers and the plain blocks. */
export function skylinePlan() {
  if (PLAN) return PLAN;
  const rnd = mulberry32(5150);
  const towers: SkyTower[] = [];
  const free = (x: number, z: number, r: number) => towers.every((t) => Math.hypot(t.x - x, t.z - z) > r + Math.max(t.w, t.d) * 0.75 + 12);
  const place = (district: SkyTower['district'], n: number, box: [number, number, number, number], hMin: number, hMax: number, centre: [number, number], spread: number) => {
    let tries = 0, made = 0;
    while (made < n && tries++ < n * 60) {
      const x = box[0] + rnd() * (box[1] - box[0]), z = box[2] + rnd() * (box[3] - box[2]);
      const w = 28 + rnd() * 26, d = 28 + rnd() * 26, r = Math.hypot(w, d) / 2;
      const brook = district === 'dtbrooklyn';
      if ((brook ? brooklynLand(x, z) : manhattanLand(x, z)) < r + 15) continue;
      if (roadClearance(x, z) < TOWER_CLEAR + r) continue;
      if (onApproach(x, z, r) || !free(x, z, r)) continue;
      // taller towards the district's heart
      const k = Math.exp(-((x - centre[0]) ** 2 + (z - centre[1]) ** 2) / (2 * spread * spread));
      const h = hMin + (hMax - hMin) * clamp(0.25 * rnd() + 0.85 * k * (0.55 + 0.45 * rnd()), 0, 1);
      const roll = rnd();
      const style: TowerStyle = brook ? (roll < 0.5 ? 'glass' : 'slab') : district === 'midtown' ? (roll < 0.5 ? 'deco' : roll < 0.85 ? 'glass' : 'slab') : (roll < 0.3 ? 'deco' : roll < 0.75 ? 'glass' : 'slab');
      towers.push({ x, z, w, d, h, style, district });
      made++;
    }
  };
  place('midtown', 72, [-2700, -300, -3200, -1150], 150, 330, [-1500, -1950], 520);
  place('downtown', 34, [-2750, -300, 640, 1420], 100, 300, [-2350, 950], 380);
  place('dtbrooklyn', 18, [1850, 2450, -480, 120], 120, 220, [2150, -180], 200);

  // the plain blocks: a street grid of 110 m cells, merged into bigger, rarer blocks far out
  const blocks: SkyBlock[] = [];
  const C = 110;
  const rb = mulberry32(7310);
  for (let i = -50; i <= 50; i++) {
    for (let j = -48; j <= 14; j++) {
      const cx = (i + 0.5) * C, cz = (j + 0.5) * C;
      const R = Math.hypot(cx, cz + 300);
      if (R > 5300) continue;
      const brook = cx > 0;
      const k = R < 3500 ? 1 : R < 4600 ? 2 : 3;
      if (((i % k) + k) % k || ((j % k) + k) % k) continue;
      const span = k * C;
      const x = (i + k / 2) * C, z = (j + k / 2) * C;
      const v = rb(), v2 = rb(), v3 = rb();
      const w = span - 22 - v * 18, d = span - 22 - v2 * 18;
      const r = Math.hypot(w, d) / 2;
      if ((brook ? brooklynLand(x, z) : manhattanLand(x, z)) < r * 0.7 + 8) continue;
      if (x < -3300 || z > 1500) continue;
      const clr = roadClearance(x, z);
      if (clr < BLOCK_CLEAR + r) continue;
      if (onApproach(x, z, r)) continue;
      if (towers.some((t) => Math.abs(t.x - x) < (t.w + w) / 2 && Math.abs(t.z - z) < (t.d + d) / 2)) continue;
      if (Math.hypot(x - LIGHTHOUSE.x, z - LIGHTHOUSE.z) < 200) continue;
      // Manhattan's grid rises towards Midtown and Downtown; Brooklyn stays low
      let h: number;
      if (brook) {
        const dtb = Math.exp(-((x - 2150) ** 2 + (z + 180) ** 2) / (2 * 600 * 600));
        h = 12 + v3 * 18 + dtb * 30;
      } else {
        const mid = Math.exp(-((x + 1500) ** 2 + (z + 2000) ** 2) / (2 * 900 * 900));
        const dwn = Math.exp(-((x + 2300) ** 2 + (z - 950) ** 2) / (2 * 500 * 500));
        h = 22 + v3 * 34 + 50 * Math.max(mid, dwn);
      }
      blocks.push({ x, z, w, d, h, brooklyn: brook });
    }
  }
  PLAN = { towers, blocks };
  return PLAN;
}

// --------------------------------------------------------------------------------------------
// geometry

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** a small light (an octahedron), glowing after dark */
function dot(k: Kit, x: number, y: number, z: number, r: number, o: PartOpts) {
  const T = [x, y + r, z], B = [x, y - r, z];
  const R = [[x + r, y, z], [x, y, z + r], [x - r, y, z], [x, y, z - r]];
  for (let i = 0; i < 4; i++) {
    const a = R[i], b = R[(i + 1) % 4];
    k.tri(T[0], T[1], T[2], b[0], b[1], b[2], a[0], a[1], a[2], o);
    k.tri(B[0], B[1], B[2], a[0], a[1], a[2], b[0], b[1], b[2], o);
  }
}

const BRICK = ['#7a4a3a', '#86573f', '#6e5446', '#8f6a52', '#a49784', '#706a64', '#5e5a58'];
const STONE = ['#b8a98f', '#a89880', '#9a8a78', '#c2b59c', '#8f8576'];
const GLASS = ['#4e6272', '#5a6e7e', '#3f5262', '#62707a', '#4a5a58'];

function tower(k: Kit, t: SkyTower, rnd: () => number, avi: { x: number; y: number; z: number }[]) {
  const y0 = nyNaturalHeight(t.x, t.z) - 2;
  const yaw = 0;
  if (t.style === 'deco') {
    const o: PartOpts = { colour: STONE[Math.floor(rnd() * STONE.length)], rough: 0.8, windows: 1 };
    const tiers = [[1, 0.55], [0.8, 0.76], [0.62, 0.9], [0.4, 0.97]];
    let yb = y0;
    for (const [s, f] of tiers) {
      const top = y0 + t.h * f;
      k.box(t.w * s, top - yb, t.d * s, t.x, yb, t.z, yaw, s < 0.5 ? { ...o, windows: 0, glow: 0.7 } : o);
      yb = top;
    }
    k.beam(V(t.x, yb, t.z), V(t.x, y0 + t.h * 1.06, t.z), 1.6, 1.6, { colour: '#cfc6b0', metal: 0.6, rough: 0.4 });
    avi.push({ x: t.x, y: y0 + t.h * 1.06 + 1, z: t.z });
  } else if (t.style === 'glass') {
    const o: PartOpts = { colour: GLASS[Math.floor(rnd() * GLASS.length)], rough: 0.25, metal: 0.55, windows: 4 };
    const body = t.h * 0.93;
    k.box(t.w, body, t.d, t.x, y0, t.z, yaw, o);
    // a crown: a smaller box, a slanted cap or a lit band
    if (rnd() < 0.5) k.box(t.w * 0.72, t.h * 0.07, t.d * 0.72, t.x, y0 + body, t.z, yaw, { ...o, windows: 0, glow: 0.35 });
    else {
      const x0 = t.x - t.w / 2, x1 = t.x + t.w / 2, z0 = t.z - t.d / 2, z1 = t.z + t.d / 2, yb = y0 + body, yt = y0 + t.h;
      k.quad(V(x0, yb, z1), V(x1, yb, z1), V(x1, yt, z0 + t.d * 0.3), V(x0, yt, z0 + t.d * 0.3), o);
      k.quad(V(x1, yb, z0), V(x0, yb, z0), V(x0, yt, z0 + t.d * 0.3), V(x1, yt, z0 + t.d * 0.3), o);
      k.tri(x1, yb, z1, x1, yb, z0, x1, yt, z0 + t.d * 0.3, o);
      k.tri(x0, yb, z0, x0, yb, z1, x0, yt, z0 + t.d * 0.3, o);
    }
    avi.push({ x: t.x, y: y0 + t.h + 1, z: t.z });
  } else {
    const o: PartOpts = { colour: BRICK[Math.floor(rnd() * BRICK.length)], rough: 0.85, windows: 1 };
    k.box(t.w, t.h * 0.94, t.d, t.x, y0, t.z, yaw, o);
    k.box(t.w * 0.45, t.h * 0.06, t.d * 0.4, t.x, y0 + t.h * 0.94, t.z, yaw, { colour: '#55524e', rough: 0.9 });
    avi.push({ x: t.x, y: y0 + t.h + 1, z: t.z });
  }
}

function riveter(k: Kit) {
  const R = RIVETER, z0 = R.z;
  const steel: PartOpts = { colour: '#4a5a6a', rough: 0.55, metal: 0.5 };
  for (const tx of [-R.towerX, R.towerX]) {
    k.box(14, 8, 52, tx, -3, z0, 0, { colour: '#77736c', rough: 0.9 });
    for (const sz of [-1, 1]) k.beam(V(tx, 0, z0 + sz * 21), V(tx, R.top, z0 + sz * 18.5), 5, 6, steel);
    for (const [y0, y1] of [[48, 74], [78, 104]]) {
      k.beam(V(tx, y0, z0 - 20), V(tx, y1, z0 + 19.5), 1.4, 1.4, steel);
      k.beam(V(tx, y0, z0 + 20), V(tx, y1, z0 - 19.5), 1.4, 1.4, steel);
    }
    for (const y of [R.deck - 6, 76, 106]) k.box(3, 2.5, 42, tx, y, z0, 0, steel);
    for (const sz of [-1, 1]) dot(k, tx, R.top + 3, z0 + sz * 18.5, 1.6, { colour: '#ff3020', lit: 2 });
  }
  // the deck truss and slab, bank to bank, and the granite anchorages
  k.box(2 * R.anchorX, 7, 40, 0, R.deck - 7, z0, 0, { ...steel, colour: '#3e4b58' });
  for (const sx of [-1, 1]) k.box(40, 30 + 6, 50, sx * R.anchorX, -1, z0, 0, { colour: '#77736c', rough: 0.9 });
  // two main cables over the saddles, with necklace lights every 30 m
  const cy = (x: number) => (Math.abs(x) <= R.towerX ? R.deck + 8 + (R.top - R.deck - 8) * (x / R.towerX) ** 2 : R.top + (R.deck + 2 - R.top) * ((Math.abs(x) - R.towerX) / (R.anchorX - R.towerX - 20)));
  for (const sz of [-1, 1]) {
    let prev: THREE.Vector3 | null = null;
    for (let x = -540; x <= 540; x += 30) {
      const p = V(x, cy(x), z0 + sz * 19);
      if (prev) k.beam(prev, p, 1.3, 1.3, steel);
      dot(k, x, p.y + 1.6, p.z, 1.5, { colour: '#fff0c8', glow: 5 });
      prev = p;
    }
  }
}

function northgate(k: Kit) {
  const N = NORTHGATE, z0 = N.z, n = 16;
  const rust: PartOpts = { colour: '#8a4a36', rough: 0.6, metal: 0.45, glow: 0.35 };
  for (const sz of [-1, 1]) {
    const z = z0 + sz * 12;
    for (let i = 0; i < n; i++) {
      const xa = -N.half + (2 * N.half * i) / n, xb = -N.half + (2 * N.half * (i + 1)) / n;
      const ta = xa / N.half, tb = xb / N.half;
      k.beam(V(xa, 8 + 87 * (1 - ta * ta), z), V(xb, 8 + 87 * (1 - tb * tb), z), 2.6, 3.2, rust);
      k.beam(V(xa, 8 + 67 * (1 - ta * ta), z), V(xb, 8 + 67 * (1 - tb * tb), z), 2.2, 2.4, rust);
      if (i % 2 === 1) k.beam(V(xb, 8 + 67 * (1 - tb * tb), z), V(xb, 8 + 87 * (1 - tb * tb), z), 1.4, 1.4, rust);
      if (i % 2 === 0 && i > 0) dot(k, xa, 8 + 87 * (1 - ta * ta) + 2.4, z, 1.8, { colour: '#ff3a2a', glow: 5 });
    }
  }
  dot(k, 0, N.top + 2.4, z0, 2, { colour: '#ff2a1a', lit: 2 });
  k.box(2 * N.half + 300, 2.5, 26, 0, N.deck, z0, 0, { colour: '#6a5a50', rough: 0.7, metal: 0.3 });
  for (const sx of [-1, 1]) k.box(30, 22, 34, sx * (N.half + 10), -6, z0, 0, { colour: '#8a8680', rough: 0.9 });
}

/** Brooklyn's shore z at x (the stretch the cranes stand on). */
function shoreZ(x: number) {
  const s = BROOKLYN_SHORE;
  for (let i = 1; i < s.length; i++) {
    const [ax, az] = s[i - 1], [bx, bz] = s[i];
    if (ax <= x && x <= bx && bx > ax && az > 900) return az + ((bz - az) * (x - ax)) / (bx - ax);
  }
  return 1200;
}

export const CRANE_X = [1940, 2070, 2200, 2330, 2470, 2600, 2730, 2860];

function harbour(k: Kit) {
  const red: PartOpts = { colour: '#a8322a', rough: 0.6, metal: 0.3 };
  const white: PartOpts = { colour: '#d8d6d0', rough: 0.6 };
  const jib: PartOpts = { colour: '#ff2a1a', lit: 2.2 };
  const outline: PartOpts = { colour: '#b08458', glow: 1.0 };
  for (const cx of CRANE_X) {
    const cz = shoreZ(cx) - 26, y0 = 5;
    // local frame: +u towards the water (+z world), +v along the shore (+x)
    const P = (u: number, y: number, v: number) => V(cx + v, y0 + y, cz + u);
    for (const su of [-1, 1]) for (const sv of [-1, 1]) k.box(1.6, 46, 1.6, cx + sv * 14, y0, cz + su * 9, 0, red);
    k.box(32, 3, 22, cx, y0 + 44, cz, 0, red);
    for (const sv of [-1, 1]) {
      k.beam(P(-12, 46, sv * 13), P(-8, 82, sv * 3), 1.2, 1.2, red);
      k.beam(P(-4, 46, sv * 13), P(-6, 82, sv * 3), 1.2, 1.2, red);
    }
    k.box(4, 3, 110, cx, y0 + 52, cz + 24, 0, red);
    k.box(6, 4, 8, cx, y0 + 47, cz, 0, white);
    // a dim lit outline so the crane reads as a silhouette at night: the boom's top edges and
    // the stays from the apex out along the jib
    for (const sv of [-1, 1]) {
      k.box(1.0, 1.0, 110, cx + sv * 2.2, y0 + 54.2, cz + 24, 0, outline);
      k.beam(P(-7, 82, sv * 3), P(72, 55.5, sv * 1.6), 0.9, 0.9, outline);
    }
    dot(k, cx, y0 + 56, cz + 79, 1.4, jib);
    dot(k, cx, y0 + 84, cz - 7, 1.4, jib);
  }
  // the container ship alongside, bow east
  const sx = 2400, sz = shoreZ(2400) + 30;
  k.box(250, 14, 38, sx, -6, sz, 0, { colour: '#24262a', rough: 0.7 });
  const cont = ['#9a3c2c', '#2c5a7a', '#7a7a74', '#a8742c', '#3a6a4a', '#8a2c2c', '#4a4e6a', '#b0a89a'];
  for (let i = 0; i < 8; i++) k.box(23, 10 + (i % 3) * 2, 34, sx - 80 + i * 25, 8, sz, 0, { colour: cont[i], rough: 0.8 });
  k.box(14, 26, 34, sx - 108, 8, sz, 0, { colour: '#dcdad4', rough: 0.6, windows: 1 });
  k.box(4, 10, 4, sx - 112, 34, sz, 0, { colour: '#8a2a22' });
  dot(k, sx - 108, 36, sz, 1.2, { colour: '#fff4dc', glow: 5 });
  dot(k, sx + 120, 10, sz, 1.0, { colour: '#fff4dc', glow: 5 });
}

function lighthouse(k: Kit) {
  const { x, z } = LIGHTHOUSE;
  const fort: PartOpts = { colour: '#9a948a', rough: 0.9 };
  // the island: a low lawn-and-rock disc, then the 22-point star fort
  const lawn: PartOpts = { colour: '#4a5a3e', rough: 0.95 };
  const disc = new THREE.CylinderGeometry(58, 64, 4, 16, 1, false);
  disc.translate(x, 0, z);
  k.geo(disc, undefined, lawn);
  disc.dispose();
  const pts: [number, number][] = [];
  for (let i = 0; i < 22; i++) { const a = (i / 22) * Math.PI * 2, r = i % 2 ? 26 : 40; pts.push([x + r * Math.cos(a), z + r * Math.sin(a)]); }
  const yb = 1, yt = LIGHTHOUSE.fortTop;
  for (let i = 0; i < 22; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % 22];
    k.quad(V(ax, yb, az), V(ax, yt, az), V(bx, yt, bz), V(bx, yb, bz), fort);
    k.tri(x, yt, z, bx, yt, bz, ax, yt, az, fort);
  }
  // the tower: 26 m of granite tapering from 4.4 to 2.8 m, a cast-iron gallery, the lantern room
  const yy = yt;
  const body = new THREE.CylinderGeometry(2.8, 4.4, LIGHTHOUSE.tower, 10, 1, true);
  body.translate(x, yy + LIGHTHOUSE.tower / 2, z);
  k.geo(body, undefined, { colour: '#a6a196', rough: 0.85 });
  body.dispose();
  const top = yy + LIGHTHOUSE.tower;
  const gal = new THREE.CylinderGeometry(3.8, 3.8, 0.8, 10, 1, false);
  gal.translate(x, top + 0.4, z);
  k.geo(gal, undefined, { colour: '#2a2c2e', rough: 0.6, metal: 0.6 });
  gal.dispose();
  const lan = new THREE.CylinderGeometry(2.3, 2.3, 3.4, 8, 1, true);
  lan.translate(x, top + 0.8 + 1.7, z);
  k.geo(lan, undefined, { colour: '#ffd890', lit: 1.4 });
  lan.dispose();
  const dome = new THREE.ConeGeometry(2.7, 2.6, 8, 1, false);
  dome.translate(x, top + 4.2 + 1.3, z);
  k.geo(dome, undefined, { colour: '#262a2c', rough: 0.5, metal: 0.7 });
  dome.dispose();
}

/** The far cliffs' line of lights and the far shore's scattered lights. */
function farLights(k: Kit, rnd: () => number) {
  const warm = ['#ffd49a', '#ffe2b8', '#fff0d8', '#ffc880'];
  for (let z = -4600; z <= 3200; z += 55 + rnd() * 60) {
    const x = -3950 + rnd() * 260;
    if (cliffs(x, z) < 60) continue;
    dot(k, x, nyNaturalHeight(x, z) + 3, z, 2.2, { colour: warm[Math.floor(rnd() * 4)], glow: 6 });
  }
  for (let x = -3400; x <= 5200; x += 45 + rnd() * 70) {
    const z = 4350 + rnd() * 500;
    if (farShore(x, z) < 25) continue;
    dot(k, x, nyNaturalHeight(x, z) + 3, z, 2.6, { colour: warm[Math.floor(rnd() * 4)], glow: 6 });
  }
}

/** The skyline's geometry and its tall towers' aviation-light spots. */
export function buildSkyline(): { geo: THREE.BufferGeometry; tops: { x: number; y: number; z: number }[] } {
  const k = new Kit();
  const rnd = mulberry32(9021);
  const plan = skylinePlan();
  const tops: { x: number; y: number; z: number }[] = [];
  for (const t of plan.towers) tower(k, t, rnd, tops);
  for (const b of plan.blocks) {
    const y0 = nyNaturalHeight(b.x, b.z) - 2;
    const col = BRICK[Math.floor(rnd() * BRICK.length)];
    k.box(b.w, b.h + 2, b.d, b.x, y0, b.z, 0, { colour: col, rough: 0.85, windows: b.brooklyn || b.h < 40 ? 2 : 1 });
  }
  riveter(k);
  northgate(k);
  harbour(k);
  lighthouse(k);
  farLights(k, rnd);
  return { geo: k.finish()!, tops };
}

// --------------------------------------------------------------------------------------------
// the material: the city look, coarse windows that average out with distance, and the depth pull

function skylineMaterial(uFar: { value: number }) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0 });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uSkyFar: uFar, uNyLights: nyUniforms.uNyLights, uNyWet: nyUniforms.uNyWet });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
attribute vec4 aSurf; attribute vec2 aUv;
uniform float uSkyFar;
varying vec4 vSkySurf; varying vec2 vSkyUv; varying vec3 vSkyW; varying vec3 vSkyN;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vSkySurf = aSurf; vSkyUv = aUv;`)
      .replace('#include <project_vertex>', `#include <project_vertex>
{
  // pull only what lies beyond 0.9 x far in along its view ray, onto 0.9 .. 0.99 x far
  float skyD = length(mvPosition.xyz);
  float skyF9 = 0.9 * uSkyFar;
  if (skyD > skyF9) {
    float skyDn = skyF9 + 0.09 * uSkyFar * (1.0 - exp(-(skyD - skyF9) / uSkyFar));
    gl_Position = projectionMatrix * vec4(mvPosition.xyz * (skyDn / skyD), 1.0);
  }
}`)
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
vSkyW = (modelMatrix * vec4(transformed, 1.0)).xyz; vSkyN = normalize(mat3(modelMatrix) * objectNormal);`);
    const fog = THREE.ShaderChunk.fog_fragment.replace(
      'gl_FragColor.rgb = mix(gl_FragColor.rgb, dwFogC, fogFactor);',
      'gl_FragColor.rgb = mix(gl_FragColor.rgb, dwFogC, fogFactor * (1.0 - 0.6 * skyGlowing));',
    );
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform float uNyLights; uniform float uNyWet;
varying vec4 vSkySurf; varying vec2 vSkyUv; varying vec3 vSkyW; varying vec3 vSkyN;
float skyHash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float skyLit; float skyGlowing;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
skyLit = 0.0; skyGlowing = 0.0;
{
  float wt = floor(vSkySurf.w + 0.5);
  if (wt > 0.5 && abs(vSkyN.y) < 0.5) {
    // windows by the storey; far off, where a cell is under a pixel, the average instead
    vec2 cs = wt > 3.5 ? vec2(3.0, 3.8) : wt > 1.5 ? vec2(4.2, 3.4) : vec2(3.6, 3.8);
    vec2 g = vSkyUv / cs; vec2 id = floor(g); vec2 f = fract(g);
    float win = step(0.18, f.x) * step(f.x, 0.82) * step(0.28, f.y) * step(f.y, 0.86);
    float share = (wt < 1.5 ? 0.38 : wt < 2.5 ? 0.5 : 0.32) * (0.35 + 0.65 * uNyLights);
    float h = skyHash(id + floor(vSkyW.xz / 50.0) * 7.0);
    float fl = skyHash(vec2(id.y, floor(id.x / 5.0)) + floor(vSkyW.xz / 50.0));
    // patches of lit and dark floors, coarse enough to read from kilometres off
    float skyPatch = skyHash(floor(vSkyUv / vec2(16.0, 12.0)) + floor(vSkyW.xz / 50.0) * 3.0);
    skyPatch = 0.15 + 1.7 * skyPatch * skyPatch;
    float on = step(h, share * (0.4 + 1.2 * fl) * skyPatch);
    vec2 fw = fwidth(g);
    float k = smoothstep(0.25, 0.75, max(fw.x, fw.y));
    float area = 0.64 * 0.58;
    float dark = mix(win, area, k);
    // far off the windows' average is dimmed: a whole facade of sub-pixel windows reads as a haze
    skyLit = mix(win * on, area * share * skyPatch * 0.4, k) * uNyLights;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.03, 0.04, 0.05), dark * (wt > 3.5 ? 0.5 : 0.75));
  }
}
diffuseColor.rgb *= 1.0 - 0.2 * uNyWet * (1.0 - vSkySurf.y);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor = clamp(vSkySurf.x, 0.05, 1.0);`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
metalnessFactor = vSkySurf.y;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{
  float gz = vSkySurf.z;
  float glow = gz >= 10.0 ? gz - 10.0 : gz * uNyLights;
  skyGlowing = clamp(glow, 0.0, 1.0) * step(1.0, gz);
  totalEmissiveRadiance += diffuseColor.rgb * glow * 2.0;
  float tint = skyHash(floor(vSkyUv / 3.0) + 3.1);
  vec3 wc = mix(vec3(1.0, 0.72, 0.42), vec3(0.85, 0.9, 1.0), step(0.75, tint));
  totalEmissiveRadiance += wc * skyLit * 1.5;
}`)
      .replace('#include <fog_fragment>', fog);
  };
  m.customProgramCacheKey = () => 'ny-skyline-1';
  return m;
}

// --------------------------------------------------------------------------------------------
// the module

/** Aviation blinkers on the tall towers (a modest count, ATMOSPHERE 9.5: 0.5 Hz). */
const AVIATION = 40;

export const skyline: ArtModule = (c) => {
  const { geo, tops } = buildSkyline();
  const uFar = { value: c.preset.far ?? 3600 };
  const mat = skylineMaterial(uFar);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'ny-skyline';
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();

  // aviation lights: 40 random tall towers (the sprites are drawn by the lights module)
  const rnd = mulberry32(4402);
  const tall = tops.filter((t) => t.y > 170);
  for (let i = tall.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [tall[i], tall[j]] = [tall[j], tall[i]]; }
  for (const t of tall.slice(0, AVIATION)) {
    c.glows.push({ x: t.x, y: t.y, z: t.z, colour: '#ff2a1a', size: 7, intensity: 1, blink: 0.5, phase: rnd(), noFog: true, kind: 'aviation' });
  }
  // the Riveter's tower tops flash too; the lighthouse's lamp is a warm steady glow
  for (const tx of [-RIVETER.towerX, RIVETER.towerX]) c.glows.push({ x: tx, y: RIVETER.top + 3, z: RIVETER.z, colour: '#ff2a1a', size: 8, intensity: 1, blink: 0.5, phase: rnd(), noFog: true, kind: 'aviation' });
  c.glows.push({ x: LIGHTHOUSE.x, y: LIGHTHOUSE.fortTop + LIGHTHOUSE.tower + 2.5, z: LIGHTHOUSE.z, colour: '#ffd890', size: 16, intensity: 1.2, noFog: true, kind: 'beacon' });

  return [extra(mesh, {
    update(_t, _atm, camera) {
      const f = (camera as THREE.PerspectiveCamera).far;
      if (f > 0) uFar.value = f;
    },
    dispose() { geo.dispose(); mat.dispose(); },
  })];
};
