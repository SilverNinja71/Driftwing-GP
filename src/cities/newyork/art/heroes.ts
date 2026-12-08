// New York art module: heroes (P4; CITY.md 7.2, LANDMARKS 3.2, 3.3, 3.5 and section 4).
// Full detail for the Aurelian (Art Deco, 380 m, four amber lantern drums) and Vela Tower (twisted
// faceted glass, 420 m, a glowing sail). Every other hero stands as a plainer massed building at its
// exact CHECK_RECTS footprint and height: the Clockworks, the Courthouse, the ferry terminal, the
// refinery (its steel sign frame only; the pictogram is the neon module's), the Slip's sheds, the
// Terrace Building and Lantern Avenue's theatres (marquee canopies only; their neon is the neon
// module's). Everything goes into the two hero meshes (near: hide [cx, cz, 2]; far: [cx, cz, 3]),
// the refinery frame and the Terrace balustrade into the lattice. No text anywhere.

import * as THREE from 'three';
import type { ArtModule, Kit, PartOpts, Glow, LightSource } from './core';
import type { BandLike } from '../../../game/tvCams';
import { CHECK_RECTS } from '../checks';
import { nyNaturalHeight } from '../land';

// --------------------------------------------------------------------------------------------
// colours (sRGB)

const COL = {
  limestone: '#c9bfa9', limestoneWarm: '#d4c3a0', deco: '#c8bea6', copper: '#4f8f7a', copperDark: '#356a5b',
  bronze: '#7a5a34', gold: '#c9a24a', lantern: '#ffb24a', aviation: '#ff2a1a', lampWhite: '#fff2d0',
  sail: '#e8f0ff', glass: '#25323f', glassBlue: '#2c4258', lobby: '#2a3038', aluminium: '#b8bcc0', tar: '#3a3836',
  castIron: '#d8d0bd', bayCastIron: '#cfc6b0', castIronGrey: '#9aa0a2', ironBlack: '#222326', clockFace: '#f4ecd0',
  granite: '#8d877e', granitePale: '#a8a196', bayLimestone: '#c3b8a2', shop: '#5a4c40', concrete: '#9a968d',
  glassWarm: '#3a3530', glassGreen: '#2f4a46', brickBrown: '#6e4232', brickRed: '#8e4a36', warehouse: '#86483a',
  steelBlack: '#2c2e31', slate: '#4a4e54', marquee: '#2a2224', soffit: '#ffe2a0',
};

const PENNANTS = ['#c8352a', '#e8b923', '#2f6fb0', '#ecebe6', '#2f7d78'];

// --------------------------------------------------------------------------------------------
// a builder in a hero's local frame (origin at its foot: footprint centre, ground height)

type P2 = [number, number];
type P3 = [number, number, number];

/** Signed area sign of a plan polygon (x, z). */
function areaSign(p: P2[]) {
  let a = 0;
  for (let i = 0; i < p.length; i++) { const [x0, z0] = p[i], [x1, z1] = p[(i + 1) % p.length]; a += x0 * z1 - x1 * z0; }
  return a >= 0 ? 1 : -1;
}

export const regular = (n: number, r: number, rot = 0): P2[] => Array.from({ length: n }, (_, i) => [r * Math.cos(rot + (i * 2 * Math.PI) / n), r * Math.sin(rot + (i * 2 * Math.PI) / n)] as P2);
/** a square of half-size a with each corner notched n x n (12 points) */
export const notched = (a: number, n: number): P2[] => [
  [a, -(a - n)], [a, a - n], [a - n, a - n], [a - n, a], [-(a - n), a], [-(a - n), a - n], [-a, a - n], [-a, -(a - n)],
  [-(a - n), -(a - n)], [-(a - n), -a], [a - n, -a], [a - n, -(a - n)],
];
const rotScale = (p: P2[], a: number, s: number): P2[] => p.map(([x, z]) => [(x * Math.cos(a) - z * Math.sin(a)) * s, (x * Math.sin(a) + z * Math.cos(a)) * s]);

class B {
  constructor(readonly k: Kit, readonly ox: number, readonly oy: number, readonly oz: number, readonly base: PartOpts) {}
  private o(o: PartOpts): PartOpts { return { ...this.base, ...o }; }
  /** a triangle (local), turned to face `want` when given */
  t(a: P3, b: P3, c: P3, o: PartOpts, want?: P3) {
    if (want) {
      const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
      if (n[0] * want[0] + n[1] * want[1] + n[2] * want[2] < 0) { const t = b; b = c; c = t; }
    }
    const { ox, oy, oz } = this;
    this.k.tri(ox + a[0], oy + a[1], oz + a[2], ox + b[0], oy + b[1], oz + b[2], ox + c[0], oy + c[1], oz + c[2], this.o(o));
  }
  q(a: P3, b: P3, c: P3, d: P3, o: PartOpts, want?: P3) { this.t(a, b, c, o, want); this.t(a, c, d, o, want); }
  box(w: number, h: number, d: number, x: number, y: number, z: number, o: PartOpts, yaw = 0) {
    this.k.box(w, h, d, this.ox + x, this.oy + y, this.oz + z, yaw, this.o(o));
  }
  /** a horizontal cap (up or down) of any simple polygon */
  cap(p: P2[], y: number, o: PartOpts, up = true) {
    const tris = THREE.ShapeUtils.triangulateShape(p.map(([x, z]) => new THREE.Vector2(x, z)), []);
    const want: P3 = [0, up ? 1 : -1, 0];
    for (const [a, b, c] of tris) this.t([p[a][0], y, p[a][1]], [p[b][0], y, p[b][1]], [p[c][0], y, p[c][1]], o, want);
  }
  /** walls between two plans with the same vertex count (a at ya, b at yb) */
  loft(a: P2[], ya: number, b: P2[], yb: number, o: PartOpts) {
    const s = areaSign(a);
    for (let i = 0; i < a.length; i++) {
      const j = (i + 1) % a.length;
      const dx = a[j][0] - a[i][0], dz = a[j][1] - a[i][1];
      const want: P3 = s > 0 ? [dz, 0, -dx] : [-dz, 0, dx];
      this.q([a[i][0], ya, a[i][1]], [a[j][0], ya, a[j][1]], [b[j][0], yb, b[j][1]], [b[i][0], yb, b[i][1]], o, want);
    }
  }
  prism(p: P2[], y0: number, y1: number, o: PartOpts, top = true) {
    this.loft(p, y0, p, y1, o);
    if (top) this.cap(p, y1, o);
  }
  /** a frustum of a regular n-gon (r0 at y0 to r1 at y1), capped on top when r1 > 0 */
  ring(n: number, r0: number, y0: number, r1: number, y1: number, o: PartOpts, rot = 0, x = 0, z = 0, top = true) {
    const a = regular(n, r0, rot).map(([u, v]) => [u + x, v + z] as P2);
    const b = regular(n, Math.max(r1, 0.001), rot).map(([u, v]) => [u + x, v + z] as P2);
    this.loft(a, y0, b, y1, o);
    if (top && r1 > 0.01) this.cap(b, y1, o);
  }
  /** a beam between two local points */
  beam(a: P3, b: P3, w: number, h: number, o: PartOpts) {
    const { ox, oy, oz } = this;
    this.k.beam({ x: ox + a[0], y: oy + a[1], z: oz + a[2] }, { x: ox + b[0], y: oy + b[1], z: oz + b[2] }, w, h, this.o(o));
  }
  /** a flat n-gon facing horizontally along (nx, nz), centred at (x, y, z) */
  disc(r: number, n: number, x: number, y: number, z: number, nx: number, nz: number, o: PartOpts) {
    const tx = -nz, tz = nx;
    const P = (i: number): P3 => { const a = (i * 2 * Math.PI) / n; return [x + tx * r * Math.cos(a), y + r * Math.sin(a), z + tz * r * Math.cos(a)]; };
    for (let i = 0; i < n; i++) this.t([x, y, z], P(i), P(i + 1), o, [nx, 0, nz]);
  }
  /** a pitched roof over w (x) by d (z): eaves at y0, ridge at y1 along z */
  gable(w: number, d: number, y0: number, y1: number, x: number, z: number, o: PartOpts) {
    const hw = w / 2, hd = d / 2;
    this.q([x - hw, y0, z - hd], [x - hw, y0, z + hd], [x, y1, z + hd], [x, y1, z - hd], o, [-1, 1, 0]);
    this.q([x + hw, y0, z - hd], [x + hw, y0, z + hd], [x, y1, z + hd], [x, y1, z - hd], o, [1, 1, 0]);
    this.t([x - hw, y0, z - hd], [x + hw, y0, z - hd], [x, y1, z - hd], o, [0, 0, -1]);
    this.t([x - hw, y0, z + hd], [x + hw, y0, z + hd], [x, y1, z + hd], o, [0, 0, 1]);
  }
}

// --------------------------------------------------------------------------------------------
// the heroes

export type Lod = 0 | 1;

export interface HeroOut {
  glows: Glow[];
  lights: LightSource[];
}

export interface Hero {
  kind: string;
  /** build into `b` (near when lod 0, far when lod 1); `lat` is the lattice builder (near only) */
  build(b: B, lod: Lod, lat: B | null, base: number, out: HeroOut): void;
}

const rect = (kind: string) => {
  const r = CHECK_RECTS.find((q) => q.kind === kind);
  if (!r) throw new Error(`no check rect ${kind}`);
  return r;
};

/** The ground a hero stands on: the lowest natural height over its footprint (so no corner floats). */
export function heroBase(kind: string) {
  const r = rect(kind);
  let lo = Infinity;
  for (const [a, b] of [[0, 0], [-1, -1], [1, -1], [1, 1], [-1, 1]]) lo = Math.min(lo, nyNaturalHeight(r.x + (a * r.w) / 2, r.z + (b * r.d) / 2));
  return lo;
}

/** a clock face with bars (no numerals) and two hands, facing (nx, nz) */
function clockFace(b: B, r: number, x: number, y: number, z: number, nx: number, nz: number, lod: Lod) {
  b.disc(r, lod === 0 ? 16 : 8, x, y, z, nx, nz, { colour: COL.clockFace, glow: 1.3, rough: 0.5 });
  if (lod) return;
  const tx = -nz, tz = nx, f = 0.06;
  const P = (u: number, v: number, w = f): P3 => [x + tx * u + nx * w, y + v, z + tz * u + nz * w];
  const bar = (u0: number, v0: number, u1: number, v1: number, wd: number, d: number) => {
    // a flat strip from (u0, v0) to (u1, v1) of width wd, d proud of the face
    const du = u1 - u0, dv = v1 - v0, L = Math.hypot(du, dv) || 1, pu = (-dv / L) * wd / 2, pv = (du / L) * wd / 2;
    b.q(P(u0 + pu, v0 + pv, d), P(u1 + pu, v1 + pv, d), P(u1 - pu, v1 - pv, d), P(u0 - pu, v0 - pv, d), { colour: COL.ironBlack, metal: 0.6, rough: 0.5 }, [nx, 0, nz]);
  };
  // four hour bars (12, 3, 6, 9), then the hands at ten past ten
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2, c = Math.cos(a), s = Math.sin(a);
    bar(c * r * 0.68, s * r * 0.68, c * r * 0.92, s * r * 0.92, r * 0.09, 0.05);
  }
  // u runs to the viewer's right, v up; angles clockwise from twelve
  const th = (2 * Math.PI * 10.17) / 12, tm = (2 * Math.PI * 10) / 60;
  bar(0, 0, Math.sin(th) * r * 0.5, Math.cos(th) * r * 0.5, r * 0.07, 0.09);
  bar(0, 0, Math.sin(tm) * r * 0.78, Math.cos(tm) * r * 0.78, r * 0.05, 0.11);
}

// The Aurelian (LANDMARKS 3.2): 70 m podium, notched lower stage and shaft with pale spines, copper
// setbacks, an octagon, four stacked amber lantern drums and a gold spire to 380 m.
const aurelian: Hero = {
  kind: 'newyork-aurelian',
  build(b, lod, _lat, base, out) {
    const lime = { colour: COL.limestone, rough: 0.8 };
    const warm = { colour: COL.limestoneWarm, rough: 0.8 };
    const deco = { colour: COL.deco, rough: 0.75, windows: 1 as const };
    const copper = { colour: COL.copper, rough: 0.45, metal: 0.6 };
    const copperLit = { ...copper, glow: 0.35 };
    const lantern = { colour: COL.lantern, glow: 1.8, rough: 0.3 };
    const oct = (r: number): P2[] => regular(8, r, Math.PI / 8);
    if (lod === 0) {
      // podium with a cornice (inside the 70 m footprint) and a bronze portal on each face
      b.prism(notched(35, 4), 0, 28, { ...lime, windows: 1 });
      b.prism(notched(35, 4.4), 28, 30, warm);
      for (let f = 0; f < 4; f++) {
        const yaw = (f * Math.PI) / 2, c = Math.cos(yaw), s = Math.sin(yaw);
        b.box(14, 18, 0.4, 34.9 * s, 0, 34.9 * c, { colour: COL.bronze, metal: 0.7, rough: 0.4, glow: 0.4 }, yaw);
        // a three-bay colonnade of piers either side of the portal
        for (const u of [-11, -8.5, 8.5, 11]) b.box(1.2, 24, 0.4, 34.9 * s + u * c, 0, 34.9 * c - u * s, warm, yaw);
      }
      b.prism(notched(31.5, 6.5), 30, 66, deco, false);
      b.prism(notched(32, 6.8), 66, 68, warm);
      b.prism(notched(27, 6), 68, 232, deco, false);
      // chevron spandrel panels on the shaft's lowest 30 m (shallow reliefs either side of the spines)
      for (let f = 0; f < 4; f++) {
        const yaw = (f * Math.PI) / 2, c = Math.cos(yaw), s = Math.sin(yaw);
        for (let lv = 0; lv < 6; lv++) for (const u of [-14, 14]) {
          const y = 72 + lv * 5;
          b.box(8, 0.6, 0.3, 27.1 * s + u * c, y, 27.1 * c - u * s, { colour: COL.copperDark, metal: 0.5, rough: 0.5 }, yaw);
        }
      }
      for (let f = 0; f < 4; f++) {
        const yaw = (f * Math.PI) / 2, c = Math.cos(yaw), s = Math.sin(yaw);
        b.box(12, 176, 1.4, 27.6 * s, 68, 27.6 * c, warm, yaw);
        // a copper pyramid cap on each spine
        const cx = 27.6 * s, cz = 27.6 * c;
        b.ring(4, 4.2, 244, 0, 251, copper, Math.PI / 4, cx, cz);
      }
      b.prism(notched(27.6, 6.2), 232, 236, copperLit);
      b.prism(notched(21, 5), 236, 272, { ...deco, glow: 0.12 }, false);
      b.prism(notched(21.6, 5.2), 272, 276, copperLit);
      // eight copper pinnacle fins on setback 1
      for (let f = 0; f < 8; f++) {
        const a = (f * Math.PI) / 4 + Math.PI / 8;
        b.box(0.8, 10, 3, 19.5 * Math.cos(a), 276, 19.5 * Math.sin(a), copper, -a + Math.PI / 2);
      }
      b.prism(notched(16, 4), 276, 300, { ...deco, glow: 0.12 }, false);
      b.prism(notched(16.6, 4.2), 300, 304, copperLit);
      b.prism(oct(15.5), 304, 316, { ...warm, glow: 0.2 }, false);
      b.ring(8, 16.5, 316, 13, 320, copper, Math.PI / 8);
    } else {
      b.prism(notched(35, 4), 0, 30, { ...lime, windows: 1 });
      b.prism(notched(31.5, 6.5), 30, 68, deco);
      b.prism(notched(27, 6), 68, 236, deco);
      b.prism(notched(21, 5), 236, 276, deco);
      b.prism(notched(16, 4), 276, 304, deco);
      b.ring(8, 15.5, 304, 13, 320, copper, Math.PI / 8);
    }
    // the Lantern Crown: four stacked amber drums with copper skirts (and fins near)
    const drums: [number, number][] = [[12.5, 12], [10, 10.5], [7.8, 9], [5.6, 7.5]];
    let y = 320;
    drums.forEach(([r, h], i) => {
      b.prism(oct(r), y, y + h, lantern, false);
      if (lod === 0) for (let c = 0; c < 8; c++) {
        const a = Math.PI / 8 + (c * Math.PI) / 4;
        b.box(0.7, h, 1.4, (r + 0.3) * Math.cos(a), y, (r + 0.3) * Math.sin(a), copper, -a + Math.PI / 2);
      }
      out.glows.push({ x: b.ox, y: base + y + h / 2, z: b.oz, colour: COL.lantern, size: r * 2.6, intensity: 0.7, kind: 'crown' });
      y += h;
      const next = i + 1 < drums.length ? drums[i + 1][0] : 1.6;
      b.ring(8, r + 0.9, y, next, y + 2.5, copper, Math.PI / 8, 0, 0, i === drums.length - 1);
      y += 2.5;
    });
    // the gold spire to 380 m (y is 369 here)
    b.ring(lod === 0 ? 8 : 4, 1.6, y, 0.9, y + 6, { colour: COL.gold, metal: 0.8, rough: 0.35 }, 0, 0, 0, false);
    b.ring(lod === 0 ? 8 : 4, 0.9, y + 6, 0, 380, { colour: COL.gold, metal: 0.8, rough: 0.35 });
    if (lod === 0) {
      b.ring(6, 0.5, y + 6.2, 0.5, y + 7.0, { colour: COL.lampWhite, glow: 2 }, 0);
      out.glows.push({ x: b.ox, y: base + 380.3, z: b.oz, colour: COL.aviation, size: 7, intensity: 1.6, blink: 0.5, phase: 0.15, noFog: true, kind: 'aviation' });
      out.glows.push({ x: b.ox, y: base + y + 6.6, z: b.oz, colour: COL.lampWhite, size: 5, intensity: 0.9, kind: 'beacon' });
    }
  },
};

// Vela Tower (LANDMARKS 3.3): a chamfered square plan twisting 0.38 rad and tapering to 62 %, LED
// seams up the six corners, a glowing sail on the roof from the SE corner to a tip over the NW corner.
const VELA_B: P2[] = [[30, -18], [30, 30], [-18, 30], [-30, 18], [-30, -30], [18, -30]];
const VELA_ROOF = 370, VELA_TOP = 420;
const vela: Hero = {
  kind: 'newyork-vela',
  build(b, lod, _lat, base, out) {
    const glass = { colour: COL.glass, rough: 0.15, metal: 0.6, windows: 4 as const };
    const alu = { colour: COL.aluminium, metal: 0.8, rough: 0.35 };
    const seam = { colour: COL.sail, glow: 1.6 };
    // the plan at height y (rotation and scale through B -> M at 210 -> T at the roof)
    const at = (y: number): P2[] => {
      if (y <= 24) return VELA_B;
      if (y <= 210) { const u = (y - 24) / 186; return rotScale(VELA_B, 0.14 * u, 1 - 0.14 * u); }
      const u = (y - 210) / (VELA_ROOF - 210);
      return rotScale(VELA_B, 0.14 + 0.24 * u, 0.86 - 0.24 * u);
    };
    const lobby = rotScale(VELA_B, 0, 0.9);
    b.prism(lobby, 0, 22, { colour: COL.lobby, rough: 0.2, metal: 0.4, windows: 3, glow: 0.3 });
    b.prism(VELA_B, 22, 24, alu, lod === 0);
    const levels = lod === 0 ? [24, 70, 117, 163, 210, 250, 290, 330, VELA_ROOF] : [24, 210, VELA_ROOF];
    for (let i = 0; i + 1 < levels.length; i++) b.loft(at(levels[i]), levels[i], at(levels[i + 1]), levels[i + 1], glass);
    const T = at(VELA_ROOF);
    b.cap(T, VELA_ROOF, { colour: COL.tar, rough: 0.9 });
    if (lod === 0) {
      // a thin aluminium spandrel band every 30 storeys
      for (const y of [117, 210, 290]) { const p = at(y); b.loft(p.map(([x, z]) => [x * 1.006, z * 1.006] as P2), y - 1.2, p.map(([x, z]) => [x * 1.006, z * 1.006] as P2), y, alu); }
      // LED seams up the six corners
      for (let i = 0; i < VELA_B.length; i++) for (let k = 0; k + 1 < levels.length; k += 2) {
        const y0 = levels[k], y1 = levels[Math.min(k + 2, levels.length - 1)];
        const a = at(y0)[i], c = at(y1)[i];
        b.beam([a[0], y0, a[1]], [c[0], y1, c[1]], 0.7, 0.7, seam);
      }
    }
    // the sail: two faces 1.6 m apart on T's SE-NW diagonal, top edge 48 u^1.7, bowed to the SW
    const se = T[1], nw = T[4];
    const ax = nw[0] - se[0], az = nw[1] - se[1], L = Math.hypot(ax, az);
    const px = az / L, pz = -ax / L; // the bow's side (south-west)
    const nu = lod === 0 ? 10 : 5, nv = lod === 0 ? 6 : 3;
    const rise = VELA_TOP - VELA_ROOF - 2;
    const pt = (u: number, v: number, side: number): P3 => {
      const bow = 4.5 * Math.sin(Math.PI * u) * (1 - 0.6 * v);
      return [se[0] + ax * u + px * (bow + side * 0.8), VELA_ROOF + rise * Math.pow(u, 1.7) * v, se[1] + az * u + pz * (bow + side * 0.8)];
    };
    const sail = { colour: COL.sail, glow: 1.4, rough: 0.2 };
    for (const side of [-1, 1]) for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const u0 = i / nu, u1 = (i + 1) / nu, v0 = j / nv, v1 = (j + 1) / nv;
      b.q(pt(u0, v0, side), pt(u1, v0, side), pt(u1, v1, side), pt(u0, v1, side), sail, [px * side, 0, pz * side]);
    }
    // spars: the luff (vertical NW edge) to the top, and the leech
    b.beam([nw[0] + px * 0.8, VELA_ROOF, nw[1] + pz * 0.8], [nw[0] + px * 0.8, VELA_TOP, nw[1] + pz * 0.8], 1.2, 1.2, alu);
    if (lod === 0) for (let i = 0; i < nu; i++) b.beam(pt(i / nu, 1, 0), pt((i + 1) / nu, 1, 0), 0.9, 0.9, alu);
    if (lod === 0) {
      out.glows.push({ x: b.ox + nw[0] + px * 0.8, y: base + VELA_TOP + 0.4, z: b.oz + nw[1] + pz * 0.8, colour: COL.aviation, size: 7, intensity: 1.6, blink: 0.5, phase: 0.65, noFog: true, kind: 'aviation' });
      for (const u of [0.45, 0.7, 0.9]) {
        const p = pt(u, 0.5, 0);
        out.glows.push({ x: b.ox + p[0], y: base + p[1], z: b.oz + p[2], colour: COL.sail, size: 16 + 20 * u, intensity: 0.55, kind: 'crown' });
      }
    }
  },
};

// The Clockworks (LANDMARKS 3.5): cast-iron body, clock stage with four lit faces at 55.5 m, a square
// copper dome, a lit lantern and a gold finial to 72 m.
const clockworks: Hero = {
  kind: 'newyork-clockworks',
  build(b, lod, _lat, base, out) {
    const iron = { colour: COL.bayCastIron, rough: 0.7, windows: 1 as const };
    const ironPlain = { colour: COL.castIron, rough: 0.7 };
    const copper = { colour: COL.copper, rough: 0.45, metal: 0.6 };
    b.box(24, 40, 24, 0, 0, 0, iron);
    b.box(24, 1.5, 24, 0, 40, 0, ironPlain);
    b.box(16, 12, 16, 0, 41.5, 0, iron);
    b.box(14, 8, 14, 0, 52, 0, ironPlain);
    for (let f = 0; f < 4; f++) {
      const a = (f * Math.PI) / 2, nx = Math.sin(a), nz = Math.cos(a);
      clockFace(b, 3.5, nx * 7.02, 55.5, nz * 7.02, nx, nz, lod);
      if (lod === 0) out.glows.push({ x: b.ox + nx * 7.6, y: base + 55.5, z: b.oz + nz * 7.6, colour: '#fff4d6', size: 10, intensity: 0.8, kind: 'clock' });
    }
    // the square dome (a 4-sided lathe 10 -> 1.4 m), the lantern and the finial
    const prof: [number, number][] = [[10, 60], [9.4, 62.5], [7.2, 65], [3.4, 67], [1.4, 67.6]];
    for (let i = 0; i + 1 < prof.length; i++) b.ring(4, prof[i][0], prof[i][1], prof[i + 1][0], prof[i + 1][1], copper, Math.PI / 4, 0, 0, false);
    b.ring(lod === 0 ? 8 : 4, 1.3, 67.6, 1.3, 70.2, { colour: COL.lantern, glow: 1.5 }, 0, 0, 0, false);
    b.ring(lod === 0 ? 8 : 4, 1.0, 70.2, 0, 72, { colour: COL.gold, metal: 0.8, rough: 0.35 });
    if (lod === 0) {
      out.lights.push({ x: b.ox, y: base + 55, z: b.oz, colour: '#fff4d6', radius: 30, gain: 0.8 });
    }
  },
};

// The Courthouse: three granite steps, a limestone body, a ten-column portico on the north face (-z)
// with its entablature and pediment, an attic and a glazed roof lantern to 38 m. Floodlit after dark.
const courthouse: Hero = {
  kind: 'newyork-courthouse',
  build(b, lod, _lat, base, out) {
    const pale = { colour: COL.granitePale, rough: 0.75 };
    const litPale = { ...pale, glow: 0.22 };
    const granite = { colour: COL.granite, rough: 0.8 };
    for (let s = 0; s < 3; s++) b.box(60 - s * 1.6, 0.8, 50 - s * 1.6, 0, -0.6 + s * 0.8, s * 0.8, pale);
    b.box(56, 26, 36, 0, 1.8, 5, { colour: COL.bayLimestone, rough: 0.8, windows: 1 });
    b.box(57, 2.2, 37, 0, 27.8, 5, pale);
    b.box(52, 5.6, 32, 0, 30, 5, granite);
    b.box(30, 2.4, 12, 0, 35.6, 8, { colour: COL.glassWarm, rough: 0.2, metal: 0.3, glow: 0.4 });
    const cols = 10, span = 50;
    for (let c = 0; c < cols; c++) {
      const x = -span / 2 + (c * span) / (cols - 1);
      if (lod === 0) {
        b.ring(12, 1.1, 3.2, 0.95, 23.4, litPale, 0, x, -18, false);
        b.box(2.6, 0.8, 2.6, x, 1.8, -18, granite);
        b.box(2.6, 1.0, 2.6, x, 23.4, -18, granite);
      } else b.box(2, 21.6, 2, x, 1.8, -18, litPale);
    }
    b.box(54, 3.2, 6.4, 0, 24.4, -17.6, litPale);
    // the pediment: a triangular gable 54 x 7.6 m over the entablature, 6 m deep
    const y0 = 27.6, y1 = 35.2, z0 = -20.8, z1 = -14.4;
    b.t([-27, y0, z0], [27, y0, z0], [0, y1, z0], litPale, [0, 0, -1]);
    b.q([-27, y0, z0], [0, y1, z0], [0, y1, z1], [-27, y0, z1], granite, [-0.3, 1, 0]);
    b.q([27, y0, z0], [0, y1, z0], [0, y1, z1], [27, y0, z1], granite, [0.3, 1, 0]);
    if (lod === 0) {
      for (const x of [-20, 0, 20]) out.glows.push({ x: b.ox + x, y: base + 4, z: b.oz - 25, colour: '#ffe6c0', size: 7, intensity: 0.9, kind: 'flood' });
      out.lights.push({ x: b.ox, y: base + 4, z: b.oz - 25, colour: '#ffe6c0', radius: 45, gain: 1 });
    }
  },
};

// The ferry terminal: a 12 x 56 m cast-iron shed with a glazed barrel roof and iron end screens, and
// a clock turret (four faces with bars) with a copper cupola to 22 m at its north end.
const terminal: Hero = {
  kind: 'newyork-terminal',
  build(b, lod, _lat, base, out) {
    const iron = { colour: COL.bayCastIron, rough: 0.7, windows: 3 as const };
    b.box(12, 8, 56, 0, 0, 0, iron);
    // the barrel roof (a half n-gon of radius 6 along z) and its end screens
    const n = lod === 0 ? 8 : 4;
    const arc: [number, number][] = Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI - (i * Math.PI) / n; return [6 * Math.cos(a), 8 + 5.6 * Math.sin(a)]; });
    for (let i = 0; i < n; i++) {
      const [x0, y0] = arc[i], [x1, y1] = arc[i + 1], mx = (x0 + x1) / 2, my = (y0 + y1) / 2 - 8;
      b.q([x0, y0, -28], [x1, y1, -28], [x1, y1, 28], [x0, y0, 28], { colour: COL.glassGreen, rough: 0.2, metal: 0.4, glow: 0.25 }, [mx, my, 0]);
      for (const sz of [-1, 1]) b.t([0, 8, sz * 28], [x0, y0, sz * 28], [x1, y1, sz * 28], { colour: COL.castIronGrey, metal: 0.5, rough: 0.5 }, [0, 0, sz]);
    }
    // the clock turret
    const tz = -25.8;
    b.box(4.4, 16, 4.4, 0, 0, tz, { colour: COL.castIron, rough: 0.7 });
    b.box(4.8, 1, 4.4, 0, 16, tz, { colour: COL.castIronGrey, metal: 0.5, rough: 0.5 });
    for (let f = 0; f < 4; f++) {
      const a = (f * Math.PI) / 2, nx = Math.sin(a), nz = Math.cos(a);
      clockFace(b, 1.4, nx * 2.22, 14, tz + nz * 2.22, nx, nz, lod);
      if (lod === 0) out.glows.push({ x: b.ox + nx * 2.6, y: base + 14, z: b.oz + tz + nz * 2.6, colour: '#fff4d6', size: 4, intensity: 0.7, kind: 'clock' });
    }
    const cup = { colour: COL.copper, rough: 0.45, metal: 0.6 };
    b.ring(8, 2.2, 17, 1.9, 18.6, cup, Math.PI / 8, 0, tz, false);
    b.ring(8, 1.9, 18.6, 0.9, 20.2, cup, Math.PI / 8, 0, tz, false);
    b.ring(8, 0.9, 20.2, 0, 22, { colour: COL.gold, metal: 0.8, rough: 0.35 }, Math.PI / 8, 0, tz);
  },
};

// The refinery: a 52 x 40 x 30 m brick block with a cornice, and on its roof a steel sign frame
// facing west (z +-20, 31-46 m): six legs (x 296.8), three rails (x 296.5) and a lattice back at
// x 296.3; the neon module hangs the sugar-cube pictogram at x <= 296 in front of it (CITY.md 7.2, 7.4).
const refinery: Hero = {
  kind: 'newyork-refinery',
  build(b, lod, lat) {
    b.box(52, 28.8, 40, 0, 0, 0, { colour: COL.warehouse, rough: 0.85, windows: 1 });
    b.box(52, 1.2, 40, 0, 28.8, 0, { colour: COL.brickBrown, rough: 0.85 });
    if (lod === 0) b.box(4, 4, 4, 14, 30, -12, { colour: COL.brickBrown, rough: 0.85 });
    const steel = { colour: COL.steelBlack, metal: 0.6, rough: 0.5 };
    for (let i = 0; i < 6; i++) b.box(0.5, 16, 0.5, 0.8, 30, -19.75 + i * 7.9, steel);
    for (const y of [35.6, 39.5, 45.6]) b.box(0.4, 0.4, 40, 0.5, y, 0, steel);
    if (lat) lat.q([0.3, 31, -20], [0.3, 31, 20], [0.3, 46, 20], [0.3, 46, -20], { colour: COL.steelBlack, metal: 0.5, rough: 0.6, pattern: 1 });
  },
};

// The sheds on the Slip's quay: three brick gabled sheds side by side (17 m each along x, 70 m along
// z), eaves 12 m, ridges 18 m, loading doors on the river side.
const sheds: Hero = {
  kind: 'newyork-sheds',
  build(b, lod) {
    const brick = { colour: COL.warehouse, rough: 0.85, windows: 1 as const };
    const roof = { colour: COL.slate, rough: 0.7 };
    for (let i = 0; i < 3; i++) {
      const x = -17 + i * 17;
      b.box(17, 12, 70, x, 0, 0, { ...brick, colour: i === 1 ? COL.brickRed : COL.warehouse });
      b.gable(17, 70, 12, 18, x, 0, roof);
      // loading doors on the river (west) face
      if (lod === 0 && i === 0) for (const z of [-24, -8, 8, 24]) b.box(0.3, 5, 5, -25.35, 0, z, { colour: COL.steelBlack, metal: 0.5, rough: 0.6 });
    }
  },
};

// The Terrace Building: a 5 m shop storey, a limestone body, the Leap crowd's roof terrace at 22 m
// absolute (CROWD_GROUPS), a balustrade on three sides, a glass pavilion at the back, and ten
// pennant poles on the north edge, inside the footprint. North face exactly at z 35.5.
const TERRACE_ROOF_ABS = 22;
const terrace: Hero = {
  kind: 'newyork-terrace',
  build(b, lod, lat, base) {
    const roof = TERRACE_ROOF_ABS - base;
    b.box(46, 5, 26, 0, 0, 0, { colour: COL.shop, rough: 0.7, windows: 3 });
    b.box(46, roof - 5 - 0.9, 26, 0, 5, 0, { colour: COL.bayLimestone, rough: 0.8, windows: 1 });
    b.box(46, 0.9, 26, 0, roof - 0.9, 0, { colour: COL.limestoneWarm, rough: 0.8 });
    // the glass pavilion at the back (south) reaches the full 22 m
    b.box(20, 22 - roof, 8, 0, roof, 8.5, { colour: COL.glassWarm, rough: 0.2, metal: 0.3, glow: 0.5 });
    if (lod === 1) return;
    if (lat) {
      const y0 = roof, y1 = roof + 1.1, e = 22.8, n = -12.8, s = 12.8;
      const rail = { colour: '#2a2c2e', metal: 0.5, rough: 0.5, pattern: 2 as const };
      lat.q([-e, y0, n], [e, y0, n], [e, y1, n], [-e, y1, n], rail);
      lat.q([e, y0, n], [e, y0, s], [e, y1, s], [e, y1, n], rail);
      lat.q([-e, y0, s], [-e, y0, n], [-e, y1, n], [-e, y1, s], rail);
    }
    for (let i = 0; i < 10; i++) {
      const x = -21 + i * 4.67, z = -12.6;
      b.box(0.16, 22 - roof, 0.16, x, roof, z, { colour: COL.ironBlack, metal: 0.6, rough: 0.5 });
      // a pennant: a small triangle flying east, inside the footprint
      const top = 22 - 0.2;
      b.t([x, top, z], [x, top - 1.1, z], [x + 1.6, top - 0.55, z + 0.02], { colour: PENNANTS[i % PENNANTS.length], rough: 0.8 }, [0, 0, -1]);
      b.t([x, top, z], [x + 1.6, top - 0.55, z + 0.02], [x, top - 1.1, z], { colour: PENNANTS[i % PENNANTS.length], rough: 0.8 }, [0, 0, 1]);
    }
  },
};

/** Lantern Avenue theatres: a row of cast-iron theatre fronts on the avenue (ground floor set back
 *  4 m under a marquee canopy with a lit soffit) and fly towers and offices behind. `face` is +1
 *  when the fronts look east (+x), -1 west. */
function theatres(kind: string, face: 1 | -1, front: number, segs: { len: number; hf: number; hb: number; col: string; marquee?: number }[]): Hero {
  return {
    kind,
    build(b, lod, _lat, base, out) {
      const r = rect(kind);
      const hw = r.w / 2;
      // local x of the avenue face, the front block's back and the back of the lot
      const xf = face * hw, xb = face * (hw - front);
      let z = -r.d / 2;
      for (const s of segs) {
        const zc = z + s.len / 2;
        const winF = { colour: s.col, rough: 0.7, windows: 1 as const };
        // ground floor, set back 4 m
        b.box(front - 4, 7, s.len, (xb + (xf - face * 4)) / 2, 0, zc, { colour: COL.shop, rough: 0.6, windows: 3, glow: 0.15 });
        // the upper front block
        b.box(front, s.hf - 7, s.len, (xb + xf) / 2, 7, zc, winF);
        if (lod === 0) b.box(front, 1.2, s.len, (xb + xf) / 2, s.hf - 1.2, zc, { colour: COL.castIronGrey, rough: 0.6 });
        // the fly tower / office behind
        b.box(r.w - front, s.hb, s.len - (lod === 0 ? 2 : 0), (xb - face * hw) / 2, 0, zc, { colour: COL.bayLimestone, rough: 0.8, windows: 1 });
        if (s.marquee !== undefined) {
          const mz = s.marquee - r.z, len = 16;
          const mx = xf - face * 2;
          b.box(4, 1.8, len, mx, 4.2, mz, { colour: COL.marquee, rough: 0.5, metal: 0.3 });
          if (lod === 0) {
            b.box(3.8, 0.12, len - 0.4, mx, 4.08, mz, { colour: COL.soffit, glow: 1.6 });
            out.lights.push({ x: b.ox + xf + face * 1.5, y: base + 4, z: b.oz + mz, colour: COL.soffit, radius: 22, gain: 1.6 });
            out.glows.push({ x: b.ox + xf + face * 0.5, y: base + 3.6, z: b.oz + mz, colour: COL.soffit, size: 9, intensity: 0.5, kind: 'marquee' });
          }
        }
        z += s.len;
      }
    },
  };
}

const theatresW = theatres('newyork-theatres-w', 1, 22, [
  { len: 55, hf: 26, hb: 44, col: '#cfc6b0', marquee: 70 },
  { len: 55, hf: 30, hb: 70, col: '#b9764f', marquee: 125 },
  { len: 55, hf: 24, hb: 48, col: '#d8d0bd', marquee: 180 },
  { len: 55, hf: 28, hb: 56, col: '#8e4a36', marquee: 232 },
]);
const theatresE = theatres('newyork-theatres-e', -1, 20, [
  { len: 50, hf: 24, hb: 38, col: '#d8d0bd', marquee: 85 },
  { len: 50, hf: 28, hb: 60, col: '#8e4a36', marquee: 135 },
  { len: 50, hf: 26, hb: 44, col: '#cfc6b0', marquee: 185 },
  { len: 50, hf: 30, hb: 50, col: '#b9764f', marquee: 250 },
]);

/** Every hero this module draws (not the Lumen Gate, the screen blocks or the El station). */
export const HEROES: Hero[] = [aurelian, vela, clockworks, courthouse, terminal, refinery, sheds, terrace, theatresW, theatresE];

/** Build one hero into the given kits (near, far, lattice); returns its ground height. */
export function buildHero(h: Hero, near: Kit, far: Kit, lattice: Kit, out: HeroOut): number {
  const r = rect(h.kind);
  const base = heroBase(h.kind);
  const bn = new B(near, r.x, base, r.z, { hide: [r.x, r.z, 2] });
  const bf = new B(far, r.x, base, r.z, { hide: [r.x, r.z, 3] });
  const bl = new B(lattice, r.x, base, r.z, { hide: [r.x, r.z, 2] });
  h.build(bn, 0, bl, base, out);
  h.build(bf, 1, null, base, { glows: [], lights: [] });
  return base;
}

/** Replay-camera bands for the heroes near a race road (circles along each footprint's long axis). */
const BANDED = ['newyork-terrace', 'newyork-sheds', 'newyork-terminal', 'newyork-refinery', 'newyork-clockworks', 'newyork-courthouse', 'newyork-theatres-w', 'newyork-theatres-e'];
export function heroBands(): BandLike[] {
  const out: BandLike[] = [];
  for (const kind of BANDED) {
    const r = rect(kind), base = heroBase(kind);
    const alongX = r.w >= r.d, long = Math.max(r.w, r.d), rad = Math.min(r.w, r.d) / 2;
    const n = Math.max(1, Math.ceil((long - 2 * rad) / rad) + 1);
    for (let k = 0; k < n; k++) {
      const u = n === 1 ? 0 : -(long / 2 - rad) + ((long - 2 * rad) * k) / (n - 1);
      out.push({ x: alongX ? r.x + u : r.x, z: alongX ? r.z : r.z + u, r: rad, y0: base, y1: base + r.h });
    }
  }
  return out;
}

/** The steam works' lamps (CITY.md 7.4): a flood at 6 m. */
export const STEAM_WORKS = { x: -505, y: 6, z: 660, colour: '#ffb020' };

export const heroes: ArtModule = (c) => {
  const out: HeroOut = { glows: c.glows, lights: c.lights };
  for (const h of HEROES) buildHero(h, c.heroes.near(), c.heroes.far(), c.lattice, out);
  c.bands.push(...heroBands());
  // the steam works' amber lamps on Pier Street (CITY.md 7.4, ATMOSPHERE 9): a flood glow and its
  // light (for rain colour and wet-road streaks); no body of its own
  const SW = STEAM_WORKS;
  c.glows.push({ ...SW, size: 8, intensity: 0.9, kind: 'flood' });
  c.lights.push({ ...SW, radius: 40, gain: 1 });
  return [];
};
