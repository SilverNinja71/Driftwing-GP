// Santa Maria in Aracoeli (Tier 1b item 1; CITY.md 6.4, LANDMARKS 4.1 and 7.2): a 'g1' part. The
// church stands on the Capitoline's west shoulder, off the tunnel: a footprint 36 x 26 m centred on
// ARACOELI (-136, 186), its plain brick facade facing west at x -154, its floor at y 35.0 on a tuff
// podium whose walls reach down to the ground (14.5 m at the west face, the church set into the hill
// at the east end). The long stair, 12 m wide, runs 34 m west from the facade over x -188..-154 and
// z 180..192, down from y 35.0 to the plain: a landing at the doors and 40 modelled steps between
// travertine cheek walls. The facade is plain brick with three doors and a round window, no lettering.
//
// Built in a local frame (x across the facade = world z, y up from the floor, z outward = world -x,
// the facade at z = 18) and set in world space by Kit.place (yaw -pi/2).
//
// Winding: romeStone is FrontSide. Every hand-made face here goes through `orient`, which turns each
// triangle to face a given outward direction; the primitives (boxes, cylinders, cones, ShapeGeometry
// faces) face out by construction. verify/t1b-stone.ts measures it with rays.
//
// Also exports the small helpers g5b.ts shares (`orient`, `poly`, `band`).

import * as THREE from 'three';
import type { Land } from '../../types';
import { ARACOELI } from '../places';
import type { GroupPart, PartContext } from './groups';
import { Kit, V, boxFaces, face, kitGeometry, stair } from './geo';
import { campanile } from './far';

export type Lod = 0 | 1 | 2;
type V3 = THREE.Vector3;

// ---------- helpers (shared with g5b.ts) ----------

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _n = new THREE.Vector3(), _m = new THREE.Vector3(), _e = new THREE.Vector3();

/** Turn every triangle of `g` so its winding (and its normals, if any) faces `out(centroid)`.
 *  Returns a non-indexed geometry (the input when it already was one). */
export function orient(g0: THREE.BufferGeometry, out: (m: V3) => V3): THREE.BufferGeometry {
  const g = g0.index ? g0.toNonIndexed() : g0;
  if (g !== g0) g0.dispose();
  const P = g.getAttribute('position') as THREE.BufferAttribute;
  const attrs = Object.keys(g.attributes).map((n) => [n, g.getAttribute(n) as THREE.BufferAttribute] as const);
  for (let i = 0; i + 2 < P.count; i += 3) {
    _a.fromBufferAttribute(P, i); _b.fromBufferAttribute(P, i + 1); _c.fromBufferAttribute(P, i + 2);
    _n.subVectors(_b, _a).cross(_e.subVectors(_c, _a));
    _m.copy(_a).add(_b).add(_c).multiplyScalar(1 / 3);
    if (_n.dot(out(_m)) >= 0) continue;
    for (const [name, at] of attrs) {
      const s = at.itemSize, arr = at.array as Float32Array;
      for (let c = 0; c < s; c++) {
        const p = (i + 1) * s + c, q = (i + 2) * s + c, t = arr[p]; arr[p] = arr[q]; arr[q] = t;
      }
      if (name === 'normal') for (let v = i; v < i + 3; v++) for (let c = 0; c < 3; c++) arr[v * 3 + c] = -arr[v * 3 + c];
      at.needsUpdate = true;
    }
  }
  return g;
}
/** a constant outward direction for orient */
export const dir = (x: number, y: number, z: number) => { const d = new THREE.Vector3(x, y, z); return () => d; };
/** away from a vertical axis through (x, z) (y ignored) */
export const away = (x: number, z: number) => { const d = new THREE.Vector3(); return (m: V3) => d.set(m.x - x, 0, m.z - z); };

/** a planar polygon (a fan from its first point), facing `out` */
export function poly(pts: V3[], out: (m: V3) => V3) {
  const pos: number[] = [];
  for (let i = 1; i + 1 < pts.length; i++) for (const p of [pts[0], pts[i], pts[i + 1]]) pos.push(p.x, p.y, p.z);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return orient(g, out);
}
/** a band of quads between two polylines of equal length, facing `out` */
export function band(top: V3[], bot: V3[], out: (m: V3) => V3) {
  const pos: number[] = [];
  for (let i = 1; i < top.length; i++) {
    const a = top[i - 1], b = top[i], c = bot[i], d = bot[i - 1];
    for (const p of [a, d, c, a, c, b]) pos.push(p.x, p.y, p.z);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return orient(g, out);
}

// ---------- the church ----------

const A = ARACOELI;
/** half sizes of the footprint in the local frame (x across, z along the nave) */
const HX = A.d / 2, HZ = A.w / 2;
/** the stair in the local frame: 12 m wide, from the facade (z 18) out to z 52 */
const ST = { half: (A.stair.z1 - A.stair.z0) / 2, landing: 2, steps: 40 };
const STAIR_Z0 = A.x - A.facadeX; // 18: the facade
const STAIR_Z1 = A.x - A.stair.x0; // 52: the foot

/** local (x, z) to world (x, z) */
export const aracoeliWorld = (lx: number, lz: number): [number, number] => [A.x - lz, A.z + lx];

/** The church, its podium and its stair at a level of detail, in world space. */
export function aracoeliKit(land: Land, lod: Lod): Kit {
  const k = new Kit('aracoeli');
  // the ground under a local point, relative to the floor
  const gy = (lx: number, lz: number) => { const [x, z] = aracoeliWorld(lx, lz); return land.height(x, z) - A.floor; };
  const sink = lod === 0 ? 1 : 2.5;
  const foot = (lx: number, lz: number) => Math.min(gy(lx, lz) - sink, -0.3);

  // --- the podium: tuff walls from the floor down to the ground, a travertine course on top ---
  const step = lod === 0 ? 3 : lod === 1 ? 4.5 : 100;
  const sides: [number, number, number, number, [number, number, number]][] = [
    [-HX, HZ, HX, HZ, [0, 0, 1]], [HX, -HZ, -HX, -HZ, [0, 0, -1]], [HX, HZ, HX, -HZ, [1, 0, 0]], [-HX, -HZ, -HX, HZ, [-1, 0, 0]],
  ];
  for (const [x0, z0, x1, z1, o] of sides) {
    const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(len / step));
    const top: V3[] = [], bot: V3[] = [];
    let lo = Infinity;
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n, z = z0 + ((z1 - z0) * i) / n;
      top.push(V(x, 0, z)); bot.push(V(x, foot(x, z), z)); lo = Math.min(lo, foot(x, z));
    }
    if (lod === 2) for (const b of bot) b.y = lo;
    k.add(band(top, bot, dir(...o)), 'tuff', '#b29a7a');
  }
  // the podium's top behind the church, round the apse
  k.add(poly([V(-HX, 0, -HZ), V(HX, 0, -HZ), V(HX, 0, -12), V(-HX, 0, -12)], dir(0, 1, 0)), 'trav', '#cfc2a6');
  if (lod === 0) {
    // the course round the podium's top, projecting 0.3 m
    k.add(boxFaces(2 * HX + 0.6, 0.7, 2 * HZ + 0.6, '+x-x+y-y+z-z', 0, -0.75, 0), 'trav', '#e6dac2');
  }

  // --- the church: facade, side walls, gable roof, back wall and apse ---
  const zF = STAIR_Z0, zB = -12, eave = 19, ridge = 24.4, peak = 25;
  const front: [number, number][] = [[-HX, 0], [HX, 0], [HX, eave], [0, peak], [-HX, eave]];
  k.add(face(front).translate(0, 0, zF), 'brick', '#c98d6a', 0.35);
  if (lod < 2) {
    // the facade's thickness along its top: a travertine coping on the gable
    const t = 0.8;
    k.add(poly([V(-HX, eave, zF), V(0, peak, zF), V(0, peak, zF - t), V(-HX, eave, zF - t)], dir(-6, 13, 0)), 'trav', '#e6dac2');
    k.add(poly([V(HX, eave, zF), V(0, peak, zF), V(0, peak, zF - t), V(HX, eave, zF - t)], dir(6, 13, 0)), 'trav', '#e6dac2');
    // its back above the roof
    for (const sx of [-1, 1]) k.add(poly([V(sx * HX, eave, zF - t), V(0, peak, zF - t), V(0, ridge - 0.05, zF - t)], dir(0, 0, -1)), 'brick', '#b98262');
  }
  // the side walls
  for (const sx of [-1, 1]) k.add(poly([V(sx * HX, 0, zB), V(sx * HX, 0, zF), V(sx * HX, eave, zF), V(sx * HX, eave, zB)], dir(sx, 0, 0)), 'brick', '#c48766');
  // the roof, under the facade's coping
  for (const sx of [-1, 1]) k.add(poly([V(sx * HX, eave, zB), V(sx * HX, eave, zF - 0.8), V(0, ridge, zF - 0.8), V(0, ridge, zB)], dir(sx * 6, 13, 0)), 'tiles');
  // the back wall (the east gable)
  k.add(poly([V(-HX, 0, zB), V(HX, 0, zB), V(HX, eave, zB), V(0, ridge, zB), V(-HX, eave, zB)], dir(0, 0, -1)), 'brick', '#c48766');
  if (lod < 2) {
    // the apse: a half cylinder r 6 out to the footprint's east end, a half-cone roof
    const seg = lod === 0 ? 10 : 5, r = 6, h = 15;
    k.add(new THREE.CylinderGeometry(r, r, h + 3, seg, 1, true, Math.PI / 2, Math.PI).translate(0, (h - 3) / 2, zB), 'brick', '#c48766');
    k.add(new THREE.ConeGeometry(r, 3.2, seg, 1, true, Math.PI / 2, Math.PI).translate(0, h + 1.6, zB), 'tiles');
    // the small bell tower at the back, rising over the south aisle
    campanile(k, -9.5, 0, -7, 30, 4, false, 0.5);
  }
  if (lod === 0) {
    // three doors in travertine frames, the round window over the middle one
    for (const [x, w, h] of [[0, 3.4, 6.2], [-7.5, 2.2, 4.6], [7.5, 2.2, 4.6]] as const) {
      k.add(poly([V(x - w / 2 - 0.7, 0, zF + 0.08), V(x + w / 2 + 0.7, 0, zF + 0.08), V(x + w / 2 + 0.7, h + 0.8, zF + 0.08), V(x - w / 2 - 0.7, h + 0.8, zF + 0.08)], dir(0, 0, 1)), 'trav', '#ece2cc', 0.4);
      k.add(poly([V(x - w / 2, 0, zF + 0.16), V(x + w / 2, 0, zF + 0.16), V(x + w / 2, h, zF + 0.16), V(x - w / 2, h, zF + 0.16)], dir(0, 0, 1)), 'dark');
    }
    k.add(new THREE.RingGeometry(2.5, 3.2, 16).translate(0, 14, zF + 0.08), 'trav', '#ece2cc', 0.4);
    k.add(new THREE.CircleGeometry(2.5, 16).translate(0, 14, zF + 0.16), 'dark');
    // two smaller rose windows over the side doors
    for (const x of [-7.5, 7.5]) {
      k.add(new THREE.RingGeometry(1.25, 1.75, 12).translate(x, 10.2, zF + 0.08), 'trav', '#ece2cc', 0.4);
      k.add(new THREE.CircleGeometry(1.25, 12).translate(x, 10.2, zF + 0.16), 'dark');
    }
    // a travertine cornice band across the front at the side doors' height, and shallow brick
    // pilaster strips dividing the front into three bays (the brick stays bare)
    k.add(boxFaces(2 * HX + 0.5, 0.6, 0.5, '+x-x+y-y+z', 0, 12.2, zF + 0.25), 'trav', '#e6dac2', 0.3);
    for (const x of [-12.2, -4.6, 4.6, 12.2]) k.add(boxFaces(1.1, eave - 0.2, 0.3, '+x-x+z', x, 0, zF + 0.15), 'brick', '#b37a58', 0.3);
    // the nave's tall arched windows along both sides
    for (const sx of [-1, 1]) for (let i = 0; i < 5; i++) {
      const z = zB + 3.5 + i * 5.6, x = sx * (HX + 0.08);
      k.add(poly([V(x, 9, z - 0.9), V(x, 9, z + 0.9), V(x, 14.2, z + 0.9), V(x, 14.8, z), V(x, 14.2, z - 0.9)], dir(sx, 0, 0)), 'dark');
    }
  } else if (lod === 1) {
    k.add(poly([V(-1.7, 0, zF + 0.16), V(1.7, 0, zF + 0.16), V(1.7, 6.2, zF + 0.16), V(-1.7, 6.2, zF + 0.16)], dir(0, 0, 1)), 'dark');
    k.add(new THREE.CircleGeometry(2.8, 8).translate(0, 14, zF + 0.16), 'dark');
    for (const x of [-7.5, 7.5]) {
      k.add(poly([V(x - 1.1, 0, zF + 0.16), V(x + 1.1, 0, zF + 0.16), V(x + 1.1, 4.6, zF + 0.16), V(x - 1.1, 4.6, zF + 0.16)], dir(0, 0, 1)), 'dark');
      k.add(new THREE.CircleGeometry(1.4, 6).translate(x, 10.2, zF + 0.16), 'dark');
    }
    k.add(boxFaces(2 * HX + 0.5, 0.6, 0.5, '+y+z', 0, 12.2, zF + 0.25), 'trav', '#e6dac2', 0.3);
  }

  // --- the stair: a landing at the doors, 40 steps down to the plain, cheek walls either side ---
  const footY = gy(0, STAIR_Z1) + 0.05;
  const zL = STAIR_Z0 + ST.landing;
  const wIn = ST.half - 0.6;
  const line = (z: number) => (z <= zL ? 0 : (footY * (z - zL)) / (STAIR_Z1 - zL));
  if (lod === 0) {
    // stair() rises along +z from z0: build it from the foot (z = -52) and turn it round
    k.add(stair(2 * wIn, -footY, STAIR_Z1 - zL, ST.steps, 0, footY, -STAIR_Z1, false).rotateY(Math.PI), 'marble', '#e4dccb');
  } else {
    k.add(poly([V(-wIn, 0, zL), V(wIn, 0, zL), V(wIn, footY, STAIR_Z1), V(-wIn, footY, STAIR_Z1)], dir(0, 1, 0)), 'marble', '#ddd4c2');
  }
  // the landing, and its front edge where the first step drops
  k.add(poly([V(-wIn, 0, STAIR_Z0), V(wIn, 0, STAIR_Z0), V(wIn, 0, zL), V(-wIn, 0, zL)], dir(0, 1, 0)), 'marble', '#e4dccb');
  if (lod < 2) {
    const zs = lod === 0 ? [STAIR_Z0, zL, 28, 36, 44, STAIR_Z1] : [STAIR_Z0, zL, STAIR_Z1];
    const cap = 1.0;
    for (const sx of [-1, 1]) {
      const xo = sx * ST.half, xi = sx * wIn;
      const top = zs.map((z) => V(xo, line(z) + cap, z)), bot = zs.map((z) => V(xo, foot(xo, z), z));
      k.add(band(top, bot, dir(sx, 0, 0)), 'trav', '#ddd0b6');
      const topI = zs.map((z) => V(xi, line(z) + cap, z)), botI = zs.map((z) => V(xi, line(z) - 0.6, z));
      k.add(band(topI, botI, dir(-sx, 0, 0)), 'trav', '#d6c9ae');
      k.add(band(top, topI, dir(0, 1, 0)), 'trav', '#e8dcc4');
      // the cheek's end at the foot
      k.add(poly([V(xo, footY + cap, STAIR_Z1), V(xi, footY + cap, STAIR_Z1), V(xi, foot(xi, STAIR_Z1), STAIR_Z1), V(xo, foot(xo, STAIR_Z1), STAIR_Z1)], dir(0, 0, 1)), 'trav', '#ddd0b6');
    }
  }
  return k.place(A.x, A.floor, A.z, -Math.PI / 2);
}

// ---------- the part ----------

const fineOn = (lod: Lod, ctx: PartContext) => lod === 0 && ctx.preset?.name !== 'low';

/** The Aracoeli: one 'g1' part (the integrator adds it to art.ts's allParts). */
export function parts(): GroupPart[] {
  return [{
    group: 'g1',
    name: 'g1-aracoeli',
    build: (lod: Lod, ctx: PartContext) => kitGeometry(aracoeliKit(ctx.land, lod), { fine: fineOn(lod, ctx) }),
  }];
}
