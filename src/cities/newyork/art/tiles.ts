// New York art module: tiles (P2). Every lot from districts.ts: its L0 geometry (massing with
// setbacks, cornices, parapets; on the lots facing a race road also the shopfronts, awnings, dock
// canopies, stoops, modillion strips, rooftop water towers and bulkheads, and fire escapes in the
// lattice) into the L0 tile at its centre, and one L1 box (a frustum: 4 walls and a roof, 10
// triangles) into the L1 sector, hidden where its tile shows. Lots beyond the L0 reach of this
// route get the L1 box only. Windows are the city material's procedural grid (1 offices and
// towers, 2 homes, 3 shops, 4 glass).

import * as THREE from 'three';
import { Kit, at, radii, type ArtModule, type NyCtx, type PartOpts } from './core';
import { lots, rectOf, corridorGap, LOT_REACH, type Lot } from '../districts';

// --------------------------------------------------------------------------------------------
// palettes (sRGB): rain-dark brick, brownstone, limestone, cast iron, dark glass

const BRICK = ['#5a2a22', '#6b3326', '#4e2a24', '#5e3a2c', '#723c2e', '#4a2620', '#63372a'];
const BROWNSTONE = ['#4a3226', '#55392b', '#4f3528', '#5a3d2d'];
const LIMESTONE = ['#9c9384', '#a89f8e', '#8e877a', '#958b7b'];
const DECO = ['#8a8172', '#7d7466', '#958a78'];
const CASTIRON = ['#7c7466', '#857d6e', '#6f6a5f', '#8a8478'];
const GLASS = ['#22303a', '#1c2a36', '#2a3640', '#1f2d33'];
const CORNICE = ['#3a3632', '#5e554a', '#2e2c2a'];
const AWNING = ['#7a2e2a', '#2e4a3a', '#33405a', '#6a5a2a'];
const TAR = '#2a2826';
const STEEL = '#26282a';
const COPPER = '#3e6b5c';
const GOLD = '#b08a3a';
const ALU = '#8d9399';
const TIMBER = '#5c4630';
const TIMBER_DARK = '#3c2e22';

const _col = new THREE.Color();
/** a palette colour with a little lightness spread (rain-dark brick ±8 %) */
function tint(list: string[], u: number, v: number) {
  _col.set(list[Math.floor(u * list.length) % list.length]);
  _col.offsetHSL(0, 0, (v - 0.5) * 0.06);
  return `#${_col.getHexString()}`;
}

// --------------------------------------------------------------------------------------------
// a lot's frame: local +z is the street face, origin at the lot's centre on its ground

class Frame {
  x = 0; z = 0; y = 0; c = 1; s = 0; yaw = 0;
  set(l: Lot) {
    this.x = l.x; this.z = l.z; this.y = l.y ?? 5; this.yaw = l.heading; this.c = Math.cos(l.heading); this.s = Math.sin(l.heading);
    return this;
  }
  px(lx: number, lz: number) { return this.x + lx * this.c + lz * this.s; }
  pz(lx: number, lz: number) { return this.z - lx * this.s + lz * this.c; }
}
const F = new Frame();

const v3 = (x: number, y: number, z: number) => ({ x, y, z });

/**
 * A block w x d (local x, z), from y0 to y0 + h above the lot's ground, its centre at (lx, lz):
 * four walls and a roof (10 triangles). `top` scales the roof's outline (a frustum for L1 towers).
 */
function mass(k: Kit, w: number, d: number, h: number, lx: number, lz: number, y0: number, wall: PartOpts, roof: PartOpts | null, top = 1) {
  const yb = F.y + y0, yt = yb + h;
  const P: { x: number; z: number; tx: number; tz: number }[] = [];
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const x = lx + (a * w) / 2, z = lz + (b * d) / 2;
    const xt = lx + (a * w * top) / 2, zt = lz + (b * d * top) / 2;
    P.push({ x: F.px(x, z), z: F.pz(x, z), tx: F.px(xt, zt), tz: F.pz(xt, zt) });
  }
  for (let i = 0; i < 4; i++) {
    const a = P[(i + 1) % 4], b = P[i];
    k.quad(v3(a.x, yb, a.z), v3(b.x, yb, b.z), v3(b.tx, yt, b.tz), v3(a.tx, yt, a.tz), wall);
  }
  if (roof) k.quad(v3(P[0].tx, yt, P[0].tz), v3(P[3].tx, yt, P[3].tz), v3(P[2].tx, yt, P[2].tz), v3(P[1].tx, yt, P[1].tz), roof);
}

/** The inner faces of a parapet rising `h` above a roof at y0 (8 triangles). */
function parapet(k: Kit, w: number, d: number, y0: number, h: number, o: PartOpts) {
  const yb = F.y + y0, yt = yb + h;
  const P = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => ({ x: F.px((a * w) / 2, (b * d) / 2), z: F.pz((a * w) / 2, (b * d) / 2) }));
  for (let i = 0; i < 4; i++) {
    const a = P[i], b = P[(i + 1) % 4];
    k.quad(v3(a.x, yb, a.z), v3(b.x, yb, b.z), v3(b.x, yt, b.z), v3(a.x, yt, a.z), o);
  }
}

/** Lit shop windows across the street face between y0 and y1: panes about 3 m wide between piers. */
const SHOP_TINTS = ['#4a3420', '#3e2c1c', '#2c3440', '#4a2c2a', '#3a3a2a', '#24303a'];

function shopfront(k: Kit, w: number, d: number, y0: number, y1: number, glow: number) {
  const n = Math.max(1, Math.round((w - 1.6) / 3.4));
  const span = (w - 1.6) / n;
  for (let i = 0; i < n; i++) {
    // dark shop glass, lit warm or cool after dark, and about one pane in four dark (closed)
    const h = Math.abs(Math.sin((F.px(i * 3.1, d) + F.pz(i * 1.7, w)) * 12.9898)) % 1;
    const o: PartOpts = { colour: SHOP_TINTS[Math.floor(h * SHOP_TINTS.length)], rough: 0.12, glow: h < 0.25 ? 0 : glow * 1.8 };
    const x0 = -w / 2 + 0.8 + i * span + 0.3, x1 = x0 + span - 0.6;
    const top = y0 + (y1 - y0) * 0.8;
    lq(k, [[x0, y0, d / 2 + 0.05], [x1, y0, d / 2 + 0.05], [x1, top, d / 2 + 0.05], [x0, top, d / 2 + 0.05]], o);
  }
}

/** A box in the lot's frame (base centre at local lx, y0, lz). */
function blk(k: Kit, w: number, h: number, d: number, lx: number, y0: number, lz: number, o: PartOpts, bottom = false) {
  k.box(w, h, d, F.px(lx, lz), F.y + y0, F.pz(lx, lz), F.yaw, o, bottom);
}

/** A quad in the lot's frame from four local points [lx, y, lz]. */
function lq(k: Kit, p: number[][], o: PartOpts) {
  const q = p.map(([x, y, z]) => v3(F.px(x, z), F.y + y, F.pz(x, z)));
  k.quad(q[0], q[1], q[2], q[3], o);
}

// templates for the water towers (built once)
let TANK: THREE.BufferGeometry | null = null, CAP: THREE.BufferGeometry | null = null;
function waterTower(k: Kit, lattice: Kit, lx: number, lz: number, y0: number, seed: number) {
  if (!TANK) { TANK = new THREE.CylinderGeometry(3.0, 3.1, 4.6, 10, 1, true); CAP = new THREE.ConeGeometry(3.3, 2.0, 10, 1, true); }
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) blk(k, 0.3, 3.6, 0.3, lx + a * 1.9, y0, lz + b * 1.9, { colour: STEEL, metal: 0.5, rough: 0.6 });
  const wx = F.px(lx, lz), wz = F.pz(lx, lz);
  k.geo(TANK, at(wx, F.y + y0 + 3.6 + 2.3, wz, seed), { colour: TIMBER, rough: 0.9 });
  k.geo(CAP!, at(wx, F.y + y0 + 8.2 + 1.0, wz, seed), { colour: TIMBER_DARK, rough: 0.9 });
  // cross-braces between the legs (railing lattice)
  for (const [a, b, c2, d2] of [[-1, 1, 1, 1], [1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1]]) {
    lq(lattice, [[lx + a * 1.9, y0 + 0.6, lz + b * 1.9], [lx + c2 * 1.9, y0 + 0.6, lz + d2 * 1.9], [lx + c2 * 1.9, y0 + 3.0, lz + d2 * 1.9], [lx + a * 1.9, y0 + 3.0, lz + b * 1.9]], { colour: STEEL, metal: 0.5, rough: 0.6, pattern: 2 });
  }
}

/** A fire escape on the street face: the grating front and a landing per floor (lattice). */
function fireEscape(lattice: Kit, lx: number, w: number, d: number, y0: number, y1: number) {
  const zf = d / 2 + 1.3, zw = d / 2 + 0.05;
  const o: PartOpts = { colour: '#1c1e1f', metal: 0.5, rough: 0.6, pattern: 3 };
  lq(lattice, [[lx - w / 2, y0, zf], [lx + w / 2, y0, zf], [lx + w / 2, y1, zf], [lx - w / 2, y1, zf]], o);
  for (let y = y0 + 0.6; y < y1 - 1; y += 3.6) {
    lq(lattice, [[lx - w / 2, y, zw], [lx - w / 2, y, zf], [lx + w / 2, y, zf], [lx + w / 2, y, zw]], o);
  }
}

// --------------------------------------------------------------------------------------------
// the archetypes at L0 (u: a seeded random stream per lot)

function brick(c: NyCtx, k: Kit, l: Lot, u: () => number) {
  const w = l.frontage, d = l.depth, H = l.height;
  const iron = l.type === 'castiron';
  const wallC = iron ? tint(CASTIRON, u(), u()) : tint(BRICK, u(), u());
  const corn = iron ? '#3a3a36' : tint(CORNICE, u(), u());
  const homes = l.type === 'tenement' || l.type === 'shop';
  const wall: PartOpts = { colour: wallC, rough: 0.85, windows: homes ? 2 : 1 };
  const roof: PartOpts = { colour: TAR, rough: 0.95 };
  const cornO: PartOpts = { colour: corn, rough: 0.8, metal: iron ? 0.3 : 0 };
  if (!l.facesRace) {
    mass(k, w, d, H, 0, 0, 0, wall, roof);
    blk(k, w + 0.8, 0.7, d + 0.8, 0, H - 1.6, 0, cornO, true);
    return;
  }
  const g = 4.5;
  const ground: PartOpts = { colour: l.type === 'warehouse' ? tint(BRICK, u(), 0.3) : '#2e2a27', rough: 0.8, windows: 3 };
  mass(k, w, d, g, 0, 0, 0, ground, roof);
  mass(k, w, d, H - g - 1.1, 0, 0, g, wall, roof);
  // the parapet above the cornice: outer walls and their inner faces
  mass(k, w, d, 1.1, 0, 0, H - 1.1, { colour: wallC, rough: 0.85 }, null);
  parapet(k, w, d, H - 1.1, 1.1, { colour: wallC, rough: 0.85 });
  blk(k, w + 1.2, 0.9, d + 1.2, 0, H - 2.0, 0, cornO, true);
  blk(k, w, 0.4, 0.5, 0, H - 2.4, d / 2 + 0.25, cornO, true); // the modillion strip
  // the street: shopfront glow (or the dock doors), canopy or awnings
  if (l.type === 'warehouse') {
    blk(k, w - 2, 0.3, 2.6, 0, 4.4, d / 2 + 1.3, { colour: STEEL, metal: 0.5, rough: 0.6 }, true);
    for (let x = -w / 2 + 4; x < w / 2 - 3; x += 7) lq(k, [[x - 1.6, 0.2, d / 2 + 0.05], [x + 1.6, 0.2, d / 2 + 0.05], [x + 1.6, 3.6, d / 2 + 0.05], [x - 1.6, 3.6, d / 2 + 0.05]], { colour: '#3a3833', metal: 0.4, rough: 0.6, glow: 0.05 });
  } else {
    shopfront(k, w, d, 0.6, 3.3, 0.3);
    const n = Math.max(1, Math.floor(w / 8));
    for (let i = 0; i < n; i++) {
      const x0 = -w / 2 + (i * w) / n + 0.8, x1 = -w / 2 + ((i + 1) * w) / n - 0.8;
      const a: PartOpts = { colour: AWNING[Math.floor(u() * AWNING.length)], rough: 0.9 };
      const p = [[x0, 3.6, d / 2], [x1, 3.6, d / 2], [x1, 2.8, d / 2 + 1.4], [x0, 2.8, d / 2 + 1.4]];
      lq(k, [p[3], p[2], p[1], p[0]], a);
      lq(k, p, a);
    }
  }
  // fire escapes (brick lots, one per 16 m of frontage, at most two)
  if (H > 10) {
    const n = Math.min(2, Math.max(1, Math.floor(w / 16)));
    for (let e = 0; e < n; e++) fireEscape(c.lattice, -w / 2 + (e + 0.5) * (w / n), 6, d, 5, H - 2.2);
  }
  // the roof: a stair bulkhead and, on about one lot in two, a water tower 2-5 m back from the face
  blk(k, 4, 3, 5, (u() - 0.5) * (w - 6), H - 1.1, -d / 4 + (u() - 0.5) * 4, { colour: wallC, rough: 0.85 });
  if (u() < 0.55 && H < 45) waterTower(k, c.lattice, (u() - 0.5) * (w - 8), (d / 2) - 3.1 - 2 - u() * 3, H - 1.1, u() * 6.28);
}

function brownstone(k: Kit, l: Lot, u: () => number) {
  const w = l.frontage, d = l.depth, H = l.height;
  const wallC = tint(BROWNSTONE, u(), u());
  mass(k, w, d, H, 0, 0, 0, { colour: wallC, rough: 0.85, windows: 2 }, { colour: TAR, rough: 0.95 });
  if (!l.facesRace) {
    blk(k, w + 0.6, 0.6, d + 0.6, 0, H - 0.9, 0, { colour: '#2a2725', metal: 0.3, rough: 0.6 }, true);
    return;
  }
  const n = Math.max(1, Math.round(w / 6));
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + (i + 0.5) * (w / n);
    // the stoop: a wedge up to the parlour floor (two sides, the slope, the riser)
    const o: PartOpts = { colour: wallC, rough: 0.8 };
    const z0 = d / 2, z1 = d / 2 + 4.2, y1 = 2.4;
    for (const sx of [-0.9, 0.9]) {
      const a = v3(F.px(x + sx, z0), F.y, F.pz(x + sx, z0)), b = v3(F.px(x + sx, z1), F.y, F.pz(x + sx, z1)), cc = v3(F.px(x + sx, z0), F.y + y1, F.pz(x + sx, z0));
      if (sx < 0) k.tri(a.x, a.y, a.z, b.x, b.y, b.z, cc.x, cc.y, cc.z, o); else k.tri(a.x, a.y, a.z, cc.x, cc.y, cc.z, b.x, b.y, b.z, o);
    }
    lq(k, [[x - 0.9, y1, z0], [x - 0.9, 0, z1], [x + 0.9, 0, z1], [x + 0.9, y1, z0]].reverse(), o);
    blk(k, w / n - 0.2, 0.8, 0.9, x, H - 0.8, d / 2 + 0.4, { colour: '#22201f', metal: 0.4, rough: 0.6 }, true);
  }
}

/** Limestone offices: a shop base, then setbacks (the first by 60 m, then every 30-50 m, each 80 %). */
function limestone(k: Kit, l: Lot, u: () => number) {
  const H = l.height;
  const wallC = tint(LIMESTONE, u(), u());
  const corn: PartOpts = { colour: tint(LIMESTONE, u(), 0.2), rough: 0.75 };
  mass(k, l.frontage, l.depth, 6, 0, 0, 0, { colour: '#3a3732', rough: 0.7, windows: 3 }, { colour: TAR });
  if (l.facesRace) shopfront(k, l.frontage, l.depth, 0.8, 4.4, 0.25);
  let y = 6, w = l.frontage, d = l.depth;
  while (y < H - 1) {
    const step = Math.min(H - y, y < 60 ? 60 - y + u() * 6 : 30 + u() * 20);
    mass(k, w, d, step, 0, 0, y, { colour: wallC, rough: 0.8, windows: 1 }, { colour: TAR, rough: 0.95 });
    if (l.facesRace || H > 60) blk(k, w + 0.8, 0.8, d + 0.8, 0, y + step - 0.8, 0, corn, true);
    y += step; w *= 0.8; d *= 0.8;
  }
  blk(k, w * 0.4, 3.5, d * 0.4, 0, H, 0, { colour: wallC, rough: 0.8 });
}

let PYRAMID: THREE.BufferGeometry | null = null, NEEDLE: THREE.BufferGeometry | null = null;
/** Deco: four tiers (42, 25, 15, 10 % of the height, each 76 %), copper bands, a gold pyramid or a needle. */
function deco(k: Kit, l: Lot, u: () => number) {
  const H = l.height;
  const wallC = tint(DECO, u(), u());
  let y = 0, w = l.frontage, d = l.depth;
  for (const t of [0.42, 0.25, 0.15, 0.1]) {
    const step = H * t;
    mass(k, w, d, step, 0, 0, y, { colour: wallC, rough: 0.8, windows: 1 }, { colour: COPPER, metal: 0.5, rough: 0.5 });
    blk(k, w + 0.6, 1.2, d + 0.6, 0, y + step - 1.2, 0, { colour: COPPER, metal: 0.6, rough: 0.45 }, true);
    y += step; w *= 0.76; d *= 0.76;
  }
  const cx = F.px(0, 0), cz = F.pz(0, 0);
  if (!PYRAMID) { PYRAMID = new THREE.ConeGeometry(1, 1, 4, 1, true); NEEDLE = new THREE.ConeGeometry(1, 1, 6, 1, true); }
  const r = Math.min(w, d);
  if (u() > 0.5) k.geo(PYRAMID, at(cx, F.y + y + H * 0.04, cz, F.yaw + Math.PI / 4, r * 0.55 * Math.SQRT2, H * 0.08, r * 0.55 * Math.SQRT2), { colour: GOLD, metal: 0.8, rough: 0.3 });
  else k.geo(NEEDLE!, at(cx, F.y + y + H * 0.06, cz, 0, r * 0.25, H * 0.12, r * 0.25), { colour: ALU, metal: 0.8, rough: 0.35 });
}

/** Glass towers: an 8 m lobby, the curtain wall, an aluminium crown 70 % of the plan. */
function glass(c: NyCtx, k: Kit, l: Lot, u: () => number) {
  const H = l.height, w = l.frontage, d = l.depth;
  const g = tint(GLASS, u(), u());
  mass(k, w, d, 8, 0, 0, 0, { colour: '#2a3035', rough: 0.3, metal: 0.4, windows: 3 }, { colour: TAR });
  mass(k, w - 1, d - 1, H - 14, 0, 0, 8, { colour: g, rough: 0.15, metal: 0.6, windows: 4 }, { colour: TAR });
  mass(k, w * 0.7, d * 0.7, 6, 0, 0, H - 6, { colour: ALU, rough: 0.4, metal: 0.7 }, { colour: '#3a3e42', metal: 0.6 });
  if (H > 150) c.glows.push({ x: F.px(0, 0), y: F.y + H + 1, z: F.pz(0, 0), colour: '#ff3326', size: 3, intensity: 1, blink: 0.5, phase: u(), kind: 'aviation' });
}

function shop(k: Kit, l: Lot, u: () => number) {
  // Iron Avenue: two to four storeys of brick over lit shopfronts and roll-down shutters
  const w = l.frontage, d = l.depth, H = l.height;
  const wallC = tint(BRICK, u(), u());
  mass(k, w, d, 4.2, 0, 0, 0, { colour: '#2e2a27', rough: 0.8, windows: 3 }, { colour: TAR });
  mass(k, w, d, H - 4.2, 0, 0, 4.2, { colour: wallC, rough: 0.85, windows: 2 }, { colour: TAR, rough: 0.95 });
  blk(k, w + 0.6, 0.6, d + 0.6, 0, H - 0.8, 0, { colour: tint(CORNICE, u(), 0.5), rough: 0.8 }, true);
  if (l.facesRace) {
    if (u() < 0.6) shopfront(k, w, d, 0.5, 3.3, 0.3);
    else lq(k, [[-w / 2 + 0.8, 0.4, d / 2 + 0.05], [w / 2 - 0.8, 0.4, d / 2 + 0.05], [w / 2 - 0.8, 3.4, d / 2 + 0.05], [-w / 2 + 0.8, 3.4, d / 2 + 0.05]], { colour: '#55585a', metal: 0.6, rough: 0.5 }); // roll-down shutters
    blk(k, w - 1, 0.25, 1.6, 0, 3.6, d / 2 + 0.8, { colour: AWNING[Math.floor(u() * AWNING.length)], rough: 0.9 }, true);
  }
}

// --------------------------------------------------------------------------------------------

/** Does this lot get L0 detail on this route (within the tile switch reach of its road)? */
/** Plan distance from the lot's centre to this route's centre line (a 10 m subsample). */
function routeDist(l: Lot, sub: Float32Array) {
  let b = Infinity;
  for (let i = 0; i < sub.length; i += 2) { const d = (sub[i] - l.x) ** 2 + (sub[i + 1] - l.z) ** 2; if (d < b) b = d; }
  return Math.sqrt(b);
}

/** L1 thinning for lots this route never sees up close: low ones far back are hidden behind the
 *  nearer blocks (skipped), and low roofs seen from far away at a grazing angle are dropped. */
export const L1_THIN = { skipBeyond: 1100, skipUnder: 26, roofBeyond: 600, roofUnder: 30 };

/** L1 lots go into two sectors, one each side of the river (the sink keys them by the position
 *  passed): at most 2 draws, and the whole set stays inside the L1 line (<= 45 k triangles). */
const group = (x: number) => (x < 0 ? -600 : 600);

/** What the last build spent (P2's audit reads it): the largest L0 lot facing a road and not,
 *  the largest L1 lot, and the lot counts at each level. */
export const TILE_STATS = { facing: 0, other: 0, l1: 0, l0Lots: 0, l1Lots: 0, lattice: 0 };

export const tiles: ArtModule = (c) => {
  Object.assign(TILE_STATS, { facing: 0, other: 0, l1: 0, l0Lots: 0, l1Lots: 0, lattice: 0 });
  const lat0 = c.lattice.triangles;
  const t = c.track;
  const sub = new Float32Array(Math.ceil(t.n / 5) * 2);
  for (let i = 0, k = 0; i < t.n; i += 5, k += 2) { sub[k] = t.x[i]; sub[k + 1] = t.z[i]; }
  // a lot shows at L0 when its tile's centre is within the near radius of the camera on the road;
  // a lot stands at most ~215 m from its tile's centre
  const reach = radii(c.preset).near + 220;
  for (const l of lots()) {
    if (l.open) continue;
    F.set(l);
    let s = l.seed ?? 1;
    const u = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    const rd = routeDist(l, sub);
    const l0 = (l.roadDist ?? Infinity) <= LOT_REACH.l0 && rd < reach;
    if (!l0 && rd > L1_THIN.skipBeyond && l.height < L1_THIN.skipUnder) continue;
    const roofless = !l0 && rd > L1_THIN.roofBeyond && l.height < L1_THIN.roofUnder;
    if (l0) {
      const k = c.tiles.nearAt(l.x, l.z);
      const t0 = k.triangles + c.lattice.triangles;
      switch (l.type) {
        case 'brownstone': brownstone(k, l, u); break;
        case 'limestone': limestone(k, l, u); break;
        case 'deco': deco(k, l, u); break;
        case 'glass': glass(c, k, l, u); break;
        case 'shop': shop(k, l, u); break;
        default: brick(c, k, l, u);
      }
      const spent = k.triangles + c.lattice.triangles - t0;
      if (l.facesRace) TILE_STATS.facing = Math.max(TILE_STATS.facing, spent); else TILE_STATS.other = Math.max(TILE_STATS.other, spent);
      TILE_STATS.l0Lots++;
      // the replay cameras mustn't look through buildings beside the road
      if ((l.roadDist ?? 0) < 120 && corridorGap(rectOf(l), 0, 48) < 40) {
        const r = Math.min(l.frontage, l.depth) / 2, long = Math.max(l.frontage, l.depth);
        const n = Math.max(1, Math.ceil((long - 2 * r) / r) + 1);
        for (let i = 0; i < n; i++) {
          const v = n === 1 ? 0 : -(long / 2 - r) + ((long - 2 * r) * i) / (n - 1);
          const lx = l.frontage >= l.depth ? v : 0, lz = l.frontage >= l.depth ? 0 : v;
          c.bands.push({ x: F.px(lx, lz), z: F.pz(lx, lz), r, y0: F.y, y1: F.y + l.height });
        }
      }
    }
    // L1: one frustum (towers taper), hidden where the lot's L0 tile shows
    const topScale = l.type === 'deco' ? 0.6 : l.type === 'limestone' && l.height > 60 ? 0.75 : 1;
    const colour = l.type === 'glass' ? GLASS[0] : l.type === 'limestone' ? LIMESTONE[0] : l.type === 'deco' ? DECO[0] : l.type === 'brownstone' ? BROWNSTONE[0] : l.type === 'castiron' ? CASTIRON[0] : tint(BRICK, u(), 0.5);
    const win = l.type === 'glass' ? 4 : l.type === 'brownstone' || l.type === 'tenement' || l.type === 'shop' ? 2 : 1;
    const hide = l0 ? { hide: [...c.tiles.tileCentre(l.x, l.z), 1] as [number, number, 1] } : {};
    const far = c.tiles.farAt(group(l.x), 0), f0 = far.triangles;
    mass(far, l.frontage, l.depth, l.height, 0, 0, 0,
      { colour, rough: l.type === 'glass' ? 0.2 : 0.85, metal: l.type === 'glass' ? 0.5 : 0, windows: win as 1 | 2 | 4, ...hide },
      roofless ? null : { colour: TAR, rough: 0.95, ...hide }, topScale);
    TILE_STATS.l1 = Math.max(TILE_STATS.l1, far.triangles - f0);
    TILE_STATS.l1Lots++;
  }
  TILE_STATS.lattice = c.lattice.triangles - lat0;
  return [];
};

