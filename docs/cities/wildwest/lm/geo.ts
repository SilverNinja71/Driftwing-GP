// Geometry helpers for the Wild West landmark prototypes: three.js primitives only, merged per model
// with a flat colour per part (the build maps each colour to an atlas cell). Node-only: no WebGL.
import * as THREE from 'three';

export interface Part { geo: THREE.BufferGeometry; col: string; cell?: string }
export class Model {
  parts: Part[] = [];
  constructor(public name: string) {}
  add(geo: THREE.BufferGeometry, col: string, cell?: string) { this.parts.push({ geo, col, cell }); return this; }
  addAll(m: Model, mat?: THREE.Matrix4) {
    for (const p of m.parts) this.parts.push({ geo: mat ? p.geo.clone().applyMatrix4(mat) : p.geo.clone(), col: p.col, cell: p.cell });
    return this;
  }
  tris() { return this.parts.reduce((n, p) => n + triCount(p.geo), 0); }
  bounds() {
    const b = new THREE.Box3();
    for (const p of this.parts) { p.geo.computeBoundingBox(); b.union(p.geo.boundingBox!); }
    return b;
  }
  /** flat triangle list with colours, for the software renderer */
  dump() {
    const tris: number[] = [], cols: string[] = [];
    for (const p of this.parts) {
      const g = p.geo.index ? p.geo.toNonIndexed() : p.geo;
      const pos = g.getAttribute('position');
      for (let i = 0; i + 2 < pos.count; i += 3) {
        for (let k = 0; k < 3; k++) tris.push(+pos.getX(i + k).toFixed(3), +pos.getY(i + k).toFixed(3), +pos.getZ(i + k).toFixed(3));
        cols.push(p.col);
      }
    }
    return { tris, cols };
  }
}
export const triCount = (g: THREE.BufferGeometry) => (g.index ? g.index.count : g.getAttribute('position').count) / 3;

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export { V };

/** Box w (x) × h (y) × d (z) centred at (x, y, z), turned ry about y. `open` drops the bottom face. */
export function box(w: number, h: number, d: number, x = 0, y = 0, z = 0, ry = 0, open = false) {
  let g: THREE.BufferGeometry = new THREE.BoxGeometry(w, h, d);
  if (open) g = dropFaces(g, [3]);
  if (ry) g.rotateY(ry);
  return g.translate(x, y, z);
}
/** BoxGeometry faces are +x, -x, +y, -y, +z, -z (6 indices each): keep only the ones not listed. */
export function dropFaces(g: THREE.BufferGeometry, faces: number[]) {
  const idx = g.index!.array as ArrayLike<number>;
  const keep: number[] = [];
  for (let f = 0; f < 6; f++) if (!faces.includes(f)) for (let k = 0; k < 6; k++) keep.push(idx[f * 6 + k]);
  g.setIndex(keep);
  return g;
}
export function cyl(rt: number, rb: number, h: number, seg: number, x = 0, y = 0, z = 0, open = false) {
  return new THREE.CylinderGeometry(rt, rb, h, seg, 1, open).translate(x, y, z);
}
/** A square timber from a to b, w across and d deep (d lies along `up` projected off the axis). */
export function beam(a: THREE.Vector3, b: THREE.Vector3, w: number, d = w, open = true) {
  const len = a.distanceTo(b);
  const g = new THREE.BoxGeometry(w, len, d);
  if (open) dropFaces(g, [2, 3]); // the ends never show at game distances
  const dir = b.clone().sub(a).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir);
  g.applyQuaternion(q);
  const m = a.clone().add(b).multiplyScalar(0.5);
  return g.translate(m.x, m.y, m.z);
}
/** A round rod from a to b. */
export function rod(a: THREE.Vector3, b: THREE.Vector3, r: number, seg = 6) {
  const len = a.distanceTo(b);
  const g = new THREE.CylinderGeometry(r, r, len, seg, 1, true);
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
  g.applyQuaternion(q);
  const m = a.clone().add(b).multiplyScalar(0.5);
  return g.translate(m.x, m.y, m.z);
}
/** Gable prism: base w wide (x), rise h, ridge along z for len; base at y. */
export function gable(w: number, h: number, len: number, x = 0, y = 0, z = 0, ry = 0, overhang = 0) {
  const s = new THREE.Shape();
  const hw = w / 2 + overhang;
  s.moveTo(-hw, -overhang * (h / (w / 2))); s.lineTo(hw, -overhang * (h / (w / 2))); s.lineTo(0, h); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false, curveSegments: 1 }).translate(0, 0, -len / 2);
  if (ry) g.rotateY(ry);
  return g.translate(x, y, z);
}
/** Thin pitched roof slabs (two sheets) instead of a solid prism: ridge along z. */
export function roofSheets(w: number, h: number, len: number, t: number, x = 0, y = 0, z = 0, overhang = 0.4) {
  const half = w / 2 + overhang;
  const slope = Math.atan2(h, w / 2);
  const run = half / Math.cos(slope);
  const parts: THREE.BufferGeometry[] = [];
  for (const sx of [-1, 1]) {
    const g = new THREE.BoxGeometry(run, t, len + overhang * 2);
    g.translate(sx * run / 2, 0, 0);
    g.rotateZ(sx * -slope);
    g.translate(x, y + h, z);
    parts.push(g);
  }
  return parts;
}
export function lathe(pts: [number, number][], seg: number, phi0 = 0, phiLen = Math.PI * 2) {
  return new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(1e-3, r), y)), seg, phi0, phiLen);
}
export function extrude(shape: [number, number][], depth: number, holes: [number, number][][] = []) {
  const s = new THREE.Shape(shape.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const h of holes) s.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))));
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -depth / 2);
}
/** A spoked wheel in the xy plane (axle along z): rim, hub and n spokes. */
export function wheel(r: number, w: number, spokes: number, seg = 16, rimT = 0.06) {
  const parts: THREE.BufferGeometry[] = [];
  parts.push(new THREE.TorusGeometry(r - rimT / 2, rimT, 4, seg).scale(1, 1, w / rimT / 2));
  parts.push(cyl(r * 0.16, r * 0.16, w * 1.4, 8).rotateX(Math.PI / 2));
  for (let k = 0; k < spokes; k++) {
    const a = (k / spokes) * Math.PI * 2;
    parts.push(beam(V(0, 0, 0), V(Math.cos(a) * (r - rimT), Math.sin(a) * (r - rimT), 0), r * 0.06, w * 0.5));
  }
  return parts;
}
/** A solid disc wheel (driving wheels at distance, wagon wheels far LOD). */
export function discWheel(r: number, w: number, seg = 14) {
  return cyl(r, r, w, seg).rotateX(Math.PI / 2);
}
/** A rope or wire sagging between a and b (a thin rod chain). */
export function sag(a: THREE.Vector3, b: THREE.Vector3, dip: number, r: number, n = 6) {
  const parts: THREE.BufferGeometry[] = [];
  let p0 = a.clone();
  for (let k = 1; k <= n; k++) {
    const t = k / n;
    const p1 = a.clone().lerp(b, t);
    p1.y -= dip * 4 * t * (1 - t);
    parts.push(rod(p0, p1, r, 4));
    p0 = p1;
  }
  return parts;
}
export const mat4 = (x = 0, y = 0, z = 0, ry = 0, s = 1) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), ry), V(s, s, s));

/** Deterministic hash noise for rock displacement. */
export function hash3(x: number, y: number, z: number) {
  const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453;
  return s - Math.floor(s);
}
/** Smooth value noise in 3D (trilinear on a hashed lattice), -1..1. */
export function vnoise(x: number, y: number, z: number) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const fx = x - xi, fy = y - yi, fz = z - zi;
  const s = (t: number) => t * t * (3 - 2 * t);
  const u = s(fx), v = s(fy), w = s(fz);
  let acc = 0;
  for (let dx = 0; dx < 2; dx++) for (let dy = 0; dy < 2; dy++) for (let dz = 0; dz < 2; dz++) {
    const h = hash3(xi + dx, yi + dy, zi + dz) * 2 - 1;
    acc += h * (dx ? u : 1 - u) * (dy ? v : 1 - v) * (dz ? w : 1 - w);
  }
  return acc;
}
export const fbm3 = (x: number, y: number, z: number, oct = 3) => {
  let a = 0, amp = 1, n = 0, f = 1;
  for (let o = 0; o < oct; o++) { a += vnoise(x * f, y * f, z * f) * amp; n += amp; amp *= 0.5; f *= 2.03; }
  return a / n;
};
