// New York landmarks scratch: geometry helpers (three.js in Node, no WebGL) for the prototype kits,
// their triangle counts and the preview dumps. Mats are the city material's surface classes, which all
// share ONE draw call in the game (see LANDMARKS.md, "The city material"):
//   S stone / brick / plaster (rough), M metal (painted or bare), G glass (smooth, lit windows at night),
//   E emissive (lantern windows, signs, screens' frames, lamps), A alpha-cut lattice (fire escapes, trusses).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { writeFileSync } from 'node:fs';

export type Mat = 'S' | 'M' | 'G' | 'E' | 'A';
export interface Part { g: THREE.BufferGeometry; col: string; mat: Mat; cell: string }
export const tri = (g: THREE.BufferGeometry) => (g.index ? g.index.count : g.getAttribute('position').count) / 3;

export class Kit {
  parts: Part[] = [];
  constructor(public name: string) {}
  add(g: THREE.BufferGeometry, cell: string, mat: Mat = 'S', col?: string) {
    this.parts.push({ g, cell, mat, col: col ?? CELL[cell] ?? '#ff00ff' });
    return this;
  }
  tris(mat?: Mat) { let n = 0; for (const p of this.parts) if (!mat || p.mat === mat) n += tri(p.g); return n; }
  apply(m: THREE.Matrix4) { for (const p of this.parts) p.g.applyMatrix4(m); return this; }
  place(x: number, y: number, z: number, yaw = 0, sx = 1, sy = 1, sz = 1) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw), new THREE.Vector3(sx, sy, sz));
    return this.apply(m);
  }
  take(k: Kit) { this.parts.push(...k.parts); return this; }
  clone(name = this.name) { const k = new Kit(name); for (const p of this.parts) k.parts.push({ ...p, g: p.g.clone() }); return k; }
  /** move every vertex: f(x, y, z) -> [x, y, z] */
  warp(f: (x: number, y: number, z: number) => [number, number, number]) {
    for (const p of this.parts) {
      const a = p.g.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < a.count; i++) { const [x, y, z] = f(a.getX(i), a.getY(i), a.getZ(i)); a.setXYZ(i, x, y, z); }
      a.needsUpdate = true;
      p.g.computeVertexNormals();
    }
    return this;
  }
  bbox() { const b = new THREE.Box3(); for (const p of this.parts) { p.g.computeBoundingBox(); b.union(p.g.boundingBox!); } return b; }
  cells() { return [...new Set(this.parts.map((p) => p.cell))]; }
}

/** Base colours of the atlas cells (sRGB), as drawn in the preview; LANDMARKS.md lists the same cells. */
export const CELL: Record<string, string> = {
  // masonry
  granite: '#8d877e', graniteDark: '#5f5a54', granitePale: '#a8a196', limestone: '#c9bfa9', limestoneWarm: '#d4c3a0',
  brickRed: '#8e4a36', brickBrown: '#6e4232', brownstone: '#6b4a3a', sandstone: '#b79d78', concrete: '#9a968d', castIron: '#d8d0bd',
  castIronGrey: '#9aa0a2', stucco: '#b8ae9c', terracotta: '#b9764f',
  // roofs and metal
  copper: '#4f8f7a', copperDark: '#356a5b', gold: '#c9a24a', tar: '#3a3836', slate: '#4a4e54', timber: '#6f5238', timberDark: '#4d3a2a',
  steelBlue: '#5e7385', steelGreen: '#3d5a4c', steelBlack: '#2c2e31', steelRust: '#7a4a32', ironBlack: '#222326', aluminium: '#b8bcc0',
  stainless: '#c6cbd0', red: '#b8312a', yellow: '#e8b923', white: '#ecebe6', orange: '#e06a1e', bronze: '#7a5a34',
  // glass and lights
  glassDark: '#1f2a36', glassBlue: '#2e4660', glassGreen: '#2f4a46', glassWarm: '#3a3530', lantern: '#ffb24a', lampWhite: '#fff2d0',
  aviation: '#ff2a1a', screen: '#4a7fd0', neonPink: '#ff4fa0', neonCyan: '#3ff0ff', neonRed: '#ff3a2a', clockFace: '#f4ecd0',
  // facade bays (repeating, from the atlas)
  bayWarehouse: '#86483a', bayTenement: '#7d4436', bayBrownstone: '#64463a', bayCastIron: '#cfc6b0', bayLimestone: '#c3b8a2', bayDeco: '#c8bea6',
  bayGlass: '#25323f', bayGlassBlue: '#2c4258', bayShop: '#5a4c40', bayDock: '#4a4038', bayLobby: '#2a3038',
  // alpha lattices
  fireEscape: '#1e1f21', truss: '#4a5c6a', lattice: '#59707e', railing: '#2a2c2e',
  // misc
  water: '#20303a', hullBlack: '#202224', hullRed: '#9e2a22', canvas: '#3e5a4a',
};

// ---------- primitives (all metres; y up) ----------
/** box with its base at y */
export const sbox = (w: number, h: number, d: number, x = 0, y = 0, z = 0, ry = 0) => {
  const g = new THREE.BoxGeometry(w, h, d);
  if (ry) g.rotateY(ry);
  return g.translate(x, y + h / 2, z);
};
/** box without top/bottom faces (8 triangles): walls, columns, hangers */
export function tubeBox(w: number, h: number, d: number, x = 0, y = 0, z = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  const idx = g.index!.array as Uint16Array;
  // BoxGeometry face order: +x, -x, +y, -y, +z, -z; 6 indices each
  const keep = [...idx.slice(0, 12), ...idx.slice(24, 36)];
  g.setIndex(keep);
  return g.translate(x, y + h / 2, z);
}
/** a cylinder (or frustum) standing on y */
export const cyl = (rt: number, rb: number, h: number, seg: number, x = 0, y = 0, z = 0, open = false, thetaStart = 0, thetaLen = Math.PI * 2) =>
  new THREE.CylinderGeometry(rt, rb, h, seg, 1, open, thetaStart, thetaLen).translate(x, y + h / 2, z);
export const cone = (r: number, h: number, seg: number, x = 0, y = 0, z = 0) => new THREE.ConeGeometry(r, h, seg, 1, true).translate(x, y + h / 2, z);
export const sphere = (r: number, ws: number, hs: number, x = 0, y = 0, z = 0) => new THREE.SphereGeometry(r, ws, hs).translate(x, y, z);
/** lathe of [r, y] points around y */
export const lathe = (pts: [number, number][], seg: number, x = 0, y = 0, z = 0) =>
  new THREE.LatheGeometry(pts.map(([r, yy]) => new THREE.Vector2(Math.max(0.001, r), yy)), seg).translate(x, y, z);
/** a vertical prism from a plan polygon [x, z], base y0, height h */
export function prism(poly: [number, number][], y0: number, h: number, caps = true) {
  const s = new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x, -z)));
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 1 });
  g.rotateX(-Math.PI / 2);
  g.translate(0, y0, 0);
  if (!caps) {
    // drop the cap triangles: they are the first groups in ExtrudeGeometry (group 0 = caps, 1 = sides)
    const grp = g.groups.find((q) => q.materialIndex === 1)!;
    const pos = g.getAttribute('position');
    const keep = new THREE.BufferGeometry();
    const arr = (pos.array as Float32Array).slice(grp.start * 3, (grp.start + grp.count) * 3);
    keep.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
    keep.computeVertexNormals();
    return keep;
  }
  return g;
}
/** an extruded 2D shape (x across, y up), extruded `depth` along z and centred on z = 0 */
export function slab(shape: THREE.Shape, depth: number, curveSegments = 6) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments });
  return g.translate(0, 0, -depth / 2);
}
/** a ruled band between two equal-length polylines (rows of points), quads split into triangles */
export function grid(rows: THREE.Vector3[][], closedCols = false) {
  const R = rows.length, C = rows[0].length;
  const pos: number[] = [], idx: number[] = [];
  for (const r of rows) for (const p of r) pos.push(p.x, p.y, p.z);
  const cmax = closedCols ? C : C - 1;
  for (let i = 0; i + 1 < R; i++) for (let j = 0; j < cmax; j++) {
    const j2 = (j + 1) % C;
    const a = i * C + j, b = i * C + j2, c = (i + 1) * C + j, d = (i + 1) * C + j2;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  const ni = g.toNonIndexed(); ni.computeVertexNormals(); return ni;
}
/** flat-faceted loft between two plan polygons (same vertex count), split along the given diagonal */
export function loft(a: [number, number][], ya: number, b: [number, number][], yb: number) {
  const ra = a.map(([x, z]) => new THREE.Vector3(x, ya, z)), rb = b.map(([x, z]) => new THREE.Vector3(x, yb, z));
  return grid([ra, rb], true);
}
/** a fan polygon (convex), for caps */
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
/** a tube through points (a polyline, no smoothing) */
export function tube(pts: THREE.Vector3[], r: number, radial = 6) {
  const path = new THREE.CurvePath<THREE.Vector3>();
  for (let i = 1; i < pts.length; i++) path.add(new THREE.LineCurve3(pts[i - 1], pts[i]));
  return new THREE.TubeGeometry(path as unknown as THREE.Curve<THREE.Vector3>, pts.length - 1, r, radial, false);
}
/** a quad (two triangles) from four corners */
export const quad = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3) => fan([a, b, c, d]);
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** a pointed (two-centred) arch outline from (-w/2, spring) over the apex to (w/2, spring); `r` is the
 *  arcs' radius (r = w: equilateral; r > w: lancet; r < w: drop arch); points from left to right */
export function pointedArch(w: number, spring: number, r: number, segs: number): [number, number][] {
  const h = w / 2, cx = r - h; // the left arc is centred at (+cx, spring), the right one at (-cx, spring)
  const top = Math.sqrt(r * r - cx * cx);
  const a0 = Math.PI, a1 = Math.atan2(top, -cx);
  const pts: [number, number][] = [];
  for (let k = 0; k <= segs; k++) { const a = a0 + (a1 - a0) * (k / segs); pts.push([cx + r * Math.cos(a), spring + r * Math.sin(a)]); }
  for (let k = segs - 1; k >= 0; k--) { const [x, y] = pts[k]; pts.push([-x, y]); }
  return pts;
}

export function dump(file: string, kits: Kit[]) {
  const posArr: number[] = [], colArr: number[] = [];
  const c = new THREE.Color();
  for (const k of kits) for (const p of k.parts) {
    const g = p.g.index ? p.g.toNonIndexed() : p.g;
    const a = g.getAttribute('position');
    const hex = c.set(p.col).getHex();
    const flag = { S: 0, G: 1, E: 2, M: 3, A: 4 }[p.mat];
    for (let i = 0; i + 2 < a.count; i += 3) {
      for (let k2 = 0; k2 < 3; k2++) posArr.push(a.getX(i + k2), a.getY(i + k2), a.getZ(i + k2));
      colArr.push((hex >> 16) & 255, (hex >> 8) & 255, hex & 255, flag);
    }
  }
  writeFileSync(file + '.pos', Buffer.from(new Float32Array(posArr).buffer));
  writeFileSync(file + '.col', Buffer.from(new Uint8Array(colArr).buffer));
  return posArr.length / 9;
}
export { THREE, mergeGeometries };
