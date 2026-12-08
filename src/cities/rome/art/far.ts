// The far group (P3; CITY.md 6.6, LANDMARKS 3.6 and 4.6, LAYOUT 4.4): one merged mesh, one level, no
// shadow, every vertex at least 290 m from both routes' corridors. The great dome (the sunset event's
// target: its silhouette is LANDMARKS 3.6's recipe, ported from the prototype's stPeters()), the round
// castle by the river, the pyramid with its gate, and LAYOUT 4.4's far domes and bell towers as generic
// shapes (the cathedral's front and the great baths are art/farb.ts's).
// Also exports the generic kits (LANDMARKS 5.1's `campanile` and `dome`) and two small geometry
// helpers that G2 uses.

import type { GroupPart, PartContext } from './groups';
import { FAR_AT } from '../places';
import { waterDist } from '../terrain';
import {
  Kit, THREE, blk, boxFaces, cone, cyl, face, gableRoof, hipRoof, lathe, planarUv, reveal, sbox, sphere, tubeBox,
  kitGeometry,
} from './geo';

type Land = PartContext['land'];

// ---------- helpers ----------

/** the lowest ground under a plan rectangle round (x, z) (half sizes hx, hz, turned by the game's yaw) */
export function lowGround(land: Land, x: number, z: number, hx: number, hz: number, yaw = 0, n = 4): number {
  let lo = land.height(x, z);
  const c = Math.cos(yaw), s = Math.sin(yaw);
  for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
    const lx = -hx + (2 * hx * i) / n, lz = -hz + (2 * hz * j) / n;
    lo = Math.min(lo, land.height(x + lx * c + lz * s, z - lx * s + lz * c));
  }
  return lo;
}

/** An opening's reveal seen from in front (+z): a strip round the outline `pts` (given from the
 *  bottom-left jamb up over the top and down to the bottom-right, as archOutline does) from the face
 *  at z = 0 back to z = -depth, its faces turned into the opening. */
export const inReveal = (pts: [number, number][], depth: number) => reveal(pts, -depth, 0);

/** the same triangles seen from the other side (a vault's or a niche's inside) */
export function flip(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const src = g.index ? g.toNonIndexed() : g;
  const out = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'uv']) {
    const a = src.getAttribute(name);
    if (!a) continue;
    const n = a.itemSize, arr = new Float32Array((a.array as Float32Array).length);
    const s = a.array as Float32Array;
    for (let t = 0; t + 2 < a.count; t += 3) for (const [d, f] of [[0, 0], [1, 2], [2, 1]]) for (let c = 0; c < n; c++) {
      arr[(t + d) * n + c] = (name === 'normal' ? -1 : 1) * s[(t + f) * n + c];
    }
    out.setAttribute(name, new THREE.BufferAttribute(arr, n));
  }
  if (src !== g) src.dispose();
  g.dispose();
  return out;
}

/** a flat round top facing up */
export const disc = (r: number, seg: number, x = 0, y = 0, z = 0) => new THREE.CircleGeometry(r, seg).rotateX(-Math.PI / 2).translate(x, y, z);

/** ConeGeometry with 4 sides puts a corner on +z: turn the kit's last part 45 degrees about its axis */
function squareLast(k: Kit) {
  const p = k.parts[k.parts.length - 1];
  p.g.computeBoundingBox();
  const c = new THREE.Vector3();
  p.g.boundingBox!.getCenter(c);
  p.g.translate(-c.x, 0, -c.z).rotateY(Math.PI / 4).translate(c.x, 0, c.z);
}

// ---------- generic kits (LANDMARKS 5.1) ----------

/** A Romanesque brick bell tower, base at y0, `h` tall, `w` square: a brick shaft, belfry storeys
 *  painted with the arched-brick cell, travertine string courses and a low tiled pyramid roof.
 *  `detail` (the near level) adds the string courses and keeps two blind storeys only; `foot`
 *  carries the shaft down below y0. */
export function campanile(k: Kit, x: number, y0: number, z: number, h: number, w = 6, detail = true, foot = 0) {
  const storeys = Math.max(4, Math.round(h / 6.5));
  const sh = h / storeys;
  const blind = detail ? 2 : storeys - 2;
  k.add(tubeBox(w, blind * sh + foot, w, x, y0 - foot, z), 'brick', '#c98a62');
  for (let i = blind; i < storeys; i++) {
    const y = y0 + i * sh;
    k.add(planarUv(tubeBox(w, sh, w, x, y, z), w, sh, x - w / 2, y), 'arcadeBrick', '#ffffff', 0.15);
  }
  if (detail) for (let i = 1; i < storeys; i++) k.add(boxFaces(w + 0.5, 0.35, w + 0.5, '+x-x-y+z-z', x, y0 + i * sh - 0.35, z), 'trav', '#e0d2b6');
  k.add(boxFaces(w + 0.8, 0.5, w + 0.8, '+x-x-y+z-z', x, y0 + h, z), 'trav', '#e0d2b6');
  k.add(cone((w + 0.8) * 0.72, w * 0.42, 4, x, y0 + h + 0.5, z), 'tiles');
  squareLast(k);
}

/** A Baroque church dome, D metres across (14, 18 or 24), on a square base with an octagonal drum,
 *  a ribbed dome (lead or terracotta) and a lantern, base at y0; with `nave` > 0 a nave block runs
 *  out in front (local +x, turned by yaw) under a gable roof. */
export function farDome(k: Kit, x: number, y0: number, z: number, D: number, lead: boolean, nave = 0, yaw = 0, foot = 0) {
  const sub = new Kit();
  const r = D / 2, bw = D * 1.18, bh = D * 0.55;
  sub.add(boxFaces(bw, bh + foot, bw, '+x-x+y+z-z', 0, -foot, 0), 'stucco', '#e2cfa8');
  sub.add(cyl(r * 0.98, r * 0.98, D * 0.42, 8, 0, bh, 0, true, Math.PI / 8), 'stucco', '#efe2c8', 0.3);
  const y1 = bh + D * 0.42;
  const prof: [number, number][] = [];
  for (let i = 0; i <= 4; i++) { const t = (i / 4) * (Math.PI / 2); prof.push([r * Math.cos(t), y1 + r * 1.12 * Math.sin(t)]); }
  prof[4][0] = r * 0.16;
  sub.add(lathe(prof, 8, 0, 0, 0, Math.PI / 8), lead ? 'lead' : 'tiles', lead ? '#ffffff' : '#e0a080', 0.3);
  const yl = y1 + r * 1.12;
  sub.add(cyl(r * 0.16, r * 0.16, D * 0.2, 6, 0, yl, 0, true), 'stucco', '#efe2c8', 0.4);
  sub.add(cone(r * 0.2, D * 0.16, 6, 0, yl + D * 0.2, 0), 'lead');
  if (nave > 0) {
    const nh = bh * 0.85;
    sub.add(boxFaces(nave, nh + foot, bw * 0.8, '+x+y+z-z', bw / 2 + nave / 2, -foot, 0), 'stucco', '#e6d2ae');
    sub.add(gableRoof(nave, bw * 0.8, D * 0.18, bw / 2 + nave / 2, nh, 0, 0.2), 'tiles');
  }
  sub.place(x, y0, z, yaw);
  k.take(sub);
}

// ---------- the great dome (LANDMARKS 3.6; the prototype's stPeters()) ----------

/** The basilica in its own frame (facade at +x), base at 0, its walls carried `foot` metres down.
 *  The lantern's cross tops out 136.2 m over the base. */
export function greatDome(foot = 0): Kit {
  const k = new Kit('greatdome'), seg = 24;
  k.add(lathe([[26, 44], [26, 50], [25, 50.5], [25, 66], [24, 66.5], [24, 72.5], [22, 73]], seg), 'drum', '#f0e6d2', 0.5);
  const dome: [number, number][] = [];
  for (let i = 0; i <= 8; i++) { const t = (i / 8) * (Math.PI / 2); dome.push([21.8 * Math.cos(t) * (1 - 0.18 * Math.sin(t)), 73 + 34 * Math.sin(t) ** 1.08]); }
  dome[dome.length - 1][0] = 4.4;
  k.add(lathe(dome, seg), 'lead', '#ffffff', 0.5);
  k.add(lathe([[4.4, 107], [4.6, 108], [4.6, 117], [4.2, 117.5], [3.2, 121], [1.2, 126.5], [1.0, 128.8]], 12), 'drum', '#f0e6d2', 0.5);
  k.add(sphere(1.25, 8, 5, 0, 130, 0), 'gilt');
  k.add(sbox(0.35, 5.2, 0.35, 0, 131, 0), 'gilt');
  k.add(sbox(2.4, 0.35, 0.35, 0, 134.2, 0), 'gilt');
  // the crossing, transepts and apse
  blk(k, -30, 30, -30, 30, -foot, 46, 'trav', '#e9dcc0', '+x-x+y+z-z');
  blk(k, -28, 28, -72, -30, -foot, 44, 'trav', '#e9dcc0', '+x-x+y+z-z');
  blk(k, -28, 28, 30, 72, -foot, 44, 'trav', '#e9dcc0', '+x-x+y+z-z');
  k.add(cyl(28, 28, 44 + foot, 10, -30, -foot, 0, true, Math.PI, Math.PI), 'trav', '#e2d4b8');
  for (const sz of [-1, 1]) {
    k.add(lathe([[7, 46], [7, 56], [6.2, 57], [4.8, 63], [1.2, 66.5]], 10, 40, 0, sz * 40), 'lead');
    k.add(cyl(0.6, 0.9, 4, 6, 40, 66.5, sz * 40, true), 'trav');
  }
  // the nave to the facade, the facade with its attic of statues (a serrated strip)
  blk(k, 30, 118, -29, 29, -foot, 44, 'trav', '#e9dcc0', '+x-x+y+z-z');
  k.add(gableRoof(88, 58, 7, 74, 44, 0, 0), 'lead');
  blk(k, 118, 124, -58, 58, -foot, 46, 'facade', '#efe4cc', '+x-x+y+z-z', 0.6);
  for (let i = 0; i < 13; i++) k.add(sbox(1.2, 5.6, 1.2, 121, 46, -36 + i * 6), 'trav', '#e6dcc6');
  for (const sz of [-1, 1]) blk(k, 118, 124, sz < 0 ? -66 : 58, sz < 0 ? -58 : 66, -foot, 52, 'trav', '#e9dcc0');
  return k;
}
/** the great dome's yaw: its facade faces east, towards the castle */
export const GREAT_DOME_YAW = -0.108;

// ---------- the round castle by the river ----------

/** FAR_AT.castle is 5 m from the water, so the castle steps inland, straight away from the river,
 *  until its centre is 50 m from it: the square base then stands on the quay, clear of the water. */
export function castleAt(): { x: number; z: number } {
  let { x, z } = FAR_AT.castle;
  for (let i = 0; i < 60 && waterDist(x, z) < 50; i++) {
    const g0 = waterDist(x, z);
    const gx = waterDist(x + 1, z) - g0, gz = waterDist(x, z + 1) - g0, l = Math.hypot(gx, gz) || 1;
    x += (gx / l) * 2; z += (gz / l) * 2;
  }
  return { x, z };
}

function castle(k: Kit, land: Land) {
  const { x, z } = castleAt();
  const yaw = 0.25, H = 40;
  const y0 = land.height(x, z), foot = y0 - lowGround(land, x, z, 50, 50, yaw) + 1;
  const c = new Kit();
  // the square base with round corner bastions
  c.add(boxFaces(78, 13 + foot, 78, '+x-x+y+z-z', 0, -foot, 0), 'travPit', '#cdbb98', 0.3);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    c.add(cyl(10, 10.5, 15 + foot, 8, sx * 39, -foot, sz * 39, true), 'travPit', '#c8b592', 0.3);
    c.add(disc(10, 8, sx * 39, 15, sz * 39), 'travPit', '#c8b592');
  }
  // the great drum and its rim, the upper block of rooms and its roof
  c.add(cyl(32, 32, 8, 20, 0, 13, 0, true), 'rustic', '#d4c29e', 0.6);
  c.add(cyl(32.6, 32.6, 1.2, 20, 0, 21, 0), 'trav', '#e0d2b4', 0.6);
  c.add(boxFaces(34, H - 22, 30, '+x-x+z-z', 0, 22, 0), 'stucco', '#e3c79a', 0.6);
  c.add(hipRoof(35, 31, 3, 0, H, 0), 'tiles');
  c.add(boxFaces(14, 5, 10, '+x-x+y+z-z', 9, H - 2, -4), 'stucco', '#e8cfa4', 0.6);
  // the bronze angel on its plinth, wings spread
  c.add(boxFaces(2.4, 2.2, 2.4, '+x-x+y+z-z', 0, H + 2.4, 0), 'trav', '#e0d2b4');
  c.add(cyl(0.35, 0.8, 4.2, 5, 0, H + 4.6, 0, true), 'bronze');
  c.add(sphere(0.45, 5, 3, 0, H + 9.2, 0), 'bronze');
  for (const s of [-1, 1]) c.add(sbox(0.2, 3.2, 1.4).rotateX(s * 0.5).translate(0, H + 6.2, s * 0.9), 'bronze');
  c.place(x, y0, z, yaw);
  k.take(c);
}

// ---------- the pyramid and its gate ----------

function pyramid(k: Kit, land: Land) {
  const { x, z } = FAR_AT.pyramid;
  const yaw = 0.15;
  const y0 = land.height(x, z), foot = y0 - lowGround(land, x, z, 80, 22, yaw) + 1.5;
  const p = new Kit();
  p.add(boxFaces(33, 1.6 + foot, 33, '+x-x+y+z-z', 0, -foot, 0), 'travPit', '#d8ccb2');
  p.add(cone((30 / 2) * Math.SQRT2, 36, 4, 0, 1.6, 0), 'marble', '#ece6da', 0.3);
  squareLast(p);
  // the city wall running east from the pyramid to the gate
  p.add(boxFaces(40, 11 + foot, 3, '+x-x+y+z-z', 35, -foot, 0), 'brick', '#b98058');
  // the gate: two half-round crenellated towers flanking an arched passage
  const gx = 64;
  for (const s of [-1, 1]) {
    const tx = gx + s * 8.5;
    p.add(cyl(6.5, 6.5, 19 + foot, 8, tx, -foot, -1.5, true, Math.PI / 2, Math.PI), 'travPit', '#cfc1a2');
    p.add(boxFaces(13, 19 + foot, 3, '+x-x+y+z', tx, -foot, 0), 'travPit', '#cfc1a2');
    for (const [mx, mz] of [[-3.6, -3.6], [3.6, -3.6], [0, -6.2]]) p.add(boxFaces(1.6, 1.6, 1.4, '+x-x+y+z-z', tx + mx, 19, mz), 'travPit', '#cfc1a2');
  }
  // the gate's face (out of the city, -z) with its arch, the wall carrying on east of it
  const w = 4.2, arch: [number, number][] = [[-w, 0], [-w, 6], [-w * 0.7, 8.9], [0, 10.2], [w * 0.7, 8.9], [w, 6], [w, 0]];
  p.add(face([[-4.5, 0], ...arch, [4.5, 0], [4.5, 16], [-4.5, 16]]).rotateY(Math.PI).translate(gx, 0, -1.5), 'travPit', '#d4c6a8');
  p.add(inReveal(arch, 3).rotateY(Math.PI).translate(gx, 0, -1.5), 'dark');
  p.add(boxFaces(40, 11 + foot, 3, '+x-x+y+z-z', gx + 35, -foot, 0), 'brick', '#b98058');
  p.place(x, y0, z, yaw);
  k.take(p);
}

// ---------- the Janiculum's fountain front ----------

/** a white wall with five arches between six columns (the middle three tall) and a plain attic */
function fountainFront(k: Kit, land: Land, x: number, z: number, yaw: number) {
  const y0 = land.height(x, z), foot = y0 - lowGround(land, x, z, 25, 12, yaw) + 1;
  const f = new Kit();
  f.add(boxFaces(46, 20 + foot, 6, '+x-x+y-z', 0, -foot, -3), 'marble', '#f2ede2', 0.4);
  // the front face with its arches (facing +z, the city), dark behind
  const holes: [number, number][][] = [];
  for (const [cx, w, hh] of [[-18, 5, 9], [-9, 6, 14], [0, 7, 15], [9, 6, 14], [18, 5, 9]]) {
    const pts: [number, number][] = [[cx - w / 2, 2], [cx - w / 2, hh - w / 2]];
    for (let i = 1; i < 4; i++) { const t = Math.PI - (i / 4) * Math.PI; pts.push([cx + (w / 2) * Math.cos(t), hh - w / 2 + (w / 2) * Math.sin(t)]); }
    pts.push([cx + w / 2, hh - w / 2], [cx + w / 2, 2]);
    holes.push(pts);
  }
  f.add(face([[-23, -foot], [23, -foot], [23, 20], [-23, 20]], holes), 'marble', '#f2ede2', 0.4);
  for (const h of holes) f.add(darkBack(h, -1.2), 'dark');
  for (const h of holes) f.add(inReveal([...h, h[0]], 1.2), 'marble', '#d8d2c6');
  // six columns, the middle three tall, and the attic
  for (const [cx, hh] of [[-22.5, 13], [-13.5, 17], [-4.5, 19], [4.5, 19], [13.5, 17], [22.5, 13]] as [number, number][]) {
    f.add(cyl(0.9, 0.9, hh, 6, cx, 0, 0.9, true), 'marble', '#f6f1e8', 0.4);
  }
  f.add(boxFaces(30, 7, 6.6, '+x-x+y+z', 0, 20, -2.9), 'marble', '#efe9dc', 0.4);
  // the basin in front
  f.add(boxFaces(40, 1, 10, '+x-x+y+z', 0, 0, 6), 'trav', '#d8ccb2');
  f.place(x, y0, z, yaw);
  k.take(f);
}
/** a dark plane behind an opening (facing +z at z) covering its outline */
export function darkBack(h: [number, number][], z: number) {
  const xs = h.map((p) => p[0]), ys = h.map((p) => p[1]);
  const x0 = Math.min(...xs) - 0.2, x1 = Math.max(...xs) + 0.2, y0 = Math.min(...ys) - 0.1, y1 = Math.max(...ys) + 0.2;
  const g = new THREE.PlaneGeometry(x1 - x0, y1 - y0);
  return g.translate((x0 + x1) / 2, (y0 + y1) / 2, z);
}

// ---------- LAYOUT 4.4's far domes and towers ----------

/** one far spot: a dome D across (lead or tiled) with a nave, and bell towers at local [x, z, height] */
export interface FarSpot { x: number; z: number; D: number; lead: boolean; nave: number; yaw: number; towers: [number, number, number][] }
/** LAYOUT 4.4's spots, then the stand-ins for the cathedral (at FAR_AT.lateran) and the great baths
 *  (moved south-east of FAR_AT.caracalla, which is only 248 m from the sprint's run-off). */
export const FAR_SPOTS: FarSpot[] = [
  { x: -300, z: -900, D: 18, lead: true, nave: 26, yaw: 0.4, towers: [[22, -14, 32]] },
  { x: 150, z: -1100, D: 24, lead: true, nave: 30, yaw: -0.3, towers: [[-26, 16, 36], [40, -40, 28]] },
  { x: 900, z: -600, D: 14, lead: false, nave: 20, yaw: 1.2, towers: [[18, 12, 30]] },
  { x: 1600, z: 300, D: 18, lead: false, nave: 24, yaw: 2.6, towers: [] },
  { x: -50, z: 1350, D: 14, lead: false, nave: 18, yaw: -1.4, towers: [[-16, 10, 28]] },
  { x: -700, z: 900, D: 18, lead: true, nave: 24, yaw: 0.9, towers: [[16, 16, 34]] },
  { x: -900, z: 400, D: 14, lead: false, nave: 0, yaw: 0, towers: [[14, -8, 30]] },
];
/** the Janiculum's spot: the fountain front, facing the city (east) */
export const JANICULUM_FRONT = { x: -1180, z: 500, yaw: Math.PI / 2 };

function spot(k: Kit, land: Land, s: FarSpot) {
  const reach = s.D * 0.7 + s.nave;
  const y0 = land.height(s.x, s.z), foot = y0 - lowGround(land, s.x, s.z, reach, reach, 0, 3) + 1;
  farDome(k, s.x, y0, s.z, s.D, s.lead, s.nave, s.yaw, foot);
  const c = Math.cos(s.yaw), sn = Math.sin(s.yaw);
  for (const [lx, lz, h] of s.towers) {
    const tx = s.x + lx * c + lz * sn, tz = s.z - lx * sn + lz * c;
    const ty = land.height(tx, tz);
    campanile(k, tx, ty, tz, h, 6, false, ty - lowGround(land, tx, tz, 3, 3) + 1);
  }
}

// ---------- the part ----------

/** the whole skyline as one kit */
export function farKit(land: Land): Kit {
  const k = new Kit('far');
  // the great dome: its base on the hill at its centre (the lantern tops out at that + 136 m, the
  // sunset solve's 173 m), its walls carried down to the lowest ground under the basilica
  const D = FAR_AT.dome;
  const y0 = land.height(D.x, D.z), foot = y0 - lowGround(land, D.x + 26, D.z, 100, 70, GREAT_DOME_YAW) + 1;
  k.take(greatDome(foot).place(D.x, y0, D.z, GREAT_DOME_YAW));
  castle(k, land);
  pyramid(k, land);
  fountainFront(k, land, JANICULUM_FRONT.x, JANICULUM_FRONT.z, JANICULUM_FRONT.yaw);
  for (const s of FAR_SPOTS) spot(k, land, s);
  return k;
}

export function parts(): GroupPart[] {
  return [{
    group: 'far',
    name: 'far-skyline',
    shadow: false,
    build(lod, ctx) {
      return lod === 0 ? kitGeometry(farKit(ctx.land)) : null;
    },
  }];
}
