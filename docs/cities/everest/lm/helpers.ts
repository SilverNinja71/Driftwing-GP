// Everest landmarks scratch: tiny geometry helpers (three.js in Node) for prototype kits, triangle counts and previews.
// (Adapted from the Madrid team's helpers; materials renamed for the Himal kit.)
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { writeFileSync } from 'node:fs';

/** A = Himal atlas (opaque: stone, timber, paint, cloth, metal, snow caps), F = flags (double-sided, sway),
 *  E = emissive cells of atlas A (windows, butter lamps, tent glow), C = crowd, I = ice (atlas C, glow),
 *  M = massif backdrop (vertex colours, own haze), P = plume (alpha), T = preview terrain, K = cloud deck, W = water */
export type Mat = 'A' | 'F' | 'E' | 'C' | 'I' | 'M' | 'P' | 'T' | 'K' | 'W';
export interface Part { g: THREE.BufferGeometry; col: string; mat: Mat; triCols?: number[] }
export const triCount = (g: THREE.BufferGeometry) => (g.index ? g.index.count : g.getAttribute('position').count) / 3;

export class Kit {
  parts: Part[] = [];
  constructor(public name: string) {}
  add(g: THREE.BufferGeometry, col: string, mat: Mat = 'A') { this.parts.push({ g, col, mat }); return g; }
  tris(mat?: Mat) { let n = 0; for (const p of this.parts) if (!mat || p.mat === mat) n += triCount(p.g); return n; }
  apply(m: THREE.Matrix4) { for (const p of this.parts) p.g.applyMatrix4(m); return this; }
  place(x: number, y: number, z: number, yaw = 0) { return this.apply(new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z)); }
  take(k: Kit) { this.parts.push(...k.parts); return this; }
  byMat() { const o: Record<string, number> = {}; for (const p of this.parts) o[p.mat] = (o[p.mat] ?? 0) + triCount(p.g); return o; }
  bbox() { const b = new THREE.Box3(); for (const p of this.parts) { p.g.computeBoundingBox(); b.union(p.g.boundingBox!); } return b; }
}

export const box = (w: number, h: number, d: number, x = 0, y = 0, z = 0, ry = 0) => {
  const g = new THREE.BoxGeometry(w, h, d);
  if (ry) g.rotateY(ry);
  return g.translate(x, y, z);
};
/** box standing on y (its base at y) */
export const sbox = (w: number, h: number, d: number, x = 0, y = 0, z = 0, ry = 0) => box(w, h, d, x, y + h / 2, z, ry);
export const cyl = (rt: number, rb: number, h: number, seg: number, x = 0, y = 0, z = 0, open = false) =>
  new THREE.CylinderGeometry(rt, rb, h, seg, 1, open).translate(x, y + h / 2, z);
export const sphere = (r: number, ws: number, hs: number, x = 0, y = 0, z = 0, phiLen = Math.PI * 2, thetaLen = Math.PI) =>
  new THREE.SphereGeometry(r, ws, hs, 0, phiLen, 0, thetaLen).translate(x, y, z);
export const cone = (r: number, h: number, seg: number, x = 0, y = 0, z = 0) => new THREE.ConeGeometry(r, h, seg).translate(x, y + h / 2, z);
/** lathe of [r, y] points */
export const lathe = (pts: [number, number][], seg: number, x = 0, y = 0, z = 0) =>
  new THREE.LatheGeometry(pts.map(([r, yy]) => new THREE.Vector2(Math.max(0.001, r), yy)), seg).translate(x, y, z);
export const torus = (R: number, r: number, rs: number, ts: number, arc = Math.PI * 2) => new THREE.TorusGeometry(R, r, rs, ts, arc);
/** a vertical prism from a plan polygon [x, z] (counter-clockwise seen from above), base y0, height h */
export function prism(poly: [number, number][], y0: number, h: number) {
  const s = new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x, -z)));
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 1 });
  g.rotateX(-Math.PI / 2); // extrude along +y, shape in x/-z
  return g.translate(0, y0, 0);
}
/** a surface through rows of points (rows x cols), two triangles per cell */
export function grid(rows: THREE.Vector3[][]) {
  const R = rows.length, Cn = rows[0].length;
  const pos: number[] = [], idx: number[] = [];
  for (const r of rows) for (const p of r) pos.push(p.x, p.y, p.z);
  for (let i = 0; i + 1 < R; i++) for (let j = 0; j + 1 < Cn; j++) {
    const a = i * Cn + j, b = a + 1, c = a + Cn, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
/** a tube through points */
export function tube(pts: THREE.Vector3[], r: number, segs: number, radial = 8) {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), segs, r, radial, false);
}
/** a polygon (convex or fan-able) from points, double sided not needed */
export function fan(pts: THREE.Vector3[]) {
  const pos: number[] = [], idx: number[] = [];
  for (const p of pts) pos.push(p.x, p.y, p.z);
  for (let i = 1; i + 1 < pts.length; i++) idx.push(0, i, i + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const smoother = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * t * (t * (t * 6 - 15) + 10); };

/** write triangles for the python preview renderer: float32 xyz*3 per tri, uint8 rgb + mat flag */
export function dump(file: string, kits: Kit[]) {
  const posArr: number[] = [], colArr: number[] = [];
  const c = new THREE.Color();
  for (const k of kits) for (const p of k.parts) {
    const g = p.g.index ? p.g.toNonIndexed() : p.g;
    const a = g.getAttribute('position');
    const hex = c.set(p.col).getHex();
    const flag = { A: 0, F: 1, E: 2, C: 3, I: 4, M: 5, P: 6, T: 7, K: 8, W: 9 }[p.mat];
    for (let i = 0; i + 2 < a.count; i += 3) {
      for (let k2 = 0; k2 < 3; k2++) posArr.push(a.getX(i + k2), a.getY(i + k2), a.getZ(i + k2));
      const hx = p.triCols ? p.triCols[i / 3] : hex;
      colArr.push((hx >> 16) & 255, (hx >> 8) & 255, hx & 255, flag);
    }
  }
  writeFileSync(file + '.pos', Buffer.from(new Float32Array(posArr).buffer));
  writeFileSync(file + '.col', Buffer.from(new Uint8Array(colArr).buffer));
}
export { THREE, mergeGeometries };
