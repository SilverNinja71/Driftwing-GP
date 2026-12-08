// Rome landmarks scratch: geometry helpers (three.js in Node, no WebGL) for the prototype kit, its
// triangle counts, the clearance checks and the preview dumps. Every part names an atlas CELL of the
// one Rome stone material (LANDMARKS.md section 2); the preview draws the cell's mean colour times
// the part's tint. `glow` is the night floodlight weight the game would put in the aGlow attribute.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { writeFileSync } from 'node:fs';

export interface Part { g: THREE.BufferGeometry; cell: string; tint: string; glow: number }
export const tri = (g: THREE.BufferGeometry) => (g.index ? g.index.count : g.getAttribute('position').count) / 3;

/** Mean colours of the atlas cells (sRGB), as drawn in the preview; LANDMARKS.md section 2 lists them. */
export const CELL: Record<string, string> = {
  trav: '#e3d6bb', travPit: '#d9cbb0', travDark: '#b9a98c', brick: '#b5653a', brickDark: '#8a4a2c', tuff: '#a88b6a',
  marble: '#f2eee6', stucco: '#d9a441', tiles: '#b8643a', bronze: '#4f4636', gilt: '#c9a24a', granite: '#8a6a60',
  granGrey: '#77787a', arcade: '#a89a80', arcadeBrick: '#8f5a3c', window: '#c9a070', coffer: '#c8b896', rustic: '#cfc0a0',
  frieze: '#d8cbb0', dark: '#3a332c', black: '#16130f', water: '#4e6a5a', iron: '#2f3532', ironGreen: '#3d4a40',
  timber: '#7a5434', cloth: '#8e1f22', gold: '#d9a441', canvas: '#e8ddc4', green: '#3e5a2f', greenDark: '#2c4222',
  bark: '#6a5240', earth: '#a8865c', sand: '#c9b48a', lamp: '#ffd9a0', glass: '#2a3138', white: '#f4f1ea', lead: '#6e7378',
  cavea: '#a07454', hypo: '#5a4434', attic: '#ddd0b4', stairs: '#e6e1d6', drum: '#e8dcc4', facade: '#e6d9bc',
};

export class Kit {
  parts: Part[] = [];
  constructor(public name = '') {}
  add(g: THREE.BufferGeometry, cell: string, tint = '#ffffff', glow = 0) {
    this.parts.push({ g, cell, tint, glow });
    return this;
  }
  tris(cell?: string) { let n = 0; for (const p of this.parts) if (!cell || p.cell === cell) n += tri(p.g); return n; }
  apply(m: THREE.Matrix4) { for (const p of this.parts) p.g.applyMatrix4(m); return this; }
  /** move by (x, y, z) after turning by yaw about y (the game's yaw: local +z faces atan2(dx, dz)) */
  place(x: number, y: number, z: number, yaw = 0, s = 1) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw), new THREE.Vector3(s, s, s));
    return this.apply(m);
  }
  take(k: Kit) { this.parts.push(...k.parts); return this; }
  clone(name = this.name) { const k = new Kit(name); for (const p of this.parts) k.parts.push({ ...p, g: p.g.clone() }); return k; }
  warp(f: (x: number, y: number, z: number) => [number, number, number]) {
    for (const p of this.parts) {
      const a = p.g.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < a.count; i++) { const [x, y, z] = f(a.getX(i), a.getY(i), a.getZ(i)); a.setXYZ(i, x, y, z); }
      a.needsUpdate = true;
      p.g.deleteAttribute('normal');
    }
    return this;
  }
  bbox() { const b = new THREE.Box3(); for (const p of this.parts) { p.g.computeBoundingBox(); b.union(p.g.boundingBox!); } return b; }
  cells() { return [...new Set(this.parts.map((p) => p.cell))]; }
  /** every vertex, for clearance checks */
  *verts() { for (const p of this.parts) { const a = p.g.getAttribute('position'); for (let i = 0; i < a.count; i++) yield [a.getX(i), a.getY(i), a.getZ(i)] as [number, number, number]; } }
}

// ---------- primitives (metres; y up; a solid's base at y unless said) ----------
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
/** box with its base at y */
export const sbox = (w: number, h: number, d: number, x = 0, y = 0, z = 0, ry = 0) => {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(0, h / 2, 0);
  if (ry) g.rotateY(ry);
  return g.translate(x, y, z);
};
/** box with only some faces: order +x, -x, +y, -y, +z, -z (BoxGeometry's) */
export function boxFaces(w: number, h: number, d: number, keep: string, x = 0, y = 0, z = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  const idx = g.index!.array as ArrayLike<number>;
  const names = ['+x', '-x', '+y', '-y', '+z', '-z'];
  const out: number[] = [];
  names.forEach((nm, f) => { if (keep.includes(nm)) for (let i = 0; i < 6; i++) out.push(idx[f * 6 + i]); });
  g.setIndex(out);
  return g.translate(x, y + h / 2, z);
}
/** walls only (no top or bottom) */
export const tubeBox = (w: number, h: number, d: number, x = 0, y = 0, z = 0) => boxFaces(w, h, d, '+x-x+z-z', x, y, z);
export const cyl = (rt: number, rb: number, h: number, seg: number, x = 0, y = 0, z = 0, open = false, t0 = 0, tl = Math.PI * 2) =>
  new THREE.CylinderGeometry(rt, rb, h, seg, 1, open, t0, tl).translate(x, y + h / 2, z);
export const cone = (r: number, h: number, seg: number, x = 0, y = 0, z = 0) => new THREE.ConeGeometry(r, h, seg, 1, true).translate(x, y + h / 2, z);
export const sphere = (r: number, ws: number, hs: number, x = 0, y = 0, z = 0, p0 = 0, pl = Math.PI * 2, t0 = 0, tl = Math.PI) =>
  new THREE.SphereGeometry(r, ws, hs, p0, pl, t0, tl).translate(x, y, z);
/** lathe of [r, y] points round the y axis */
export const lathe = (pts: [number, number][], seg: number, x = 0, y = 0, z = 0, p0 = 0, pl = Math.PI * 2) =>
  new THREE.LatheGeometry(pts.map(([r, yy]) => new THREE.Vector2(Math.max(0.001, r), yy)), seg, p0, pl).translate(x, y, z);
/** a vertical prism from a plan polygon [x, z] (counter-clockwise seen from above), base y0, height h */
export function prism(poly: [number, number][], y0: number, h: number, caps = true) {
  const s = new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x, -z)));
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 1 });
  g.rotateX(-Math.PI / 2);
  g.translate(0, y0, 0);
  if (!caps) {
    const grp = g.groups.find((q) => q.materialIndex === 1)!;
    const ni = g.index ? g.toNonIndexed() : g;
    const pos = ni.getAttribute('position');
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.Float32BufferAttribute((pos.array as Float32Array).slice(grp.start * 3, (grp.start + grp.count) * 3), 3));
    return out;
  }
  return g;
}
/** an extruded 2D outline (x across, y up), `depth` along z, centred on z = 0 */
export function slab(shape: THREE.Shape, depth: number, curveSegments = 6) {
  return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments }).translate(0, 0, -depth / 2);
}
/** a flat face from an outline with holes (x across, y up) at z = 0, facing +z */
export function face(outer: [number, number][], holes: [number, number][][] = []) {
  const s = new THREE.Shape(outer.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const h of holes) s.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))));
  return new THREE.ShapeGeometry(s);
}
/** a strip of quads along a polyline in the xy plane, from z = z0 to z = z1 (an arch's intrados) */
export function reveal(pts: [number, number][], z0: number, z1: number) {
  const pos: number[] = [];
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i];
    pos.push(ax, ay, z0, bx, by, z0, ax, ay, z1, bx, by, z0, bx, by, z1, ax, ay, z1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}
/** a ruled band between rows of points (quads split into triangles) */
export function grid(rows: THREE.Vector3[][], closed = false) {
  const R = rows.length, C = rows[0].length;
  const pos: number[] = [];
  const cmax = closed ? C : C - 1;
  for (let i = 0; i + 1 < R; i++) for (let j = 0; j < cmax; j++) {
    const j2 = (j + 1) % C;
    const a = rows[i][j], b = rows[i][j2], c = rows[i + 1][j], d = rows[i + 1][j2];
    pos.push(a.x, a.y, a.z, c.x, c.y, c.z, b.x, b.y, b.z, b.x, b.y, b.z, c.x, c.y, c.z, d.x, d.y, d.z);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}
export function fan(pts: THREE.Vector3[]) {
  const pos: number[] = [];
  for (let i = 1; i + 1 < pts.length; i++) { const a = pts[0], b = pts[i], c = pts[i + 1]; pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}
export const quad = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3) => fan([a, b, c, d]);

/** points of a round (or segmental) arch opening, from the bottom-left jamb up over the crown and down
 *  to the bottom-right jamb: width w, jambs from y0 to the springing ys, `segs` steps over the arch */
export function archOutline(w: number, y0: number, ys: number, segs: number, rise = w / 2): [number, number][] {
  const pts: [number, number][] = [[-w / 2, y0]];
  if (ys > y0 + 1e-3) pts.push([-w / 2, ys]);
  // a segmental arch of chord w and the given rise (a semicircle when rise = w / 2)
  const r = (rise * rise + (w / 2) ** 2) / (2 * rise), cy = ys + rise - r, a0 = Math.atan2(Math.abs(ys - cy), -w / 2), a1 = Math.atan2(Math.abs(ys - cy), w / 2);
  for (let k = 1; k < segs; k++) { const a = a0 + (a1 - a0) * (k / segs); pts.push([r * Math.cos(a), cy + r * Math.sin(a)]); }
  pts.push([w / 2, ys]);
  if (ys > y0 + 1e-3) pts.push([w / 2, y0]);
  return pts;
}
/** a flat (lintel) opening */
export const rectOutline = (w: number, y0: number, y1: number): [number, number][] => [[-w / 2, y0], [-w / 2, y1], [w / 2, y1], [w / 2, y0]];

/** A wall face W wide and from y0 to y1 with one opening, plus the opening's reveal `depth` deep (into -z)
 *  and an optional dark back plane `back` metres behind: the arch reads as a frame with a black hole. */
export function openingBay(k: Kit, W: number, y0: number, y1: number, hole: [number, number][], depth: number, cells: { face: string; reveal: string; back?: string }, tint = '#ffffff', glowIn = 0, back = 0) {
  const outer: [number, number][] = [[-W / 2, y0], [W / 2, y0], [W / 2, y1], [-W / 2, y1]];
  // the hole must run counter to the outer outline; ShapeGeometry wants it inside
  const holeCW = hole.slice().reverse();
  const touches = hole[0][1] <= y0 + 1e-3;
  if (touches) {
    // an opening down to the floor: the face is one outline going round it
    const o: [number, number][] = [[-W / 2, y0], [hole[0][0], y0], ...hole.slice(1, -1), [hole[hole.length - 1][0], y0], [W / 2, y0], [W / 2, y1], [-W / 2, y1]];
    k.add(face(o), cells.face, tint);
  } else {
    k.add(face(outer, [holeCW]), cells.face, tint);
  }
  const ring = touches ? hole : [...hole, hole[0]];
  k.add(reveal(ring, 0, -depth), cells.reveal, shade(tint, 0.72), glowIn * 0.8);
  if (back > 0 && cells.back) {
    // the dark ambulatory behind: back wall, floor and ceiling of the opening's depth
    const xs = hole.map((p) => p[0]), ys = hole.map((p) => p[1]);
    const x0 = Math.min(...xs) - 0.6, x1 = Math.max(...xs) + 0.6, yb = Math.min(...ys), yt = Math.max(...ys) + 0.4;
    k.add(quad(V(x0, yb, -depth - back), V(x1, yb, -depth - back), V(x1, yt, -depth - back), V(x0, yt, -depth - back)), cells.back, '#ffffff', glowIn);
    k.add(quad(V(x0, yt, -depth), V(x1, yt, -depth), V(x1, yt, -depth - back), V(x0, yt, -depth - back)), cells.back, '#bbbbbb', glowIn);
  }
}

/** darker or lighter version of a hex colour */
export function shade(hex: string, k: number) {
  const c = new THREE.Color(hex);
  c.multiplyScalar(k);
  return '#' + c.getHexString();
}

/** A stair: n steps rising `rise` over `run` along +z (from z0), w wide, centred on x; front and tread faces only. */
export function stair(w: number, rise: number, run: number, n: number, x = 0, y0 = 0, z0 = 0, cheeks = true) {
  const pos: number[] = [];
  const h = rise / n, d = run / n;
  for (let i = 0; i < n; i++) {
    const y = y0 + i * h, z = z0 + i * d;
    // riser (faces -z)
    pos.push(x - w / 2, y, z, x + w / 2, y + h, z, x + w / 2, y, z, x - w / 2, y, z, x - w / 2, y + h, z, x + w / 2, y + h, z);
    // tread
    pos.push(x - w / 2, y + h, z, x - w / 2, y + h, z + d, x + w / 2, y + h, z + d, x - w / 2, y + h, z, x + w / 2, y + h, z + d, x + w / 2, y + h, z);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  if (!cheeks) return g;
  // the two side cheeks: a right triangle each (the stair's own parapets come separately)
  const c = [fan([V(x - w / 2, y0, z0), V(x - w / 2, y0, z0 + run), V(x - w / 2, y0 + rise, z0 + run)]), fan([V(x + w / 2, y0, z0), V(x + w / 2, y0 + rise, z0 + run), V(x + w / 2, y0, z0 + run)])];
  return mergeGeometries([g, ...c].map((q) => q.index ? q.toNonIndexed() : q))!;
}

/** a hip roof over a w x d rectangle (x, z centred), eaves at y, ridge `rise` higher */
export function hipRoof(w: number, d: number, rise: number, x = 0, y = 0, z = 0) {
  const r = Math.min(w, d) / 2;
  const ridge = Math.max(0, (Math.max(w, d) - 2 * r) / 2);
  const along = w >= d;
  const A = along ? V(x - ridge, y + rise, z) : V(x, y + rise, z - ridge), B = along ? V(x + ridge, y + rise, z) : V(x, y + rise, z + ridge);
  const c = [V(x - w / 2, y, z - d / 2), V(x + w / 2, y, z - d / 2), V(x + w / 2, y, z + d / 2), V(x - w / 2, y, z + d / 2)];
  const parts = along
    ? [quad(c[0], A, B, c[1]), quad(c[2], B, A, c[3]), fan([c[1], B, c[2]]), fan([c[3], A, c[0]])]
    : [quad(c[1], A, B, c[2]), quad(c[3], B, A, c[0]), fan([c[0], A, c[1]]), fan([c[2], B, c[3]])];
  return mergeGeometries(parts)!;
}
/** a gable roof, ridge along x */
export function gableRoof(w: number, d: number, rise: number, x = 0, y = 0, z = 0, over = 0.4) {
  const W = w / 2 + over, D = d / 2 + over;
  const a = V(x - W, y, z - D), b = V(x + W, y, z - D), c = V(x + W, y, z + D), e = V(x - W, y, z + D);
  const r0 = V(x - W, y + rise, z), r1 = V(x + W, y + rise, z);
  return mergeGeometries([quad(a, r0, r1, b), quad(c, r1, r0, e), fan([V(x - w / 2, y, z - d / 2), V(x - w / 2, y, z + d / 2), V(x - w / 2, y + rise, z)]), fan([V(x + w / 2, y, z - d / 2), V(x + w / 2, y + rise, z), V(x + w / 2, y, z + d / 2)])])!;
}

/** A column (free-standing): base, shaft (sides `seg`, tapering), capital; `order` picks the capital. */
export function column(k: Kit, h: number, d: number, seg: number, x: number, y: number, z: number, cell = 'trav', tint = '#ffffff', order: 'tuscan' | 'ionic' | 'corinthian' = 'corinthian', glow = 0) {
  const base = d * 0.5, cap = order === 'corinthian' ? d * 1.15 : order === 'ionic' ? d * 0.55 : d * 0.45;
  k.add(cyl(d * 0.68, d * 0.72, base, seg, x, y, z, true), cell, tint, glow);
  k.add(cyl(d * 0.43, d * 0.5, h - base - cap, seg, x, y + base, z, true), cell, tint, glow);
  if (order === 'corinthian') k.add(cyl(d * 0.72, d * 0.45, cap, seg, x, y + h - cap, z, true), cell, tint, glow);
  else k.add(cyl(d * 0.62, d * 0.47, cap, seg, x, y + h - cap, z, true), cell, tint, glow);
  k.add(sbox(d * 1.5, d * 0.22, d * 1.5, x, y + h - d * 0.22, z), cell, tint, glow);
}
/** an engaged half column on a wall face at z = 0, facing +z */
export function halfColumn(k: Kit, h: number, d: number, x: number, y: number, cell = 'trav', tint = '#ffffff', capH = 0.9) {
  k.add(cyl(d * 0.5, d * 0.5, h - capH, 4, x, y, 0, true, -Math.PI / 2, Math.PI), cell, tint);
  k.add(boxFaces(d * 1.35, capH, d * 0.75, '+x-x+y+z-y', x, y + h - capH, d * 0.18), cell, shade(tint, 0.95));
}

/** Arc-length lookup on an ellipse (half-axes a along x, b along z): point and outward normal at a
 *  distance s along the perimeter, measured from (a, 0) going towards +z. */
export function ellipse(a: number, b: number) {
  const N = 8192, th = new Float64Array(N + 1), len = new Float64Array(N + 1);
  let acc = 0;
  for (let i = 0; i <= N; i++) {
    const t = (i / N) * Math.PI * 2;
    th[i] = t;
    if (i) { const t0 = th[i - 1]; acc += Math.hypot(a * (Math.cos(t) - Math.cos(t0)), b * (Math.sin(t) - Math.sin(t0))); }
    len[i] = acc;
  }
  const P = acc;
  const at = (s: number) => {
    s = ((s % P) + P) % P;
    let lo = 0, hi = N;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (len[m] < s) lo = m; else hi = m; }
    const f = (s - len[lo]) / Math.max(1e-9, len[hi] - len[lo]);
    const t = th[lo] + (th[hi] - th[lo]) * f;
    const px = a * Math.cos(t), pz = b * Math.sin(t);
    // outward normal of the ellipse
    let nx = Math.cos(t) / a, nz = Math.sin(t) / b;
    const l = Math.hypot(nx, nz); nx /= l; nz /= l;
    return { x: px, z: pz, nx, nz, t };
  };
  return { perimeter: P, at };
}

/** Bend a kit built in a straight frame (x along the wall, z outward, y up) onto an ellipse: local x
 *  becomes arc length s0 + x, local z the distance outside the ellipse along its normal. */
export function bendOnEllipse(k: Kit, e: ReturnType<typeof ellipse>, s0: number) {
  return k.warp((x, y, z) => {
    const p = e.at(s0 + x);
    return [p.x + p.nx * z, y, p.z + p.nz * z];
  });
}

export function dump(file: string, kits: Kit[]) {
  const posArr: number[] = [], colArr: number[] = [];
  const c = new THREE.Color(), t = new THREE.Color();
  for (const k of kits) for (const p of k.parts) {
    const g = p.g.index ? p.g.toNonIndexed() : p.g;
    const a = g.getAttribute('position');
    c.set(CELL[p.cell] ?? '#ff00ff');
    t.set(p.tint);
    const r = Math.min(255, Math.round(c.r * t.r * 255)), gg = Math.min(255, Math.round(c.g * t.g * 255)), b = Math.min(255, Math.round(c.b * t.b * 255));
    const flag = p.glow > 0.5 ? 2 : p.cell === 'water' ? 1 : 0;
    for (let i = 0; i + 2 < a.count; i += 3) {
      for (let k2 = 0; k2 < 3; k2++) posArr.push(a.getX(i + k2), a.getY(i + k2), a.getZ(i + k2));
      colArr.push(r, gg, b, flag);
    }
  }
  writeFileSync(file + '.pos', Buffer.from(new Float32Array(posArr).buffer));
  writeFileSync(file + '.col', Buffer.from(new Uint8Array(colArr).buffer));
  return posArr.length / 9;
}
export { THREE, mergeGeometries };
