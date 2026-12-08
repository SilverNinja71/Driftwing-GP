// Helionisos landmark builders: a prototype for LANDMARKS.md. Pure three.js geometry (no canvas), so
// counts run in Node and the same code renders in a headless browser. Every builder writes triangles
// into an Acc (position, normal, colour); a site is one Acc = one merged mesh = one draw call.
// Local frames: x along a building's long axis (its "east"), y up, z across (its "south").

import * as THREE from 'three';

export type Colour = THREE.ColorRepresentation | ((x: number, y: number, z: number) => THREE.ColorRepresentation);
const tmpC = new THREE.Color();
const v3 = () => new THREE.Vector3();

export function hash(x: number, y: number, z = 0) {
  const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453;
  return s - Math.floor(s);
}

/** Accumulates non-indexed triangles with per-triangle colour. */
export class Acc {
  pos: number[] = [];
  nor: number[] = [];
  col: number[] = [];
  get tris() { return this.pos.length / 9; }
  private paint(colour: Colour, cx: number, cy: number, cz: number) {
    tmpC.set(typeof colour === 'function' ? colour(cx, cy, cz) : colour);
    return tmpC;
  }
  /** Add any geometry, transformed by m; downward faces dropped when `noBottom`. */
  add(g: THREE.BufferGeometry, colour: Colour, m?: THREE.Matrix4, noBottom = false) {
    const geo = g.index ? g.toNonIndexed() : g;
    if (geo !== g) g.dispose();
    if (!geo.getAttribute('normal')) geo.computeVertexNormals();
    if (m) geo.applyMatrix4(m);
    const p = geo.getAttribute('position'), n = geo.getAttribute('normal');
    for (let t = 0; t + 2 < p.count; t += 3) {
      if (noBottom && n.getY(t) < -0.98 && n.getY(t + 1) < -0.98 && n.getY(t + 2) < -0.98) continue;
      const c = this.paint(colour, (p.getX(t) + p.getX(t + 1) + p.getX(t + 2)) / 3, (p.getY(t) + p.getY(t + 1) + p.getY(t + 2)) / 3, (p.getZ(t) + p.getZ(t + 1) + p.getZ(t + 2)) / 3);
      for (let k = 0; k < 3; k++) {
        this.pos.push(p.getX(t + k), p.getY(t + k), p.getZ(t + k));
        this.nor.push(n.getX(t + k), n.getY(t + k), n.getZ(t + k));
        this.col.push(c.r, c.g, c.b);
      }
    }
    geo.dispose();
  }
  /** One triangle with its own vertex normals (already in world space). */
  tri(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, na: THREE.Vector3, nb: THREE.Vector3, nc: THREE.Vector3, colour: Colour) {
    const k = this.paint(colour, (a.x + b.x + c.x) / 3, (a.y + b.y + c.y) / 3, (a.z + b.z + c.z) / 3);
    // wind the triangle so its front face agrees with the normals it was given
    const face = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
    if (face.dot(new THREE.Vector3().add(na).add(nb).add(nc)) < 0) { [b, c] = [c, b]; [nb, nc] = [nc, nb]; }
    for (const [p, n] of [[a, na], [b, nb], [c, nc]] as const) {
      this.pos.push(p.x, p.y, p.z);
      this.nor.push(n.x, n.y, n.z);
      this.col.push(k.r, k.g, k.b);
    }
  }
  merge(o: Acc) { this.pos.push(...o.pos); this.nor.push(...o.nor); this.col.push(...o.col); }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.computeBoundingSphere();
    return g;
  }
}

// ---------- transforms ----------
const M = () => new THREE.Matrix4();
export const T = (x: number, y: number, z: number) => M().makeTranslation(x, y, z);
export const RY = (a: number) => M().makeRotationY(a);
export const RZ = (a: number) => M().makeRotationZ(a);
export const RX = (a: number) => M().makeRotationX(a);
export const mul = (...ms: THREE.Matrix4[]) => ms.reduce((a, b) => a.multiply(b), M());

// ---------- palette (prototype vertex colours; the game maps these to atlas cells) ----------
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
export function box(acc: Acc, w: number, h: number, d: number, m: THREE.Matrix4, colour: Colour, noBottom = true) {
  acc.add(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), colour, m, noBottom);
}

/**
 * A fluted shaft standing on y = 0: `flutes` flat facets whose vertex normals tilt towards each facet's
 * middle, so every facet shades like a concave flute and the arrises between them read as sharp
 * lines in raking light, for the triangles of a plain polygon. r0/r1: radius at the foot/top.
 */
export function flutedShaft(acc: Acc, m: THREE.Matrix4, r0: number, r1: number, h: number, flutes: number, segs: number, colour: Colour, tilt = 0.55, entasis = 0.012) {
  const nm = new THREE.Matrix3().getNormalMatrix(m);
  const rad = (y: number) => r0 + (r1 - r0) * (y / h) + entasis * Math.sin(Math.PI * Math.min(1, y / h)) * r0;
  const slope = (r0 - r1) / h;
  const P = (a: number, y: number) => v3().set(rad(y) * Math.cos(a), y, rad(y) * Math.sin(a)).applyMatrix4(m);
  const N = (a: number, side: number) => {
    // radial, tilted towards the facet's middle (side +1: towards increasing angle)
    const c = Math.cos(tilt), s = Math.sin(tilt) * side;
    return v3().set(Math.cos(a) * c - Math.sin(a) * s, slope, Math.sin(a) * c + Math.cos(a) * s).applyMatrix3(nm).normalize();
  };
  for (let j = 0; j < segs; j++) {
    const y0 = (h * j) / segs, y1 = (h * (j + 1)) / segs;
    for (let k = 0; k < flutes; k++) {
      const a0 = (2 * Math.PI * k) / flutes, a1 = (2 * Math.PI * (k + 1)) / flutes;
      const A = P(a0, y0), B = P(a1, y0), C = P(a1, y1), D = P(a0, y1);
      const na = N(a0, 1), nb = N(a1, -1);
      acc.tri(A, C, B, na, nb, nb, colour);
      acc.tri(A, D, C, na, na, nb, colour);
    }
  }
}

/** A Doric column on y = 0: fluted shaft, echinus, abacus. `lod` 0 near, 1 far (octagon, no flutes). */
export function doricColumn(acc: Acc, m: THREE.Matrix4, H: number, D: number, topD: number, flutes: number, colour: Colour, lod = 0, broken = 1) {
  const capH = H * 0.083, abW = topD * 1.38, abH = capH * 0.42, echH = capH - abH;
  const shaftH = H - capH;
  const standH = broken * H;
  if (lod) {
    const h = Math.min(shaftH, standH);
    acc.add(new THREE.CylinderGeometry((D / 2) * (1 - (1 - topD / D) * (h / shaftH)), D / 2, h, 8, 1, true).translate(0, h / 2, 0), colour, m);
    if (broken >= 1) {
      acc.add(new THREE.CylinderGeometry(abW * 0.55, topD / 2, echH, 8, 1, true).translate(0, shaftH + echH / 2, 0), colour, m);
      box(acc, abW, abH, abW, mul(m.clone(), T(0, shaftH + echH, 0)), colour);
    }
    return;
  }
  const h = Math.min(shaftH, standH);
  const segs = Math.max(1, Math.round((h / shaftH) * 2));
  const rTop = (D / 2) * (1 - (1 - topD / D) * (h / shaftH));
  flutedShaft(acc, m, D / 2, rTop, h, flutes, segs, colour);
  if (broken < 1) {
    // a broken top: a slightly tilted cap
    acc.add(new THREE.CircleGeometry(rTop, flutes).rotateX(-Math.PI / 2).rotateZ(0.12).translate(0, h, 0), colour, m);
    return;
  }
  const prof = [new THREE.Vector2(topD / 2 * 0.98, 0), new THREE.Vector2(abW * 0.40, echH * 0.6), new THREE.Vector2(abW * 0.5, echH)];
  acc.add(new THREE.LatheGeometry(prof, flutes).translate(0, shaftH, 0), colour, m);
  box(acc, abW, abH, abW, mul(m.clone(), T(0, shaftH + echH, 0)), colour, false);
}

/** An Ionic column on y = 0: moulded base, fluted shaft, capital with two volute rolls (facing ±z). */
export function ionicColumn(acc: Acc, m: THREE.Matrix4, H: number, D: number, colour: Colour, lod = 0) {
  const baseH = D * 0.5, capH = D * 0.62, shaftH = H - baseH - capH, r = D / 2;
  const seg = lod ? 8 : 16;
  if (!lod) {
    const prof = [new THREE.Vector2(r * 1.45, 0), new THREE.Vector2(r * 1.45, baseH * 0.3), new THREE.Vector2(r * 1.2, baseH * 0.55), new THREE.Vector2(r * 1.05, baseH)];
    acc.add(new THREE.LatheGeometry(prof, seg), colour, m);
    flutedShaft(acc, mul(m.clone(), T(0, baseH, 0)), r, r * 0.86, shaftH, 24, 2, colour, 0.5, 0.008);
  } else {
    acc.add(new THREE.CylinderGeometry(r * 1.4, r * 1.45, baseH, seg, 1, true).translate(0, baseH / 2, 0), colour, m);
    acc.add(new THREE.CylinderGeometry(r * 0.86, r, shaftH, seg, 1, true).translate(0, baseH + shaftH / 2, 0), colour, m);
  }
  const y = baseH + shaftH;
  // echinus ring, canalis block, volute rolls, thin abacus
  acc.add(new THREE.CylinderGeometry(r * 1.05, r * 0.9, capH * 0.35, seg, 1, true).translate(0, y + capH * 0.175, 0), colour, m);
  box(acc, D * 1.9, capH * 0.4, D * 0.95, mul(m.clone(), T(0, y + capH * 0.3, 0)), colour);
  if (!lod) for (const s of [-1, 1]) {
    acc.add(new THREE.CylinderGeometry(capH * 0.36, capH * 0.36, D * 1.0, 12).rotateX(Math.PI / 2).translate(s * D * 0.85, y + capH * 0.42, 0), colour, m);
  }
  box(acc, D * 1.4, capH * 0.18, D * 1.4, mul(m.clone(), T(0, y + capH * 0.72, 0)), colour, false);
}

/** A maiden column (caryatid) on y = 0, about 2.3 m tall with her capital: robe, body, head, basket. */
export function maiden(acc: Acc, m: THREE.Matrix4, colour: Colour, lod = 0) {
  const seg = lod ? 6 : 12;
  const p = [[0.34, 0], [0.33, 0.12], [0.3, 0.9], [0.27, 1.05], [0.2, 1.22], [0.24, 1.42], [0.25, 1.62], [0.13, 1.72], [0.07, 1.74], [0.0, 1.75]];
  const body = new THREE.LatheGeometry(p.map(([a, b]) => new THREE.Vector2(a, b)), seg).scale(1, 1, 0.72);
  acc.add(body, colour, m);
  acc.add(new THREE.SphereGeometry(0.13, seg, lod ? 4 : 8).scale(1, 1.15, 1).translate(0, 1.86, 0), colour, m);
  // braids down the back, the basket (kalathos), echinus and abacus
  if (!lod) acc.add(new THREE.CylinderGeometry(0.05, 0.08, 0.5, 6).translate(0, 1.6, -0.1), colour, m);
  acc.add(new THREE.CylinderGeometry(0.17, 0.12, 0.22, seg, 1, true).translate(0, 2.06, 0), colour, m);
  acc.add(new THREE.CylinderGeometry(0.3, 0.17, 0.1, seg, 1, true).translate(0, 2.22, 0), colour, m);
  box(acc, 0.62, 0.08, 0.62, mul(m.clone(), T(0, 2.27, 0)), colour, false);
}

/**
 * The part of a pediment (width w across local z, rise h, depth d along local x, on y = 0) between
 * z0 and z1: the tympanum set back 0.25 m and a raking cornice slab along its sloping top. The whole
 * pediment is z0 = -w/2, z1 = w/2; a gateway split by a road keeps only its two outer parts.
 */
export function pedimentPart(acc: Acc, m: THREE.Matrix4, w: number, h: number, d: number, z0: number, z1: number, colour: Colour, overhang = 0.4) {
  const y = (z: number) => h * (1 - Math.abs(z) / (w / 2));
  const pts: [number, number][] = [[z0, 0], [z1, 0], [z1, y(z1)]];
  if (z0 < 0 && z1 > 0) pts.push([0, h]);
  pts.push([z0, y(z0)]);
  // shape x = -z, because rotateY(pi/2) sends shape x to world -z
  const s = new THREE.Shape(pts.map(([z, yy]) => new THREE.Vector2(-z, yy)));
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 0.5, bevelEnabled: false }).translate(0, 0, -(d - 0.5) / 2).rotateY(Math.PI / 2);
  acc.add(g, colour, m);
  // raking cornice slabs, one per sloping edge
  const edges: [number, number][] = z0 < 0 && z1 > 0 ? [[z0, 0], [0, z1]] : [[z0, z1]];
  for (const [a, b] of edges) {
    const ya = y(a), yb = y(b), len = Math.hypot(b - a, yb - ya) + (Math.abs(a) > w / 2 - 0.01 || Math.abs(b) > w / 2 - 0.01 ? overhang : 0);
    const th = Math.atan2(yb - ya, b - a);
    acc.add(new THREE.BoxGeometry(d + overhang, 0.5, len).rotateX(-th).translate(0, (ya + yb) / 2 + 0.22, (a + b) / 2), colour, m);
  }
}

export function pediment(acc: Acc, m: THREE.Matrix4, w: number, h: number, d: number, colour: Colour, overhang = 0.4) {
  pedimentPart(acc, m, w, h, d, -w / 2, w / 2, colour, overhang);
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
  cella?: (acc: Acc, base: number, lod: number) => void;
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

export function doricTemple(acc: Acc, m: THREE.Matrix4, s: TempleSpec, lod = 0) {
  const { cols, Lc, Wc } = peristyle(s);
  // crepidoma: steps up to the stylobate; the lowest course carries on down as a foundation
  let y = 0;
  const edge = s.colD * 0.75; // stylobate margin outside the column centres
  const tread = s.steps.reduce((a, [, t]) => a + t, 0);
  let grow = tread;
  for (const [h, t] of s.steps) {
    const L = Lc + 2 * edge + 2 * grow, W = Wc + 2 * edge + 2 * grow;
    const foot = y === 0 ? 2.0 : 0; // foundation below the ground line
    box(acc, L, h + foot, W, mul(m.clone(), T(0, y - foot, 0)), s.marble);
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
        acc.add(new THREE.CylinderGeometry(r, r, 1.1, s.flutes).rotateZ(Math.PI / 2).rotateY(yaw).translate(px, r - 0.15 - base, pz), s.marble, mul(m.clone(), T(0, base, 0)));
      }
      continue;
    }
    doricColumn(acc, mul(m.clone(), T(c.x, base, c.z)), s.colH, s.colD, s.topD, s.flutes, s.marble, lod, st);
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
    box(acc, len, A, depth, mm(eY), s.marble, false);
    box(acc, len, F, depth * 0.96, mm(eY + A), s.marble);
    box(acc, len + 2 * (ends[0] || ends[1] ? s.overhang : 0), C, depth + 2 * s.overhang, mm(eY + A + F), s.marble, false);
    // triglyphs: two a bay, standing proud of the frieze on its outer face
    if (s.triglyphs && !lod) {
      const outward = along === 'x' ? (cz > 0 ? 1 : -1) : (cx > 0 ? 1 : -1);
      const n = 2, step = Math.hypot(x1 - x0, z1 - z0) / n;
      for (let k = 0; k <= n; k++) {
        if (k === n && !ends[1]) continue;
        const t = -Math.hypot(x1 - x0, z1 - z0) / 2 + k * step;
        const tx = along === 'x' ? (x0 + x1) / 2 + Math.sign(x1 - x0) * t : cx + outward * (depth * 0.48);
        const tz = along === 'x' ? cz + outward * (depth * 0.48) : (z0 + z1) / 2 + Math.sign(z1 - z0) * t;
        box(acc, along === 'x' ? F * 0.62 : 0.12, F * 0.98, along === 'x' ? 0.12 : F * 0.62, mul(m.clone(), T(tx, eY + A, tz)), PAL.marbleWarm);
      }
    }
  };
  const ring: { side: Side; pts: { x: number; z: number; ok: boolean }[] }[] = [];
  const P = (side: Side) => cols.filter((c) => c.side === side).sort((a, b) => (a.x - b.x) || (a.z - b.z));
  for (const side of ['N', 'S'] as Side[]) {
    const z = side === 'N' ? -Wc / 2 : Wc / 2;
    const pts = [{ x: -Lc / 2, z, ok: fullCol(side, 0) >= 1 }, ...P(side).map((c) => ({ x: c.x, z, ok: fullCol(side, c.k) >= 1 })), { x: Lc / 2, z, ok: fullCol(side, s.nSide - 1) >= 1 }];
    ring.push({ side, pts });
  }
  for (const side of ['W', 'E'] as Side[]) ring.push({ side, pts: P(side).map((c) => ({ x: c.x, z: c.z, ok: fullCol(side, c.k) >= 1 })) });
  for (const { side, pts } of ring) {
    for (let b = 0; b + 1 < pts.length; b++) {
      if (!pts[b].ok || !pts[b + 1].ok || !s.beam(side, b)) continue;
      bay(pts[b].x, pts[b].z, pts[b + 1].x, pts[b + 1].z, [b === 0, b + 2 === pts.length]);
    }
  }
  // pediments over complete fronts
  const pTop = eY + A + F + C;
  for (const end of ['W', 'E'] as const) {
    if (!s.pediments[end]) continue;
    const x = end === 'E' ? Lc / 2 : -Lc / 2;
    pediment(acc, mul(m.clone(), T(x, pTop, 0)), Wc + depth + 2 * s.overhang, s.pedRise, depth, s.marble, s.overhang);
  }
  s.cella?.(acc, base, lod);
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
    cella: (acc, base, lod) => {
      const mm = (x: number, y: number, z: number) => T(x, base + y, z);
      const c = marble(PAL.marble, 7, 0.55);
      // low courses of the cella walls (21.7 x 59 m), a few taller stretches
      for (const z of [-10.4, 10.4]) {
        for (let x = -27; x < 27; x += 6) {
          const h = 0.9 + (hash(x, z) < 0.25 ? 2.6 : hash(x, z, 2) * 0.8);
          box(acc, 5.95, h, 1.2, mm(x + 3, 0, z), c);
        }
      }
      // the west cross wall still stands to the beams' height, its great door open
      box(acc, 1.4, 9.6, 6.6, mm(-20.5, 0, -7.4), c);
      box(acc, 1.4, 9.6, 6.6, mm(-20.5, 0, 7.4), c);
      box(acc, 1.4, 1.8, 8.2, mm(-20.5, 7.8, 0), c);
      // the inner porches: six prostyle columns at each end (west complete, east as stumps)
      for (let k = 0; k < 6; k++) {
        const z = -9.0 + k * 3.6;
        doricColumn(acc, mm(-25.2, 0.7, z), 9.6, 1.65, 1.3, 20, PAL.marble, lod, 1);
        if (!lod) doricColumn(acc, mm(25.2, 0.7, z), 9.6, 1.65, 1.3, 20, PAL.marble, lod, 0.12 + 0.2 * hash(k, 1));
      }
      box(acc, 2.0, 1.25, 20.0, mm(-25.2, 10.3, 0), c, false);
      box(acc, 4.0, 0.7, 23.0, mm(-25.2, 0, 0), c);
      box(acc, 4.0, 0.7, 23.0, mm(25.2, 0, 0), c);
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
    beam: (side, b) => side === 'E' || (side === 'N' && b >= 8) || (side === 'S' && b >= 9) || (side === 'W' && b === 2),
    marble: marble('#e8dcc6', 3, 1.05, 0.04),
    triglyphs: true, seed: 3,
    cella: (acc, base) => {
      const c = marble('#e3d5bb', 9, 0.5, 0);
      box(acc, 30, 0.8, 1.0, T(0, base, -4.6), c);
      box(acc, 30, 1.1, 1.0, T(0, base, 4.6), c);
      box(acc, 1.0, 0.8, 9.2, T(-15, base, 0), c);
      // the pronaos' antae: two short wall ends at the east, standing to 4 m
      box(acc, 2.2, 4.2, 1.0, T(13.6, base, -4.6), c);
      box(acc, 2.2, 3.1, 1.0, T(13.6, base, 4.6), c);
    },
  };
}

// ---------- the Propylaia (a gate the road passes through, at road scale) ----------

/** Two halves either side of a road `clear` metres wide (inner column faces), each with a Doric front
 *  of 3 columns, a roofed hall with 2 Ionic columns along the road, a Doric back of 3, a side wall,
 *  and a broken half-pediment rising towards the gap. Local x along the road (uphill), z across. */
export function propylaia(acc: Acc, m: THREE.Matrix4, clear = 21, rise = 1.8, lod = 0) {
  const H = 9.5, D = 1.7, topD = 1.32, ax = 4.3, depthX = 18;
  const c = marble(PAL.marble, 11, 1.1);
  const capW = topD * 1.38;
  // the great stair: five marble steps across the whole west front, cut where the road climbs through
  for (const side of [-1, 1]) for (let k = 0; k < 5; k++) {
    const z0 = clear / 2 - 1.5, z1 = clear / 2 + 3 * ax + D + 6 - k * 0.6;
    box(acc, 2.0 + (4 - k) * 0.9, 0.2 * (k + 1) + 1.0, z1 - z0, mul(m.clone(), T(-1.5 - (4 - k) * 0.45 - 1.0, -1.0, side * (z0 + z1) / 2)), c);
  }
  for (const side of [-1, 1]) {
    const zIn = side * (clear / 2 + D / 2);
    const zs = [0, 1, 2].map((k) => zIn + side * k * ax);
    const zOut = zs[2] + side * (D / 2 + 0.75);
    // stylobates (front and back levels) and the side wall
    for (const [x0, x1, y] of [[-1.5, 9, 0], [9, depthX + 1.5, rise]] as [number, number, number][]) {
      box(acc, x1 - x0, 1.0 + y + 1.5, Math.abs(zOut - zIn) + D + 1.6, mul(m.clone(), T((x0 + x1) / 2, -1.5, (zIn + zOut) / 2)), c);
    }
    const lvl = (x: number) => 1.0 + (x > 9 ? rise : 0);
    for (const x of [0, depthX]) for (const z of zs) doricColumn(acc, mul(m.clone(), T(x, lvl(x), z)), H, D, topD, 20, c, lod);
    for (const x of [6, 12]) ionicColumn(acc, mul(m.clone(), T(x, lvl(x), zIn)), H + 0.6 - (x > 9 ? rise : 0) + 0.0, 1.05, c, lod);
    box(acc, depthX + 3, H + 3.2, 1.3, mul(m.clone(), T(depthX / 2, lvl(0), zOut + side * 0.4)), c);
    // entablature on both fronts and along the road side, a flat coffered roof slab over the hall
    const eY = (x: number) => lvl(x) + H;
    for (const x of [0, depthX]) {
      box(acc, capW, 1.25, Math.abs(zOut - zIn) + capW, mul(m.clone(), T(x, eY(x), (zIn + zOut) / 2)), c, false);
      box(acc, capW * 0.96, 1.25, Math.abs(zOut - zIn) + capW, mul(m.clone(), T(x, eY(x) + 1.25, (zIn + zOut) / 2)), c);
      box(acc, capW + 0.8, 0.55, Math.abs(zOut - zIn) + capW + 0.8, mul(m.clone(), T(x, eY(x) + 2.5, (zIn + zOut) / 2)), c, false);
    }
    box(acc, depthX + capW, 1.2, capW, mul(m.clone(), T(depthX / 2, eY(depthX) + 0.3, zIn)), c, false);
    box(acc, depthX - capW, 0.5, Math.abs(zOut - zIn) - 0.6, mul(m.clone(), T(depthX / 2, eY(depthX) + 2.0, (zIn + zOut) / 2)), c);
    // the west pediment, broken where the road passes: each wing keeps its outer part, the raking
    // cornice climbing towards the gap and stopping short of it
    const Wp = 2 * Math.abs(zOut) + capW, hp = Wp * 0.125;
    const za = side > 0 ? Math.abs(zIn) - D / 2 - 0.6 : -Wp / 2, zb = side > 0 ? Wp / 2 : -(Math.abs(zIn) - D / 2 - 0.6);
    pedimentPart(acc, mul(m.clone(), T(0, eY(0) + 3.05, 0)), Wp, hp, capW + 0.4, za, zb, c, 0.4);
  }
}

/** The picture hall (north wing): a hall with a porch of three small Doric columns between wall ends,
 *  facing the road across the approach. side -1: north of the road (local -z). */
export function pictureHall(acc: Acc, m: THREE.Matrix4, side: -1 | 1, clear = 21, lod = 0) {
  const c = marble(PAL.marble, 15, 1.0), z0 = side * (clear / 2 + 1.4), zb = side * (clear / 2 + 12);
  box(acc, 14, 2.4, Math.abs(zb - z0) + 2, mul(m.clone(), T(-11, -1.5, (z0 + zb) / 2)), c);
  for (const x of [-14.5, -11, -7.5]) doricColumn(acc, mul(m.clone(), T(x, 0.9, z0)), 6.6, 1.15, 0.9, 20, c, lod);
  for (const x of [-17.6, -4.4]) box(acc, 1.2, 6.6, 3.2, mul(m.clone(), T(x, 0.9, z0 + side * 1.2)), c);
  box(acc, 14.4, 7.0, 1.0, mul(m.clone(), T(-11, 0.9, z0 + side * 3.4)), c);
  box(acc, 1.0, 7.0, Math.abs(zb - z0), mul(m.clone(), T(-17.7, 0.9, (z0 + zb) / 2)), c);
  box(acc, 1.0, 7.0, Math.abs(zb - z0), mul(m.clone(), T(-4.3, 0.9, (z0 + zb) / 2)), c);
  box(acc, 14.4, 7.0, 1.0, mul(m.clone(), T(-11, 0.9, zb)), c);
  box(acc, 14.8, 1.0, 1.4, mul(m.clone(), T(-11, 7.5, z0)), c, false);
  box(acc, 14.8, 0.9, 1.3, mul(m.clone(), T(-11, 8.5, z0)), c);
  box(acc, 15.4, 0.45, Math.abs(zb - z0) + 1.6, mul(m.clone(), T(-11, 9.4, (z0 + zb) / 2)), c, false);
}

/** The Nike bastion: a tall ashlar block with a small Ionic temple on top (4 columns front and back). */
export function nikeBastion(acc: Acc, m: THREE.Matrix4, lod = 0) {
  const c = marble(PAL.poros, 13, 0.9, 0);
  box(acc, 15, 8.5, 12, mul(m.clone(), T(0, -1.5, 0)), c);
  const top = 7.0, mm = marble(PAL.marble, 17, 0.9);
  box(acc, 9.6, 0.6, 6.4, mul(m.clone(), T(0, top, 0)), mm);
  box(acc, 5.6, 4.2, 4.2, mul(m.clone(), T(0, top + 0.6, 0)), mm);
  for (const x of [-4.2, 4.2]) for (let k = 0; k < 4; k++) ionicColumn(acc, mul(m.clone(), T(x, top + 0.6, -2.4 + k * 1.6)), 4.05, 0.53, mm, lod);
  box(acc, 9.4, 0.9, 5.8, mul(m.clone(), T(0, top + 4.65, 0)), mm, false);
  pediment(acc, mul(m.clone(), T(4.4, top + 5.55, 0)), 5.9, 1.2, 1.0, mm, 0.25);
  pediment(acc, mul(m.clone(), T(-4.4, top + 5.55, 0)), 5.9, 1.2, 1.0, mm, 0.25);
  acc.add(new THREE.BoxGeometry(9.4, 0.25, 6.4).rotateX(0).translate(0, top + 5.6, 0), PAL.marbleDark, m);
}

// ---------- the maiden temple (after the Erechtheion; maidens facing the Sacred Way) ----------

export function maidenTemple(acc: Acc, m: THREE.Matrix4, lod = 0) {
  const c = marble(PAL.marble, 21, 0.6), roofC = PAL.marbleDark;
  const L = 23.5, W = 11.6, H = 8.2;
  box(acc, L + 2, 0.9, W + 2, mul(m.clone(), T(0, -0.6, 0)), c);
  box(acc, L, H, W, mul(m.clone(), T(0, 0.3, 0)), c);
  // a low-pitched roof of marble tiles
  const s = new THREE.Shape(); s.moveTo(-W / 2 - 0.4, 0); s.lineTo(W / 2 + 0.4, 0); s.lineTo(0, 1.9); s.closePath();
  acc.add(new THREE.ExtrudeGeometry(s, { depth: L + 0.8, bevelEnabled: false }).translate(0, 0, -(L + 0.8) / 2).rotateY(Math.PI / 2).translate(0, H + 0.3, 0), roofC, m);
  // east porch: six Ionic columns and a pediment
  for (let k = 0; k < 6; k++) ionicColumn(acc, mul(m.clone(), T(L / 2 + 2.6, 0.3, -5.0 + k * 2.0)), 6.6, 0.69, c, lod);
  box(acc, 3.4, 1.6, W + 0.6, mul(m.clone(), T(L / 2 + 1.7, 6.9, 0)), c, false);
  pediment(acc, mul(m.clone(), T(L / 2 + 1.7, 8.5, 0)), W + 0.6, 1.9, 3.4, c, 0.3);
  // the tall porch on the long side (4 x 2 Ionic columns), its own pediment
  const zN = -W / 2 - 3.2;
  for (let k = 0; k < 4; k++) for (const zz of [0, 2.4]) ionicColumn(acc, mul(m.clone(), T(-L / 2 + 5 + k * 3.0, -0.3, zN + zz)), 7.6, 0.82, c, lod);
  box(acc, 11.0, 1.7, 4.4, mul(m.clone(), T(-L / 2 + 9.5, 7.3, zN + 1.2)), c, false);
  pediment(acc, mul(m.clone(), T(-L / 2 + 9.5, 9.0, zN + 1.2), RY(Math.PI / 2)), 11.0, 1.5, 4.4, c, 0.3);
  // the Porch of the Maidens on the same side, at the far end: a podium, six maidens, a flat roof
  const px = L / 2 - 4.2, pz = -W / 2 - 2.0;
  box(acc, 5.0, 2.6, 3.8, mul(m.clone(), T(px, 0.3, pz)), c);
  for (let k = 0; k < 4; k++) maiden(acc, mul(m.clone(), T(px - 1.8 + k * 1.2, 2.9, pz - 1.2), RY(Math.PI)), PAL.marbleNew, lod);
  for (const k of [0, 3]) maiden(acc, mul(m.clone(), T(px - 1.8 + k * 1.2, 2.9, pz + 0.2), RY(Math.PI)), PAL.marbleNew, lod);
  box(acc, 5.2, 0.55, 3.9, mul(m.clone(), T(px, 5.25, pz)), c, false);
  box(acc, 5.4, 0.35, 4.1, mul(m.clone(), T(px, 5.8, pz)), c, false);
}

// ---------- the theatre (seats on the terrain's cone) ----------

export interface TheatreSpec { orchR: number; outerR: number; y: number; rake: number; spread: number; row: number; diazoma: number; wedges: number }

/** Seat rows round a cavea opening towards -z of its local frame (so it faces +z = south in the world),
 *  treads level with the cone at each row's back edge. The stairways are lighter strips; the
 *  diazoma a walkway. */
export function theatre(acc: Acc, m: THREE.Matrix4, t: TheatreSpec, lod = 0) {
  const seg = lod ? 18 : 40;
  const half = t.spread / 2;
  const seat = marble('#d9ccb3', 31, 0.35, 0.03);
  const stair = '#efe6d4';
  const ang = (k: number) => -Math.PI / 2 - half + (t.spread * k) / seg; // centred on -z (north)
  const coneY = (r: number) => t.y + Math.max(0, r - t.orchR) * t.rake;
  const rowD = lod ? t.row * 2 : t.row;
  let r = t.orchR + 1.2;
  // the front row of marble thrones on a step
  let first = true;
  while (r + rowD <= t.outerR + 0.01) {
    if (Math.abs(r - t.diazoma) < rowD) { r += 2.0; continue; }
    const r1 = r + rowD, yT = coneY(r1) + 0.02, yF = coneY(r) + 0.02 - (first ? 0.35 : 0);
    for (let k = 0; k < seg; k++) {
      const a0 = ang(k), a1 = ang(k + 1);
      // a stairway every seg / wedges segments: drawn lighter
      const isStair = (k % Math.round(seg / t.wedges)) === 0;
      const col = isStair ? stair : seat;
      const P = (rr: number, a: number, yy: number) => new THREE.Vector3(rr * Math.cos(a), yy, rr * Math.sin(a)).applyMatrix4(m);
      const up = new THREE.Vector3(0, 1, 0);
      const nOut0 = new THREE.Vector3(-Math.cos(a0), 0, -Math.sin(a0)), nOut1 = new THREE.Vector3(-Math.cos(a1), 0, -Math.sin(a1));
      // the riser faces the orchestra (inwards)
      const R0 = P(r, a0, yF), R1 = P(r, a1, yF), R2 = P(r, a1, yT), R3 = P(r, a0, yT);
      const nm = new THREE.Matrix3().getNormalMatrix(m);
      const ni0 = nOut0.clone().applyMatrix3(nm).normalize(), ni1 = nOut1.clone().applyMatrix3(nm).normalize();
      acc.tri(R0, R2, R1, ni0, ni1, ni1, col);
      acc.tri(R0, R3, R2, ni0, ni0, ni1, col);
      // the tread
      const T0 = P(r, a0, yT), T1 = P(r, a1, yT), T2 = P(r1, a1, yT), T3 = P(r1, a0, yT);
      const nu = up.clone().applyMatrix3(nm).normalize();
      acc.tri(T0, T1, T2, nu, nu, nu, col);
      acc.tri(T0, T2, T3, nu, nu, nu, col);
    }
    first = false;
    r = r1;
  }
  // the orchestra: a disc of beaten earth ringed with marble
  acc.add(new THREE.RingGeometry(t.orchR, t.orchR + 1.2, lod ? 24 : 48).rotateX(-Math.PI / 2).translate(0, t.y + 0.05, 0), '#e6dccb', m);
  acc.add(new THREE.CircleGeometry(t.orchR, lod ? 24 : 48).rotateX(-Math.PI / 2).translate(0, t.y + 0.03, 0), '#c9a77f', m);
}

/** The stage building's ruin: a low course of foundations (2.5 m at most), the proskenion's column
 *  stumps, and only at its two ends a taller pair of columns with a beam. Local frame as theatre(). */
export function stageRuin(acc: Acc, m: THREE.Matrix4, y: number, lod = 0) {
  const c = marble(PAL.poros, 41, 0.6, 0);
  box(acc, 48, 1.4, 7, mul(m.clone(), T(0, y - 0.6, 20)), c);
  for (let x = -22; x <= 22; x += 6) box(acc, 5.6, 0.8 + hash(x, 3) * 1.3, 1.1, mul(m.clone(), T(x, y + 0.8, 17)), c);
  for (let k = 0; k < 12; k++) {
    const x = -20 + k * 3.6;
    const end = k === 0 || k === 1 || k === 10 || k === 11;
    if (end) ionicColumn(acc, mul(m.clone(), T(x, y + 0.8, 16)), 5.2, 0.55, c, lod);
    else acc.add(new THREE.CylinderGeometry(0.27, 0.29, 0.6 + 1.8 * hash(k, 9), 10, 1).translate(x, y + 0.8 + (0.6 + 1.8 * hash(k, 9)) / 2, 16), c, m);
  }
  box(acc, 4.6, 0.7, 1.0, mul(m.clone(), T(-18.2, y + 6.0, 16)), c, false);
  box(acc, 4.6, 0.7, 1.0, mul(m.clone(), T(18.2, y + 6.0, 16)), c, false);
}

// ---------- the stoa (two storeys, three sections stepping down the street) ----------

export function stoa(acc: Acc, m: THREE.Matrix4, sections: number[], lod = 0) {
  const secL = 46.5, D = 18, c = marble('#e4d6bd', 51, 1.0, 0.02);
  sections.forEach((y, i) => {
    const x0 = -70 + i * secL + secL / 2;
    const mm = (x: number, yy: number, z: number) => mul(m.clone(), T(x0 + x, y + yy, z));
    box(acc, secL, 1.0, D, mm(0, -0.8, 0), c);
    // back wall with shop doors (dark openings drawn as insets), end walls
    box(acc, secL, 11.2, 1.2, mm(0, 0.2, D / 2 - 0.6), c);
    for (let x = -secL / 2 + 3; x < secL / 2 - 2; x += 6) box(acc, 2.2, 3.2, 0.1, mm(x, 0.2, D / 2 - 1.25), '#3a2f28');
    // ground floor: plain-shafted Doric (Hellenistic), upper floor: Ionic with a parapet
    for (let x = -secL / 2 + 1.5; x < secL / 2; x += 3.1) {
      if (lod) box(acc, 0.8, 5.3, 0.8, mm(x, 0.2, -D / 2 + 1), c);
      else doricColumn(acc, mm(x, 0.2, -D / 2 + 1), 5.3, 0.82, 0.66, 12, c, 1);
      if (!lod) ionicColumn(acc, mm(x, 6.6, -D / 2 + 1), 4.3, 0.5, c, 1);
      else box(acc, 0.55, 4.3, 0.55, mm(x, 6.6, -D / 2 + 1), c);
    }
    box(acc, secL, 1.1, 1.6, mm(0, 5.5, -D / 2 + 1), c, false); // the beam over the ground floor
    box(acc, secL, 0.25, D - 2, mm(0, 6.35, 0), c); // upper floor
    box(acc, secL, 1.0, 0.25, mm(0, 6.6, -D / 2 + 1.0), c); // parapet between the upper columns
    box(acc, secL + 0.6, 0.9, 1.6, mm(0, 10.9, -D / 2 + 1), c, false);
    // pitched roof of terracotta tiles, ridge along the stoa
    const s = new THREE.Shape(); s.moveTo(-D / 2 - 0.6, 0); s.lineTo(D / 2 + 0.6, 0); s.lineTo(0, 2.6); s.closePath();
    acc.add(new THREE.ExtrudeGeometry(s, { depth: secL, bevelEnabled: false }).translate(0, 0, -secL / 2).rotateY(Math.PI / 2).translate(0, 11.8, 0), (x, yy) => (yy > 12.6 + y ? PAL.terracotta : PAL.tileDark), mm(0, 0, 0));
    for (const e of [-1, 1]) box(acc, 1.2, 11.2, D, mm(e * (secL / 2 - 0.6), 0.2, 0), c);
  });
}

// ---------- the Cycladic village kit ----------

export interface House { x: number; z: number; y: number; w: number; d: number; h: number; rot: number; kind: 'cube' | 'stack' | 'vault' | 'cave' | 'neo'; seed: number; lit: number }

/** One house: boxes with a soft parapet, a door and windows (atlas cells in the game; dark insets
 *  here), sometimes a second storey, a vaulted roof, a chimney, a pergola, an outside stair. */
export function house(acc: Acc, hs: House, lod = 0) {
  const m = mul(T(hs.x, hs.y, hs.z), RY(hs.rot));
  const mm = (x: number, y: number, z: number, r = 0) => mul(m.clone(), T(x, y, z), RY(r));
  const ww = (x: number, y: number, z: number) => (hash(Math.floor(x), Math.floor(y * 2), z) > 0.5 ? PAL.whitewash : '#f1ede4');
  const h = hash(hs.seed, 1), h2 = hash(hs.seed, 2), h3 = hash(hs.seed, 3);
  if (hs.kind === 'neo') {
    // a neoclassical town house: ochre or rose walls, white cornice, hipped tile roof, tall shutters
    const wall = h < 0.5 ? PAL.ochre : h < 0.8 ? '#e3c3a3' : PAL.pink;
    box(acc, hs.w, hs.h, hs.d, mm(0, -1, 0), wall);
    box(acc, hs.w + 0.4, 0.35, hs.d + 0.4, mm(0, hs.h - 1, 0), PAL.whitewash, false);
    acc.add(new THREE.ConeGeometry(Math.hypot(hs.w, hs.d) / 2 + 0.3, 2.2, 4, 1).rotateY(Math.PI / 4).scale(hs.w / Math.hypot(hs.w, hs.d) * 1.41, 1, hs.d / Math.hypot(hs.w, hs.d) * 1.41).translate(0, hs.h - 0.65 + 1.1, 0), PAL.terracotta, m);
    if (!lod) for (let x = -hs.w / 2 + 1.6; x < hs.w / 2 - 1; x += 2.4) for (const yy of [1.2, 4.6]) if (yy < hs.h - 2) box(acc, 1.0, 2.2, 0.1, mm(x, yy, -hs.d / 2 - 0.02), '#2f5a3c');
    return;
  }
  const wallH = hs.kind === 'cave' ? hs.h * 0.7 : hs.h;
  box(acc, hs.w, wallH + 1.5, hs.d, mm(0, -1.5, 0), ww);
  // the parapet: a slightly wider rim, its edge softened (the lime rounds every corner)
  box(acc, hs.w + 0.15, 0.4, hs.d + 0.15, mm(0, wallH - 0.15, 0), PAL.whitewash, false);
  if (hs.kind === 'vault' || hs.kind === 'cave') {
    const v = new THREE.CylinderGeometry(hs.w / 2, hs.w / 2, hs.d, lod ? 6 : 10, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2).rotateZ(0);
    v.scale(1, 0.55, 1);
    acc.add(v.translate(0, wallH, 0), PAL.whitewash, m);
  }
  if (hs.kind === 'stack' && hs.w > 4) {
    const w2 = hs.w * (0.45 + 0.25 * h), d2 = hs.d * (0.5 + 0.3 * h2);
    box(acc, w2, 2.9, d2, mm((hs.w - w2) / 2 * (h3 > 0.5 ? 1 : -1), wallH, (hs.d - d2) / 2), ww);
    if (!lod && h > 0.4) {
      // a pergola on the free part of the roof
      const px = -(hs.w - w2) / 2 * (h3 > 0.5 ? 1 : -1) * 0.6;
      for (const sx of [-1, 1]) box(acc, 0.15, 2.3, 0.15, mm(px + sx * 1.3, wallH, -hs.d / 2 + 0.6), PAL.timber);
      box(acc, 3.0, 0.12, 2.4, mm(px, wallH + 2.3, -hs.d / 2 + 1.5), PAL.timber, false);
    }
  }
  if (!lod) {
    // door and windows on the front (-z), shutters blue (or now and then green, red-brown)
    const paint = h2 < 0.7 ? PAL.door : h2 < 0.85 ? '#3f7d5a' : '#8a3b2e';
    box(acc, 1.1, 2.1, 0.08, mm(-hs.w * 0.2, 0, -hs.d / 2 - 0.03), paint);
    if (hs.w > 3) box(acc, 0.9, 1.1, 0.08, mm(hs.w * 0.22, 1.2, -hs.d / 2 - 0.03), paint);
    if (h3 > 0.55) box(acc, 0.55, 1.0 + h * 0.6, 0.55, mm(hs.w / 2 - 0.6, wallH - 0.2, hs.d / 2 - 0.6), PAL.whitewash); // chimney
    if (hs.kind === 'stack' && h > 0.6) {
      // an outside stair up the side
      const steps = 6;
      for (let k = 0; k < steps; k++) box(acc, 0.9, (k + 1) * (wallH / steps), 0.42, mm(hs.w / 2 + 0.45, 0, -hs.d / 2 + 0.3 + k * 0.42), PAL.whitewash);
    }
  }
}

/** A blue dome on a drum (churches and chapels), a little cross on top. */
export function dome(acc: Acc, m: THREE.Matrix4, r: number, lod = 0, drumH = r * 0.35) {
  const seg = lod ? 10 : 18;
  acc.add(new THREE.CylinderGeometry(r * 1.02, r * 1.02, drumH, seg, 1, true).translate(0, drumH / 2, 0), PAL.whitewash, m);
  acc.add(new THREE.SphereGeometry(r, seg, lod ? 4 : 7, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, drumH, 0), PAL.blue, m);
  acc.add(new THREE.CylinderGeometry(r * 0.12, r * 0.12, r * 0.22, 8).translate(0, drumH + r * 1.05, 0), PAL.whitewash, m);
  if (!lod) {
    box(acc, 0.12, r * 0.45, 0.12, mul(m.clone(), T(0, drumH + r * 1.15, 0)), PAL.iron);
    box(acc, r * 0.22, 0.1, 0.1, mul(m.clone(), T(0, drumH + r * 1.38, 0)), PAL.iron);
  }
}

/** The Church of the Balcony: a cross-in-square church, its blue dome 10 m across. */
export function balconyChurch(acc: Acc, m: THREE.Matrix4, lod = 0) {
  const w = PAL.whitewash;
  box(acc, 16, 8.5, 12, mul(m.clone(), T(0, -1.5, 0)), w);
  box(acc, 8, 9.5, 15.5, mul(m.clone(), T(0, -1.5, 0)), w);
  box(acc, 19.5, 9.5, 6, mul(m.clone(), T(0, -1.5, 0)), w);
  // barrel vaults over the cross's arms
  for (const [len, rot] of [[15.5, 0], [19.5, Math.PI / 2]] as [number, number][]) {
    acc.add(new THREE.CylinderGeometry(3.0, 3.0, len, lod ? 6 : 12, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2).scale(1, 0.5, 1).rotateY(rot).translate(0, 8, 0), w, m);
  }
  box(acc, 9.0, 1.6, 9.0, mul(m.clone(), T(0, 8, 0)), w);
  dome(acc, mul(m.clone(), T(0, 9.6, 0)), 5.0, lod, 2.2);
  // a bell gable over the west door: a pierced wall with two bells
  box(acc, 4.2, 4.0, 0.9, mul(m.clone(), T(-2, 8.0, -7.8)), w);
  if (!lod) for (const x of [-3.0, -1.0]) acc.add(new THREE.CylinderGeometry(0.18, 0.38, 0.6, 8).translate(x, 10.0, -7.8), '#a07a3a', m);
  box(acc, 1.6, 2.6, 0.12, mul(m.clone(), T(0, 0, -7.8)), PAL.blueDeep);
}

/** The Balcony's bell tower: three whitewashed stages, arched openings, bells, a small blue cupola. */
export function bellTower(acc: Acc, m: THREE.Matrix4, lod = 0) {
  const w = PAL.whitewash;
  box(acc, 4, 7.5, 4, mul(m.clone(), T(0, -1.5, 0)), w);
  // the belfry: four corner piers and a lintel band (open between them)
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(acc, 0.9, 3.6, 0.9, mul(m.clone(), T(sx * 1.45, 6, sz * 1.45)), w);
  box(acc, 4.0, 0.7, 4.0, mul(m.clone(), T(0, 9.6, 0)), w, false);
  if (!lod) acc.add(new THREE.CylinderGeometry(0.3, 0.6, 0.9, 10).translate(0, 7.9, 0), '#a07a3a', m);
  box(acc, 2.8, 1.8, 2.8, mul(m.clone(), T(0, 10.3, 0)), w);
  dome(acc, mul(m.clone(), T(0, 12.1, 0)), 1.25, lod, 0.3);
}

/** A Cycladic chapel: barrel-vaulted nave, blue dome, a bell gable with one bell. */
export function chapel(acc: Acc, m: THREE.Matrix4, lod = 0) {
  const w = PAL.whitewash;
  box(acc, 5.2, 5.6, 8.0, mul(m.clone(), T(0, -1.5, 0)), w);
  acc.add(new THREE.CylinderGeometry(2.6, 2.6, 8.0, lod ? 6 : 10, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2).scale(1, 0.5, 1).translate(0, 4.1, 0), w, m);
  dome(acc, mul(m.clone(), T(0, 5.0, 1.0)), 1.8, lod, 0.8);
  box(acc, 2.0, 2.2, 0.6, mul(m.clone(), T(0, 4.1, -4.0)), w);
  box(acc, 1.1, 2.0, 0.1, mul(m.clone(), T(0, 0, -4.03)), PAL.blueDeep);
}

/** The Greek windmill's tower (static): whitewashed drum, a timber cone roof, door and window. */
export function millTower(acc: Acc, m: THREE.Matrix4, lod = 0) {
  acc.add(new THREE.CylinderGeometry(2.9, 3.1, 9.5, lod ? 8 : 16, 1, true).translate(0, 4.75 - 1.5, 0), (x, y) => (y < -0.5 ? '#d9d2c4' : PAL.whitewash), m);
  acc.add(new THREE.ConeGeometry(3.3, 3.4, lod ? 8 : 16, 1, true).translate(0, 8.0 + 1.7, 0), '#7c6a55', m);
  if (!lod) { box(acc, 1.1, 2.0, 0.3, mul(m.clone(), T(0, 0, 3.0)), PAL.timber); box(acc, 0.6, 0.7, 0.3, mul(m.clone(), T(0, 5.2, -3.0)), PAL.glass); }
}

/** The windmill's wheel (one instance, turning on its hub): eight spars with triangular canvas sails,
 *  the bowsprit pole and its rope stays to every spar tip. Hub at the origin, wheel in the xy plane. */
export function millWheel(acc: Acc, lod = 0) {
  const n = 8, len = 6.2;
  acc.add(new THREE.CylinderGeometry(0.3, 0.3, 0.9, 8).rotateX(Math.PI / 2), PAL.timber);
  // the bowsprit: a pole straight out of the hub towards the wind
  acc.add(new THREE.CylinderGeometry(0.07, 0.1, 3.6, 6).rotateX(Math.PI / 2).translate(0, 0, 1.8), PAL.timber);
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2, dx = Math.cos(a), dy = Math.sin(a);
    acc.add(new THREE.BoxGeometry(len, 0.12, 0.12).translate(len / 2, 0, 0).rotateZ(a), PAL.timber);
    // the sail: a triangle from near the hub to the tip, trailing the spar (both faces)
    const p0 = new THREE.Vector3(dx * 0.9, dy * 0.9, 0.05), p1 = new THREE.Vector3(dx * len, dy * len, 0.05);
    const p2 = new THREE.Vector3(dx * (len - 0.4) - dy * 1.9, dy * (len - 0.4) + dx * 1.9, 0.05);
    const nz = new THREE.Vector3(0, 0, 1), nb = new THREE.Vector3(0, 0, -1);
    acc.tri(p0, p1, p2, nz, nz, nz, PAL.canvas);
    acc.tri(p0, p2, p1, nb, nb, nb, '#e6dfcf');
    if (!lod) {
      // the stay: from the bowsprit's tip to the spar's tip
      const tip = new THREE.Vector3(0, 0, 3.6), mid = p1.clone().add(tip).multiplyScalar(0.5);
      const L = p1.distanceTo(tip);
      const g = new THREE.BoxGeometry(0.035, L, 0.035);
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), p1.clone().sub(tip).normalize());
      acc.add(g, PAL.rope, M().compose(mid, q, new THREE.Vector3(1, 1, 1)));
    }
  }
}

/** The kamara: a whitewashed house bridging the road on a semi-elliptic vault. Local x across the
 *  road, z along it; the road's crown at y = 0. */
export function kamara(acc: Acc, m: THREE.Matrix4, span = 18.5, rise = 9.5, along = 24, lod = 0) {
  const w = PAL.whitewash, pier = 3.4, top = rise + 1.2;
  for (const s of [-1, 1]) box(acc, pier, top + 2, along, mul(m.clone(), T(s * (span / 2 + pier / 2), -2, 0)), w);
  // the vault's soffit and its two spandrel faces, a strip of quads across the span, each triangle
  // wound by the normal it is given (soffit: towards the vault's axis; faces: out along the road)
  const seg = lod ? 8 : 20, a = span / 2, nm = new THREE.Matrix3().getNormalMatrix(m);
  const Y = (x: number) => rise * Math.sqrt(Math.max(0, 1 - (x / a) ** 2));
  const P = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyMatrix4(m);
  const N = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyMatrix3(nm).normalize();
  const nIn = (x: number) => N(-x / (a * a), -Y(x) / (rise * rise) - 1e-6, 0);
  const zf = along / 2, nF = N(0, 0, -1), nB = N(0, 0, 1);
  for (let k = 0; k < seg; k++) {
    const x0 = -a + (span * k) / seg, x1 = -a + (span * (k + 1)) / seg, y0 = Y(x0), y1 = Y(x1);
    acc.tri(P(x0, y0, -zf), P(x1, y1, -zf), P(x1, y1, zf), nIn(x0), nIn(x1), nIn(x1), w);
    acc.tri(P(x0, y0, -zf), P(x1, y1, zf), P(x0, y0, zf), nIn(x0), nIn(x1), nIn(x0), w);
    for (const [z, n] of [[-zf, nF], [zf, nB]] as const) {
      acc.tri(P(x0, y0, z), P(x1, y1, z), P(x1, top, z), n, n, n, w);
      acc.tri(P(x0, y0, z), P(x1, top, z), P(x0, top, z), n, n, n, w);
    }
  }
  box(acc, span + 2 * pier, 0.5, along, mul(m.clone(), T(0, top, 0)), w, false);
  // the room on top, set back, with a little dome and a terrace parapet
  box(acc, span * 0.6, 3.4, along * 0.7, mul(m.clone(), T(-span * 0.12, top + 0.5, 0)), w);
  box(acc, span + 2 * pier, 0.9, 0.3, mul(m.clone(), T(0, top + 0.5, -along / 2 + 0.15)), w);
  box(acc, span + 2 * pier, 0.9, 0.3, mul(m.clone(), T(0, top + 0.5, along / 2 - 0.15)), w);
  if (!lod) {
    dome(acc, mul(m.clone(), T(-span * 0.12, top + 3.9, 0)), 1.6, lod, 0.6);
    for (let k = 0; k < 3; k++) box(acc, 1.0, 1.3, 0.1, mul(m.clone(), T(-span * 0.32 + k * 2.6, top + 1.7, -along * 0.35 - 0.05)), PAL.door);
  }
}

/** A kaiki (Greek fishing caique): double-ended hull, raised stem post, bands of colour, a cabin. */
export function kaiki(acc: Acc, m: THREE.Matrix4, band: string, lod = 0) {
  const s = new THREE.Shape();
  const pts: [number, number][] = [[0, -4.4], [1.0, -2.6], [1.25, 0], [1.0, 2.6], [0, 4.4], [-1.0, 2.6], [-1.25, 0], [-1.0, -2.6]];
  s.moveTo(pts[0][0], pts[0][1]); for (const [x, y] of pts.slice(1)) s.lineTo(x, y); s.closePath();
  const hull = new THREE.ExtrudeGeometry(s, { depth: 1.4, bevelEnabled: false, curveSegments: 1 }).rotateX(-Math.PI / 2);
  const p = hull.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) / 1.4, k = 0.5 + 0.5 * t, sheer = 0.35 * (Math.abs(p.getZ(i)) / 4.4) ** 2;
    p.setXYZ(i, p.getX(i) * k, p.getY(i) - 0.5 + sheer * t, p.getZ(i));
  }
  hull.deleteAttribute('normal');
  acc.add(hull, (_x, y) => (y < -0.1 ? '#7a2b23' : y < 0.35 ? band : PAL.whitewash), m);
  box(acc, 1.6, 1.2, 1.7, mul(m.clone(), T(0, 0.9, 1.0)), PAL.whitewash);
  box(acc, 1.8, 0.1, 1.9, mul(m.clone(), T(0, 2.1, 1.0)), band, false);
  if (!lod) {
    acc.add(new THREE.CylinderGeometry(0.06, 0.08, 1.4, 6).rotateX(-0.35).translate(0, 1.4, -4.3), PAL.timber, m);
    acc.add(new THREE.CylinderGeometry(0.05, 0.07, 3.6, 6).translate(0, 2.7, -0.8), PAL.timber, m);
  }
}
