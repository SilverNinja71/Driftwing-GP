// The bay city's geometry Kit (CITY.md section 3.4): every static part of the city is written
// straight into growable typed arrays, as indexed quads and triangles, with the attributes the
// look core's materials read:
//
//   position f32x3; uv f32x2 (in cell repeats: metres / the cell's tile size, or 0..1 on cards);
//   color u8x4 (RGB: the sRGB tint; A: the atlas cell 0..63); aLight u8x2 (x the window weight,
//   y the flood weight); aSurf u8 (1 glass); aBlock u16 (block * 4 + level); aWide i8x3 (the
//   direction a vertex moves to widen a thin part; zero elsewhere). No normals: the materials are
//   flat shaded.
//
// State (`cell`, `tint`, `light`, `surf`, `block`, `level`, `wide`, the transform) applies to the
// parts added after it is set. Faces wind counter-clockwise seen from outside.

import * as THREE from 'three';
import { ATLAS_CELL, CELL_TILE } from './atlas';

export type V3 = [number, number, number];

/** sRGB hex ('#b5402c') to 0..1 sRGB floats. */
export function hex(c: string): V3 {
  const n = parseInt(c.replace('#', ''), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

class GrowF32 {
  a: Float32Array; n = 0;
  constructor(size: number) { this.a = new Float32Array(size); }
  need(k: number) {
    if (this.n + k <= this.a.length) return;
    const b = new Float32Array(Math.max(this.a.length * 2, this.n + k)); b.set(this.a); this.a = b;
  }
}
class GrowU8 {
  a: Uint8Array; n = 0;
  constructor(size: number) { this.a = new Uint8Array(size); }
  need(k: number) {
    if (this.n + k <= this.a.length) return;
    const b = new Uint8Array(Math.max(this.a.length * 2, this.n + k)); b.set(this.a); this.a = b;
  }
}
class GrowI8 {
  a: Int8Array; n = 0;
  constructor(size: number) { this.a = new Int8Array(size); }
  need(k: number) {
    if (this.n + k <= this.a.length) return;
    const b = new Int8Array(Math.max(this.a.length * 2, this.n + k)); b.set(this.a); this.a = b;
  }
}
class GrowU16 {
  a: Uint16Array; n = 0;
  constructor(size: number) { this.a = new Uint16Array(size); }
  need(k: number) {
    if (this.n + k <= this.a.length) return;
    const b = new Uint16Array(Math.max(this.a.length * 2, this.n + k)); b.set(this.a); this.a = b;
  }
}
class GrowU32 {
  a: Uint32Array; n = 0;
  constructor(size: number) { this.a = new Uint32Array(size); }
  need(k: number) {
    if (this.n + k <= this.a.length) return;
    const b = new Uint32Array(Math.max(this.a.length * 2, this.n + k)); b.set(this.a); this.a = b;
  }
}

const _v = new THREE.Vector3(), _n = new THREE.Vector3(), _e1 = new THREE.Vector3(), _e2 = new THREE.Vector3();
const _m3 = new THREE.Matrix3();

/** A station of a sweep: a point on the path and the horizontal right vector there. */
export interface Station { x: number; y: number; z: number; rx: number; rz: number }

export class Kit {
  /** the atlas cell of the next parts (ATLAS_CELL) */
  cell: number = ATLAS_CELL.plain;
  /** the sRGB tint 0..1 */
  tint: [number, number, number] = [0.5, 0.5, 0.5];
  /** x the window weight, y the flood weight (0..1) */
  light: [number, number] = [0, 0];
  /** 1 glass (roughness 0.3) */
  surf: 0 | 1 = 0;
  /** the fabric's block id (section 8.2); 0 for everything else */
  block = 0;
  /** the level this part shows at within its block (0..3) */
  level = 0;
  /** widen the next parts' thin directions (tubes; cards always widen) */
  wide = false;
  /** when set, the flood weight falls from light[1] at y0 to 0 at y1 (world y) */
  floodRange: [number, number] | null = null;

  private pos = new GrowF32(3 * 1024);
  private uvs = new GrowF32(2 * 1024);
  private col = new GrowU8(4 * 1024);
  private lit = new GrowU8(2 * 1024);
  private srf = new GrowU8(1024);
  private blk = new GrowU16(1024);
  private wid = new GrowI8(3 * 1024);
  private idx = new GrowU32(3 * 1024);
  private m: THREE.Matrix4 | null = null;
  private mN = new THREE.Matrix3();

  /** vertices so far */
  get vertices() { return this.pos.n / 3; }
  /** triangles so far */
  get triangles() { return this.idx.n / 3; }

  /** set the tint from an sRGB hex colour */
  col3(c: string): this { this.tint = hex(c); return this; }
  /** set the cell, tint and lights in one call */
  paint(cell: number, colour: string, light: [number, number] = [0, 0], surf: 0 | 1 = 0): this {
    this.cell = cell; this.tint = hex(colour); this.light = light; this.surf = surf; return this;
  }

  /** The matrix applied to every part added after this (local to world); null for none. */
  transform(m: THREE.Matrix4 | null): this {
    this.m = m ? m.clone() : null;
    if (m) this.mN.setFromMatrix4(m);
    return this;
  }

  // ---------------------------------------------------------------- low level

  /** one vertex (local coordinates; the transform applies), its uv and widening direction */
  vert(x: number, y: number, z: number, u: number, v: number, wx = 0, wy = 0, wz = 0): number {
    if (this.m) {
      _v.set(x, y, z).applyMatrix4(this.m); x = _v.x; y = _v.y; z = _v.z;
      if (wx || wy || wz) { _n.set(wx, wy, wz).applyMatrix3(this.mN).normalize(); wx = _n.x; wy = _n.y; wz = _n.z; }
    }
    const i = this.pos.n / 3;
    this.pos.need(3); this.pos.a[this.pos.n++] = x; this.pos.a[this.pos.n++] = y; this.pos.a[this.pos.n++] = z;
    this.uvs.need(2); this.uvs.a[this.uvs.n++] = u; this.uvs.a[this.uvs.n++] = v;
    const t = this.tint;
    this.col.need(4);
    this.col.a[this.col.n++] = Math.round(clamp01(t[0]) * 255);
    this.col.a[this.col.n++] = Math.round(clamp01(t[1]) * 255);
    this.col.a[this.col.n++] = Math.round(clamp01(t[2]) * 255);
    this.col.a[this.col.n++] = this.cell & 63;
    let fl = this.light[1];
    if (fl > 0 && this.floodRange) {
      const [y0, y1] = this.floodRange;
      fl *= clamp01((y1 - y) / (y1 - y0));
    }
    this.lit.need(2);
    this.lit.a[this.lit.n++] = Math.round(clamp01(this.light[0]) * 255);
    this.lit.a[this.lit.n++] = Math.round(clamp01(fl) * 255);
    this.srf.need(1); this.srf.a[this.srf.n++] = this.surf;
    this.blk.need(1); this.blk.a[this.blk.n++] = (this.block * 4 + (this.level & 3)) & 0xffff;
    this.wid.need(3);
    this.wid.a[this.wid.n++] = Math.round(wx * 127);
    this.wid.a[this.wid.n++] = Math.round(wy * 127);
    this.wid.a[this.wid.n++] = Math.round(wz * 127);
    return i;
  }

  /** a triangle of vertex indices */
  tri(a: number, b: number, c: number): this {
    this.idx.need(3); this.idx.a[this.idx.n++] = a; this.idx.a[this.idx.n++] = b; this.idx.a[this.idx.n++] = c;
    return this;
  }

  /** Planar uv for a point on a face with normal n (world-ish axes, before the transform):
   *  flat faces map x/z, walls run along their horizontal tangent with v up. */
  private uvOf(x: number, y: number, z: number, nx: number, ny: number, nz: number, out: [number, number]) {
    const [tu, tv] = CELL_TILE[this.cell] ?? [4, 4];
    if (Math.abs(ny) > 0.7) { out[0] = x / tu; out[1] = z / tv; return; }
    const tl = Math.hypot(nx, nz) || 1;
    const txx = -nz / tl, tzz = nx / tl;
    out[0] = (x * txx + z * tzz) / tu; out[1] = y / tv;
  }

  /** A polygon face (convex, counter-clockwise from outside) with planar uv. */
  poly(pts: V3[]): this {
    if (pts.length < 3) return this;
    // the face normal (Newell's method)
    let nx = 0, ny = 0, nz = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      nx += (a[1] - b[1]) * (a[2] + b[2]); ny += (a[2] - b[2]) * (a[0] + b[0]); nz += (a[0] - b[0]) * (a[1] + b[1]);
    }
    const L = Math.hypot(nx, ny, nz);
    if (L < 1e-12) return this;
    nx /= L; ny /= L; nz /= L;
    if (this.m) { _n.set(nx, ny, nz).applyMatrix3(this.mN).normalize(); }
    const uv: [number, number] = [0, 0];
    const base = this.vertices;
    for (const p of pts) {
      let wx = p[0], wy = p[1], wz = p[2];
      if (this.m) { _v.set(wx, wy, wz).applyMatrix4(this.m); wx = _v.x; wy = _v.y; wz = _v.z; }
      if (this.m) this.uvOf(wx, wy, wz, _n.x, _n.y, _n.z, uv); else this.uvOf(wx, wy, wz, nx, ny, nz, uv);
      this.vert(p[0], p[1], p[2], uv[0], uv[1]);
    }
    for (let i = 1; i + 1 < pts.length; i++) this.tri(base, base + i, base + i + 1);
    return this;
  }

  // ---------------------------------------------------------------- primitives

  /** a quad a, b, c, d (counter-clockwise from outside) */
  quad(a: V3, b: V3, c: V3, d: V3): this { return this.poly([a, b, c, d]); }

  /** A box centred at (cx, cy, cz), sx across x, sy up, sz along z, turned by yaw about y
   *  (local +z goes to (sin yaw, cos yaw)). `bottom: false` leaves the base off. */
  box(cx: number, cy: number, cz: number, sx: number, sy: number, sz: number, yaw = 0, bottom = true): this {
    const c = Math.cos(yaw), s = Math.sin(yaw), hx = sx / 2, hy = sy / 2, hz = sz / 2;
    const P = (lx: number, ly: number, lz: number): V3 => [cx + lx * c + lz * s, cy + ly, cz - lx * s + lz * c];
    const v = [P(-hx, -hy, -hz), P(hx, -hy, -hz), P(hx, -hy, hz), P(-hx, -hy, hz), P(-hx, hy, -hz), P(hx, hy, -hz), P(hx, hy, hz), P(-hx, hy, hz)];
    this.quad(v[3], v[2], v[6], v[7]); // +z
    this.quad(v[1], v[0], v[4], v[5]); // -z
    this.quad(v[2], v[1], v[5], v[6]); // +x
    this.quad(v[0], v[3], v[7], v[4]); // -x
    this.quad(v[7], v[6], v[5], v[4]); // top
    if (bottom) this.quad(v[0], v[1], v[2], v[3]);
    return this;
  }

  /** A chamfered rectangular prism through rings (bottom to top): each ring a centre (cx, cz) at y
   *  with widths w (x) and d (z), corners cut by `chamfer`; 8 sides, flat faces; optional caps. */
  prism(rings: { y: number; cx: number; cz: number; w: number; d: number }[], chamfer: number, top = true, bottom = false): this {
    const ringPts = (r: (typeof rings)[0]): V3[] => {
      const hw = r.w / 2, hd = r.d / 2, ch = Math.min(chamfer, hw * 0.45, hd * 0.45);
      // counter-clockwise seen from above (+y): x right, z toward the viewer
      const p: [number, number][] = [[hw, -hd + ch], [hw, hd - ch], [hw - ch, hd], [-hw + ch, hd], [-hw, hd - ch], [-hw, -hd + ch], [-hw + ch, -hd], [hw - ch, -hd]];
      return p.map(([x, z]) => [r.cx + x, r.y, r.cz + z] as V3);
    };
    for (let i = 0; i < rings.length - 1; i++) {
      const a = ringPts(rings[i]), b = ringPts(rings[i + 1]);
      for (let k = 0; k < 8; k++) { const k2 = (k + 1) % 8; this.quad(a[k2], a[k], b[k], b[k2]); }
    }
    if (top) this.poly(ringPts(rings[rings.length - 1]).reverse());
    if (bottom) this.poly(ringPts(rings[0]));
    return this;
  }

  /** A vertical cylinder (or cone) standing at (x, y, z): radius rBottom at y, rTop at y + h,
   *  `sides` facets; caps unless `open`. */
  cylinder(x: number, y: number, z: number, rBottom: number, rTop: number, h: number, sides: number, open = false): this {
    const ring = (r: number, yy: number): V3[] => {
      const o: V3[] = [];
      for (let k = 0; k < sides; k++) { const a = (k / sides) * Math.PI * 2; o.push([x + Math.sin(a) * r, yy, z + Math.cos(a) * r]); }
      return o;
    };
    const a = ring(rBottom, y), b = ring(rTop, y + h);
    for (let k = 0; k < sides; k++) { const k2 = (k + 1) % sides; this.quad(a[k], a[k2], b[k2], b[k]); }
    if (!open) {
      if (rTop > 1e-4) this.poly(b);
      if (rBottom > 1e-4) this.poly(a.slice().reverse());
    }
    return this;
  }

  /** A box beam of w x h cross-section from a to b, its "up" kept near world up. */
  beam(a: V3, b: V3, w: number, h: number): this {
    const d = _e1.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const L = d.length();
    if (L < 1e-6) return this;
    d.multiplyScalar(1 / L);
    const up = _e2.set(0, 1, 0);
    if (Math.abs(d.dot(up)) > 0.95) up.set(1, 0, 0);
    const r = new THREE.Vector3().crossVectors(up, d).normalize();
    const u = new THREE.Vector3().crossVectors(d, r);
    const P = (base: V3, sr: number, su: number): V3 => [base[0] + r.x * sr * w / 2 + u.x * su * h / 2, base[1] + r.y * sr * w / 2 + u.y * su * h / 2, base[2] + r.z * sr * w / 2 + u.z * su * h / 2];
    const A = [P(a, -1, -1), P(a, 1, -1), P(a, 1, 1), P(a, -1, 1)];
    const B = [P(b, -1, -1), P(b, 1, -1), P(b, 1, 1), P(b, -1, 1)];
    for (let k = 0; k < 4; k++) { const k2 = (k + 1) % 4; this.quad(A[k], A[k2], B[k2], B[k]); }
    this.poly([A[3], A[2], A[1], A[0]]);
    this.poly([B[0], B[1], B[2], B[3]]);
    return this;
  }

  /** A vertical prism from a plan outline [x, z][] (either winding), from y0 to y1, with a top
   *  (and a base when `bottom`). */
  extrude(outline: [number, number][], y0: number, y1: number, bottom = false): this {
    const n = outline.length;
    if (n < 3) return this;
    // make it counter-clockwise seen from above (+y looking down: x right, z down the screen)
    let area = 0;
    for (let i = 0; i < n; i++) { const a = outline[i], b = outline[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
    const o = area > 0 ? outline : outline.slice().reverse();
    for (let i = 0; i < n; i++) {
      const a = o[i], b = o[(i + 1) % n];
      this.quad([b[0], y0, b[1]], [a[0], y0, a[1]], [a[0], y1, a[1]], [b[0], y1, b[1]]);
    }
    const contour = o.map(([x, z]) => new THREE.Vector2(x, z));
    const tris = THREE.ShapeUtils.triangulateShape(contour, []);
    this.capTris(tris, o.map(([x, z]) => [x, y1, z] as V3), [0, 1, 0]);
    if (bottom) this.capTris(tris, o.map(([x, z]) => [x, y0, z] as V3), [0, -1, 0]);
    return this;
  }

  /** A flat plate: an outline in its own x (right) / y (up) plane with optional holes, `depth`
   *  thick along z, centred on z = 0. Place it with transform(). */
  plate(outline: [number, number][], depth: number, holes: [number, number][][] = []): this {
    const ccw = (p: [number, number][], want: boolean) => {
      let a = 0; for (let i = 0; i < p.length; i++) { const u = p[i], v = p[(i + 1) % p.length]; a += u[0] * v[1] - v[0] * u[1]; }
      return (a > 0) === want ? p : p.slice().reverse();
    };
    const out = ccw(outline, true);
    const hs = holes.map((h) => ccw(h, false));
    const z0 = -depth / 2, z1 = depth / 2;
    const tris = THREE.ShapeUtils.triangulateShape(out.map(([x, y]) => new THREE.Vector2(x, y)), hs.map((h) => h.map(([x, y]) => new THREE.Vector2(x, y))));
    const all = [...out, ...hs.flat()];
    this.capTris(tris, all.map(([x, y]) => [x, y, z1] as V3), [0, 0, 1]);
    this.capTris(tris, all.map(([x, y]) => [x, y, z0] as V3), [0, 0, -1]);
    const side = (p: [number, number][]) => {
      for (let i = 0; i < p.length; i++) {
        const a = p[i], b = p[(i + 1) % p.length];
        this.quad([a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1]);
      }
    };
    side(out);
    for (const h of hs) side(h);
    return this;
  }

  /** cap triangles over pts, each wound to face `want` (local axes) */
  private capTris(tris: number[][], pts: V3[], want: V3) {
    const base = this.vertices;
    _n.set(want[0], want[1], want[2]);
    if (this.m) _n.applyMatrix3(this.mN).normalize();
    const nx = _n.x, ny = _n.y, nz = _n.z;
    const uv: [number, number] = [0, 0];
    for (const p of pts) {
      let wx = p[0], wy = p[1], wz = p[2];
      if (this.m) { _v.set(wx, wy, wz).applyMatrix4(this.m); wx = _v.x; wy = _v.y; wz = _v.z; }
      this.uvOf(wx, wy, wz, nx, ny, nz, uv);
      this.vert(p[0], p[1], p[2], uv[0], uv[1]);
    }
    for (const t of tris) {
      const a = pts[t[0]], b = pts[t[1]], c = pts[t[2]];
      _e1.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); _e2.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
      _e1.cross(_e2);
      if (_e1.x * want[0] + _e1.y * want[1] + _e1.z * want[2] >= 0) this.tri(base + t[0], base + t[1], base + t[2]);
      else this.tri(base + t[0], base + t[2], base + t[1]);
    }
  }

  /** A thin strip from a to b, `width` wide (a bay-cut card): uv u along it (metres / tile), v 0..1
   *  across. The width runs along `side` (default: horizontal, square to a-b; x for a vertical
   *  card). Its vertices carry the widening direction, so it never thins under 1.2 px. */
  card(a: V3, b: V3, width: number, side?: V3): this {
    let sx: number, sy: number, sz: number;
    if (side) { [sx, sy, sz] = side; } else {
      const dx = b[0] - a[0], dz = b[2] - a[2], h = Math.hypot(dx, dz);
      if (h < 1e-6) { sx = 1; sy = 0; sz = 0; } else { sx = -dz / h; sy = 0; sz = dx / h; }
    }
    const L = Math.hypot(sx, sy, sz) || 1; sx /= L; sy /= L; sz /= L;
    const hw = width / 2, len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const tu = (CELL_TILE[this.cell] ?? [4, 4])[0];
    const i0 = this.vert(a[0] - sx * hw, a[1] - sy * hw, a[2] - sz * hw, 0, 0, -sx, -sy, -sz);
    const i1 = this.vert(b[0] - sx * hw, b[1] - sy * hw, b[2] - sz * hw, len / tu, 0, -sx, -sy, -sz);
    const i2 = this.vert(b[0] + sx * hw, b[1] + sy * hw, b[2] + sz * hw, len / tu, 1, sx, sy, sz);
    const i3 = this.vert(a[0] + sx * hw, a[1] + sy * hw, a[2] + sz * hw, 0, 1, sx, sy, sz);
    this.tri(i0, i1, i2).tri(i0, i2, i3);
    return this;
  }

  /** A tube along a path (radius per point or one radius), `sides` round, open ends. Its vertices
   *  carry the radial widening direction when `wide` is set. uv: u along (metres / tile), v round. */
  tube(path: V3[], radius: number | number[], sides: number): this {
    const n = path.length;
    if (n < 2) return this;
    const tu = (CELL_TILE[this.cell] ?? [4, 4])[0];
    const T = new THREE.Vector3(), N = new THREE.Vector3(), B = new THREE.Vector3();
    const tan = (i: number, out: THREE.Vector3) => {
      const p = path[Math.min(n - 1, i + 1)], q = path[Math.max(0, i - 1)];
      return out.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]).normalize();
    };
    tan(0, T);
    N.set(0, 1, 0); if (Math.abs(N.dot(T)) > 0.9) N.set(1, 0, 0);
    N.addScaledVector(T, -N.dot(T)).normalize();
    const base = this.vertices;
    let along = 0;
    for (let i = 0; i < n; i++) {
      if (i > 0) {
        along += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1], path[i][2] - path[i - 1][2]);
        tan(i, T); N.addScaledVector(T, -N.dot(T)).normalize();
      }
      B.crossVectors(T, N);
      const r = typeof radius === 'number' ? radius : radius[i];
      for (let k = 0; k <= sides; k++) {
        const ang = (k / sides) * Math.PI * 2, c = Math.cos(ang), s = Math.sin(ang);
        const dx = N.x * c + B.x * s, dy = N.y * c + B.y * s, dz = N.z * c + B.z * s;
        const p = path[i];
        if (this.wide) this.vert(p[0] + dx * r, p[1] + dy * r, p[2] + dz * r, along / tu, k / sides, dx, dy, dz);
        else this.vert(p[0] + dx * r, p[1] + dy * r, p[2] + dz * r, along / tu, k / sides);
      }
    }
    const R = sides + 1;
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < sides; k++) {
      const a = base + i * R + k, b = a + 1, c = a + R, d = c + 1;
      this.tri(a, b, d).tri(a, d, c);
    }
    return this;
  }

  /** Sweep a cross-section (x across along the station's right vector, y up, relative to the
   *  station) along stations: quads between consecutive sections, no caps. uv: u along the path
   *  (metres / tile), v along the section (0..1 when `cardV`, else metres / tile). Cards (a
   *  two-point section) carry the widening direction along the section. */
  sweep(stations: Station[], section: [number, number][], closed = false, cardV = false): this {
    const sec = closed ? [...section, section[0]] : section;
    const m = sec.length;
    if (stations.length < 2 || m < 2) return this;
    const [tu, tv] = CELL_TILE[this.cell] ?? [4, 4];
    // v along the section
    const sv: number[] = [0];
    for (let k = 1; k < m; k++) sv.push(sv[k - 1] + Math.hypot(sec[k][0] - sec[k - 1][0], sec[k][1] - sec[k - 1][1]));
    const total = sv[m - 1] || 1;
    const isCard = m === 2 && !closed;
    let wx = 0, wy = 0;
    if (isCard) { const L = Math.hypot(sec[1][0] - sec[0][0], sec[1][1] - sec[0][1]) || 1; wx = (sec[1][0] - sec[0][0]) / L; wy = (sec[1][1] - sec[0][1]) / L; }
    let along = 0;
    const base = this.vertices;
    for (let i = 0; i < stations.length; i++) {
      const s = stations[i];
      if (i > 0) { const p = stations[i - 1]; along += Math.hypot(s.x - p.x, s.y - p.y, s.z - p.z); }
      for (let k = 0; k < m; k++) {
        const [ox, oy] = sec[k];
        const v = cardV ? sv[k] / total : sv[k] / tv;
        const x = s.x + s.rx * ox, y = s.y + oy, z = s.z + s.rz * ox;
        if (isCard) {
          const sg = k === 0 ? -1 : 1;
          this.vert(x, y, z, along / tu, v, sg * s.rx * wx, sg * wy, sg * s.rz * wx);
        } else this.vert(x, y, z, along / tu, v);
      }
    }
    for (let i = 0; i < stations.length - 1; i++) for (let k = 0; k < m - 1; k++) {
      const a = base + i * m + k, b = a + 1, c = a + m, d = c + 1;
      // the section runs counter-clockwise seen along the path: faces wind outward
      this.tri(a, b, d).tri(a, d, c);
    }
    return this;
  }

  /** Any three.js geometry (indexed or not), moved by the transform; planar uv per triangle. */
  geometry(g: THREE.BufferGeometry): this {
    const p = g.getAttribute('position') as THREE.BufferAttribute;
    const ix = g.index;
    const count = ix ? ix.count : p.count;
    const A: V3 = [0, 0, 0], B: V3 = [0, 0, 0], C: V3 = [0, 0, 0];
    for (let i = 0; i + 2 < count; i += 3) {
      const a = ix ? ix.getX(i) : i, b = ix ? ix.getX(i + 1) : i + 1, c = ix ? ix.getX(i + 2) : i + 2;
      A[0] = p.getX(a); A[1] = p.getY(a); A[2] = p.getZ(a);
      B[0] = p.getX(b); B[1] = p.getY(b); B[2] = p.getZ(b);
      C[0] = p.getX(c); C[1] = p.getY(c); C[2] = p.getZ(c);
      this.poly([[A[0], A[1], A[2]], [B[0], B[1], B[2]], [C[0], C[1], C[2]]]);
    }
    return this;
  }

  /** Append another Kit's geometry as it is (its own state was baked into its vertices). */
  take(k: Kit): this {
    const base = this.vertices, nv = k.vertices;
    this.pos.need(nv * 3); this.pos.a.set(k.pos.a.subarray(0, nv * 3), this.pos.n); this.pos.n += nv * 3;
    this.uvs.need(nv * 2); this.uvs.a.set(k.uvs.a.subarray(0, nv * 2), this.uvs.n); this.uvs.n += nv * 2;
    this.col.need(nv * 4); this.col.a.set(k.col.a.subarray(0, nv * 4), this.col.n); this.col.n += nv * 4;
    this.lit.need(nv * 2); this.lit.a.set(k.lit.a.subarray(0, nv * 2), this.lit.n); this.lit.n += nv * 2;
    this.srf.need(nv); this.srf.a.set(k.srf.a.subarray(0, nv), this.srf.n); this.srf.n += nv;
    this.blk.need(nv); this.blk.a.set(k.blk.a.subarray(0, nv), this.blk.n); this.blk.n += nv;
    this.wid.need(nv * 3); this.wid.a.set(k.wid.a.subarray(0, nv * 3), this.wid.n); this.wid.n += nv * 3;
    const ni = k.idx.n;
    this.idx.need(ni);
    for (let i = 0; i < ni; i++) this.idx.a[this.idx.n++] = k.idx.a[i] + base;
    return this;
  }

  /** The indexed geometry (bounding sphere and box computed). */
  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    const nv = this.vertices;
    g.setAttribute('position', new THREE.BufferAttribute(this.pos.a.slice(0, nv * 3), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(this.uvs.a.slice(0, nv * 2), 2));
    g.setAttribute('color', new THREE.BufferAttribute(this.col.a.slice(0, nv * 4), 4, true));
    g.setAttribute('aLight', new THREE.BufferAttribute(this.lit.a.slice(0, nv * 2), 2, true));
    g.setAttribute('aSurf', new THREE.BufferAttribute(this.srf.a.slice(0, nv), 1, false));
    g.setAttribute('aBlock', new THREE.BufferAttribute(this.blk.a.slice(0, nv), 1, false));
    g.setAttribute('aWide', new THREE.BufferAttribute(this.wid.a.slice(0, nv * 3), 3, true));
    const ix = this.idx.a.slice(0, this.idx.n);
    g.setIndex(nv < 65536 ? new THREE.BufferAttribute(Uint16Array.from(ix), 1) : new THREE.BufferAttribute(ix, 1));
    g.computeBoundingBox();
    g.computeBoundingSphere();
    return g;
  }
}

function clamp01(x: number) { return x < 0 ? 0 : x > 1 ? 1 : x; }

/** Points of an ellipse arc (centre cx, cy; semi-axes a, b) from t0 to t1 (radians), n steps. */
export function arc(cx: number, cy: number, a: number, b: number, t0: number, t1: number, n: number): [number, number][] {
  const o: [number, number][] = [];
  for (let i = 0; i <= n; i++) { const t = t0 + ((t1 - t0) * i) / n; o.push([cx + a * Math.cos(t), cy + b * Math.sin(t)]); }
  return o;
}
/** n points round a circle */
export function circle(cx: number, cy: number, r: number, n: number): [number, number][] {
  return arc(cx, cy, r, r, 0, Math.PI * 2 * (1 - 1 / n), n - 1);
}
/** Matrix for a part at (x, y, z) turned by yaw about y (local +z to (sin yaw, cos yaw)). */
export function at(x: number, y: number, z: number, yaw = 0): THREE.Matrix4 {
  return new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z);
}
