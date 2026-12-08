// Bay city landmarks scratch: geometry helpers (three.js in Node) for prototype kits, triangle counts
// and previews. Nothing here is game code; it shows the recipes in LANDMARKS.md build and what they cost.
import * as THREE from 'three';
import { writeFileSync } from 'node:fs';

/** S = solid atlas material (bark, stone, wood, rope; emissive cells glow at night),
 *  L = leaf material (alpha-cut cards + vertex-coloured foliage, sways), A = additive glow/shaft cards */
export type Mat = 'S' | 'L' | 'A';
export type Col = string | ((x: number, y: number, z: number, nx: number, ny: number, nz: number) => string);
export interface Part { g: THREE.BufferGeometry; col: Col; mat: Mat }
export const tris = (g: THREE.BufferGeometry) => (g.index ? g.index.count : g.getAttribute('position').count) / 3;

export function hash(x: number, y = 0, z = 0) {
  const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453;
  return s - Math.floor(s);
}
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export class Kit {
  parts: Part[] = [];
  constructor(public name: string) {}
  add(g: THREE.BufferGeometry, col: Col, mat: Mat = 'S') { this.parts.push({ g, col, mat }); return g; }
  tris(mat?: Mat) { let n = 0; for (const p of this.parts) if (!mat || p.mat === mat) n += tris(p.g); return n; }
  byMat() { const o: Record<string, number> = {}; for (const p of this.parts) o[p.mat] = (o[p.mat] ?? 0) + tris(p.g); return o; }
  apply(m: THREE.Matrix4) { for (const p of this.parts) p.g.applyMatrix4(m); return this; }
  place(x: number, y: number, z: number, yaw = 0, s = 1) {
    return this.apply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw), new THREE.Vector3(s, s, s)));
  }
  take(k: Kit) { this.parts.push(...k.parts); return this; }
  bbox() { const b = new THREE.Box3(); for (const p of this.parts) { p.g.computeBoundingBox(); b.union(p.g.boundingBox!); } return b; }
  /** dump triangles (float32 xyz ×3) and colours (u8 rgba; a = 0 solid, 1 leaf, 2 glow) for render.py */
  dump(base: string) {
    const pos: number[] = [], col: number[] = [];
    const c = new THREE.Color();
    for (const p of this.parts) {
      const g = p.g.index ? p.g.toNonIndexed() : p.g;
      const a = g.getAttribute('position');
      for (let t = 0; t + 2 < a.count; t += 3) {
        const v = [0, 1, 2].map((k) => new THREE.Vector3(a.getX(t + k), a.getY(t + k), a.getZ(t + k)));
        const n = new THREE.Vector3().subVectors(v[1], v[0]).cross(new THREE.Vector3().subVectors(v[2], v[0])).normalize();
        const cx = (v[0].x + v[1].x + v[2].x) / 3, cy = (v[0].y + v[1].y + v[2].y) / 3, cz = (v[0].z + v[1].z + v[2].z) / 3;
        c.set(typeof p.col === 'function' ? p.col(cx, cy, cz, n.x, n.y, n.z) : p.col);
        const rgb = { r: 0, g: 0, b: 0 } as THREE.RGB;
        c.getRGB(rgb, THREE.SRGBColorSpace); // three stores colours linear; render.py expects sRGB bytes
        for (const q of v) pos.push(q.x, q.y, q.z);
        col.push(Math.round(rgb.r * 255), Math.round(rgb.g * 255), Math.round(rgb.b * 255), p.mat === 'S' ? 0 : p.mat === 'L' ? 1 : 2);
      }
    }
    writeFileSync(base + '.pos', Buffer.from(new Float32Array(pos).buffer));
    writeFileSync(base + '.col', Buffer.from(new Uint8Array(col).buffer));
    return pos.length / 9;
  }
}

export const box = (w: number, h: number, d: number, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) => {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rz) g.rotateZ(rz);
  if (rx) g.rotateX(rx);
  if (ry) g.rotateY(ry);
  return g.translate(x, y, z);
};
/** box standing on y */
export const sbox = (w: number, h: number, d: number, x = 0, y = 0, z = 0, ry = 0) => box(w, h, d, x, y + h / 2, z, ry);
export const cyl = (rt: number, rb: number, h: number, seg: number, x = 0, y = 0, z = 0, open = false) =>
  new THREE.CylinderGeometry(rt, rb, h, seg, 1, open).translate(x, y + h / 2, z);
export const lathe = (pts: [number, number][], seg: number) =>
  new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(0.001, r), y)), seg);

/** A lumpy blob: icosphere pushed in and out; `flat` squashes the underside (cumulus crowns). */
export function blob(detail: number, r: [number, number, number], at: [number, number, number], lump: number, flat = 1) {
  const g = new THREE.IcosahedronGeometry(1, detail);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 1 + (hash(Math.round(x * 97) + at[0], Math.round(y * 97) + at[1], Math.round(z * 97) + at[2]) - 0.5) * lump;
    const yy = y < 0 ? y * flat : y;
    p.setXYZ(i, x * k * r[0] + at[0], yy * k * r[1] + at[1], z * k * r[2] + at[2]);
  }
  g.computeVertexNormals();
  return g;
}

/** A tube along a path with a radius per point, `sides` round; parallel-transported frames. */
export function tube(path: THREE.Vector3[], radii: number[], sides: number, cap = false) {
  const n = path.length;
  const pos: number[] = [], idx: number[] = [];
  const T: THREE.Vector3[] = [];
  for (let i = 0; i < n; i++) T.push(new THREE.Vector3().subVectors(path[Math.min(n - 1, i + 1)], path[Math.max(0, i - 1)]).normalize());
  let N = new THREE.Vector3(0, 1, 0);
  if (Math.abs(N.dot(T[0])) > 0.9) N.set(1, 0, 0);
  N = N.sub(T[0].clone().multiplyScalar(N.dot(T[0]))).normalize();
  for (let i = 0; i < n; i++) {
    if (i > 0) { N.sub(T[i].clone().multiplyScalar(N.dot(T[i]))).normalize(); }
    const B = new THREE.Vector3().crossVectors(T[i], N);
    for (let k = 0; k < sides; k++) {
      const a = (k / sides) * Math.PI * 2;
      const v = path[i].clone().addScaledVector(N, Math.cos(a) * radii[i]).addScaledVector(B, Math.sin(a) * radii[i]);
      pos.push(v.x, v.y, v.z);
    }
  }
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < sides; k++) {
    const a = i * sides + k, b = i * sides + ((k + 1) % sides), c = (i + 1) * sides + k, d = (i + 1) * sides + ((k + 1) % sides);
    idx.push(a, c, b, b, c, d);
  }
  if (cap) { const e = pos.length / 3; pos.push(path[n - 1].x, path[n - 1].y, path[n - 1].z); for (let k = 0; k < sides; k++) idx.push((n - 1) * sides + k, e, (n - 1) * sides + ((k + 1) % sides)); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** points along a quadratic-ish limb: from p0 heading out at azimuth az, rising at e0 then levelling to e1 */
export function limbPath(p0: THREE.Vector3, az: number, len: number, e0: number, e1: number, steps: number, droop = 0) {
  const out = [p0.clone()];
  const p = p0.clone();
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const e = e0 + (e1 - e0) * Math.min(1, t * 1.6) - droop * t * t;
    const d = len / steps;
    p.x += Math.cos(az) * Math.cos(e) * d; p.z += Math.sin(az) * Math.cos(e) * d; p.y += Math.sin(e) * d;
    out.push(p.clone());
  }
  return out;
}

/** A plank-buttress fin: a thin sinuous wall from the trunk (radius r0) out to reach R at azimuth az,
 *  height h at the trunk falling to the ground with a concave edge; t0/t1 thickness at trunk/tip. */
export function fin(az: number, r0: number, R: number, h: number, meander: number, t0: number, t1: number, K: number) {
  const pos: number[] = [], idx: number[] = [];
  const dir = new THREE.Vector3(Math.cos(az), 0, Math.sin(az)), perp = new THREE.Vector3(-Math.sin(az), 0, Math.cos(az));
  for (let i = 0; i < K; i++) {
    const u = i / (K - 1);
    const d = r0 + (R - r0) * u;
    const c = dir.clone().multiplyScalar(d).addScaledVector(perp, meander * Math.sin(Math.PI * u * 1.25));
    const top = h * Math.pow(1 - u, 1.9) + 0.35;
    const t = (t0 + (t1 - t0) * u) / 2;
    // the fin's own sideways direction follows the meander's slope
    const sl = meander * Math.cos(Math.PI * u * 1.25) * Math.PI * 1.25 / (R - r0);
    const side = perp.clone().addScaledVector(dir, -sl).normalize();
    const L = c.clone().addScaledVector(side, -t), Rr = c.clone().addScaledVector(side, t);
    pos.push(L.x, -0.8, L.z, L.x, top - t * 0.8, L.z, c.x, top, c.z, Rr.x, top - t * 0.8, Rr.z, Rr.x, -0.8, Rr.z);
  }
  for (let i = 0; i < K - 1; i++) for (let k = 0; k < 4; k++) {
    const a = i * 5 + k, b = a + 1, c = a + 5, d = a + 6;
    idx.push(a, c, b, b, c, d);
  }
  const e = (K - 1) * 5; idx.push(e, e + 1, e + 4, e + 1, e + 3, e + 4, e + 1, e + 2, e + 3);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Alpha-cut leaf cards scattered over an ellipsoid's upper and outer surface (two-sided). */
export function cards(at: [number, number, number], r: [number, number, number], n: number, size: number, rand: () => number) {
  const gs: THREE.BufferGeometry[] = [];
  for (let k = 0; k < n; k++) {
    const az = rand() * Math.PI * 2, el = -0.15 + rand() * 1.1;
    const nx = Math.cos(az) * Math.cos(el), ny = Math.sin(el), nz = Math.sin(az) * Math.cos(el);
    const q = new THREE.PlaneGeometry(size * (0.8 + rand() * 0.4), size * (0.6 + rand() * 0.3));
    q.rotateX(-0.25 - rand() * 0.5);
    q.rotateY(-az + Math.PI / 2);
    q.translate(at[0] + nx * r[0] * 0.92, at[1] + ny * r[1] * 0.92, at[2] + nz * r[2] * 0.92);
    gs.push(q);
    const b = q.clone(); const ix = b.getIndex()!; for (let i = 0; i < ix.count; i += 3) { const t = ix.getX(i + 1); ix.setX(i + 1, ix.getX(i + 2)); ix.setX(i + 2, t); }
    gs.push(b);
  }
  return gs;
}

/** a hanging rope/liana: a catenary-ish sag between a and b (or a free hang when b is below a) */
export function sag(a: THREE.Vector3, b: THREE.Vector3, dip: number, steps: number) {
  const out: THREE.Vector3[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const p = a.clone().lerp(b, t);
    p.y -= dip * 4 * t * (1 - t);
    out.push(p);
  }
  return out;
}

/** a vertical prism from a plan polygon (CCW from above), base y0, height h; `batter` leans walls in (m) */
export function prism(poly: [number, number][], y0: number, h: number, batter = 0) {
  const shape = new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x, -z)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false, curveSegments: 4 });
  g.rotateX(-Math.PI / 2).translate(0, y0, 0);
  if (batter) {
    const p = g.getAttribute('position') as THREE.BufferAttribute;
    let cx = 0, cz = 0; for (const [x, z] of poly) { cx += x; cz += z; } cx /= poly.length; cz /= poly.length;
    for (let i = 0; i < p.count; i++) {
      const t = (p.getY(i) - y0) / h;
      const dx = p.getX(i) - cx, dz = p.getZ(i) - cz, d = Math.hypot(dx, dz) || 1;
      p.setX(i, p.getX(i) - (dx / d) * batter * t); p.setZ(i, p.getZ(i) - (dz / d) * batter * t);
    }
    g.computeVertexNormals();
  }
  return g;
}

export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

// ---------------------------------------------------------------- bay city additions

/** A chamfered rectangular prism through rings (bottom to top): each ring is a centre (cx, cz) at y with
 *  widths w (x) and d (z); corners cut by ch. 8 sides; optional top cap. Used for the bridge's legs. */
export function taper(rings: { y: number; cx: number; cz: number; w: number; d: number }[], ch: number, cap = true) {
  const pos: number[] = [], idx: number[] = [];
  const ringPts = (r: (typeof rings)[0]) => {
    const hw = r.w / 2, hd = r.d / 2, c = Math.min(ch, hw * 0.45, hd * 0.45);
    const p: [number, number][] = [[hw, hd - c], [hw - c, hd], [-hw + c, hd], [-hw, hd - c], [-hw, -hd + c], [-hw + c, -hd], [hw - c, -hd], [hw, -hd + c]];
    return p.map(([x, z]) => [r.cx + x, r.y, r.cz + z]);
  };
  // flat-shaded: separate quads per side
  for (let i = 0; i < rings.length - 1; i++) {
    const a = ringPts(rings[i]), b = ringPts(rings[i + 1]);
    for (let k = 0; k < 8; k++) {
      const k2 = (k + 1) % 8, base = pos.length / 3;
      pos.push(...a[k], ...a[k2], ...b[k2], ...b[k]);
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }
  if (cap) {
    const t = ringPts(rings[rings.length - 1]), base = pos.length / 3;
    for (const p of t) pos.push(...p);
    for (let k = 1; k < 7; k++) idx.push(base, base + k + 1, base + k);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** A box beam from a to b with cross-section w × h (h along the beam's "up", kept near world up). */
export function beam(a: THREE.Vector3, b: THREE.Vector3, w: number, h: number) {
  const d = new THREE.Vector3().subVectors(b, a);
  const L = d.length();
  const g = new THREE.BoxGeometry(w, h, L);
  const f = d.clone().normalize();
  let up = new THREE.Vector3(0, 1, 0);
  if (Math.abs(f.dot(up)) > 0.95) up = new THREE.Vector3(1, 0, 0);
  const r = new THREE.Vector3().crossVectors(up, f).normalize();
  const u = new THREE.Vector3().crossVectors(f, r);
  const m = new THREE.Matrix4().makeBasis(r, u, f);
  m.setPosition(a.clone().add(b).multiplyScalar(0.5));
  g.applyMatrix4(m);
  return g;
}

/** Extrude a 2D outline (x right, y up; optional holes) by depth along z, centred on z = 0. */
export function plate(outline: [number, number][], depth: number, holes: [number, number][][] = [], seg = 12) {
  const s = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const h of holes) s.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))));
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: seg });
  g.translate(0, 0, -depth / 2);
  return g;
}
/** points of an ellipse arc (centre cx, cy; semi-axes a, b) from angle t0 to t1 (radians), n steps */
export function arc(cx: number, cy: number, a: number, b: number, t0: number, t1: number, n: number): [number, number][] {
  const o: [number, number][] = [];
  for (let i = 0; i <= n; i++) { const t = t0 + ((t1 - t0) * i) / n; o.push([cx + a * Math.cos(t), cy + b * Math.sin(t)]); }
  return o;
}
export const circle = (cx: number, cy: number, r: number, n: number) => arc(cx, cy, r, r, 0, Math.PI * 2 * (1 - 1 / n), n - 1);

/** A gable roof prism: ridge along z, eaves at y0 spanning x ±w/2 (+ overhang o), ridge height h, length d. */
export function gableRoof(w: number, h: number, d: number, o = 0.3) {
  return plate([[-w / 2 - o, -o * h / (w / 2)], [w / 2 + o, -o * h / (w / 2)], [0, h]], d);
}
/** a gable end wall (triangle prism) filling the gable: ridge along z */
export function gableEnd(w: number, h: number, d: number) { return plate([[-w / 2, 0], [w / 2, 0], [0, h]], d); }

/** A hipped or pyramid cap: base w × d at y 0 rising to a ridge (or point when ridge = 0) at h. */
export function hipRoof(w: number, d: number, h: number, ridge = 0) {
  const hw = w / 2, hd = d / 2, r = Math.min(ridge, w) / 2;
  const P = [[-hw, 0, -hd], [hw, 0, -hd], [hw, 0, hd], [-hw, 0, hd], [-r, h, 0], [r, h, 0]];
  const idx = [0, 4, 1, 1, 4, 5, 1, 5, 2, 2, 5, 3, 3, 5, 4, 3, 4, 0, 0, 1, 2, 0, 2, 3];
  const pos: number[] = [];
  for (const i of idx) pos.push(...(P[i] as [number, number, number]));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** A triangle list from raw quads/tris (flat). */
export function mesh(tris: number[][]) {
  const pos: number[] = [];
  for (const t of tris) pos.push(...t);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}
export const quad = (a: number[], b: number[], c: number[], d: number[]) => [[...a, ...b, ...c], [...a, ...c, ...d]];

/** Sweep an open cross-section polyline (x across, y up, relative to the path) along stations
 *  (cx, y, z) running along +z: quads between consecutive sections (flat, no caps). */
export function sweep(stations: [number, number, number][], section: [number, number][], closed = false) {
  const pos: number[] = [];
  const sec = closed ? [...section, section[0]] : section;
  for (let i = 0; i < stations.length - 1; i++) {
    const [x0, y0, z0] = stations[i], [x1, y1, z1] = stations[i + 1];
    for (let k = 0; k < sec.length - 1; k++) {
      const a = [x0 + sec[k][0], y0 + sec[k][1], z0], b = [x0 + sec[k + 1][0], y0 + sec[k + 1][1], z0];
      const c = [x1 + sec[k + 1][0], y1 + sec[k + 1][1], z1], d = [x1 + sec[k][0], y1 + sec[k][1], z1];
      pos.push(...a, ...b, ...c, ...a, ...c, ...d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}
export const rect = (cx: number, cy: number, w: number, h: number): [number, number][] => [[cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx + w / 2, cy + h / 2], [cx - w / 2, cy + h / 2]];
