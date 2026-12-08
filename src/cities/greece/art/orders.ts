// The classical orders (CITY.md 3.2): the port of docs/cities/greece/lm/kit.ts lines 1-619 onto the
// Baker. Every shape and triangle count is the prototype's (within 2 %, checked by spec/p2.ts against
// lm/count.ts). Builders take `lod: 0 | 1` and bake into the Baker they are given; the caller owns the
// transform `m`. Local frames: x along a building's long axis (its "east"), y up, z across ("south").
//
// What the port adds to the prototype:
// - every triangle gets an atlas cell: blocks use the current cell (MARBLE by default, `withCell`
//   changes it), fluted facets FLUTE, triglyphs TRIGLYPH, theatre treads SEATS, the stoa's roof TILES;
// - `setFlood` names the monument the next builders belong to, so each triangle's aLit.y carries the
//   night floodlight (CITY.md 3.1: strength x (1 at the foot -> 0.35 at the cornice) x facing);
// - `propylaia` and `pictureHall` default to a 27 m clear passage (D3);
// - the temples' `cella` builders take the caller's transform (the prototype ignored it);
// - `stoa(..., upper = false)` leaves out the upper storey (Low).

import * as THREE from 'three';
import { CELL, type Baker, type BakeOpts, type Cell } from './geo';

export type Colour = THREE.ColorRepresentation | ((x: number, y: number, z: number) => THREE.ColorRepresentation);
const v3 = () => new THREE.Vector3();

/** A deterministic 0..1 hash (the prototype's). */
export function hash(x: number, y: number, z = 0): number {
  const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453;
  return s - Math.floor(s);
}

// ---------- the bake state: the current cell, uv scale and floodlight ----------

/** The floodlight of one monument (world space): lights in a ring round (x, z) (round the segment
 *  x - hx .. x + hx for a long building), the foot at y0, the cornice at y1. Within `inner` metres of
 *  that centre, faces turned inwards read as the cella (x 0.15). */
export interface Flood { x: number; z: number; y0: number; y1: number; strength: number; inner?: number; hx?: number }

const S: { cell: Cell; uv: number; flood: Flood | null } = { cell: CELL.MARBLE, uv: 2, flood: null };

/** The floodlight for the builders that follow (null: none). */
export function setFlood(f: Flood | null): void { S.flood = f; }

/** Runs `f` with every triangle it bakes in cell `cell` (and uv scale `uv`, metres per repeat). */
export function withCell<T>(cell: Cell, f: () => T, uv = S.uv): T {
  const oc = S.cell, ou = S.uv;
  S.cell = cell; S.uv = uv;
  try { return f(); } finally { S.cell = oc; S.uv = ou; }
}

const _col = new THREE.Color();
const _o: BakeOpts = { cell: CELL.MARBLE, uvScale: 2, lit: [-1, 0] };
const _lit: [number, number] = [-1, 0];
const _fa = new THREE.Vector3(), _fb = new THREE.Vector3(), _fn = new THREE.Vector3();

/** The floodlight strength baked on a triangle at (cx, cy, cz) facing n (CITY.md 3.1). */
export function floodAt(cx: number, cy: number, cz: number, n: THREE.Vector3, f: Flood | null = S.flood): number {
  if (!f || f.strength <= 0) return 0;
  const t = Math.min(1, Math.max(0, (cy - f.y0) / Math.max(0.1, f.y1 - f.y0)));
  const height = 1 - 0.65 * t;
  let facing: number;
  if (n.y > 0.7) facing = 0.55;
  else if (n.y < -0.7) facing = 0.1;
  else {
    const hx = f.hx ?? 0, dx = cx - Math.min(f.x + hx, Math.max(f.x - hx, cx)), dz = cz - f.z, d = Math.hypot(dx, dz), h = Math.hypot(n.x, n.z);
    const dot = d > 0.5 && h > 1e-4 ? (n.x * dx + n.z * dz) / (d * h) : 1;
    facing = dot < 0 ? 0 : 0.35 + 0.65 * dot;
    if (f.inner && d < f.inner && dot < 0.2) facing = 0.15;
  }
  return f.strength * height * facing;
}

function emit(b: Baker, a: THREE.Vector3, bb: THREE.Vector3, c: THREE.Vector3, na: THREE.Vector3, nb: THREE.Vector3, nc: THREE.Vector3, colour: Colour, cell: Cell) {
  const cx = (a.x + bb.x + c.x) / 3, cy = (a.y + bb.y + c.y) / 3, cz = (a.z + bb.z + c.z) / 3;
  _col.set(typeof colour === 'function' ? colour(cx, cy, cz) : colour);
  _fn.crossVectors(_fa.subVectors(bb, a), _fb.subVectors(c, a));
  if (_fn.lengthSq() < 1e-14) return;
  _fn.normalize();
  _lit[1] = floodAt(cx, cy, cz, _fn);
  _o.cell = cell; _o.uvScale = S.uv; _o.lit = _lit;
  b.triN(a, bb, c, na, nb, nc, _col, _o);
}

const _A = new THREE.Vector3(), _B = new THREE.Vector3(), _C = new THREE.Vector3();
const _NA = new THREE.Vector3(), _NB = new THREE.Vector3(), _NC = new THREE.Vector3();

/** Bakes any geometry, moved by m, in the current cell (the prototype's Acc.add); downward faces
 *  dropped when `noBottom`. Disposes `g`. */
export function put(b: Baker, g: THREE.BufferGeometry, colour: Colour, m?: THREE.Matrix4, noBottom = false, cell: Cell = S.cell): void {
  const geo = g.index ? g.toNonIndexed() : g;
  if (geo !== g) g.dispose();
  if (!geo.getAttribute('normal')) geo.computeVertexNormals();
  if (m) geo.applyMatrix4(m);
  const p = geo.getAttribute('position') as THREE.BufferAttribute, n = geo.getAttribute('normal') as THREE.BufferAttribute;
  for (let t = 0; t + 2 < p.count; t += 3) {
    if (noBottom && n.getY(t) < -0.98 && n.getY(t + 1) < -0.98 && n.getY(t + 2) < -0.98) continue;
    _A.fromBufferAttribute(p, t); _B.fromBufferAttribute(p, t + 1); _C.fromBufferAttribute(p, t + 2);
    _NA.fromBufferAttribute(n, t); _NB.fromBufferAttribute(n, t + 1); _NC.fromBufferAttribute(n, t + 2);
    emit(b, _A, _B, _C, _NA, _NB, _NC, colour, cell);
  }
  geo.dispose();
}

/** One triangle with its own vertex normals (world space), wound to agree with them. */
export function tri(b: Baker, a: THREE.Vector3, bb: THREE.Vector3, c: THREE.Vector3, na: THREE.Vector3, nb: THREE.Vector3, nc: THREE.Vector3, colour: Colour, cell: Cell = S.cell): void {
  _fn.crossVectors(_fa.subVectors(bb, a), _fb.subVectors(c, a));
  const sx = na.x + nb.x + nc.x, sy = na.y + nb.y + nc.y, sz = na.z + nb.z + nc.z;
  if (_fn.x * sx + _fn.y * sy + _fn.z * sz < 0) emit(b, a, c, bb, na, nc, nb, colour, cell);
  else emit(b, a, bb, c, na, nb, nc, colour, cell);
}

// ---------- transforms ----------
const M = () => new THREE.Matrix4();
export const T = (x: number, y: number, z: number) => M().makeTranslation(x, y, z);
export const RY = (a: number) => M().makeRotationY(a);
export const RZ = (a: number) => M().makeRotationZ(a);
export const RX = (a: number) => M().makeRotationX(a);
export const mul = (...ms: THREE.Matrix4[]) => ms.reduce((a, b) => a.multiply(b), M());

// ---------- palette (vertex colours; the atlas cell adds the pattern) ----------
export const PAL = {
  marble: '#e9dcc4', marbleWarm: '#e2c9a2', marbleNew: '#f1ebdf', marbleDark: '#b8a888', poros: '#c9b28c',
  whitewash: '#f4f1ea', whitewashShade: '#e6e1d6', blue: '#1f5fa8', blueDeep: '#173f78', door: '#2a5d9c',
  terracotta: '#b75b3a', tileDark: '#8e4630', timber: '#6b4a30', canvas: '#f3eee2', glass: '#2b3a4a',
  ochre: '#d9a560', pink: '#d8a0a0', iron: '#2b2d31', rope: '#8a7a60', lava: '#4a2f28', drystone: '#9b8e7c',
};

/** Marble with a per-block tone: drums and courses differ a little, new restoration blocks whiter. */
export function marble(base: string, seed = 0, course = 1.0, newShare = 0.08): Colour {
  const b = new THREE.Color(base), warm = new THREE.Color(PAL.marbleWarm), fresh = new THREE.Color(PAL.marbleNew);
  const out = new THREE.Color();
  return (x, y, z) => {
    const h = hash(Math.floor(x / 1.7) + seed, Math.floor(y / course), Math.floor(z / 1.7));
    out.copy(b).lerp(warm, 0.15 + 0.35 * h);
    if (h > 1 - newShare) out.copy(fresh);
    // a little darker low down (soil, weather)
    out.multiplyScalar(0.92 + 0.08 * Math.min(1, Math.max(0, (y + 1) / 4)));
    return out.getHex();
  };
}

// ---------- primitives ----------

const _bm = new THREE.Matrix4(), _bs = new THREE.Vector3();
/**
 * A box w x h x d standing on its base centre. Two forms:
 * - `box(b, w, h, d, m, colour, noBottom = true)`: the prototype's, moved by `m`;
 * - `box(b, w, h, d, x, y, z, colour, opts?, rot = 0)`: the freeze stub's, at (x, y, z) turned `rot`.
 */
export function box(b: Baker, w: number, h: number, d: number, m: THREE.Matrix4, colour: Colour, noBottom?: boolean): void;
export function box(b: Baker, w: number, h: number, d: number, x: number, y: number, z: number, colour: string, o?: BakeOpts, rot?: number): void;
export function box(b: Baker, w: number, h: number, d: number, a: THREE.Matrix4 | number, c: Colour | number, e?: boolean | number, f?: string, o?: BakeOpts, rot = 0): void {
  if (typeof a === 'number') {
    _bm.makeRotationY(rot).scale(_bs.set(w, h, d)).setPosition(a, c as number, e as number);
    const g = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    b.add(g, f as string, _bm, o);
    g.dispose();
    return;
  }
  put(b, new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), c as Colour, a, e === undefined ? true : (e as boolean));
}

/**
 * A fluted shaft standing on y = 0: `flutes` flat facets whose vertex normals tilt towards each facet's
 * middle, so every facet shades like a concave flute and the arrises between them read as sharp
 * lines in raking light, for the triangles of a plain polygon. r0/r1: radius at the foot/top.
 */
export function flutedShaft(b: Baker, m: THREE.Matrix4, r0: number, r1: number, h: number, flutes: number, segs: number, colour: Colour, tilt = 0.55, entasis = 0.012) {
  const nm = new THREE.Matrix3().getNormalMatrix(m);
  const rad = (y: number) => r0 + (r1 - r0) * (y / h) + entasis * Math.sin(Math.PI * Math.min(1, y / h)) * r0;
  const slope = (r0 - r1) / h;
  const P = (a: number, y: number) => v3().set(rad(y) * Math.cos(a), y, rad(y) * Math.sin(a)).applyMatrix4(m);
  const N = (a: number, side: number) => {
    // radial, tilted towards the facet's middle (side +1: towards increasing angle)
    const c = Math.cos(tilt), s = Math.sin(tilt) * side;
    return v3().set(Math.cos(a) * c - Math.sin(a) * s, slope, Math.sin(a) * c + Math.cos(a) * s).applyMatrix3(nm).normalize();
  };
  // the flute cell's light-dark-light runs across each facet: about one repeat per facet width
  const uv = Math.max(0.05, (2 * Math.PI * r0) / flutes);
  withCell(CELL.FLUTE, () => {
    for (let j = 0; j < segs; j++) {
      const y0 = (h * j) / segs, y1 = (h * (j + 1)) / segs;
      for (let k = 0; k < flutes; k++) {
        const a0 = (2 * Math.PI * k) / flutes, a1 = (2 * Math.PI * (k + 1)) / flutes;
        const A = P(a0, y0), B = P(a1, y0), C = P(a1, y1), D = P(a0, y1);
        const na = N(a0, 1), nb = N(a1, -1);
        tri(b, A, C, B, na, nb, nb, colour);
        tri(b, A, D, C, na, na, nb, colour);
      }
    }
  }, uv);
}

/** A Doric column on y = 0: fluted shaft, echinus, abacus. `lod` 0 near, 1 far (octagon, no flutes). */
export function doricColumn(b: Baker, m: THREE.Matrix4, H: number, D: number, topD: number, flutes: number, colour: Colour, lod: 0 | 1 = 0, broken = 1) {
  const capH = H * 0.083, abW = topD * 1.38, abH = capH * 0.42, echH = capH - abH;
  const shaftH = H - capH;
  const standH = broken * H;
  if (lod) {
    const h = Math.min(shaftH, standH);
    put(b, new THREE.CylinderGeometry((D / 2) * (1 - (1 - topD / D) * (h / shaftH)), D / 2, h, 8, 1, true).translate(0, h / 2, 0), colour, m, false, CELL.FLUTE);
    if (broken >= 1) {
      put(b, new THREE.CylinderGeometry(abW * 0.55, topD / 2, echH, 8, 1, true).translate(0, shaftH + echH / 2, 0), colour, m);
      box(b, abW, abH, abW, mul(m.clone(), T(0, shaftH + echH, 0)), colour);
    }
    return;
  }
  const h = Math.min(shaftH, standH);
  const segs = Math.max(1, Math.round((h / shaftH) * 2));
  const rTop = (D / 2) * (1 - (1 - topD / D) * (h / shaftH));
  flutedShaft(b, m, D / 2, rTop, h, flutes, segs, colour);
  if (broken < 1) {
    // a broken top: a slightly tilted cap
    put(b, new THREE.CircleGeometry(rTop, flutes).rotateX(-Math.PI / 2).rotateZ(0.12).translate(0, h, 0), colour, m);
    return;
  }
  const prof = [new THREE.Vector2(topD / 2 * 0.98, 0), new THREE.Vector2(abW * 0.40, echH * 0.6), new THREE.Vector2(abW * 0.5, echH)];
  put(b, new THREE.LatheGeometry(prof, flutes).translate(0, shaftH, 0), colour, m);
  box(b, abW, abH, abW, mul(m.clone(), T(0, shaftH + echH, 0)), colour, false);
}

/** An Ionic column on y = 0: moulded base, fluted shaft, capital with two volute rolls (facing ±z). */
export function ionicColumn(b: Baker, m: THREE.Matrix4, H: number, D: number, colour: Colour, lod: 0 | 1 = 0) {
  const baseH = D * 0.5, capH = D * 0.62, shaftH = H - baseH - capH, r = D / 2;
  const seg = lod ? 8 : 16;
  if (!lod) {
    const prof = [new THREE.Vector2(r * 1.45, 0), new THREE.Vector2(r * 1.45, baseH * 0.3), new THREE.Vector2(r * 1.2, baseH * 0.55), new THREE.Vector2(r * 1.05, baseH)];
    put(b, new THREE.LatheGeometry(prof, seg), colour, m);
    flutedShaft(b, mul(m.clone(), T(0, baseH, 0)), r, r * 0.86, shaftH, 24, 2, colour, 0.5, 0.008);
  } else {
    put(b, new THREE.CylinderGeometry(r * 1.4, r * 1.45, baseH, seg, 1, true).translate(0, baseH / 2, 0), colour, m);
    put(b, new THREE.CylinderGeometry(r * 0.86, r, shaftH, seg, 1, true).translate(0, baseH + shaftH / 2, 0), colour, m, false, CELL.FLUTE);
  }
  const y = baseH + shaftH;
  // echinus ring, canalis block, volute rolls, thin abacus
  put(b, new THREE.CylinderGeometry(r * 1.05, r * 0.9, capH * 0.35, seg, 1, true).translate(0, y + capH * 0.175, 0), colour, m);
  box(b, D * 1.9, capH * 0.4, D * 0.95, mul(m.clone(), T(0, y + capH * 0.3, 0)), colour);
  if (!lod) for (const s of [-1, 1]) {
    put(b, new THREE.CylinderGeometry(capH * 0.36, capH * 0.36, D * 1.0, 12).rotateX(Math.PI / 2).translate(s * D * 0.85, y + capH * 0.42, 0), colour, m);
  }
  box(b, D * 1.4, capH * 0.18, D * 1.4, mul(m.clone(), T(0, y + capH * 0.72, 0)), colour, false);
}

/** A maiden column (caryatid) on y = 0, about 2.3 m tall with her capital: robe, body, head, basket. */
export function maiden(b: Baker, m: THREE.Matrix4, colour: Colour, lod: 0 | 1 = 0) {
  const seg = lod ? 6 : 12;
  const p = [[0.34, 0], [0.33, 0.12], [0.3, 0.9], [0.27, 1.05], [0.2, 1.22], [0.24, 1.42], [0.25, 1.62], [0.13, 1.72], [0.07, 1.74], [0.0, 1.75]];
  const body = new THREE.LatheGeometry(p.map(([a, c]) => new THREE.Vector2(a, c)), seg).scale(1, 1, 0.72);
  put(b, body, colour, m);
  put(b, new THREE.SphereGeometry(0.13, seg, lod ? 4 : 8).scale(1, 1.15, 1).translate(0, 1.86, 0), colour, m);
  // braids down the back, the basket (kalathos), echinus and abacus
  if (!lod) put(b, new THREE.CylinderGeometry(0.05, 0.08, 0.5, 6).translate(0, 1.6, -0.1), colour, m);
  put(b, new THREE.CylinderGeometry(0.17, 0.12, 0.22, seg, 1, true).translate(0, 2.06, 0), colour, m);
  put(b, new THREE.CylinderGeometry(0.3, 0.17, 0.1, seg, 1, true).translate(0, 2.22, 0), colour, m);
  box(b, 0.62, 0.08, 0.62, mul(m.clone(), T(0, 2.27, 0)), colour, false);
}

/**
 * The part of a pediment (width w across local z, rise h, depth d along local x, on y = 0) between
 * z0 and z1: the tympanum set back 0.25 m and a raking cornice slab along its sloping top. The whole
 * pediment is z0 = -w/2, z1 = w/2; a gateway split by a road keeps only its two outer parts.
 */
export function pedimentPart(b: Baker, m: THREE.Matrix4, w: number, h: number, d: number, z0: number, z1: number, colour: Colour, overhang = 0.4) {
  const y = (z: number) => h * (1 - Math.abs(z) / (w / 2));
  const pts: [number, number][] = [[z0, 0], [z1, 0], [z1, y(z1)]];
  if (z0 < 0 && z1 > 0) pts.push([0, h]);
  pts.push([z0, y(z0)]);
  // shape x = -z, because rotateY(pi/2) sends shape x to world -z
  const s = new THREE.Shape(pts.map(([z, yy]) => new THREE.Vector2(-z, yy)));
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 0.5, bevelEnabled: false }).translate(0, 0, -(d - 0.5) / 2).rotateY(Math.PI / 2);
  put(b, g, colour, m);
  // raking cornice slabs, one per sloping edge
  const edges: [number, number][] = z0 < 0 && z1 > 0 ? [[z0, 0], [0, z1]] : [[z0, z1]];
  for (const [a, c] of edges) {
    const ya = y(a), yb = y(c), len = Math.hypot(c - a, yb - ya) + (Math.abs(a) > w / 2 - 0.01 || Math.abs(c) > w / 2 - 0.01 ? overhang : 0);
    const th = Math.atan2(yb - ya, c - a);
    put(b, new THREE.BoxGeometry(d + overhang, 0.5, len).rotateX(-th).translate(0, (ya + yb) / 2 + 0.22, (a + c) / 2), colour, m);
  }
}

export function pediment(b: Baker, m: THREE.Matrix4, w: number, h: number, d: number, colour: Colour, overhang = 0.4) {
  pedimentPart(b, m, w, h, d, -w / 2, w / 2, colour, overhang);
}

// ---------- the Doric temple (the Parthenon, the Temple of Helios) ----------

export type Side = 'E' | 'W' | 'N' | 'S';
export interface TempleSpec {
  nFront: number; nSide: number;
  colH: number; colD: number; topD: number; flutes: number;
  axFront: number; axSide: number;
  steps: [number, number][]; // [height, tread] from the bottom
  arch: number; frieze: number; cornice: number; overhang: number;
  pedRise: number;
  pediments: Record<'E' | 'W', boolean>;
  /** how much of a column stands (0 gone, its drums scattered; 1 complete) */
  standing(side: Side, k: number): number;
  /** an entablature bay between two complete columns */
  beam(side: Side, bay: number): boolean;
  marble: Colour;
  /** the cella's ruin, in the temple's frame `m`, on the stylobate at `base` */
  cella?: (b: Baker, m: THREE.Matrix4, base: number, lod: 0 | 1) => void;
  triglyphs: boolean;
  seed: number;
}

/** Column positions round the peristyle: corners belong to the fronts. k counts from the west (flanks)
 *  or the north (fronts). */
export function peristyle(s: TempleSpec) {
  const Lc = (s.nSide - 1) * s.axSide, Wc = (s.nFront - 1) * s.axFront;
  const out: { side: Side; k: number; x: number; z: number }[] = [];
  for (let k = 0; k < s.nFront; k++) {
    out.push({ side: 'W', k, x: -Lc / 2, z: -Wc / 2 + k * s.axFront });
    out.push({ side: 'E', k, x: Lc / 2, z: -Wc / 2 + k * s.axFront });
  }
  for (let k = 1; k < s.nSide - 1; k++) {
    out.push({ side: 'N', k, x: -Lc / 2 + k * s.axSide, z: -Wc / 2 });
    out.push({ side: 'S', k, x: -Lc / 2 + k * s.axSide, z: Wc / 2 });
  }
  return { cols: out, Lc, Wc };
}

/** A Doric peripteral temple; returns its stylobate level, its top, and its column-centre extents. */
export function doricTemple(b: Baker, m: THREE.Matrix4, s: TempleSpec, lod: 0 | 1 = 0) {
  const { cols, Lc, Wc } = peristyle(s);
  // crepidoma: steps up to the stylobate; the lowest course carries on down as a foundation
  let y = 0;
  const edge = s.colD * 0.75; // stylobate margin outside the column centres
  const tread = s.steps.reduce((a, [, t]) => a + t, 0);
  let grow = tread;
  for (const [h, t] of s.steps) {
    const L = Lc + 2 * edge + 2 * grow, W = Wc + 2 * edge + 2 * grow;
    const foot = y === 0 ? 2.0 : 0; // foundation below the ground line
    const last = grow - t <= 1e-6;
    withCell(last ? CELL.PAVING : CELL.MARBLE_OLD, () => box(b, L, h + foot, W, mul(m.clone(), T(0, y - foot, 0)), s.marble), 3);
    y += h;
    grow -= t;
  }
  const base = y;
  // columns
  const fullCol = (side: Side, k: number) => {
    // corner columns are shared: the flank's end columns are the fronts' corners
    if ((side === 'N' || side === 'S') && (k === 0 || k === s.nSide - 1)) {
      const front: Side = k === 0 ? 'W' : 'E';
      return s.standing(front, side === 'N' ? 0 : s.nFront - 1);
    }
    return s.standing(side, k);
  };
  for (const c of cols) {
    const st = s.standing(c.side, c.k);
    if (st <= 0) {
      // fallen: its drums lie beside the stylobate, rolled outwards
      if (lod) continue;
      const out = c.side === 'S' ? 1 : c.side === 'N' ? -1 : 0, outx = c.side === 'E' ? 1 : c.side === 'W' ? -1 : 0;
      const drums = Math.round(s.colH / 1.15);
      for (let d = 0; d < drums; d++) {
        if (hash(c.x + d, c.z, s.seed) < 0.35) continue; // some were carted away
        const r = (s.colD / 2) * (1 - 0.2 * (d / drums));
        const dist = Wc / 2 + edge + tread + 1.2 + d * 1.25 + hash(d, c.x) * 2;
        const yaw = (hash(c.x, d) - 0.5) * 1.2;
        const px = outx ? c.x + outx * (dist - Wc / 2 + Lc / 2 - Lc / 2) : c.x + (hash(d, c.z, 3) - 0.5) * 6;
        const pz = out ? out * dist : c.z + (hash(d, c.z, 5) - 0.5) * 6;
        put(b, new THREE.CylinderGeometry(r, r, 1.1, s.flutes).rotateZ(Math.PI / 2).rotateY(yaw).translate(px, r - 0.15 - base, pz), s.marble, mul(m.clone(), T(0, base, 0)), false, CELL.MARBLE_OLD);
      }
      continue;
    }
    doricColumn(b, mul(m.clone(), T(c.x, base, c.z)), s.colH, s.colD, s.topD, s.flutes, s.marble, lod, st);
  }
  // entablature, bay by bay where both columns stand complete
  const eY = base + s.colH, A = s.arch, F = s.frieze, C = s.cornice, depth = s.topD * 1.38;
  const bay = (x0: number, z0: number, x1: number, z1: number, ends: [boolean, boolean]) => {
    const along = Math.abs(x1 - x0) > 0.01 ? 'x' : 'z';
    const len = Math.hypot(x1 - x0, z1 - z0) + (ends[0] ? depth / 2 : 0) + (ends[1] ? depth / 2 : 0);
    const shift = ((ends[1] ? depth / 2 : 0) - (ends[0] ? depth / 2 : 0)) / 2;
    const cx = (x0 + x1) / 2 + (along === 'x' ? Math.sign(x1 - x0) * shift : 0);
    const cz = (z0 + z1) / 2 + (along === 'z' ? Math.sign(z1 - z0) * shift : 0);
    const rot = along === 'x' ? 0 : Math.PI / 2;
    const mm = (yy: number) => mul(m.clone(), T(cx, yy, cz), RY(rot));
    box(b, len, A, depth, mm(eY), s.marble, false);
    box(b, len, F, depth * 0.96, mm(eY + A), s.marble);
    box(b, len + 2 * (ends[0] || ends[1] ? s.overhang : 0), C, depth + 2 * s.overhang, mm(eY + A + F), s.marble, false);
    // triglyphs: two a bay, standing proud of the frieze on its outer face
    if (s.triglyphs && !lod) {
      const outward = along === 'x' ? (cz > 0 ? 1 : -1) : (cx > 0 ? 1 : -1);
      const n = 2, step = Math.hypot(x1 - x0, z1 - z0) / n;
      withCell(CELL.TRIGLYPH, () => {
        for (let k = 0; k <= n; k++) {
          if (k === n && !ends[1]) continue;
          const t = -Math.hypot(x1 - x0, z1 - z0) / 2 + k * step;
          const tx = along === 'x' ? (x0 + x1) / 2 + Math.sign(x1 - x0) * t : cx + outward * (depth * 0.48);
          const tz = along === 'x' ? cz + outward * (depth * 0.48) : (z0 + z1) / 2 + Math.sign(z1 - z0) * t;
          box(b, along === 'x' ? F * 0.62 : 0.12, F * 0.98, along === 'x' ? 0.12 : F * 0.62, mul(m.clone(), T(tx, eY + A, tz)), PAL.marbleWarm);
        }
      }, 0.84);
    }
  };
  const ring: { side: Side; pts: { x: number; z: number; ok: boolean }[] }[] = [];
  const P = (side: Side) => cols.filter((c) => c.side === side).sort((a, c) => (a.x - c.x) || (a.z - c.z));
  for (const side of ['N', 'S'] as Side[]) {
    const z = side === 'N' ? -Wc / 2 : Wc / 2;
    const pts = [{ x: -Lc / 2, z, ok: fullCol(side, 0) >= 1 }, ...P(side).map((c) => ({ x: c.x, z, ok: fullCol(side, c.k) >= 1 })), { x: Lc / 2, z, ok: fullCol(side, s.nSide - 1) >= 1 }];
    ring.push({ side, pts });
  }
  for (const side of ['W', 'E'] as Side[]) ring.push({ side, pts: P(side).map((c) => ({ x: c.x, z: c.z, ok: fullCol(side, c.k) >= 1 })) });
  for (const { side, pts } of ring) {
    for (let k = 0; k + 1 < pts.length; k++) {
      if (!pts[k].ok || !pts[k + 1].ok || !s.beam(side, k)) continue;
      bay(pts[k].x, pts[k].z, pts[k + 1].x, pts[k + 1].z, [k === 0, k + 2 === pts.length]);
    }
  }
  // pediments over complete fronts
  const pTop = eY + A + F + C;
  for (const end of ['W', 'E'] as const) {
    if (!s.pediments[end]) continue;
    const x = end === 'E' ? Lc / 2 : -Lc / 2;
    pediment(b, mul(m.clone(), T(x, pTop, 0)), Wc + depth + 2 * s.overhang, s.pedRise, depth, s.marble, s.overhang);
  }
  s.cella?.(b, m, base, lod);
  return { base, top: pTop + s.pedRise, Lc, Wc };
}

// ---------- the two temples ----------

/** The Parthenon (Doric octastyle, 8 x 17), at its true size, ruined: six south columns fallen. */
export function parthenonSpec(): TempleSpec {
  const fallenS = new Set([6, 7, 8, 9, 10, 11]);
  return {
    nFront: 8, nSide: 17, colH: 10.43, colD: 1.905, topD: 1.48, flutes: 20,
    axFront: 4.14, axSide: 4.22, steps: [[0.51, 0.7], [0.51, 0.7], [0.51, 0.7]],
    arch: 1.35, frieze: 1.35, cornice: 0.6, overhang: 0.45, pedRise: 3.45,
    pediments: { W: true, E: true },
    standing: (side, k) => (side === 'S' && fallenS.has(k) ? 0 : 1),
    beam: () => true,
    marble: marble(PAL.marble, 1, 1.15),
    triglyphs: true, seed: 1,
    cella: (b, m, base, lod) => {
      const mm = (x: number, y: number, z: number) => mul(m.clone(), T(x, base + y, z));
      const c = marble(PAL.marble, 7, 0.55);
      withCell(CELL.ASHLAR, () => {
        // low courses of the cella walls (21.7 x 59 m), a few taller stretches
        for (const z of [-10.4, 10.4]) {
          for (let x = -27; x < 27; x += 6) {
            const h = 0.9 + (hash(x, z) < 0.25 ? 2.6 : hash(x, z, 2) * 0.8);
            box(b, 5.95, h, 1.2, mm(x + 3, 0, z), c);
          }
        }
        // the west cross wall still stands to the beams' height, its great door open
        box(b, 1.4, 9.6, 6.6, mm(-20.5, 0, -7.4), c);
        box(b, 1.4, 9.6, 6.6, mm(-20.5, 0, 7.4), c);
        box(b, 1.4, 1.8, 8.2, mm(-20.5, 7.8, 0), c);
      }, 2.4);
      // the inner porches: six prostyle columns at each end (west complete, east as stumps)
      for (let k = 0; k < 6; k++) {
        const z = -9.0 + k * 3.6;
        doricColumn(b, mm(-25.2, 0.7, z), 9.6, 1.65, 1.3, 20, PAL.marble, lod, 1);
        if (!lod) doricColumn(b, mm(25.2, 0.7, z), 9.6, 1.65, 1.3, 20, PAL.marble, lod, 0.12 + 0.2 * hash(k, 1));
      }
      box(b, 2.0, 1.25, 20.0, mm(-25.2, 10.3, 0), c, false);
      withCell(CELL.PAVING, () => {
        box(b, 4.0, 0.7, 23.0, mm(-25.2, 0, 0), c);
        box(b, 4.0, 0.7, 23.0, mm(25.2, 0, 0), c);
      }, 3);
    },
  };
}

/** The Temple of Helios (after Sounion, scaled x1.5): Doric 6 x 13, 16 flutes, 16 columns standing. */
export function heliosSpec(): TempleSpec {
  const stand: Record<Side, Set<number>> = {
    E: new Set([0, 1, 2, 3, 4, 5]),
    N: new Set([8, 9, 10, 11]),
    S: new Set([9, 10, 11]),
    W: new Set([0, 2, 3]),
  };
  return {
    nFront: 6, nSide: 13, colH: 9.15, colD: 1.5, topD: 1.17, flutes: 16,
    axFront: 3.74, axSide: 3.77, steps: [[0.42, 0.6], [0.42, 0.6], [0.42, 0.6]],
    arch: 1.05, frieze: 1.05, cornice: 0.45, overhang: 0.35, pedRise: 2.4,
    pediments: { W: false, E: false },
    standing: (side, k) => (stand[side].has(k) ? 1 : side === 'W' || side === 'E' ? 0 : 0.04 + 0.22 * hash(k, side.charCodeAt(0))),
    beam: (side, k) => side === 'E' || (side === 'N' && k >= 8) || (side === 'S' && k >= 9) || (side === 'W' && k === 2),
    marble: marble('#e8dcc6', 3, 1.05, 0.04),
    triglyphs: true, seed: 3,
    cella: (b, m, base) => {
      const c = marble('#e3d5bb', 9, 0.5, 0);
      const mm = (x: number, z: number) => mul(m.clone(), T(x, base, z));
      withCell(CELL.ASHLAR, () => {
        box(b, 30, 0.8, 1.0, mm(0, -4.6), c);
        box(b, 30, 1.1, 1.0, mm(0, 4.6), c);
        box(b, 1.0, 0.8, 9.2, mm(-15, 0), c);
        // the pronaos' antae: two short wall ends at the east, standing to 4 m
        box(b, 2.2, 4.2, 1.0, mm(13.6, -4.6), c);
        box(b, 2.2, 3.1, 1.0, mm(13.6, 4.6), c);
      }, 2.4);
    },
  };
}

// ---------- the Propylaia (a gate the road passes through, at road scale) ----------

/** Two halves either side of a road `clear` metres wide (inner column faces), each with a Doric front
 *  of 3 columns, a roofed hall with 2 Ionic columns along the road, a Doric back of 3, a side wall,
 *  and a broken half-pediment rising towards the gap. Local x along the road (uphill), z across. */
export function propylaia(b: Baker, m: THREE.Matrix4, clear = 27, rise = 1.8, lod: 0 | 1 = 0) {
  const H = 9.5, D = 1.7, topD = 1.32, ax = 4.3, depthX = 18;
  const c = marble(PAL.marble, 11, 1.1);
  const capW = topD * 1.38;
  // the great stair: five marble steps across the whole west front, cut where the road climbs through
  // (its inner end 1.2 m inside the column faces, so it clears the curving corridor by 2.5 m)
  withCell(CELL.PAVING, () => {
    for (const side of [-1, 1]) for (let k = 0; k < 5; k++) {
      const z0 = clear / 2 - 1.2, z1 = clear / 2 + 3 * ax + D + 6 - k * 0.6;
      box(b, 2.0 + (4 - k) * 0.9, 0.2 * (k + 1) + 1.0, z1 - z0, mul(m.clone(), T(-1.5 - (4 - k) * 0.45 - 1.0, -1.0, side * (z0 + z1) / 2)), c);
    }
  }, 3);
  for (const side of [-1, 1]) {
    const zIn = side * (clear / 2 + D / 2);
    const zs = [0, 1, 2].map((k) => zIn + side * k * ax);
    const zOut = zs[2] + side * (D / 2 + 0.75);
    // stylobates (front and back levels) and the side wall
    withCell(CELL.PAVING, () => {
      for (const [x0, x1, y] of [[-1.5, 9, 0], [9, depthX + 1.5, rise]] as [number, number, number][]) {
        box(b, x1 - x0, 1.0 + y + 1.5, Math.abs(zOut - zIn) + D + 1.6, mul(m.clone(), T((x0 + x1) / 2, -1.5, (zIn + zOut) / 2)), c);
      }
    }, 3);
    const lvl = (x: number) => 1.0 + (x > 9 ? rise : 0);
    for (const x of [0, depthX]) for (const z of zs) doricColumn(b, mul(m.clone(), T(x, lvl(x), z)), H, D, topD, 20, c, lod);
    for (const x of [6, 12]) ionicColumn(b, mul(m.clone(), T(x, lvl(x), zIn)), H + 0.6 - (x > 9 ? rise : 0) + 0.0, 1.05, c, lod);
    withCell(CELL.ASHLAR, () => box(b, depthX + 3, H + 3.2, 1.3, mul(m.clone(), T(depthX / 2, lvl(0), zOut + side * 0.4)), c), 2.4);
    // entablature on both fronts and along the road side, a flat coffered roof slab over the hall
    const eY = (x: number) => lvl(x) + H;
    for (const x of [0, depthX]) {
      box(b, capW, 1.25, Math.abs(zOut - zIn) + capW, mul(m.clone(), T(x, eY(x), (zIn + zOut) / 2)), c, false);
      box(b, capW * 0.96, 1.25, Math.abs(zOut - zIn) + capW, mul(m.clone(), T(x, eY(x) + 1.25, (zIn + zOut) / 2)), c);
      box(b, capW + 0.8, 0.55, Math.abs(zOut - zIn) + capW + 0.8, mul(m.clone(), T(x, eY(x) + 2.5, (zIn + zOut) / 2)), c, false);
    }
    box(b, depthX + capW, 1.2, capW, mul(m.clone(), T(depthX / 2, eY(depthX) + 0.3, zIn)), c, false);
    box(b, depthX - capW, 0.5, Math.abs(zOut - zIn) - 0.6, mul(m.clone(), T(depthX / 2, eY(depthX) + 2.0, (zIn + zOut) / 2)), c);
    // the west pediment, broken where the road passes: each wing keeps its outer part, the raking
    // cornice climbing towards the gap and stopping short of it
    const Wp = 2 * Math.abs(zOut) + capW, hp = Wp * 0.125;
    const za = side > 0 ? Math.abs(zIn) - D / 2 - 0.6 : -Wp / 2, zb = side > 0 ? Wp / 2 : -(Math.abs(zIn) - D / 2 - 0.6);
    pedimentPart(b, mul(m.clone(), T(0, eY(0) + 3.05, 0)), Wp, hp, capW + 0.4, za, zb, c, 0.4);
  }
}

/** The picture hall (north wing): a hall with a porch of three small Doric columns between wall ends,
 *  facing the road across the approach. side -1: north of the road (local -z). */
export function pictureHall(b: Baker, m: THREE.Matrix4, side: -1 | 1, clear = 27, lod: 0 | 1 = 0) {
  const c = marble(PAL.marble, 15, 1.0), z0 = side * (clear / 2 + 1.4), zb = side * (clear / 2 + 12);
  withCell(CELL.PAVING, () => box(b, 14, 2.4, Math.abs(zb - z0) + 2, mul(m.clone(), T(-11, -1.5, (z0 + zb) / 2)), c), 3);
  for (const x of [-14.5, -11, -7.5]) doricColumn(b, mul(m.clone(), T(x, 0.9, z0)), 6.6, 1.15, 0.9, 20, c, lod);
  withCell(CELL.ASHLAR, () => {
    for (const x of [-17.6, -4.4]) box(b, 1.2, 6.6, 3.2, mul(m.clone(), T(x, 0.9, z0 + side * 1.2)), c);
    box(b, 14.4, 7.0, 1.0, mul(m.clone(), T(-11, 0.9, z0 + side * 3.4)), c);
    box(b, 1.0, 7.0, Math.abs(zb - z0), mul(m.clone(), T(-17.7, 0.9, (z0 + zb) / 2)), c);
    box(b, 1.0, 7.0, Math.abs(zb - z0), mul(m.clone(), T(-4.3, 0.9, (z0 + zb) / 2)), c);
    box(b, 14.4, 7.0, 1.0, mul(m.clone(), T(-11, 0.9, zb)), c);
  }, 2.4);
  box(b, 14.8, 1.0, 1.4, mul(m.clone(), T(-11, 7.5, z0)), c, false);
  box(b, 14.8, 0.9, 1.3, mul(m.clone(), T(-11, 8.5, z0)), c);
  box(b, 15.4, 0.45, Math.abs(zb - z0) + 1.6, mul(m.clone(), T(-11, 9.4, (z0 + zb) / 2)), c, false);
}

/** The Nike bastion: a tall ashlar block with a small Ionic temple on top (4 columns front and back). */
export function nikeBastion(b: Baker, m: THREE.Matrix4, lod: 0 | 1 = 0) {
  const c = marble(PAL.poros, 13, 0.9, 0);
  withCell(CELL.POROS, () => box(b, 15, 8.5, 12, mul(m.clone(), T(0, -1.5, 0)), c), 2.4);
  const top = 7.0, mm = marble(PAL.marble, 17, 0.9);
  withCell(CELL.PAVING, () => box(b, 9.6, 0.6, 6.4, mul(m.clone(), T(0, top, 0)), mm), 3);
  withCell(CELL.ASHLAR, () => box(b, 5.6, 4.2, 4.2, mul(m.clone(), T(0, top + 0.6, 0)), mm), 2.4);
  for (const x of [-4.2, 4.2]) for (let k = 0; k < 4; k++) ionicColumn(b, mul(m.clone(), T(x, top + 0.6, -2.4 + k * 1.6)), 4.05, 0.53, mm, lod);
  box(b, 9.4, 0.9, 5.8, mul(m.clone(), T(0, top + 4.65, 0)), mm, false);
  pediment(b, mul(m.clone(), T(4.4, top + 5.55, 0)), 5.9, 1.2, 1.0, mm, 0.25);
  pediment(b, mul(m.clone(), T(-4.4, top + 5.55, 0)), 5.9, 1.2, 1.0, mm, 0.25);
  put(b, new THREE.BoxGeometry(9.4, 0.25, 6.4).translate(0, top + 5.6, 0), PAL.marbleDark, m);
}

// ---------- the maiden temple (after the Erechtheion; maidens facing the Sacred Way) ----------

export function maidenTemple(b: Baker, m: THREE.Matrix4, lod: 0 | 1 = 0) {
  const c = marble(PAL.marble, 21, 0.6), roofC = PAL.marbleDark;
  const L = 23.5, W = 11.6, H = 8.2;
  withCell(CELL.PAVING, () => box(b, L + 2, 0.9, W + 2, mul(m.clone(), T(0, -0.6, 0)), c), 3);
  withCell(CELL.ASHLAR, () => box(b, L, H, W, mul(m.clone(), T(0, 0.3, 0)), c), 2.4);
  // a low-pitched roof of marble tiles
  const s = new THREE.Shape(); s.moveTo(-W / 2 - 0.4, 0); s.lineTo(W / 2 + 0.4, 0); s.lineTo(0, 1.9); s.closePath();
  put(b, new THREE.ExtrudeGeometry(s, { depth: L + 0.8, bevelEnabled: false }).translate(0, 0, -(L + 0.8) / 2).rotateY(Math.PI / 2).translate(0, H + 0.3, 0), roofC, m, false, CELL.MARBLE_OLD);
  // east porch: six Ionic columns and a pediment
  for (let k = 0; k < 6; k++) ionicColumn(b, mul(m.clone(), T(L / 2 + 2.6, 0.3, -5.0 + k * 2.0)), 6.6, 0.69, c, lod);
  box(b, 3.4, 1.6, W + 0.6, mul(m.clone(), T(L / 2 + 1.7, 6.9, 0)), c, false);
  pediment(b, mul(m.clone(), T(L / 2 + 1.7, 8.5, 0)), W + 0.6, 1.9, 3.4, c, 0.3);
  // the tall porch on the long side (4 x 2 Ionic columns), its own pediment
  const zN = -W / 2 - 3.2;
  for (let k = 0; k < 4; k++) for (const zz of [0, 2.4]) ionicColumn(b, mul(m.clone(), T(-L / 2 + 5 + k * 3.0, -0.3, zN + zz)), 7.6, 0.82, c, lod);
  box(b, 11.0, 1.7, 4.4, mul(m.clone(), T(-L / 2 + 9.5, 7.3, zN + 1.2)), c, false);
  pediment(b, mul(m.clone(), T(-L / 2 + 9.5, 9.0, zN + 1.2), RY(Math.PI / 2)), 11.0, 1.5, 4.4, c, 0.3);
  // the Porch of the Maidens on the same side, at the far end: a podium, six maidens, a flat roof
  const px = L / 2 - 4.2, pz = -W / 2 - 2.0;
  withCell(CELL.ASHLAR, () => box(b, 5.0, 2.6, 3.8, mul(m.clone(), T(px, 0.3, pz)), c), 2.4);
  for (let k = 0; k < 4; k++) maiden(b, mul(m.clone(), T(px - 1.8 + k * 1.2, 2.9, pz - 1.2), RY(Math.PI)), PAL.marbleNew, lod);
  for (const k of [0, 3]) maiden(b, mul(m.clone(), T(px - 1.8 + k * 1.2, 2.9, pz + 0.2), RY(Math.PI)), PAL.marbleNew, lod);
  box(b, 5.2, 0.55, 3.9, mul(m.clone(), T(px, 5.25, pz)), c, false);
  box(b, 5.4, 0.35, 4.1, mul(m.clone(), T(px, 5.8, pz)), c, false);
}

// ---------- the theatre (seats on the terrain's cone) ----------

export interface TheatreSpec { orchR: number; outerR: number; y: number; rake: number; spread: number; row: number; diazoma: number; wedges: number }

/** Seat rows round a cavea opening towards -z of its local frame (so it faces +z = south in the world),
 *  treads level with the cone at each row's back edge. The stairways are lighter strips; the
 *  diazoma a walkway. */
export function theatre(b: Baker, m: THREE.Matrix4, t: TheatreSpec, lod: 0 | 1 = 0) {
  const seg = lod ? 18 : 40;
  const half = t.spread / 2;
  const seat = marble('#d9ccb3', 31, 0.35, 0.03);
  const stair = '#efe6d4';
  const ang = (k: number) => -Math.PI / 2 - half + (t.spread * k) / seg; // centred on -z (north)
  const coneY = (r: number) => t.y + Math.max(0, r - t.orchR) * t.rake;
  const rowD = lod ? t.row * 2 : t.row;
  const nm = new THREE.Matrix3().getNormalMatrix(m);
  const nu = new THREE.Vector3(0, 1, 0).applyMatrix3(nm).normalize();
  let r = t.orchR + 1.2;
  // the front row of marble thrones on a step
  let first = true;
  withCell(CELL.SEATS, () => {
    while (r + rowD <= t.outerR + 0.01) {
      if (Math.abs(r - t.diazoma) < rowD) { r += 2.0; continue; }
      const r1 = r + rowD, yT = coneY(r1) + 0.02, yF = coneY(r) + 0.02 - (first ? 0.35 : 0);
      for (let k = 0; k < seg; k++) {
        const a0 = ang(k), a1 = ang(k + 1);
        // a stairway every seg / wedges segments: drawn lighter
        const isStair = (k % Math.round(seg / t.wedges)) === 0;
        const col = isStair ? stair : seat;
        const P = (rr: number, a: number, yy: number) => new THREE.Vector3(rr * Math.cos(a), yy, rr * Math.sin(a)).applyMatrix4(m);
        const nOut0 = new THREE.Vector3(-Math.cos(a0), 0, -Math.sin(a0)), nOut1 = new THREE.Vector3(-Math.cos(a1), 0, -Math.sin(a1));
        // the riser faces the orchestra (inwards)
        const R0 = P(r, a0, yF), R1 = P(r, a1, yF), R2 = P(r, a1, yT), R3 = P(r, a0, yT);
        const ni0 = nOut0.clone().applyMatrix3(nm).normalize(), ni1 = nOut1.clone().applyMatrix3(nm).normalize();
        tri(b, R0, R2, R1, ni0, ni1, ni1, col);
        tri(b, R0, R3, R2, ni0, ni0, ni1, col);
        // the tread
        const T0 = P(r, a0, yT), T1 = P(r, a1, yT), T2 = P(r1, a1, yT), T3 = P(r1, a0, yT);
        tri(b, T0, T1, T2, nu, nu, nu, col);
        tri(b, T0, T2, T3, nu, nu, nu, col);
      }
      first = false;
      r = r1;
    }
  }, rowD * 3);
  // the orchestra: a disc of beaten earth ringed with marble
  put(b, new THREE.RingGeometry(t.orchR, t.orchR + 1.2, lod ? 24 : 48).rotateX(-Math.PI / 2).translate(0, t.y + 0.05, 0), '#e6dccb', m, false, CELL.PAVING);
  put(b, new THREE.CircleGeometry(t.orchR, lod ? 24 : 48).rotateX(-Math.PI / 2).translate(0, t.y + 0.03, 0), '#c9a77f', m, false, CELL.FLAT);
}

/** The stage building's ruin: a low course of foundations (2.5 m at most), the proskenion's column
 *  stumps, and only at its two ends a taller pair of columns with a beam. Local frame as theatre(). */
export function stageRuin(b: Baker, m: THREE.Matrix4, y: number, lod: 0 | 1 = 0) {
  const c = marble(PAL.poros, 41, 0.6, 0);
  withCell(CELL.POROS, () => {
    box(b, 48, 1.4, 7, mul(m.clone(), T(0, y - 0.6, 20)), c);
    for (let x = -22; x <= 22; x += 6) box(b, 5.6, 0.8 + hash(x, 3) * 1.3, 1.1, mul(m.clone(), T(x, y + 0.8, 17)), c);
    for (let k = 0; k < 12; k++) {
      const x = -20 + k * 3.6;
      const end = k === 0 || k === 1 || k === 10 || k === 11;
      if (end) ionicColumn(b, mul(m.clone(), T(x, y + 0.8, 16)), 5.2, 0.55, c, lod);
      else put(b, new THREE.CylinderGeometry(0.27, 0.29, 0.6 + 1.8 * hash(k, 9), 10, 1).translate(x, y + 0.8 + (0.6 + 1.8 * hash(k, 9)) / 2, 16), c, m);
    }
    box(b, 4.6, 0.7, 1.0, mul(m.clone(), T(-18.2, y + 6.0, 16)), c, false);
    box(b, 4.6, 0.7, 1.0, mul(m.clone(), T(18.2, y + 6.0, 16)), c, false);
  }, 2.4);
}

// ---------- the stoa (two storeys, three sections stepping down the street) ----------

/** The stoa: one section per entry of `sections` (its floor level), 46.5 m each. `upper` false
 *  leaves out the upper storey's columns and parapet (CITY.md 3.3: Low). */
export function stoa(b: Baker, m: THREE.Matrix4, sections: number[], lod: 0 | 1 = 0, upper = true) {
  const secL = 46.5, D = 18, c = marble('#e4d6bd', 51, 1.0, 0.02);
  const my = m.elements[13];
  sections.forEach((y, i) => {
    const x0 = -70 + i * secL + secL / 2;
    const mm = (x: number, yy: number, z: number) => mul(m.clone(), T(x0 + x, y + yy, z));
    withCell(CELL.PAVING, () => box(b, secL, 1.0, D, mm(0, -0.8, 0), c), 3);
    // back wall with shop doors (dark openings drawn as insets), end walls
    withCell(CELL.ASHLAR, () => box(b, secL, 11.2, 1.2, mm(0, 0.2, D / 2 - 0.6), c), 2.4);
    withCell(CELL.FLAT, () => {
      for (let x = -secL / 2 + 3; x < secL / 2 - 2; x += 6) box(b, 2.2, 3.2, 0.1, mm(x, 0.2, D / 2 - 1.25), '#3a2f28');
    });
    // ground floor: plain-shafted Doric (Hellenistic), upper floor: Ionic with a parapet
    for (let x = -secL / 2 + 1.5; x < secL / 2; x += 3.1) {
      if (lod) box(b, 0.8, 5.3, 0.8, mm(x, 0.2, -D / 2 + 1), c);
      else doricColumn(b, mm(x, 0.2, -D / 2 + 1), 5.3, 0.82, 0.66, 12, c, 1);
      if (!upper) continue;
      if (!lod) ionicColumn(b, mm(x, 6.6, -D / 2 + 1), 4.3, 0.5, c, 1);
      else box(b, 0.55, 4.3, 0.55, mm(x, 6.6, -D / 2 + 1), c);
    }
    box(b, secL, 1.1, 1.6, mm(0, 5.5, -D / 2 + 1), c, false); // the beam over the ground floor
    box(b, secL, 0.25, D - 2, mm(0, 6.35, 0), c); // upper floor
    if (upper) box(b, secL, 1.0, 0.25, mm(0, 6.6, -D / 2 + 1.0), c); // parapet between the upper columns
    box(b, secL + 0.6, 0.9, 1.6, mm(0, 10.9, -D / 2 + 1), c, false);
    // pitched roof of terracotta tiles, ridge along the stoa
    const s = new THREE.Shape(); s.moveTo(-D / 2 - 0.6, 0); s.lineTo(D / 2 + 0.6, 0); s.lineTo(0, 2.6); s.closePath();
    put(b, new THREE.ExtrudeGeometry(s, { depth: secL, bevelEnabled: false }).translate(0, 0, -secL / 2).rotateY(Math.PI / 2).translate(0, 11.8, 0), (_x, yy) => (yy > 12.6 + y + my ? PAL.terracotta : PAL.tileDark), mm(0, 0, 0), false, CELL.TILES);
    withCell(CELL.ASHLAR, () => {
      for (const e of [-1, 1]) box(b, 1.2, 11.2, D, mm(e * (secL / 2 - 0.6), 0.2, 0), c);
    }, 2.4);
  });
}
