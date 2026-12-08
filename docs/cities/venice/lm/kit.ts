// Venice landmarks prototype: geometry helpers (three.js in Node). Every part carries an atlas cell id and
// UVs in metres; the cell's tile size turns them into tile units (the tiled-atlas shader repeats a cell).
// Design scratch only: nothing here ships; it proves recipes, triangle counts and silhouettes.
import * as THREE from 'three';

export type V3 = [number, number, number];
export interface Part { pos: Float32Array; uv: Float32Array; cell: string }

/** Non-indexed copy with uv kept (metres). */
function flat(g: THREE.BufferGeometry): { pos: Float32Array; uv: Float32Array } {
  const n = g.index ? g.toNonIndexed() : g;
  const p = n.getAttribute('position') as THREE.BufferAttribute;
  const u = n.getAttribute('uv') as THREE.BufferAttribute | undefined;
  const pos = new Float32Array(p.array as ArrayLike<number>);
  const uv = u ? new Float32Array(u.array as ArrayLike<number>) : new Float32Array((p.count) * 2);
  return { pos, uv };
}

export class Kit {
  parts: Part[] = [];
  constructor(public name = '') {}
  add(g: THREE.BufferGeometry, cell: string) { const { pos, uv } = flat(g); this.parts.push({ pos, uv, cell }); return this; }
  tris(cell?: string) { let n = 0; for (const p of this.parts) if (!cell || p.cell === cell) n += p.pos.length / 9; return n; }
  apply(m: THREE.Matrix4) {
    const v = new THREE.Vector3();
    for (const p of this.parts) for (let i = 0; i < p.pos.length; i += 3) { v.set(p.pos[i], p.pos[i + 1], p.pos[i + 2]).applyMatrix4(m); p.pos[i] = v.x; p.pos[i + 1] = v.y; p.pos[i + 2] = v.z; }
    return this;
  }
  /** yaw: rotation about y (rad), then translate */
  place(x: number, y: number, z: number, yaw = 0, s = 1) { return this.apply(new THREE.Matrix4().makeRotationY(yaw).scale(new THREE.Vector3(s, s, s)).setPosition(x, y, z)); }
  take(k: Kit) { for (const p of k.parts) this.parts.push({ pos: p.pos.slice(), uv: p.uv.slice(), cell: p.cell }); return this; }
  clone() { return new Kit(this.name).take(this); }
  bbox() {
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (const p of this.parts) for (let i = 0; i < p.pos.length; i += 3) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p.pos[i + k]); hi[k] = Math.max(hi[k], p.pos[i + k]); }
    return { lo, hi };
  }
  byCell() { const o: Record<string, number> = {}; for (const p of this.parts) o[p.cell] = (o[p.cell] ?? 0) + p.pos.length / 9; return o; }
}

// ---------- primitives (uv in metres) ----------

/** Box centred on (x, y, z); uv per face in metres. */
export function box(w: number, h: number, d: number, x = 0, y = 0, z = 0, ry = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.getAttribute('uv') as THREE.BufferAttribute;
  // faces: +x, -x, +y, -y, +z, -z (4 verts each)
  const dims: [number, number][] = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0], uv.getY(i) * dims[f][1]); }
  if (ry) g.rotateY(ry);
  return g.translate(x, y, z);
}
/** Box standing on y (base at y). */
export const sbox = (w: number, h: number, d: number, x = 0, y = 0, z = 0, ry = 0) => box(w, h, d, x, y + h / 2, z, ry);
/** Box without its bottom face (saves 2 tris on everything that stands on the ground). */
export function sboxNB(w: number, h: number, d: number, x = 0, y = 0, z = 0, ry = 0) {
  const g = sbox(w, h, d, x, y, z, ry).toNonIndexed();
  const p = g.getAttribute('position') as THREE.BufferAttribute, u = g.getAttribute('uv') as THREE.BufferAttribute;
  // BoxGeometry non-indexed: 6 faces x 2 tris x 3 verts; face 3 (-y) is verts 18..23
  const keep = (a: THREE.BufferAttribute, item: number) => { const arr = Array.from(a.array as ArrayLike<number>); arr.splice(18 * item, 6 * item); return new THREE.Float32BufferAttribute(arr, item); };
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', keep(p, 3)); out.setAttribute('uv', keep(u, 2));
  return out;
}
/** Four walls only (no top, no bottom): 8 tris. Base at y. */
export function walls(w: number, h: number, d: number, x = 0, y = 0, z = 0) {
  const g = sbox(w, h, d, x, y, z).toNonIndexed();
  const p = g.getAttribute('position') as THREE.BufferAttribute, u = g.getAttribute('uv') as THREE.BufferAttribute;
  const keep = (a: THREE.BufferAttribute, item: number) => { const arr = Array.from(a.array as ArrayLike<number>); arr.splice(12 * item, 12 * item); return new THREE.Float32BufferAttribute(arr, item); };
  const out = new THREE.BufferGeometry(); out.setAttribute('position', keep(p, 3)); out.setAttribute('uv', keep(u, 2));
  return out;
}
export function cyl(rt: number, rb: number, h: number, seg: number, x = 0, y = 0, z = 0, open = false) {
  const g = new THREE.CylinderGeometry(rt, rb, h, seg, 1, open);
  const uv = g.getAttribute('uv') as THREE.BufferAttribute;
  const c = 2 * Math.PI * Math.max(rt, rb);
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * c, uv.getY(i) * h);
  return g.translate(x, y + h / 2, z);
}
export const cone = (r: number, h: number, seg: number, x = 0, y = 0, z = 0) => cyl(0.0001, r, h, seg, x, y, z, true);
/** Lathe of [r, y] points; uv u = circumference at max r (m), v = profile length (m). */
export function lathe(pts: [number, number][], seg: number, x = 0, y = 0, z = 0) {
  const g = new THREE.LatheGeometry(pts.map(([r, yy]) => new THREE.Vector2(Math.max(0.0005, r), yy)), seg);
  const uv = g.getAttribute('uv') as THREE.BufferAttribute;
  let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  const c = 2 * Math.PI * Math.max(...pts.map((p) => p[0]));
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * c, uv.getY(i) * L);
  return g.translate(x, y, z);
}
/** Square pyramid (base w x d at y0, apex at y0 + h). */
export function pyramid(w: number, d: number, h: number, x = 0, y = 0, z = 0) {
  const g = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1, true);
  g.rotateY(Math.PI / 4);
  g.scale(w, h, d);
  const uv = g.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2 * (w + d), uv.getY(i) * Math.hypot(h, w / 2));
  return g.translate(x, y + h / 2, z);
}
/** Extrude a shape (in the xy plane) by depth along +z, centred on z; uv = shape metres. */
export function extrude(shape: THREE.Shape, depth: number, segs = 6) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: segs });
  return g.translate(0, 0, -depth / 2);
}
/** Gable roof prism: width w across x, ridge along z (len), eaves at y, ridge h above. */
export function gable(w: number, h: number, len: number, x = 0, y = 0, z = 0, ry = 0) {
  const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
  const g = extrude(s, len, 1);
  if (ry) g.rotateY(ry);
  return g.translate(x, y, z);
}
/** Hip roof: a box-like frustum to a ridge. */
export function hip(w: number, d: number, h: number, x = 0, y = 0, z = 0): THREE.BufferGeometry {
  if (d > w) return hip(d, w, h).rotateY(Math.PI / 2).translate(x, y, z);
  const rx = Math.max(0, (w - d) / 2);
  const p: V3[] = [[-w / 2, 0, -d / 2], [w / 2, 0, -d / 2], [w / 2, 0, d / 2], [-w / 2, 0, d / 2], [-rx, h, 0], [rx, h, 0]];
  const tri = (a: number, b: number, c: number) => [...p[a], ...p[b], ...p[c]];
  const pos = [...tri(0, 4, 1), ...tri(1, 4, 5), ...tri(1, 5, 2), ...tri(2, 5, 3), ...tri(3, 5, 4), ...tri(3, 4, 0)];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const uv: number[] = []; for (let i = 0; i < pos.length; i += 3) uv.push(pos[i] + pos[i + 2], pos[i + 1] * 1.4);
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g.translate(x, y, z);
}

// ---------- arches ----------
export type ArchKind = 'round' | 'pointed' | 'ogee' | 'flat';
/** Points of an arch from the left springing (x0, y0) to the right one, span w, rise r (excluded endpoints included). */
export function archPts(kind: ArchKind, x0: number, y0: number, w: number, r: number, segs = 6): [number, number][] {
  const out: [number, number][] = [];
  const xm = x0 + w / 2;
  if (kind === 'flat') return [[x0, y0], [x0 + w, y0]];
  if (kind === 'round') {
    for (let k = 0; k <= segs * 2; k++) { const a = Math.PI - (Math.PI * k) / (segs * 2); out.push([xm + (w / 2) * Math.cos(a), y0 + r * Math.sin(a)]); }
    return out;
  }
  if (kind === 'pointed') {
    const R = (w * w / 4 + r * r) / w; // centres on the springing line
    const cL = x0 + R, cR = x0 + w - R;
    const aTop = Math.atan2(r, xm - cL); // angle at the apex seen from the left centre
    for (let k = 0; k <= segs; k++) { const a = Math.PI - ((Math.PI - aTop) * k) / segs; out.push([cL + R * Math.cos(a), y0 + R * Math.sin(a)]); }
    for (let k = segs - 1; k >= 0; k--) { const a = Math.PI - ((Math.PI - aTop) * k) / segs; out.push([cR - R * Math.cos(a), y0 + R * Math.sin(a)]); }
    return out;
  }
  // ogee: a cubic per half, bulging out low and pulled in to a flame tip at the apex
  const half = (t: number, sgn: number): [number, number] => {
    const P0 = [x0, y0], C1 = [x0, y0 + 0.62 * r], C2 = [xm - 0.02 * w, y0 + 0.5 * r], P3 = [xm, y0 + r];
    const u = 1 - t;
    const x = u * u * u * P0[0] + 3 * u * u * t * C1[0] + 3 * u * t * t * C2[0] + t * t * t * P3[0];
    const y = u * u * u * P0[1] + 3 * u * u * t * C1[1] + 3 * u * t * t * C2[1] + t * t * t * P3[1];
    return sgn > 0 ? [x, y] : [2 * xm - x, y];
  };
  for (let k = 0; k <= segs; k++) out.push(half(k / segs, 1));
  for (let k = segs - 1; k >= 0; k--) out.push(half(k / segs, -1));
  return out;
}
/** A wall panel w x h with one arched opening (span sp centred, springing at sy, rise r), extruded depth. */
export function archBay(w: number, h: number, depth: number, kind: ArchKind, sp: number, sy: number, r: number, segs = 5) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(-w / 2, h); s.closePath();
  const hole = new THREE.Path();
  const pts = archPts(kind, -sp / 2, sy, sp, r, segs);
  hole.moveTo(-sp / 2, 0);
  for (const [x, y] of pts) hole.lineTo(x, y);
  hole.lineTo(sp / 2, 0);
  hole.closePath();
  // the opening reaches the ground: cut it as an outline instead of a hole (a shape with a notch)
  const o = new THREE.Shape();
  o.moveTo(-w / 2, 0); o.lineTo(-sp / 2, 0);
  for (const [x, y] of pts) o.lineTo(x, y);
  o.lineTo(sp / 2, 0); o.lineTo(w / 2, 0); o.lineTo(w / 2, h); o.lineTo(-w / 2, h); o.closePath();
  return extrude(o, depth, segs);
}
/** A run of n arched bays along x, starting at x = 0, each bay `bay` wide. */
export function arcade(k: Kit, cell: string, n: number, bay: number, h: number, depth: number, kind: ArchKind, sp: number, sy: number, r: number, segs = 5) {
  for (let i = 0; i < n; i++) k.add(archBay(bay, h, depth, kind, sp, sy, r, segs).translate(bay * (i + 0.5), 0, 0), cell);
  return k;
}
/** A flat shape outline extruded (e.g. a merlon or a crest), standing on y = 0 in the xy plane. */
export function outline(pts: [number, number][], depth: number) {
  const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) s.lineTo(p[0], p[1]); s.closePath();
  return extrude(s, depth, 1);
}
/** Merlon comb along x from 0 to len, one merlon every `step` m, height mh. detail 2 = Venetian leaf crown with
 *  side spikes (9 points), 1 = square merlon with a pointed cap (5), 0 = plain tooth (3). depth 0 = one flat
 *  outward-facing polygon (no back, no sides: merlons are never seen from the roof), else extruded. */
export function merlons(len: number, step: number, mh: number, depth: number, detail = 2) {
  const pts: [number, number][] = [[0, 0]];
  const n = Math.max(1, Math.round(len / step)), st = len / n, a = st * 0.31;
  for (let i = 0; i < n; i++) {
    const c = st * (i + 0.5);
    if (detail === 2) pts.push([c - a, 0], [c - a, mh * 0.36], [c - a * 1.25, mh * 0.5], [c - a * 0.55, mh * 0.56], [c, mh], [c + a * 0.55, mh * 0.56], [c + a * 1.25, mh * 0.5], [c + a, mh * 0.36], [c + a, 0]);
    else if (detail === 1) pts.push([c - a, 0], [c - a, mh * 0.7], [c, mh], [c + a, mh * 0.7], [c + a, 0]);
    else pts.push([c - a, 0], [c, mh], [c + a, 0]);
  }
  pts.push([len, 0]);
  if (depth > 0) return outline(pts, depth);
  const sh = new THREE.Shape(); sh.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) sh.lineTo(p[0], p[1]); sh.closePath();
  return new THREE.ShapeGeometry(sh, 1);
}
/** A whole arcade as ONE extruded outline with n arched notches (cheaper than n archBays): bays `bay` wide from x 0. */
export function archComb(n: number, bay: number, h: number, depth: number, kind: ArchKind, sp: number, sy: number, r: number, segs = 4) {
  const o: [number, number][] = [[0, 0]];
  for (let i = 0; i < n; i++) {
    const c = bay * (i + 0.5);
    if (sy > 0) o.push([c - sp / 2, 0]);
    o.push(...archPts(kind, c - sp / 2, sy, sp, r, segs));
    if (sy > 0) o.push([c + sp / 2, 0]);
  }
  o.push([bay * n, 0], [bay * n, h], [0, h]);
  return outline(o, depth);
}

// ---------- small shared parts ----------
/** Venetian funnel chimney (camino a campana): a slim shaft and an upturned cone, about 3 m tall. */
export function chimney(k: Kit, x: number, y: number, z: number, s = 1, sides = 6) {
  k.add(cyl(0.22 * s, 0.26 * s, 1.9 * s, sides, x, y, z, true), 'PL_TERRA');
  k.add(lathe([[0.24 * s, 0], [0.62 * s, 0.75 * s], [0.66 * s, 1.0 * s], [0.5 * s, 1.05 * s]], sides, x, y + 1.9 * s, z), 'PL_TERRA');
}
/** Altana: a timber roof terrace on four posts (w x d), deck 1.5 m above the roof at y. */
export function altana(k: Kit, w: number, d: number, x: number, y: number, z: number) {
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.add(sbox(0.16, 2.6, 0.16, x + sx * (w / 2 - 0.1), y, z + sz * (d / 2 - 0.1)), 'SW_TIMBER');
  k.add(sbox(w, 0.14, d, x, y + 1.5, z), 'SW_TIMBER');
  k.add(sbox(w, 0.08, 0.06, x, y + 2.45, z - d / 2), 'SW_TIMBER');
  k.add(sbox(w, 0.08, 0.06, x, y + 2.45, z + d / 2), 'SW_TIMBER');
  k.add(sbox(0.06, 0.08, d, x - w / 2, y + 2.45, z), 'SW_TIMBER');
  k.add(sbox(0.06, 0.08, d, x + w / 2, y + 2.45, z), 'SW_TIMBER');
}
/** A painted balustrade run: rails as boxes, the balusters painted on a thin slab (cell BALU). */
export function balustrade(k: Kit, len: number, x: number, y: number, z: number, ry = 0, h = 1.05) {
  const m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z);
  k.add(sbox(len, h - 0.16, 0.12).applyMatrix4(m), 'T_BALU');
  k.add(sbox(len + 0.1, 0.12, 0.34, 0, h - 0.16, 0).applyMatrix4(m), 'SW_ISTRIAN');
  k.add(sbox(len + 0.1, 0.12, 0.3, 0, 0, 0).applyMatrix4(m), 'SW_ISTRIAN');
}

export const deg = Math.PI / 180;
