// D5 Avenida de las Luces (CITY.md 7, LANDMARKS 8): the grand avenue's two continuous frontages
// (x -130 to -790, 14.5 m from the road's centre and never nearer than 4.9 m to its corridor edge),
// six crowned corner buildings, the Plaza del Cine with its three static screens, night neon in
// shapes only (no lettering anywhere), the Aplique wall lamps, and the closing set at the west end
// as massing: the Plaza de los Jinetes, the Torre de la Plaza, the Torre de los Arcos and the
// Templo de Poniente.
//
// The frontage follows the sprint's own centre line, rebuilt here from the frozen control points
// the way Track builds it (Catmull-Rom, 2 m resample, three smoothing passes, the corner widening),
// so the façade line keeps its distance through the kink at the Plaza del Cine. The test measures
// the real Track.

import * as THREE from 'three';
import type { DistrictDef, Kit, Lod, Paint } from './core';
import { MAT, GLOW } from './materials';
import { CELL_A, CELL_C } from './atlas';
import { AVENIDA, LM } from '../places';
import { PASEO } from '../routes';
import { madridHeight } from '../land';
import type { BandLike } from '../../../game/tvCams';

// ---------------------------------------------------------------------------------------------
// the road's centre line through the avenue

/** One sample of the centre line: position, unit tangent, unit right (as Track: (-tz, tx)), half width. */
export interface LineSample { x: number; z: number; tx: number; tz: number; rx: number; rz: number; halfW: number }

const ROAD_HALF = 7, SHOULDER = 2.6;
/** the façade line keeps this far beyond the corridor edge (LANDMARKS 8.1: 14.5 - 9.6) */
export const FACADE_MARGIN = 4.9;
/** module depth of a plot behind the façade line (LANDMARKS 8.1: the front 20 m) */
const DEPTH = 20;
/** nothing stands proud of the façade line by more than this (cornices, balconies, signs, the Apliques) */
export const PROUD = 0.65;
/** the frontage's height limits above the ground (CITY.md 7: 30-55 m) */
export const FRONT_H = AVENIDA.h;

const catmull = (p0: number, p1: number, p2: number, p3: number, t: number) => {
  const t2 = t * t, t3 = t2 * t;
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
};

let LINE: LineSample[] | null = null;

/** The sprint's centre line from the Diosa to past the Plaza de los Jinetes, every 2 m. */
export function avenueLine(): LineSample[] {
  if (LINE) return LINE;
  // control points from (-14.1, 33.9) (just past the Diosa) to (-902.7, -47.3)
  const i0 = PASEO.findIndex((p) => p[0] === -14.1), i1 = PASEO.findIndex((p) => p[0] === -902.7);
  const pts = PASEO.slice(i0 - 1, i1 + 2).map((p) => [p[0], p[1]] as [number, number]);
  const dense: [number, number][] = [];
  for (let i = 1; i + 2 < pts.length; i++) {
    const [p0, p1, p2, p3] = [pts[i - 1], pts[i], pts[i + 1], pts[i + 2]];
    const steps = Math.max(4, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 0.5));
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      dense.push([catmull(p0[0], p1[0], p2[0], p3[0], t), catmull(p0[1], p1[1], p2[1], p3[1], t)]);
    }
  }
  // 2 m arc-length resample
  const xs: number[] = [], zs: number[] = [];
  let acc = 0, next = 0;
  for (let i = 1; i < dense.length; i++) {
    const l = Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]);
    while (next <= acc + l) {
      const f = l > 0 ? (next - acc) / l : 0;
      xs.push(dense[i - 1][0] + (dense[i][0] - dense[i - 1][0]) * f);
      zs.push(dense[i - 1][1] + (dense[i][1] - dense[i - 1][1]) * f);
      next += 2;
    }
    acc += l;
  }
  const n = xs.length;
  // Track.smoothXZ(3, 0.35)
  for (let it = 0; it < 3; it++) {
    const nx = xs.slice(), nz = zs.slice();
    for (let i = 1; i < n - 1; i++) {
      nx[i] = xs[i] + ((xs[i - 1] + xs[i + 1]) / 2 - xs[i]) * 0.35;
      nz[i] = zs[i] + ((zs[i - 1] + zs[i + 1]) / 2 - zs[i]) * 0.35;
    }
    for (let i = 0; i < n; i++) { xs[i] = nx[i]; zs[i] = nz[i]; }
  }
  const out: LineSample[] = [];
  const head: number[] = [];
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
    const dx = xs[b] - xs[a], dz = zs[b] - zs[a], l = Math.hypot(dx, dz) || 1;
    out.push({ x: xs[i], z: zs[i], tx: dx / l, tz: dz / l, rx: -dz / l, rz: dx / l, halfW: ROAD_HALF });
    head.push(Math.atan2(dx, dz));
  }
  // Track.computeWidthAndBank: corners get wider (curvature from the heading change), smoothed 8 times
  let hw = out.map((_, i) => {
    const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
    const d = Math.atan2(Math.sin(head[b] - head[a]), Math.cos(head[b] - head[a]));
    return ROAD_HALF + Math.min(3, (Math.abs(d) / Math.max(1e-6, 2 * (b - a))) * 70);
  });
  for (let it = 0; it < 8; it++) hw = hw.map((_, i) => (hw[Math.max(0, i - 1)] + hw[i] + hw[Math.min(n - 1, i + 1)]) / 3);
  out.forEach((s, i) => { s.halfW = hw[i]; });
  LINE = out;
  return out;
}

// ---------------------------------------------------------------------------------------------
// the façade lines and their plots

/** A point of a façade line: arc metres u, position, the unit direction of travel along it, and the
 *  unit normal pointing away from the road (into the plots). */
export interface FacadePt { u: number; x: number; z: number; tx: number; tz: number; nx: number; nz: number }

export type Style = 'beaux' | 'deco' | 'baroque' | 'rational' | 'cinema' | 'hotel';

/** One plot of the frontage. */
export interface Plot {
  side: 1 | -1;            // +1 south (the road's right going west), -1 north
  u0: number; u1: number;  // arc metres along its façade line (u grows westward)
  front: FacadePt[];       // the façade line from u0 to u1, every 6 m or less
  ground: number;          // ground level at the front (mean)
  base: number;            // lowest ground under the front, less 0.6 (where the walls start)
  style: Style;
  cornice: number;         // cornice height above ground
  recess: number;          // the walls stand this far behind the façade line (cinemas and hotels)
  corner: 'none' | 'east' | 'west'; // which end carries a corner crown
  crown: 'dome' | 'turret' | 'none';
  round: number;           // radius of a rounded west corner (the Plaza del Cine's east corner), else 0
  seed: number;
}

/** Cross streets: the façade gap is centred where the façade line crosses x (LANDMARKS 8.1). */
const CROSS = AVENIDA.corners.slice(0, 5); // -200, -330, -450, -560, -690; -790 is the end
const GAP = 14;
/** The Plaza del Cine's opening on the south façade line, by x (east, west). */
export const CINE_GAP: [number, number] = [LM.cine.x + 32, LM.cine.x - 32];
/** The rounded corner carrying the curved screen band: 24 m round a quarter circle. */
const ROUND_R = 24 / (Math.PI / 2);
/** The north frontage starts past the Edificio del Ave (D4's wedge reaches x -140). */
const START: Record<1 | -1, number> = { 1: AVENIDA.x1, [-1]: -146 };

function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const LINES: Partial<Record<1 | -1, FacadePt[]>> = {};

/** The façade line on one side, from the avenue's start to x -790, every 2 m. */
export function facadeLine(side: 1 | -1): FacadePt[] {
  const got = LINES[side];
  if (got) return got;
  const out: FacadePt[] = [];
  for (const s of avenueLine()) {
    const off = Math.max(AVENIDA.setback, s.halfW + SHOULDER + FACADE_MARGIN);
    const x = s.x + side * s.rx * off, z = s.z + side * s.rz * off;
    if (x > START[side] || x < AVENIDA.x0) continue;
    const prev = out[out.length - 1];
    const u = prev ? prev.u + Math.hypot(x - prev.x, z - prev.z) : 0;
    out.push({ u, x, z, tx: s.tx, tz: s.tz, nx: side * s.rx, nz: side * s.rz });
  }
  LINES[side] = out;
  return out;
}

/** The point of a polyline at arc u (interpolated, clamped). */
function pointAt(line: readonly FacadePt[], u: number): FacadePt {
  let i = 0;
  while (i + 2 < line.length && line[i + 1].u < u) i++;
  const a = line[i], b = line[i + 1] ?? a;
  const f = Math.max(0, Math.min(1, (u - a.u) / (b.u - a.u || 1)));
  const lerp = (p: number, q: number) => p + (q - p) * f;
  const nx = lerp(a.nx, b.nx), nz = lerp(a.nz, b.nz), nl = Math.hypot(nx, nz) || 1;
  const tx = lerp(a.tx, b.tx), tz = lerp(a.tz, b.tz), tl = Math.hypot(tx, tz) || 1;
  return { u, x: lerp(a.x, b.x), z: lerp(a.z, b.z), tx: tx / tl, tz: tz / tl, nx: nx / nl, nz: nz / nl };
}

/** The arc u where the line crosses x (the line runs west, x falling). */
function uAtX(line: readonly FacadePt[], x: number) {
  for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i], b = line[i + 1];
    if ((a.x - x) * (b.x - x) <= 0) return a.u + (b.u - a.u) * ((a.x - x) / (a.x - b.x || 1));
  }
  return x > line[0].x ? 0 : line[line.length - 1].u;
}

function frontOf(line: readonly FacadePt[], u0: number, u1: number, step: number): FacadePt[] {
  const k = Math.max(1, Math.ceil((u1 - u0) / step));
  const out: FacadePt[] = [];
  for (let i = 0; i <= k; i++) out.push(pointAt(line, u0 + ((u1 - u0) * i) / k));
  return out;
}

const STYLE_H: Record<Style, number> = { beaux: 34, deco: 46, baroque: 40, rational: 30, cinema: 30, hotel: 38 };

let PLOTS: Plot[] | null = null;

/** Every plot of both frontages (about 70), seeded so every build and test sees the same avenue. */
export function avenidaPlots(): Plot[] {
  if (PLOTS) return PLOTS;
  const out: Plot[] = [];
  const crownSide = [-1, 1, -1, 1, -1]; // whose corner is crowned at each cross street (south at -450 is the plaza)
  for (const side of [1, -1] as const) {
    const line = facadeLine(side);
    const rnd = mulberry(side > 0 ? 9137 : 5521);
    const end = line[line.length - 1].u;
    const gaps: [number, number][] = CROSS.map((x) => {
      if (side === 1 && x === LM.cine.x) return [uAtX(line, CINE_GAP[0]), uAtX(line, CINE_GAP[1])];
      const u = uAtX(line, x);
      return [u - GAP / 2, u + GAP / 2];
    });
    const blocks: [number, number][] = [];
    let u = 0;
    for (const [a, b] of gaps) { blocks.push([u, a]); u = b; }
    blocks.push([u, end]);
    blocks.forEach(([b0, b1], bi) => {
      const len = b1 - b0;
      const n = Math.max(1, Math.round(len / 18.5));
      // seeded widths 14-24 m, scaled to fill the block exactly
      const w = Array.from({ length: n }, () => 14 + rnd() * 10);
      const sum = w.reduce((p, q) => p + q, 0);
      let a = b0;
      for (let k = 0; k < n; k++) {
        const u1 = k === n - 1 ? b1 : a + (w[k] * len) / sum;
        const front = frontOf(line, a, u1, 6);
        const gs = front.map((p) => madridHeight(p.x, p.z));
        const ground = gs.reduce((p, q) => p + q, 0) / gs.length;
        // the crowned corner: the first plot after a cross street (its east end faces the drivers),
        // and the last plot on the north side (its west end faces the Plaza de los Jinetes)
        let corner: Plot['corner'] = 'none';
        if (k === 0 && bi > 0 && crownSide[bi - 1] === side) corner = 'east';
        if (side === -1 && bi === blocks.length - 1 && k === n - 1) corner = 'west';
        const round = side === 1 && bi === 2 && k === n - 1 ? ROUND_R : 0;
        const r = rnd();
        let style: Style = r < 0.24 ? 'beaux' : r < 0.42 ? 'deco' : r < 0.6 ? 'baroque' : r < 0.74 ? 'rational' : r < 0.87 ? 'hotel' : 'cinema';
        if (corner !== 'none' || round) style = 'baroque';
        const crown = corner === 'none' ? 'none' : (bi + (side > 0 ? 1 : 0)) % 2 ? 'turret' : 'dome';
        out.push({
          side, u0: a, u1, front, ground, base: Math.min(...gs) - 0.6, style,
          cornice: corner === 'none' ? STYLE_H[style] : 38,
          recess: style === 'cinema' || style === 'hotel' ? 2 : 0, corner, crown, round, seed: Math.floor(rnd() * 256),
        });
        a = u1;
      }
    });
  }
  // every ninth plot or so is a cinema palace
  let since = 0;
  for (const p of out) {
    if (p.style === 'cinema') { since = 0; continue; }
    if (++since >= 9 && p.corner === 'none' && !p.round) {
      p.style = 'cinema'; p.cornice = STYLE_H.cinema; p.recess = 2; since = 0;
    }
  }
  PLOTS = out;
  return out;
}

// ---------------------------------------------------------------------------------------------
// building helpers

type XZ = [number, number];
const paint = (cls: number, cell: number, extra: Partial<Paint> = {}): Paint => ({ cls, cell, ...extra });

/** A footprint behind a run of façade points: the front shifted back by `inF` (negative: proud of
 *  the line), the back `depth` behind the line. */
function footprint(front: readonly FacadePt[], inF: number, depth = DEPTH): XZ[] {
  const a: XZ[] = front.map((p) => [p.x + p.nx * inF, p.z + p.nz * inF]);
  const b: XZ[] = front.map((p) => [p.x + p.nx * depth, p.z + p.nz * depth]);
  return [...a, ...b.reverse()];
}

/** A matrix at (x, y, z) whose local +z points along (dx, dz): a card faces that way. */
function facing(x: number, y: number, z: number, dx: number, dz: number) {
  return new THREE.Matrix4().makeRotationY(Math.atan2(dx, dz)).setPosition(x, y, z);
}

/**
 * A card w x h, bottom centre at (x, y, z), facing (dx, dz). The Kit lays texture along a wall from
 * world coordinates, so the tile width is nudged (by well under 1 % for small cards) to start the
 * card at the start of a tile: a shape or a screen panel is never cut in two. `frac` starts it that
 * far into the tile instead (the facets of a curved band), `tileW` sets a tile other than the card.
 */
function card(kit: Kit, w: number, h: number, p: Paint, x: number, y: number, z: number, dx: number, dz: number, frac = 0, tileW = w) {
  const l = Math.hypot(dx, dz) || 1;
  const ex = dz / l, ez = -dx / l; // the Kit's u direction on a face looking along (dx, dz)
  const uL = x * ex + z * ez - w / 2;
  const m = Math.round(uL / tileW - frac);
  const tw = Math.abs(m + frac) >= 3 ? uL / (m + frac) : tileW;
  kit.quad(w, h, { ...p, tile: [tw, p.tile?.[1] ?? h] }, facing(x, y, z, dx, dz));
}

const NEON_TINTS = ['#ff3ea5', '#2de2e6', '#ffb347', '#fff1d8', '#ff4a3a', '#3dff8a', '#a46bff'];
const NEON_CELLS = [CELL_C.NEON_SUN, CELL_C.NEON_WING, CELL_C.NEON_WAVE, CELL_C.NEON_STAR, CELL_C.NEON_CHEVRON, CELL_C.NEON_REEL, CELL_C.NEON_CUP, CELL_C.NEON_FAN];
/** A neon shape (atlas C's neon cells: shapes only, never letters). */
function neonPaint(k: number): Paint {
  const tint = new THREE.Color(NEON_TINTS[k % NEON_TINTS.length]).lerp(new THREE.Color('#ffffff'), 0.45);
  return { mat: 'glow', cls: GLOW.NEON, cell: NEON_CELLS[(k * 3) % NEON_CELLS.length], tint, power: 3.2, seed: (k * 37) & 255 };
}
function neon(kit: Kit, w: number, h: number, k: number, x: number, y: number, z: number, dx: number, dz: number, tileW = w) {
  card(kit, w, h, neonPaint(k), x, y, z, dx, dz, 0, tileW);
}
/** A strip of chase bulbs, w long and h tall. */
function chase(kit: Kit, w: number, h: number, x: number, y: number, z: number, dx: number, dz: number, seed = 0) {
  kit.quad(w, h, { mat: 'glow', cls: GLOW.CHASE, cell: CELL_C.CHASE_BULBS, tile: [h * 4, h], tint: '#ffd9a0', power: 2.6, seed }, facing(x, y, z, dx, dz));
}

// ---------------------------------------------------------------------------------------------
// the frontage

interface StyleLook { body: Paint; ground: Paint; trim: Paint; roof: Paint }
const tintOf = (p: Plot, list: string[]) => list[p.seed % list.length];
function look(p: Plot): StyleLook {
  const stone = paint(MAT.STONE, CELL_A.LIMESTONE, { tint: '#e8dcc2' });
  switch (p.style) {
    case 'beaux': return {
      body: paint(MAT.STONE, p.seed % 2 ? CELL_A.STOREY_CREAM_MIRADOR : CELL_A.STOREY_GRAND_ORDER, { tint: tintOf(p, ['#f2ead8', '#e7d9bd', '#efe3c8']), seed: p.seed }),
      ground: paint(MAT.STONE, CELL_A.GROUND_RUSTICATED, { seed: p.seed }),
      trim: paint(MAT.STONE, CELL_A.CORNICE, { tint: '#efe6d2' }),
      roof: paint(MAT.ZINC, CELL_A.ROOF_ZINC_MANSARD, { tint: '#8b9196' }),
    };
    case 'deco': return {
      body: paint(MAT.BRICK, p.seed % 2 ? CELL_A.STOREY_BRICK_MUDEJAR : CELL_A.STOREY_BRICK_50S, { tint: tintOf(p, ['#ffffff', '#f0d8c8', '#e8c9b4']), seed: p.seed }),
      ground: paint(MAT.STONE, CELL_A.GROUND_BRONZE_DOORS, { seed: p.seed }),
      trim: stone,
      roof: paint(MAT.STONE, CELL_A.TOWER_SAND_VERTICAL, { tint: '#ead9b8' }),
    };
    case 'baroque': return {
      body: paint(MAT.STUCCO, p.seed % 3 ? CELL_A.STOREY_OCHRE_BALCONY : CELL_A.STOREY_ROSE_SHUTTERS, { tint: tintOf(p, ['#ffffff', '#f6e2c0', '#f3d3c4']), seed: p.seed }),
      ground: paint(MAT.STONE, CELL_A.GROUND_ARCADE, { seed: p.seed }),
      trim: paint(MAT.STONE, CELL_A.BALUSTRADE_STATUES, { tint: '#efe3c8' }),
      roof: paint(MAT.SLATE, CELL_A.ROOF_TILES, { tint: '#c98a6a' }),
    };
    case 'rational': return {
      body: paint(MAT.STUCCO, CELL_A.STOREY_RIBBON_60S, { tint: tintOf(p, ['#f4f1ea', '#e9e2d4', '#efe8da']), seed: p.seed }),
      ground: paint(MAT.STONE, CELL_A.GROUND_CAFE, { seed: p.seed }),
      trim: paint(MAT.STONE, CELL_A.CONCRETE_BOARD, { tint: '#e6e0d6' }),
      roof: paint(MAT.STONE, CELL_A.ROOF_GRAVEL),
    };
    case 'cinema': return {
      body: paint(MAT.STONE, CELL_A.LIMESTONE, { tint: tintOf(p, ['#efe8da', '#e7d9bd', '#f2e4cf']), seed: p.seed, tile: [6, 6] }),
      ground: paint(MAT.STONE, CELL_A.GROUND_MARQUEE, { seed: p.seed }),
      trim: paint(MAT.STONE, CELL_A.CORNICE, { tint: '#efe6d2' }),
      roof: paint(MAT.STONE, CELL_A.ROOF_GRAVEL),
    };
    case 'hotel': return {
      body: paint(MAT.BRICK, CELL_A.STOREY_BRICK_50S, { tint: tintOf(p, ['#ffffff', '#f2d6c2']), seed: p.seed }),
      ground: paint(MAT.STONE, p.seed % 2 ? CELL_A.GROUND_DOORS : CELL_A.GROUND_SHOP_AWNING, { seed: p.seed }),
      trim: stone,
      roof: paint(MAT.STONE, CELL_A.ROOF_GRAVEL),
    };
  }
}

const GF = 5.2; // ground floor height (shop fronts and arcades)

/** The plot's façade run, less a rounded corner at its west end. */
function runOf(p: Plot, step = 0): FacadePt[] {
  let f = p.front;
  if (p.round) {
    const u1 = p.u1 - p.round;
    if (u1 - p.u0 < 3) return [];
    f = [...f.filter((q) => q.u < u1 - 0.5), pointAt(f, u1)];
  }
  if (step > 1 && f.length > 3) f = f.filter((_, i) => i % step === 0 || i === f.length - 1);
  return f;
}

/** The rounded corner's centre (a quarter circle tangent to the façade line and the gap). */
function roundCentre(p: Plot) {
  const q = p.front[p.front.length - 1];
  let x = q.x + q.nx * p.round - q.tx * p.round, z = q.z + q.nz * p.round - q.tz * p.round;
  // the façade line bends: push the drum back until its cornice (0.4 proud) stays behind the line
  let near = Infinity;
  for (const f of facadeLine(p.side)) near = Math.min(near, Math.hypot(f.x - x, f.z - z));
  const push = Math.max(0, p.round + 0.45 - near);
  x += q.nx * push; z += q.nz * push;
  return { x, z, q };
}

/** The corner crown: a slate dome with gilded ribs, a lantern and a gilded figure, or a turret. */
function crown(kit: Kit, p: Plot, lod: Lod) {
  const end = p.corner === 'east' ? p.front[0] : p.front[p.front.length - 1];
  const along = p.corner === 'east' ? 1 : -1; // into the plot from its crowned end
  const R = 6.2;
  const cx = end.x + end.nx * (R + 0.8 + p.recess) + end.tx * along * (R + 0.8);
  const cz = end.z + end.nz * (R + 0.8 + p.recess) + end.tz * along * (R + 0.8);
  const y = p.ground + p.cornice;
  if (lod === 2) {
    kit.cylinder(R * 0.95, R, 4.8, 8, paint(MAT.STONE, CELL_A.LIMESTONE, { tint: '#e9dcc0' }), [cx, y, cz]);
    kit.cylinder(0.4, R, 9.5, 8, paint(MAT.SLATE, CELL_A.ROOF_SLATE_GILT, { tint: '#56606a' }), [cx, y + 4.8, cz]);
    return;
  }
  kit.cylinder(R, R, 4.2, 24, paint(MAT.STONE, CELL_A.STOREY_GRAND_ORDER, { tint: '#efe3c8', tile: [3, 4.2] }), [cx, y, cz]);
  kit.cylinder(R + 0.35, R + 0.35, 0.6, 24, paint(MAT.STONE, CELL_A.CORNICE, { tint: '#efe6d2' }), [cx, y + 4.2, cz]);
  const gilt = paint(MAT.GILT, CELL_A.FLAT, { tint: '#c9a24a' });
  if (p.crown === 'dome') {
    const prof: [number, number][] = [];
    for (let k = 0; k <= 6; k++) { const a = (k / 6) * Math.PI / 2; prof.push([R * Math.cos(a), 5.4 * Math.sin(a)]); }
    kit.lathe(prof, 24, paint(MAT.SLATE, CELL_A.ROOF_SLATE_GILT, { tint: '#56606a' }), [cx, y + 4.8, cz]);
    for (let r = 0; r < 8; r++) { // eight gilded ribs
      const a = (r / 8) * Math.PI * 2;
      const pts = [0, 0.3, 0.6, 0.85, 1].map((f) => {
        const t = f * Math.PI / 2;
        return new THREE.Vector3(cx + Math.cos(a) * (R + 0.08) * Math.cos(t), y + 4.8 + 5.45 * Math.sin(t), cz + Math.sin(a) * (R + 0.08) * Math.cos(t));
      });
      kit.tube(pts, 0.13, 5, 3, gilt);
    }
    kit.cylinder(1.2, 1.2, 2.2, 8, paint(MAT.STONE, CELL_A.LIMESTONE, { tint: '#efe3c8' }), [cx, y + 10, cz]);
    kit.cylinder(0.2, 1.4, 1, 8, gilt, [cx, y + 12.2, cz]);
    figure(kit, cx, y + 13.2, cz, -end.nx, -end.nz, p.seed);
  } else {
    kit.cylinder(R - 0.3, R - 0.3, 3.4, 24, paint(MAT.STONE, CELL_A.STOREY_CREAM_MIRADOR, { tint: '#efe3c8', tile: [3, 3.4] }), [cx, y + 4.8, cz]);
    kit.cylinder(0.25, R + 0.2, 6.2, 24, paint(MAT.SLATE, CELL_A.ROOF_SLATE_GILT, { tint: '#56606a' }), [cx, y + 8.2, cz]);
    kit.cylinder(0.08, 0.3, 1.8, 6, gilt, [cx, y + 14.4, cz]);
  }
}

/** A gilded figure about 2.6 m tall facing (dx, dz): a winged trumpeter or a torch-bearer, in our own plain poses. */
function figure(kit: Kit, x: number, y: number, z: number, dx: number, dz: number, seed: number) {
  const g = paint(MAT.GILT, CELL_A.FLAT, { tint: '#d4ad55' });
  const m = facing(x, y, z, dx, dz);
  const put = (ox: number, oy: number, oz: number) => new THREE.Matrix4().makeTranslation(ox, oy, oz).premultiply(m);
  kit.cylinder(0.32, 0.45, 1.6, 6, g, put(0, 0, 0));
  kit.cylinder(0.2, 0.2, 0.4, 6, g, put(0, 1.6, 0));
  if (seed % 2) {
    kit.box(0.1, 1.2, 0.8, g, put(-0.45, 0.9, -0.3));
    kit.box(0.1, 1.2, 0.8, g, put(0.45, 0.9, -0.3));
  } else {
    kit.box(0.14, 0.9, 0.14, g, put(0.38, 1.3, 0));
    kit.cylinder(0, 0.16, 0.35, 6, g, put(0.38, 2.2, 0));
  }
}

/** A plot at full recipe: ground floor, storeys, cornice, balconies and the style's roof. */
function plot0(kit: Kit, p: Plot) {
  const L = look(p);
  const g = p.ground, rec = p.recess, top = g + p.cornice;
  const f = runOf(p);
  if (p.round) roundCorner(kit, p, 0, L);
  if (!f.length) return;
  kit.prism(footprint(f, rec), p.base, g + GF - p.base, { ...L.ground, tile: [4.2, GF] });
  kit.prism(footprint(f, rec), g + GF, p.cornice - GF - 0.9, L.body);
  kit.prism(footprint(f, rec - 0.4), top - 0.9, 0.9, L.trim);
  // balconies: beaux-arts on the 2nd and 6th storeys, baroque and hotels on the 3rd and 5th
  const balc = p.style === 'beaux' ? [GF + 3.6, GF + 3.6 * 5] : p.style === 'baroque' || p.style === 'hotel' ? [GF + 3.6 * 2, GF + 3.6 * 4] : [];
  for (const yb of balc) {
    kit.prism(footprint(f, rec - 0.45, rec + 0.4), g + yb, 0.25, paint(MAT.STONE, CELL_A.LIMESTONE, { tint: '#efe6d2' }));
    kit.prism(footprint(f, rec - 0.45, rec - 0.35), g + yb + 0.25, 1.0, paint(MAT.IRON, CELL_A.RAILING, { tint: '#4a4a4a', tile: [2, 1] }));
  }
  switch (p.style) {
    case 'beaux': {
      // the zinc mansard: a sloped front up to a flat top 2.8 m back, with oval dormers
      const lo = f.map((q) => new THREE.Vector3(q.x + q.nx * (rec + 0.2), top, q.z + q.nz * (rec + 0.2)));
      const hi = f.map((q) => new THREE.Vector3(q.x + q.nx * (rec + 2.8), top + 5, q.z + q.nz * (rec + 2.8)));
      kit.grid([lo, hi], L.roof);
      kit.prism(footprint(f, rec + 2.8, DEPTH - 0.5), top, 5, paint(MAT.ZINC, CELL_A.ZINC_SEAM, { tint: '#7d8287' }));
      const n = Math.max(2, Math.floor((p.u1 - p.u0) / 7));
      for (let k = 0; k < n; k++) {
        const q = pointAt(f, p.u0 + ((k + 0.5) / n) * (p.u1 - p.u0));
        const d = rec + 1.8;
        kit.box(1.6, 1.8, 1.6, paint(MAT.ZINC, CELL_A.ZINC_SEAM, { tint: '#9aa0a6' }), facing(q.x + q.nx * d, top + 1.6, q.z + q.nz * d, -q.nx, -q.nz));
        kit.cylinder(0.5, 0.5, 0.2, 8, paint(MAT.STONE, CELL_A.FLAT, { tint: '#efe6d2' }),
          facing(q.x + q.nx * (d - 0.85), top + 2.5, q.z + q.nz * (d - 0.85), -q.nx, -q.nz).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)));
      }
      break;
    }
    case 'deco': {
      // three setbacks to a stepped crown, 8 m in all
      let y = top;
      for (const [inset, h] of [[2.5, 3], [5, 2.8], [8, 2.2]] as const) {
        kit.prism(footprint(f, rec + inset, DEPTH - inset * 0.6), y, h, L.roof);
        y += h;
      }
      break;
    }
    case 'baroque':
      if (p.corner === 'none') {
        kit.prism(footprint(f, rec + 0.1), top, 1.2, L.trim);
        kit.prism(footprint(f, rec + 1.6, DEPTH - 1), top, 3, L.roof);
      } else kit.prism(footprint(f, rec + 0.1), top, 1.2, L.trim);
      break;
    default:
      kit.prism(footprint(f, rec + 0.1), top, p.style === 'cinema' ? 1.6 : 1.2, L.trim);
  }
  if (p.crown !== 'none') crown(kit, p, 0);
}

/** The Plaza del Cine's east corner: a quarter-round drum (the curved screen band wraps it). */
function roundCorner(kit: Kit, p: Plot, lod: Lod, L: StyleLook) {
  const { x, z } = roundCentre(p);
  const R = p.round, seg = lod === 2 ? 10 : 32;
  if (lod === 2) { kit.cylinder(R, R, p.ground + p.cornice + 1 - p.base, seg, L.body, [x, p.base, z]); return; }
  kit.cylinder(R, R, p.ground + GF - p.base, seg, { ...L.ground, tile: [4.2, GF] }, [x, p.base, z]);
  kit.cylinder(R, R, p.cornice - GF - 0.9, seg, L.body, [x, p.ground + GF, z]);
  kit.cylinder(R + 0.4, R + 0.4, 0.9, seg, L.trim, [x, p.ground + p.cornice - 0.9, z]);
  kit.cylinder(R - 1.5, R, 3, seg, L.roof, [x, p.ground + p.cornice, z]);
}

/** The widest straight piece (up to wMax) laid along the tangent at u that keeps within 0.08 m of
 *  the curving façade line, so its ends never stand prouder than the piece itself. */
function fitW(f: readonly FacadePt[], u: number, wMax: number) {
  const m = pointAt(f, u);
  for (let w = wMax; w > 2; w -= 1) {
    let ok = true;
    for (const s of [-1, 1]) {
      const e = pointAt(f, u + (s * w) / 2);
      if (Math.abs((e.x - m.x) * m.nx + (e.z - m.z) * m.nz) > 0.08) ok = false;
    }
    if (ok) return w;
  }
  return 2;
}

/** Neon, marquees and blade signs for one plot. */
function plotNeon(kit: Kit, p: Plot, k: number) {
  const f = runOf(p), rec = p.recess, g = p.ground;
  if (!f.length) return;
  const iron = paint(MAT.IRON, CELL_A.FLAT, { tint: '#2a2c2e' });
  const u0 = f[0].u, len = f[f.length - 1].u - u0;
  const mid = pointAt(f, u0 + len / 2);
  if (p.style === 'cinema' || p.style === 'hotel') {
    // the marquee: a canopy from the recessed wall out to 0.3 m proud of the façade line, its edge a chase of bulbs
    const w = fitW(f, u0 + len / 2, Math.min(len - 4, 16)), dep = rec + 0.3;
    kit.box(w, 0.9, dep, iron, facing(mid.x + mid.nx * (rec - dep / 2), g + 4.4, mid.z + mid.nz * (rec - dep / 2), -mid.nx, -mid.nz));
    const fx = mid.x - mid.nx * 0.31, fz = mid.z - mid.nz * 0.31;
    chase(kit, w, 0.45, fx, g + 4.42, fz, -mid.nx, -mid.nz, k * 11);
    neon(kit, Math.min(w - 2, 7.2), 0.45, k, fx, g + 4.87, fz, -mid.nx, -mid.nz, 0.9);
    // blade signs: boards from the recessed wall out to 0.35 m proud, a stack of shapes on each face
    const ends = p.style === 'cinema' ? [0.15, 0.85] : [0.2];
    ends.forEach((e, j) => {
      const q = pointAt(f, u0 + len * e);
      const bw = rec + 0.35;
      const cx = q.x + q.nx * (rec - bw / 2), cz = q.z + q.nz * (rec - bw / 2);
      const y0 = g + 7.4, bh = 14;
      kit.box(0.3, bh, bw, iron, facing(cx, y0, cz, -q.nx, -q.nz));
      for (const s of [1, -1]) {
        const ox = cx + q.tx * s * 0.17, oz = cz + q.tz * s * 0.17;
        for (let i = 0; i < 6; i++) neon(kit, bw - 0.3, 1.6, k + i + j * 2, ox, y0 + 0.9 + i * 2.15, oz, q.tx * s, q.tz * s);
        chase(kit, bw - 0.1, 0.3, ox, y0 + 0.2, oz, q.tx * s, q.tz * s, k + j);
        chase(kit, bw - 0.1, 0.3, ox, y0 + bh - 0.5, oz, q.tx * s, q.tz * s, k + j + 3);
      }
    });
  }
  // a rooftop frame of shapes on the hotels and the flat roofs
  if ((p.style === 'hotel' || p.style === 'rational') && len > 15) {
    const top = g + p.cornice + 1.2, d = rec + 3;
    const fw = fitW(f, u0 + len / 2, Math.min(len - 4, 14)), fh = p.style === 'hotel' ? 5.6 : 4.4;
    const bx = mid.x + mid.nx * d, bz = mid.z + mid.nz * d;
    for (const s of [-1, 1]) kit.box(0.25, fh, 0.25, iron, facing(bx + mid.tx * s * fw / 2, top, bz + mid.tz * s * fw / 2, -mid.nx, -mid.nz));
    kit.box(fw, 0.3, 0.3, iron, facing(bx, top + fh - 0.3, bz, -mid.nx, -mid.nz));
    const n = Math.max(2, Math.floor(fw / (fh * 1.3))), cw = fw / n;
    for (let i = 0; i < n; i++) {
      const o = -fw / 2 + cw * (i + 0.5);
      neon(kit, cw - 0.3, Math.min(fh - 0.8, (cw - 0.3) / 2), k + i, bx + mid.tx * o - mid.nx * 0.2, top + 0.4, bz + mid.tz * o - mid.nz * 0.2, -mid.nx, -mid.nz);
    }
  }
  // signs over the shop fronts
  if (p.style !== 'cinema' && p.style !== 'hotel') {
    const n = len > 20 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const q = pointAt(f, u0 + len * (n === 1 ? 0.5 : 0.28 + 0.44 * i));
      neon(kit, 2.4, 1.2, k + i * 5, q.x - q.nx * 0.06, g + 3.4, q.z - q.nz * 0.06, -q.nx, -q.nz);
    }
  }
}

/** The Aplique wall brackets: 7 m up, every 25 m each side, staggered; 0.6 m out from the wall. */
function apliques(kit: Kit, plots: readonly Plot[]) {
  const iron = paint(MAT.IRON, CELL_A.FLAT, { tint: '#1c1c1c' });
  for (const p of plots) {
    const f = runOf(p);
    if (!f.length) continue;
    const phase = p.side > 0 ? 0 : 12.5, end = f[f.length - 1].u;
    for (let u = Math.ceil((p.u0 - phase) / 25) * 25 + phase; u < end - 1; u += 25) {
      if (u < p.u0 + 1) continue;
      const q = pointAt(f, u);
      const wx = q.x + q.nx * p.recess, wz = q.z + q.nz * p.recess;
      const out = Math.min(0.6, PROUD - 0.05 + p.recess);
      kit.box(0.1, 0.1, out, iron, facing(wx - q.nx * out / 2, p.ground + 7.2, wz - q.nz * out / 2, -q.nx, -q.nz));
      kit.box(0.34, 0.5, 0.34, { mat: 'glow', cls: GLOW.NIGHT, cell: CELL_C.LANTERN, tint: '#ffc890', power: 3.5 },
        facing(wx - q.nx * (out - 0.13), p.ground + 6.75, wz - q.nz * (out - 0.13), -q.nx, -q.nz));
    }
  }
}

/** Everything a plot builds at LOD2: one shell, the crown as a cone. */
function plot2(kit: Kit, p: Plot) {
  const L = look(p);
  if (p.round) roundCorner(kit, p, 2, L);
  const f = runOf(p, 2);
  if (!f.length) return;
  const h = p.style === 'beaux' ? p.cornice + 3 : p.style === 'deco' ? p.cornice + 4 : p.cornice + 1;
  kit.prism(footprint(f, p.recess), p.base, p.ground + h - p.base, L.body);
  if (p.crown !== 'none') crown(kit, p, 2);
}

// ---------------------------------------------------------------------------------------------
// the Plaza del Cine

function cine(kit: Kit, lod: Lod, plots: readonly Plot[]) {
  const c = LM.cine;
  const line = facadeLine(1);
  const ua = uAtX(line, CINE_GAP[0]), ub = uAtX(line, CINE_GAP[1]);
  const A = pointAt(line, ua), B = pointAt(line, ub);
  const back = c.z - c.d / 2; // the plaza's south edge
  const kA = (back - A.z) / A.nz, kB = (back - B.z) / B.nz;
  const QA: XZ = [A.x + A.nx * kA, back], PB: XZ = [B.x + B.nx * kB, back];
  const gy = madridHeight(c.x, c.z);
  // the wings close the plaza's sides from the frontage's 20 m depth to the palace
  const westWing: XZ[] = [[B.x + B.nx * DEPTH, B.z + B.nz * DEPTH], PB, [PB[0] + B.tx * 22, back + B.tz * 22], [B.x + B.nx * DEPTH + B.tx * 22, B.z + B.nz * DEPTH + B.tz * 22]];
  const eastWing: XZ[] = [[A.x + A.nx * DEPTH, A.z + A.nz * DEPTH], QA, [QA[0] - A.tx * 22, back - A.tz * 22], [A.x + A.nx * DEPTH - A.tx * 22, A.z + A.nz * DEPTH - A.tz * 22]];
  const px0 = PB[0] - 14, px1 = QA[0] + 14;
  const palace: XZ[] = [[px1, back], [px0, back], [px0, back - 24], [px1, back - 24]];
  const stone = paint(MAT.STONE, CELL_A.LIMESTONE, { tint: '#efe6d2' });
  if (lod === 2) {
    kit.prism(palace, gy - 0.6, 34, stone);
    kit.prism(eastWing, gy - 0.6, 31, stone);
    kit.prism(westWing, gy - 0.6, 31, stone);
  } else {
    kit.prism(palace, gy - 0.6, GF + 0.6, paint(MAT.STONE, CELL_A.GROUND_MARQUEE, { tile: [4.2, GF + 0.6] }));
    kit.prism(palace, gy + GF, 32 - GF, paint(MAT.STONE, CELL_A.STOREY_GRAND_ORDER, { tint: '#efe6d2', seed: 41 }));
    kit.prism(palace, gy + 32, 1.2, paint(MAT.STONE, CELL_A.BALUSTRADE_STATUES, { tint: '#efe3c8' }));
    for (const w of [eastWing, westWing]) {
      kit.prism(w, gy - 0.6, GF + 0.6, paint(MAT.STONE, CELL_A.GROUND_CAFE, { tile: [4.2, GF + 0.6] }));
      kit.prism(w, gy + GF, 30 - GF, paint(MAT.STUCCO, CELL_A.STOREY_OCHRE_BALCONY, { tint: '#f6e2c0', seed: 77 }));
      kit.prism(w, gy + 30, 1, paint(MAT.STONE, CELL_A.CORNICE, { tint: '#efe6d2' }));
    }
    // paving, a kiosk and two benches
    const pave: XZ[] = [...frontOf(line, ua, ub, 6).map((q) => [q.x + q.nx * 0.3, q.z + q.nz * 0.3] as XZ), PB, QA];
    kit.prism(pave, gy - 0.3, 0.42, paint(MAT.PAVING, CELL_A.PAVING_RADIAL, { tile: [12, 12] }));
    kit.box(3, 2.6, 3, paint(MAT.IRON, CELL_A.FLAT, { tint: '#2f5a4a' }), [c.x + 10, gy, c.z + 4, 0.2]);
    kit.box(3.8, 0.3, 3.8, paint(MAT.IRON, CELL_A.FLAT, { tint: '#22c3b4' }), [c.x + 10, gy + 2.6, c.z + 4, 0.2]);
    for (const s of [-1, 1]) kit.box(4, 0.5, 0.8, paint(MAT.TIMBER, CELL_A.TIMBER_DECK), [c.x + s * 9, gy, c.z - 6, 0]);
  }
  // the three screens: static GP panels (colour fields and the wing), no words
  const iron = paint(MAT.IRON, CELL_A.FLAT, { tint: '#24272a' });
  const scr = (cell: number, seed: number): Paint => ({ mat: 'glow', cls: GLOW.LED_DAY, cell, power: 1.5, seed });
  // 1. the 16 x 9 landscape on the palace, facing up the plaza to the avenue
  const sx = (PB[0] + QA[0]) / 2;
  kit.box(17, 10, 0.5, iron, [sx, gy + 11.5, back + 0.25, 0]);
  card(kit, 16, 9, scr(CELL_C.SCREEN_WING, 1), sx, gy + 12, back + 0.55, 0, 1);
  // 2. the 12 x 20 portrait on the west side's wall, toward the drivers coming down the avenue
  const wk = Math.min(kB / 2, DEPTH);
  const wx = B.x + B.nx * wk - B.tx * 0.3, wz = B.z + B.nz * wk - B.tz * 0.3;
  kit.box(13, 21, 0.4, iron, facing(wx + B.tx * 0.1, gy + 8.5, wz + B.tz * 0.1, -B.tx, -B.tz));
  card(kit, 12, 20, scr(CELL_C.SCREEN_CHEVRONS, 2), wx - B.tx * 0.12, gy + 9, wz - B.tz * 0.12, -B.tx, -B.tz);
  // 3. the curved 24 x 6 band round the east corner's drum
  const rp = plots.find((p) => p.round);
  if (rp) {
    const { x: cx, z: cz, q } = roundCentre(rp);
    const n = lod === 2 ? 4 : 8, R = rp.round + 0.12;
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * Math.PI / 2;
      // from facing the plaza (along the line, +t) round to facing the road (-n)
      const dx = Math.cos(a) * q.tx - Math.sin(a) * q.nx, dz = Math.cos(a) * q.tz - Math.sin(a) * q.nz;
      const chord = 2 * R * Math.sin(Math.PI / 4 / n);
      card(kit, chord + 0.02, 6, scr(CELL_C.SCREEN_WAVES, 3), cx + dx * R * Math.cos(Math.PI / 4 / n), rp.ground + 16, cz + dz * R * Math.cos(Math.PI / 4 / n), dx, dz, (n - 1 - i) / n, 24);
    }
    if (lod === 0) {
      kit.lathe([[R - 0.02, -0.4], [R + 0.25, -0.4], [R + 0.25, 0], [R - 0.02, 0]], 12, iron,
        new THREE.Matrix4().makeRotationY(Math.atan2(q.tx, q.tz)).setPosition(cx, rp.ground + 16, cz), Math.PI / 2);
      kit.lathe([[R - 0.02, 0], [R + 0.25, 0], [R + 0.25, 0.4], [R - 0.02, 0.4]], 12, iron,
        new THREE.Matrix4().makeRotationY(Math.atan2(q.tx, q.tz)).setPosition(cx, rp.ground + 22, cz), Math.PI / 2);
    }
  }
  if (lod === 0) {
    chase(kit, 17, 0.35, sx, gy + 21.5, back + 0.56, 0, 1, 5);
    chase(kit, 17, 0.35, sx, gy + 11.15, back + 0.56, 0, 1, 6);
    for (let i = 0; i < 4; i++) neon(kit, 4, 2, 40 + i, sx - 27 + i * 18, gy + 25, back + 0.3, 0, 1);
  }
}

// ---------------------------------------------------------------------------------------------
// the west end (massing in Tier 1)

function jinetes(kit: Kit, lod: Lod) {
  const j = LM.jinetes;
  const gy = madridHeight(j.x, j.z);
  const stone = paint(MAT.STONE, CELL_A.GRANITE_ASHLAR, { tint: '#d8c7a6' });
  const bronze = paint(MAT.BRONZE, CELL_A.PATINA, { tint: '#7a5634' });
  // the stepped pylon: three tapering blocks on a terraced base, 22 m
  kit.box(14, 2, 8, stone, [j.x, gy - 0.5, j.z]);
  kit.box(10, 8, 6, stone, [j.x, gy + 1.5, j.z]);
  kit.box(8, 7, 5, paint(MAT.STONE, CELL_A.VOUSSOIRS, { tint: '#d8c7a6' }), [j.x, gy + 9.5, j.z]);
  kit.box(6, 5.5, 4, stone, [j.x, gy + 16.5, j.z]);
  if (lod === 2) return;
  // the riders on a low plinth in front, heading west: a tall knight on a lean horse, a squire on a donkey
  const pz = j.z - 8;
  kit.box(9, 1.2, 3.2, stone, [j.x, gy - 0.3, pz]);
  const rider = (x: number, h: number, body: number, lance: boolean) => {
    const y = gy + 0.9;
    kit.box(body, h * 0.22, 0.8, bronze, [x, y + h * 0.3, pz]);
    for (const dx of [-body / 2 + 0.2, body / 2 - 0.2]) kit.box(0.25, h * 0.3, 0.6, bronze, [x + dx, y, pz]);
    kit.box(0.5, h * 0.3, 0.4, bronze, [x - body / 2, y + h * 0.45, pz]);
    kit.cylinder(0.25, 0.35, h * 0.42, 6, bronze, [x, y + h * 0.52, pz]);
    if (lance) kit.box(0.08, 4.2, 0.08, bronze, new THREE.Matrix4().makeRotationZ(0.35).setPosition(x - 0.4, y + h * 0.6, pz));
  };
  rider(j.x - 2, 4.4, 2.6, true);
  rider(j.x + 2.2, 3.2, 1.8, false);
  // the pool and the garden's hedges
  kit.box(41, 0.5, 13, paint(MAT.STONE, CELL_A.GRANITE_ASHLAR, { tint: '#b1a796' }), [j.x, gy - 0.4, j.z - 22]);
  kit.box(40, 0.25, 12, paint(MAT.WATER_STONE, CELL_A.DARK_GLASS, { tint: '#3d6f73' }), [j.x, gy - 0.1, j.z - 22]);
  const hedge = paint(MAT.STUCCO, CELL_A.FLAT_SPECKLE, { tint: '#4a6a38', ao: 0.3 });
  for (const s of [-1, 1]) {
    kit.box(1.2, 1.2, 70, hedge, [j.x + s * 46, gy - 0.2, j.z]);
    kit.box(30, 1.2, 1.2, hedge, [j.x + s * 30, gy - 0.2, j.z + 40]);
  }
}

function torrePlaza(kit: Kit, lod: Lod) {
  const t = LM.torrePlaza;
  const gy = madridHeight(t.x, t.z);
  const brick = paint(MAT.BRICK, CELL_A.STOREY_BRICK_50S, { tint: '#e8c9b4', seed: 91 });
  kit.box(40, 100.6, 26, brick, [t.x, gy - 0.6, t.z - 1]);
  kit.box(12, 110.6, 3, paint(MAT.STONE, CELL_A.TOWER_STONE_RIBS, { tint: '#e3d5bb' }), [t.x, gy - 0.6, t.z + 13.5]); // the spine, toward the avenue
  kit.box(32, 20, 22, brick, [t.x, gy + 100, t.z - 1]);
  kit.box(20, 14, 14, brick, [t.x, gy + 120, t.z - 1]);
  kit.box(21, 1.4, 15, paint(MAT.STONE, CELL_A.CORNICE), [t.x, gy + 134, t.z - 1]);
  if (lod === 2) return;
  kit.cylinder(0.25, 0.8, 4.2, 4, paint(MAT.IRON, CELL_A.FLAT, { tint: '#6c6f72' }), [t.x, gy + 135.4, t.z - 1]);
  kit.box(0.5, 0.5, 0.5, { mat: 'glow', cls: GLOW.NIGHT, cell: CELL_C.WHITE, tint: '#ff2a1a', power: 4 }, [t.x, gy + 139.5, t.z - 1]);
}

function arcos(kit: Kit, lod: Lod) {
  const a = LM.arcos;
  const gy = madridHeight(a.x, a.z);
  const brick = paint(MAT.BRICK, CELL_A.STOREY_BRICK_MUDEJAR, { tint: '#f0d8c8', seed: 133 });
  kit.box(60, 70.6, 40, brick, [a.x, gy - 0.6, a.z]);
  kit.box(44, 25, 30, brick, [a.x, gy + 70, a.z]);
  kit.box(28, 11, 20, brick, [a.x, gy + 95, a.z]);
  // the crown loggia: round arches each way, a flat roof, lit warm at night
  kit.box(28, 8, 20, paint(MAT.STONE, CELL_A.GROUND_ARCADE, { tint: '#efe3c8', tile: [4, 8] }), [a.x, gy + 106, a.z]);
  kit.box(29, 1, 21, paint(MAT.STONE, CELL_A.CORNICE), [a.x, gy + 114, a.z]);
  if (lod === 2) return;
  kit.box(27.6, 6.5, 19.6, { mat: 'glow', cls: GLOW.NIGHT, cell: CELL_C.WINDOW_WARM, tint: '#ffcf8a', power: 1.4 }, [a.x, gy + 106.3, a.z]);
}

function templo(kit: Kit, lod: Lod) {
  const t = LM.templo;
  const gy = t.y;
  const sand = paint(MAT.STONE, CELL_A.SANDSTONE_BANDS, { tint: '#d8c7a6' });
  kit.box(120, 0.2, 40, paint(MAT.WATER_STONE, CELL_A.DARK_GLASS, { tint: '#3f6274' }), [t.x, gy - 0.1, t.z]);
  // a battered block: a four-sided frustum turned square to the axis, walls leaning in 4 degrees
  const batter = (x: number, z: number, w: number, d: number, h: number) => {
    const m = new THREE.Matrix4().makeScale(w / Math.SQRT2, 1, d / Math.SQRT2).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 4)).setPosition(x, gy, z);
    kit.cylinder(1 - (2 * h * Math.tan((4 * Math.PI) / 180)) / Math.min(w, d), 1, h, 4, sand, m);
  };
  // the east pylon gate (two towers and a lintel), the west one 12 m on, then the temple
  for (const [x, h] of [[t.x + 18, 10], [t.x + 6, 8]] as const) {
    for (const s of [-1, 1]) {
      if (lod === 2) kit.box(4, h, 6, sand, [x, gy, t.z + s * 4.5]);
      else batter(x, t.z + s * 4.5, 4, 6, h);
    }
    kit.box(4.4, 1.6, 4, paint(MAT.STONE, CELL_A.CORNICE, { tint: '#d8c7a6' }), [x, gy + h - 1.6, t.z]);
  }
  if (lod === 2) { kit.box(20, 9, 12, sand, [t.x - 10, gy, t.z]); return; }
  batter(t.x - 12, t.z, 16, 12, 9);
  kit.box(16.8, 1.2, 12.8, paint(MAT.STONE, CELL_A.CORNICE, { tint: '#d8c7a6' }), [t.x - 12, gy + 9, t.z]);
  // the portico: four columns with papyrus capitals and a dark doorway
  for (let i = 0; i < 4; i++) kit.lathe([[0.55, 0], [0.5, 5.4], [0.9, 6.4], [0.5, 6.8]], 8, sand, [t.x - 1, gy, t.z - 4.5 + i * 3]);
  kit.box(4.4, 0.8, 12, sand, [t.x - 1, gy + 6.8, t.z]);
  kit.quad(2.4, 4.4, paint(MAT.STONE, CELL_A.DARK_GLASS), [t.x - 3.95, gy, t.z, Math.PI / 2]);
}

// ---------------------------------------------------------------------------------------------
// the district

export function avenida(): DistrictDef[] {
  const plots = avenidaPlots();
  const bands: BandLike[] = plots.map((p) => {
    const q = pointAt(p.front, (p.u0 + p.u1) / 2);
    return { x: q.x + q.nx * (p.recess + DEPTH / 2), z: q.z + q.nz * (p.recess + DEPTH / 2), r: Math.min(9, (p.u1 - p.u0) / 2), y0: p.base, y1: p.ground + p.cornice };
  });
  for (const k of ['torrePlaza', 'arcos', 'jinetes'] as const) {
    const l = LM[k];
    bands.push({ x: l.x, z: l.z, r: Math.min(l.w, l.d) / 2, y0: l.y, y1: l.y + l.h });
  }
  return [{
    id: 'D5',
    build(lod, kit) {
      if (lod === 2) for (const p of plots) plot2(kit, p);
      else {
        plots.forEach((p, i) => { plot0(kit, p); plotNeon(kit, p, i); });
        apliques(kit, plots);
      }
      cine(kit, lod, plots);
      jinetes(kit, lod);
      torrePlaza(kit, lod);
      arcos(kit, lod);
      templo(kit, lod);
    },
    bands,
  }];
}
