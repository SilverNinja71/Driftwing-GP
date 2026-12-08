// Tier 1b ruins near the circuit (CITY.md 15.9 item 5; LANDMARKS 4.1, 4.3): G3's Ludus Magnus (the
// gladiator school's half-excavated oval east of the amphitheatre) and the Baths of Trajan's brick
// exedra on the Oppian, and G1's brick tower at Trajan's Markets' back corner (a generic medieval
// tower with a slight lean, no name). Each is a GroupPart building world-space geometry per LOD.
//
// Winding: every face here is a hand-made quad or fan turned to face a stated direction (`qd`, `fanTo`),
// or a three.js primitive (outward already), so the stone material's back-face culling keeps the
// side that faces its viewer. No kit helper that winds the wrong way (reveal, openingBay,
// bendOnEllipse) is used.

import { LANDMARKS_AT } from '../places';
import type { GroupPart, PartContext } from './groups';
import { Kit, THREE, V, boxFaces, cyl, kitGeometry } from './geo';

type Lod = 0 | 1 | 2;
type P3 = THREE.Vector3;
type Ground = (x: number, z: number) => number;
const hash = (i: number) => { const s = Math.sin(i * 91.7 + 17.3) * 43758.5453; return s - Math.floor(s); };

// ---------- faces turned to face a direction ----------

const _u = new THREE.Vector3(), _w = new THREE.Vector3();
/** a planar convex polygon as a fan, wound so its normal points along `want` */
export function fanTo(pts: P3[], want: [number, number, number]): THREE.BufferGeometry {
  _u.subVectors(pts[1], pts[0]).cross(_w.subVectors(pts[2], pts[0]));
  const ok = _u.x * want[0] + _u.y * want[1] + _u.z * want[2] >= 0;
  const q = ok ? pts : [pts[0], ...pts.slice(1).reverse()];
  const pos: number[] = [];
  for (let i = 1; i + 1 < q.length; i++) for (const v of [q[0], q[i], q[i + 1]]) pos.push(v.x, v.y, v.z);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}
/** add a quad (a, b, c, d in order round it) facing `want` */
export function qd(k: Kit, a: P3, b: P3, c: P3, d: P3, want: [number, number, number], cell: string, tint = '#ffffff', glow = 0) {
  k.add(fanTo([a, b, c, d], want), cell, tint, glow);
}

/** A ragged block: a convex plan quad [x, z] x4 (any order round it) from yb up to a top whose corners
 *  stand at `tops` (one per plan corner). Sides face out from the plan's centre, the top faces up.
 *  `skip` names sides (by first corner index) left out. */
export function block(k: Kit, plan: [number, number][], yb: number, tops: number[], cell: string, tint = '#ffffff', glow = 0, skip: number[] = []) {
  const cx = plan.reduce((s, p) => s + p[0], 0) / 4, cz = plan.reduce((s, p) => s + p[1], 0) / 4;
  for (let i = 0; i < 4; i++) {
    if (skip.includes(i)) continue;
    const j = (i + 1) % 4, [ax, az] = plan[i], [bx, bz] = plan[j];
    const mx = (ax + bx) / 2 - cx, mz = (az + bz) / 2 - cz;
    qd(k, V(ax, yb, az), V(bx, yb, bz), V(bx, tops[j], bz), V(ax, tops[i], az), [mx, 0, mz], cell, tint, glow);
  }
  k.add(fanTo(plan.map(([x, z], i) => V(x, tops[i], z)), [0, 1, 0]), cell, tint, glow);
}
/** an axis-aligned ragged block from its extents */
export const boxR = (k: Kit, x0: number, x1: number, z0: number, z1: number, yb: number, tops: number[], cell: string, tint = '#ffffff', glow = 0, skip: number[] = []) =>
  block(k, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], yb, tops, cell, tint, glow, skip);

/** the lowest ground under a plan rectangle (local half sizes, turned by the game's yaw) */
function lowest(ground: Ground, x: number, z: number, hx: number, hz: number, yaw: number, n = 6) {
  let lo = Infinity, hi = -Infinity;
  const c = Math.cos(yaw), s = Math.sin(yaw);
  for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
    const lx = -hx + (2 * hx * i) / n, lz = -hz + (2 * hz * j) / n;
    const h = ground(x + lx * c + lz * s, z - lx * s + lz * c);
    lo = Math.min(lo, h); hi = Math.max(hi, h);
  }
  return { lo, hi };
}

const at = (kind: string) => LANDMARKS_AT.find((l) => l.kind === kind)!;
const yawOf = (kind: string) => { const f = at(kind).footprint; return f.shape === 'rect' ? -f.a : 0; };

// =====================================================================================
// The Ludus Magnus (LANDMARKS 4.3): the northern half of the oval practice arena dug out of the
// street (the southern half still under it): a sand floor, a 2 m brick ring wall with a travertine
// kerb, the brick cell walls radiating to the excavation's curved retaining wall, the straight
// retaining wall where the dig stops, and a few column stubs. Local x along the long axis (U), z
// south. Its floor sits on the lowest ground in the oval; when the ground there is flat the
// retaining walls stand as a low parapet round the dig.
// =====================================================================================
export const LUDUS = { a: 31, b: 19, A: 38, B: 25, cut: 3, ring: 2 } as const;

function ludusKit(lod: Lod, ground: Ground): Kit {
  const l = at('rome-lm-ludus'), yaw = yawOf('rome-lm-ludus');
  const { lo, hi } = lowest(ground, l.x, l.z, LUDUS.A, LUDUS.B, yaw);
  const yF = lo + 0.05, yT = Math.max(hi, yF) + 0.9, foot = lo - 0.4;
  const k = new Kit('ludus' + lod);
  const { a, b, A, B, cut } = LUDUS;
  const n = lod === 0 ? 20 : 8;
  const brick = '#c07a52', trav = '#e4d8bf', sand = '#c9b48a';
  // the exposed part of an ellipse (z <= cut), from one end of the cut line round the north to the other
  const span = (bb: number): [number, number] => { const t = Math.asin(Math.min(1, cut / bb)); return [Math.PI - t, 2 * Math.PI + t]; };
  const pt = (aa: number, bb: number, t: number, y: number) => V(aa * Math.cos(t), y, bb * Math.sin(t));
  const out = (aa: number, bb: number, t: number): [number, number, number] => [Math.cos(t) / aa, 0, Math.sin(t) / bb];
  /** an elliptical wall face (aa, bb) from y0 to y1 over the exposed span, facing out (+1) or in (-1) */
  const ring = (aa: number, bb: number, y0: number, y1: number, side: 1 | -1, segs: number, cell: string, tint: string) => {
    const [t0, t1] = span(bb);
    for (let i = 0; i < segs; i++) {
      const ta = t0 + ((t1 - t0) * i) / segs, tb = t0 + ((t1 - t0) * (i + 1)) / segs, o = out(aa, bb, (ta + tb) / 2);
      qd(k, pt(aa, bb, ta, y0), pt(aa, bb, tb, y0), pt(aa, bb, tb, y1), pt(aa, bb, ta, y1), [o[0] * side, 0, o[2] * side], cell, tint);
    }
  };
  /** a flat band between two ellipses at y, facing up */
  const band = (a0: number, b0: number, a1: number, b1: number, y: number, segs: number, cell: string, tint: string) => {
    const [t0, t1] = span(b1);
    for (let i = 0; i < segs; i++) {
      const ta = t0 + ((t1 - t0) * i) / segs, tb = t0 + ((t1 - t0) * (i + 1)) / segs;
      qd(k, pt(a0, b0, ta, y), pt(a0, b0, tb, y), pt(a1, b1, tb, y), pt(a1, b1, ta, y), [0, 1, 0], cell, tint);
    }
  };
  // the sand floor of the dug-out half
  {
    const [t0, t1] = span(b);
    const pts: P3[] = [V(0, yF, cut)];
    for (let i = 0; i <= n; i++) pts.push(pt(a - 0.4, b - 0.4, t0 + ((t1 - t0) * i) / n, yF));
    k.add(fanTo(pts, [0, 1, 0]), 'stucco', sand);
  }
  // the ring wall: brick faces both sides, a travertine kerb on top
  const yR = yF + LUDUS.ring;
  ring(a - 0.4, b - 0.4, foot, yR, -1, n, 'brick', brick);
  ring(a + 0.4, b + 0.4, foot, yR, 1, n, 'brick', brick);
  if (lod === 0) {
    k.fine(() => {
      ring(a - 0.5, b - 0.5, yR, yR + 0.3, -1, n, 'trav', trav);
      ring(a + 0.5, b + 0.5, yR, yR + 0.3, 1, n, 'trav', trav);
    });
    band(a - 0.5, b - 0.5, a + 0.5, b + 0.5, yR + 0.3, n, 'trav', trav);
  } else {
    band(a - 0.4, b - 0.4, a + 0.4, b + 0.4, yR, n, 'trav', trav);
  }
  // the dig's curved retaining wall (brick inside, a travertine kerb on its top) and the straight one
  ring(A - 0.5, B - 0.5, foot, yT, -1, n, 'brick', '#b87250');
  ring(A + 0.3, B + 0.3, foot, yT, 1, n, 'trav', '#d6c9ad');
  band(A - 0.5, B - 0.5, A + 0.3, B + 0.3, yT, n, 'trav', trav);
  {
    const X = A * Math.cos(Math.asin(cut / B)) + 0.3;
    boxR(k, -X, X, cut, cut + 0.8, foot, [yT, yT, yT, yT], 'brick', '#b87250', 0, [1, 3]);
    // its ends are buried in the curved wall; its south face (the street side) is travertine
    k.parts[k.parts.length - 2].cell = 'trav';
  }
  // the cells: brick walls radiating from the ring to the retaining wall, ragged tops
  const cells = lod === 0 ? 16 : 0;
  const [c0, c1] = span(B);
  for (let i = 0; i < cells; i++) {
    const t = c0 + ((c1 - c0) * (i + 0.5)) / cells;
    const p0 = pt(a + 0.4, b + 0.4, t, 0), p1 = pt(A - 0.5, B - 0.5, t, 0);
    if (p0.z > cut - 0.5 || p1.z > cut - 0.5) continue;
    const dx = p1.x - p0.x, dz = p1.z - p0.z, L = Math.hypot(dx, dz), tx = (-dz / L) * 0.3, tz = (dx / L) * 0.3;
    const h0 = yF + 1.5 + hash(i) * 1.3, h1 = yF + 1.8 + hash(i + 40) * 1.6;
    block(k, [[p0.x - tx, p0.z - tz], [p1.x - tx, p1.z - tz], [p1.x + tx, p1.z + tz], [p0.x + tx, p0.z + tz]], foot, [h0, h1, h1, h0], 'brick', brick, 0, [1, 3]);
  }
  // column stubs by the straight wall (re-erected fragments)
  if (lod === 0) k.fine((q) => {
    for (const [x, h] of [[-14, 2.6], [-6, 1.4], [8, 2.2], [17, 1.1]] as [number, number][]) {
      q.add(cyl(0.38, 0.42, h, 8, x, yF, cut - 2.2, true), 'marble', '#ece6da');
      q.add(fanTo(Array.from({ length: 8 }, (_, j) => V(x + 0.38 * Math.cos(-j * Math.PI / 4), yF + h, cut - 2.2 + 0.38 * Math.sin(-j * Math.PI / 4))), [0, 1, 0]), 'marble', '#ece6da');
    }
  });
  k.place(l.x, 0, l.z, yaw);
  return k;
}

// =====================================================================================
// The Baths of Trajan's exedra (LANDMARKS 4.3): a brick half rotunda (inner radius 15, 2.4 m thick,
// about 20 m tall, its top broken lower towards the ends) opening south-west towards the road, two
// tiers of round-headed niches alternating round its inside, a fragment of its half dome still
// springing from the back, and the enclosure wall's stubs running off both ends. Local x along U,
// the concave side faces +z.
// =====================================================================================
export const EXEDRA = { R: 15, T: 2.4, H: 20 } as const;

function exedraKit(lod: Lod, ground: Ground): Kit {
  const l = at('rome-lm-trajan-exedra'), yaw = yawOf('rome-lm-trajan-exedra');
  const { R, T, H } = EXEDRA;
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const wx = (lx: number, lz: number) => [l.x + lx * c + lz * s, l.z - lx * s + lz * c] as const;
  // the base stands at the highest ground along the inner face (the niches clear of the slope), the
  // walls reach down to the lowest ground under the whole exedra
  let y0 = -Infinity, lo = Infinity;
  for (let i = 0; i <= 12; i++) {
    const p = (i / 12) * Math.PI;
    for (const r of [R, R + T]) { const [x, z] = wx(r * Math.cos(p), -r * Math.sin(p)); const h = ground(x, z); if (r === R) y0 = Math.max(y0, h); lo = Math.min(lo, h); }
  }
  for (const lx of [-30, -22, 22, 30]) { const [x, z] = wx(lx, -T / 2); lo = Math.min(lo, ground(x, z)); }
  const foot = lo - 0.6 - y0;
  const k = new Kit('exedra' + lod);
  const brick = '#c27b55', inner = '#b5714d', dark = 'dark';
  const n = lod === 0 ? 14 : 8;
  const top = (p: number) => H - 5 * Math.abs(Math.cos(p)) ** 2 - 1.2 * hash(Math.round(p * 100));
  const P = (r: number, p: number, y: number) => V(r * Math.cos(p), y, -r * Math.sin(p));
  const radial = (p: number): [number, number, number] => [Math.cos(p), 0, -Math.sin(p)];
  const inw = (p: number): [number, number, number] => [-Math.cos(p), 0, Math.sin(p)];
  const tops: number[] = [];
  for (let i = 0; i <= n; i++) tops.push(i === 0 || i === n ? top((i / n) * Math.PI) - 1 : top((i / n) * Math.PI));
  // the niches: lower tier in odd segments, upper tier in even ones (where the wall is tall enough)
  const tiers: [number, number][] = [[1.4, 8.2], [10.2, 15.0]];
  for (let i = 0; i < n; i++) {
    const pa = (i / n) * Math.PI, pb = ((i + 1) / n) * Math.PI, pm = (pa + pb) / 2;
    const ya = tops[i], yb = tops[i + 1];
    // outer face, the top
    qd(k, P(R + T, pa, foot), P(R + T, pb, foot), P(R + T, pb, yb), P(R + T, pa, ya), radial(pm), 'brick', brick);
    qd(k, P(R, pa, ya), P(R, pb, yb), P(R + T, pb, yb), P(R + T, pa, ya), [0, 1, 0], 'brick', brick);
    const tier = lod === 0 ? tiers[i % 2 === 1 ? 0 : 1] : null;
    const fits = tier && Math.min(ya, yb) > tier[1] + 1.5 && i > 0 && i < n - 1;
    if (!fits) {
      qd(k, P(R, pa, foot), P(R, pb, foot), P(R, pb, yb), P(R, pa, ya), inw(pm), 'brick', inner);
      continue;
    }
    // the inner face round one niche: below, above, the two piers beside it
    const [n0, n1] = tier!, w = (pb - pa) * 0.2, qa = pa + w, qb = pb - w, D = 1.1;
    qd(k, P(R, pa, foot), P(R, pb, foot), P(R, pb, n0), P(R, pa, n0), inw(pm), 'brick', inner);
    qd(k, P(R, pa, n1), P(R, pb, n1), P(R, pb, yb), P(R, pa, ya), inw(pm), 'brick', inner);
    qd(k, P(R, pa, n0), P(R, qa, n0), P(R, qa, n1), P(R, pa, n1), inw(pm), 'brick', inner);
    qd(k, P(R, qb, n0), P(R, pb, n0), P(R, pb, n1), P(R, qb, n1), inw(pm), 'brick', inner);
    // inside the niche: its back (dark brick), the jambs facing into it, the sill and the head
    qd(k, P(R + D, qa, n0), P(R + D, qb, n0), P(R + D, qb, n1), P(R + D, qa, n1), inw(pm), dark);
    const tA = [-Math.sin(qa), 0, -Math.cos(qa)] as [number, number, number], tB = [Math.sin(qb), 0, Math.cos(qb)] as [number, number, number];
    qd(k, P(R, qa, n0), P(R + D, qa, n0), P(R + D, qa, n1), P(R, qa, n1), tA, 'brick', '#9c5f40');
    qd(k, P(R, qb, n0), P(R + D, qb, n0), P(R + D, qb, n1), P(R, qb, n1), tB, 'brick', '#9c5f40');
    qd(k, P(R, qa, n0), P(R, qb, n0), P(R + D, qb, n0), P(R + D, qa, n0), [0, 1, 0], 'trav', '#d8cbb0');
    qd(k, P(R, qa, n1), P(R, qb, n1), P(R + D, qb, n1), P(R + D, qa, n1), [0, -1, 0], 'brick', '#8e563a');
  }
  // the broken ends of the half rotunda
  for (const [p, y] of [[0, tops[0]], [Math.PI, tops[n]]] as [number, number][]) {
    qd(k, P(R, p, foot), P(R + T, p, foot), P(R + T, p, y), P(R, p, y), [0, 0, 1], 'brick', '#a86a48');
  }
  // the half dome's surviving fragment at the back: a shell springing at 17 m, broken at 0.5 rad up
  {
    const ps = lod === 0 ? [0.3, 0.4, 0.5, 0.6, 0.7].map((f) => f * Math.PI) : [0.32, 0.5, 0.68].map((f) => f * Math.PI);
    const es = lod === 0 ? [0, 0.25, 0.5] : [0, 0.45];
    const ys = 16.6, Ro = R + 1.6;
    const D = (r: number, p: number, e: number) => V(r * Math.cos(e) * Math.cos(p), ys + r * Math.sin(e), -r * Math.cos(e) * Math.sin(p));
    for (let i = 0; i + 1 < ps.length; i++) for (let j = 0; j + 1 < es.length; j++) {
      const p0 = ps[i], p1 = ps[i + 1], e0 = es[j], e1 = es[j + 1], pm = (p0 + p1) / 2, em = (e0 + e1) / 2;
      const nrm: [number, number, number] = [Math.cos(em) * Math.cos(pm), Math.sin(em), -Math.cos(em) * Math.sin(pm)];
      qd(k, D(R, p0, e0), D(R, p1, e0), D(R, p1, e1), D(R, p0, e1), [-nrm[0], -nrm[1], -nrm[2]], 'brick', '#9a5c3e');
      qd(k, D(Ro, p0, e0), D(Ro, p1, e0), D(Ro, p1, e1), D(Ro, p0, e1), nrm, 'brick', brick);
    }
    // its broken lip and its two broken sides
    const eL = es[es.length - 1];
    for (let i = 0; i + 1 < ps.length; i++) {
      const pm = (ps[i] + ps[i + 1]) / 2;
      qd(k, D(R, ps[i], eL), D(R, ps[i + 1], eL), D(Ro, ps[i + 1], eL), D(Ro, ps[i], eL), [-Math.sin(eL) * Math.cos(pm), Math.cos(eL), Math.sin(eL) * Math.sin(pm)], 'brick', '#a86a48');
    }
    for (const [p, sgn] of [[ps[0], -1], [ps[ps.length - 1], 1]] as [number, number][]) for (let j = 0; j + 1 < es.length; j++) {
      qd(k, D(R, p, es[j]), D(Ro, p, es[j]), D(Ro, p, es[j + 1]), D(R, p, es[j + 1]), [sgn * -Math.sin(p), 0, sgn * -Math.cos(p)], 'brick', '#a86a48');
    }
  }
  // the enclosure wall's stubs running off both ends, ragged
  boxR(k, R + T - 0.2, 30, -T, 0, foot, [10, 6.5, 5, 9], 'brick', brick, 0, [3]);
  boxR(k, -30, -R - T + 0.2, -T, 0, foot, [7, 11, 8, 5.5], 'brick', brick, 0, [1]);
  k.place(l.x, y0, l.z, yaw);
  return k;
}

// =====================================================================================
// The brick tower at Trajan's Markets' back corner (LANDMARKS 4.1, kept generic): 13 m square, three
// stages to 42 m with travertine string courses, small dark windows, merlons round the top, leaning
// 1.5 degrees. It stands on the street behind the markets' great hall, its walls to the ground.
// =====================================================================================
export const TOWER_LOCAL: [number, number] = [40, -26];
export const TOWER_LEAN = (1.5 * Math.PI) / 180;
export function towerAt() {
  const m = at('rome-lm-trajan-markets'), yaw = yawOf('rome-lm-trajan-markets');
  const c = Math.cos(yaw), s = Math.sin(yaw), [lx, lz] = TOWER_LOCAL;
  return { x: m.x + lx * c + lz * s, z: m.z - lx * s + lz * c, yaw };
}

function towerKit(lod: Lod, ground: Ground): Kit {
  const { x, z, yaw } = towerAt();
  const { lo, hi } = lowest(ground, x, z, 7, 7, yaw, 4);
  const foot = lo - 0.5 - hi;
  const k = new Kit('tower' + lod);
  const brick = '#b8704c', trav = '#e2d5ba';
  const stages: [number, number, number][] = [[13, foot, 18], [11.6, 18, 31], [10.2, 31, 40.4]];
  if (lod === 2) {
    boxR(k, -6.5, 6.5, -6.5, 6.5, foot, [40.4, 40.4, 40.4, 40.4], 'brick', brick);
  } else {
    for (const [w, y0, y1] of stages) { const h = w / 2; boxR(k, -h, h, -h, h, y0, [y1, y1, y1, y1], 'brick', brick); }
    if (lod === 0) {
      // string courses
      for (const [w, , y1] of stages.slice(0, 2)) k.add(boxFaces(w + 0.5, 0.45, w + 0.5, '+x-x+y-y+z-z', 0, y1 - 0.45, 0), 'trav', trav);
      // windows: small dark openings 0.05 m proud of each face, one or two per stage
      for (const [w, y0, y1, xs] of [[11.6, 18, 31, [-2.4, 2.4]], [10.2, 31, 40.4, [0]], [13, 0, 18, [0]]] as [number, number, number, number[]][]) {
        const h = w / 2 + 0.05, yw = (y0 + y1) / 2 - (y0 === 0 ? -3 : 1.5), ht = y0 === 0 ? 2.2 : 3;
        for (const lx of xs) for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const ax = nz !== 0 ? lx - 0.6 : nx * h, bx = nz !== 0 ? lx + 0.6 : nx * h, az = nx !== 0 ? lx - 0.6 : nz * h, bz = nx !== 0 ? lx + 0.6 : nz * h;
          qd(k, V(ax, yw, az), V(bx, yw, bz), V(bx, yw + ht, bz), V(ax, yw + ht, az), [nx, 0, nz], 'dark');
        }
      }
      // merlons round the top
      k.fine((q) => {
        const h = 10.2 / 2 - 0.7;
        for (const [mx, mz] of [[-h, -h], [0, -h], [h, -h], [h, 0], [h, h], [0, h], [-h, h], [-h, 0]]) q.add(boxFaces(1.4, 1.6, 1.4, '+x-x+y+z-z', mx, 40.4, mz), 'brick', brick);
      });
    } else {
      // the merlons as one low parapet
      boxR(k, -5.1, 5.1, -5.1, 5.1, 40.4, [41.6, 41.6, 41.6, 41.6], 'brick', brick);
    }
  }
  // the lean (along local +x), then into the world
  const t = Math.tan(TOWER_LEAN);
  k.warp((px, py, pz) => [px + Math.max(0, py) * t, py, pz]);
  k.place(x, hi, z, yaw);
  return k;
}

// ---------- the parts ----------

const fineAt = (lod: Lod, ctx: PartContext) => lod === 0 && ctx.preset.name !== 'low';
const groundOf = (ctx: PartContext): Ground => (x, z) => ctx.track.terrainHeight(x, z);

export const ludusWorld = (lod: Lod, ctx: PartContext) => ludusKit(lod, groundOf(ctx));
export const exedraWorld = (lod: Lod, ctx: PartContext) => exedraKit(lod, groundOf(ctx));
export const towerWorld = (lod: Lod, ctx: PartContext) => towerKit(lod, groundOf(ctx));

export function parts(): GroupPart[] {
  return [
    { group: 'g3', name: 'rome-g3-ludus', build: (lod, ctx) => (lod === 2 ? null : kitGeometry(ludusWorld(lod, ctx), { fine: fineAt(lod, ctx) })) },
    { group: 'g3', name: 'rome-g3-trajan-exedra', build: (lod, ctx) => (lod === 2 ? null : kitGeometry(exedraWorld(lod, ctx), { fine: fineAt(lod, ctx) })) },
    { group: 'g1', name: 'rome-g1-torre', build: (lod, ctx) => kitGeometry(towerWorld(lod, ctx), { fine: fineAt(lod, ctx) }) },
  ];
}
