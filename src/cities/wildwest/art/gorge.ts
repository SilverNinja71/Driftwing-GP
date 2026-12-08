// The gorge to the finish (CITY.md §9.3; package P5): five zones on the sprint only, each one THREE.LOD
// built after the first frame (deferZones):
// - Gorge: Narrows Bridge's Howe through truss (D5), carrying the engine's deck rim to rim on 15 floor
//   beams with plank outriggers and dry-stone abutments, and the east rim's rope line;
// - West bench: Sundown Arch (3,456 / 1,008 / 288 triangles) with its talus, and the west rim's rope line;
// - Grade: red sandstone boulders;
// - Flats: the Lake Road's two-wire ranch fence (the wagon camp is Tier 1b);
// - Finish: the water stop's tank, five lamps on plain poles, the finish box's rope lines, and the
//   closure's hay bales and old freight wagon (the section house, wagons and horses are Tier 1b).
// Positions come from fixed/gorge.ts and fixed/flats.ts, which declare the same things to check-world.
// The rock is red: the arch reads as the red strata (deep red legs, a thin cream contact band,
// vermilion span, salmon caprock, varnish streaks), and so do the Grade's boulders.
import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { Model } from './model';
import type { CellId } from './atlas';
import { box, beam, cyl, rod, lathe, sag, discWheel, fbm3, V, mat4 } from './geo';
import { NEAR } from './zone';
import { deferZones } from './defer';
import { ARCH, ROPES, TRUSS, SPRINT, archBase, narrowsTruss } from '../fixed/gorge';
import { FINISH_ROPE, LAMP, besideRoad, closureDress, fencePosts, gradeRocks, lamps, waterStop } from '../fixed/flats';
import { LAMP_GLASS } from '../lights';

const ground = (track: Track, x: number, z: number) => track.terrainHeight(x, z);

// ---------------------------------------------------------------- Sundown Arch

/** Rock cells by height over the road: the arch's strata, red first (the lead's note: Madrid already
 *  has a meseta sunset, so Sundown's must read as red rock). */
function archCell(h: number, dirN: number, dirX: number, streak: number): CellId {
  if (h > 38 && dirN > 0.35) return 'R13'; // the caprock lip catches the light
  if (Math.abs(dirX) > 0.55 && streak > 0.42 && h > 8 && h < 32) return 'R15'; // desert varnish
  if (h < 3) return 'R9';
  if (h < 17.5) return 'R10';
  if (h < 21) return 'R11'; // the pale contact band, with its notch at 20.3 m (170 m)
  return 'R12';
}

/** The arch's sweep (LANDMARKS 2.1), ported from lm/kit.ts sundownArch(): local frame (x along the
 *  road, z across with -z north, y up from the road), placed by `place`. 72 × 22 / 36 × 12 / 18 × 8. */
export function sundownArch(lod = 0, place?: THREE.Matrix4) {
  const m = new Model(`sundown-arch-${lod}`);
  const nu = lod === 0 ? 72 : lod === 1 ? 36 : 18;
  const nv = lod === 0 ? 22 : lod === 1 ? 12 : 8;
  const base = 149.7; // the bedding follows world heights (LAYOUT 3.2)
  const curve = (pts: [number, number][]) => new THREE.CatmullRomCurve3(pts.map(([z, y]) => V(0, y, z)), false, 'centripetal');
  const cO = curve(ARCH.outer), cI = curve(ARCH.inner);
  const W = (u: number) => 8.0 - 1.7 * Math.sin(Math.PI * u) + (u < 0.5 ? 0.5 : 0);
  const se = (c: number, e: number) => Math.sign(c) * Math.pow(Math.abs(c), e);
  const rows: THREE.Vector3[][] = [];
  const cells: CellId[][] = [];
  const ia = new THREE.Vector2(), ob = new THREE.Vector2(), mid = new THREE.Vector2(), n = new THREE.Vector2(), yz = new THREE.Vector2();
  for (let i = 0; i <= nu; i++) {
    const u = i / nu;
    const a3 = cI.getPointAt(u), b3 = cO.getPointAt(u);
    ia.set(a3.z, a3.y); ob.set(b3.z, b3.y);
    mid.copy(ia).add(ob).multiplyScalar(0.5);
    n.copy(ob).sub(ia);
    const t = n.length() / 2;
    n.normalize();
    const hFoot = Math.max(0, 1 - Math.max(0, mid.y) / 9);
    const flare = 1 + 0.4 * hFoot * hFoot; // the feet widen outward and along the road only
    const ring: THREE.Vector3[] = [];
    const rc: CellId[] = [];
    for (let j = 0; j < nv; j++) {
      const th = (j / nv) * Math.PI * 2;
      const cn = se(Math.cos(th), 0.6), cx = se(Math.sin(th), 0.7);
      yz.copy(mid).addScaledVector(n, t * (cn > 0 ? flare : 1) * cn);
      let x = W(u) * flare * cx;
      const dirN = Math.cos(th), dirX = Math.sin(th);
      const wy = yz.y + base;
      // bedding: soft layers recessed every 3.4 m, a deeper notch at the 170 m contact; fbm on top
      const bed = 0.45 * Math.pow(0.5 + 0.5 * Math.sin((wy / 3.4) * Math.PI * 2), 4) + (Math.abs(wy - 170) < 0.9 ? 0.6 : 0);
      const nz = fbm3(x * 0.09 + 3.1, wy * 0.07, yz.x * 0.09, lod === 0 ? 4 : 2);
      const d = 0.9 * nz - bed + (lod === 0 ? 0.18 * fbm3(x * 0.6, wy * 0.6, yz.x * 0.6, 2) : 0);
      // the legs' inner faces are never pushed toward the road below 20 m
      const dd = dirN < -0.3 && yz.y < 20 ? -Math.max(0, d) : d;
      yz.addScaledVector(n, dd * dirN);
      x += d * dirX;
      ring.push(V(x, yz.y, yz.x));
      rc.push(archCell(yz.y, dirN, dirX, fbm3(yz.x * 0.8, wy * 0.04, x * 0.8, 2)));
    }
    rows.push(ring);
    cells.push(rc);
  }
  const buckets = new Map<CellId, number[]>();
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const j2 = (j + 1) % nv;
    const a = rows[i][j], b = rows[i + 1][j], c = rows[i + 1][j2], d = rows[i][j2];
    const arr = buckets.get(cells[i][j]) ?? [];
    for (const q of [a, b, c, a, c, d]) arr.push(q.x, q.y, q.z);
    buckets.set(cells[i][j], arr);
  }
  for (const [cell, arr] of buckets) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
    if (place) g.applyMatrix4(place);
    g.computeVertexNormals();
    m.add(g, cell, { tile: [6.8, 6.8] });
  }
  // angular talus at the feet: flat-topped faceted blocks fallen from the bedding
  if (lod < 2) {
    for (const [x, z, r, h, rot] of ARCH.talus.slice(0, lod === 0 ? 8 : 4)) {
      const g = new THREE.DodecahedronGeometry(1, 0);
      g.scale(r, h, r * 0.8); g.rotateY(rot); g.translate(x, h * 0.55, z);
      if (place) g.applyMatrix4(place);
      m.add(g, h > 1.2 ? 'R10' : 'R12', { tile: [3.4, 3.4] });
    }
  }
  return m;
}

// ---------------------------------------------------------------- rope lines

/** Posts 1.1 m tall every 3 m along a polyline, a sagging rope (R21) between them (LANDMARKS 6.2). */
function ropeLine(m: Model, track: Track, pts: [number, number][], lod: number) {
  const posts: THREE.Vector3[] = [];
  for (let k = 0; k + 1 < pts.length; k++) {
    const [ax, az] = pts[k], [bx, bz] = pts[k + 1];
    const L = Math.hypot(bx - ax, bz - az), nSeg = Math.max(1, Math.round(L / 3));
    for (let q = k === 0 ? 0 : 1; q <= nSeg; q++) {
      const x = ax + ((bx - ax) * q) / nSeg, z = az + ((bz - az) * q) / nSeg;
      posts.push(V(x, ground(track, x, z), z));
    }
  }
  for (const p of posts) m.add(box(0.1, 1.2, 0.1, p.x, p.y + 0.5, p.z, 0, true), 'R1', { tile: [0.5, 1] });
  if (lod > 0) return;
  for (let k = 0; k + 1 < posts.length; k++) {
    const a = posts[k].clone(), b = posts[k + 1].clone();
    a.y += 1.0; b.y += 1.0;
    m.add(sag(a, b, 0.14, 0.025, 2), 'R21');
  }
}

// ---------------------------------------------------------------- the Narrows truss

function gorgeModel(track: Track, lod: number) {
  const m = new Model(`gorge-${lod}`);
  const t = narrowsTruss(track);
  const { half } = t;
  const H = TRUSS.height;
  const P = t.points;
  const at = (k: number, side: number, y: number) => V(P[k].x + t.px * side, P[k].y + y, P[k].z + t.pz * side);
  const last = P.length - 1;
  for (const s of [-1, 1]) {
    const z = s * half;
    for (let k = 0; k < last; k++) m.add(beam(at(k, z, 0.3), at(k + 1, z, 0.3), 0.45, 0.55), 'R1', { tile: [3, 1] }); // bottom chord
    for (let k = 1; k < last - 1; k++) m.add(beam(at(k, z, H), at(k + 1, z, H), 0.45, 0.55), 'R1', { tile: [3, 1] }); // top chord
    m.add(beam(at(0, z, 0.3), at(1, z, H), 0.5, 0.45), 'R1', { tile: [3, 1] }); // inclined end posts
    m.add(beam(at(last, z, 0.3), at(last - 1, z, H), 0.5, 0.45), 'R1', { tile: [3, 1] });
    for (let k = 1; k < last; k++) {
      // Howe: timber diagonals, X counters at LOD0
      if (k <= last - 2) {
        m.add(beam(at(k, z, 0.55), at(k + 1, z, H - 0.25), 0.3, 0.3), 'R1', { tile: [3, 1] });
        if (lod === 0) m.add(beam(at(k + 1, z, 0.55), at(k, z, H - 0.25), 0.22, 0.22), 'R1', { tile: [3, 1] });
      }
      // paired iron rods at every panel point
      const along = (o: number) => V(t.ux * o, 0, t.uz * o);
      m.add(rod(at(k, z, 0).sub(along(0.18)), at(k, z, H + 0.3).sub(along(0.18)), 0.045, 4), 'R5');
      if (lod === 0) m.add(rod(at(k, z, 0).add(along(0.18)), at(k, z, H + 0.3).add(along(0.18)), 0.045, 4), 'R5');
    }
  }
  // through bracing: portal struts with knee braces at both ends (underside 8.2 m), top laterals
  for (const k of [1, last - 1]) {
    m.add(beam(at(k, -half, H), at(k, half, H), 0.5, 0.4), 'R1', { tile: [3, 1] });
    m.add(beam(at(k, -half, H - 1.6), at(k, half, H - 1.6), 0.4, 0.3), 'R1', { tile: [3, 1] });
    for (const s of [-1, 1]) m.add(beam(at(k, s * half, H - 3.2), at(k, s * (half - 1.6), H - 1.6), 0.25), 'R1', { tile: [3, 1] });
  }
  for (let k = 2; k < last - 1; k++) {
    m.add(beam(at(k, -half, H), at(k, half, H), 0.3, 0.25), 'R1', { tile: [3, 1] });
    if (lod === 0 && k < last - 2) {
      m.add(rod(at(k, -half, H + 0.1), at(k + 1, half, H + 0.1), 0.05, 4), 'R5');
      m.add(rod(at(k, half, H + 0.1), at(k + 1, -half, H + 0.1), 0.05, 4), 'R5');
    }
  }
  // the truss carries the deck: a floor beam under it at every panel point, plank outriggers from the
  // deck's edge out to each plane
  for (let k = 0; k <= last; k++) m.add(beam(at(k, -half - 0.2, -0.75), at(k, half + 0.2, -0.75), 0.4, 0.5), 'R1', { tile: [3, 1] });
  for (let k = 0; k < last; k++) {
    const i = track.nearestGlobal((P[k].x + P[k + 1].x) / 2, (P[k].z + P[k + 1].z) / 2);
    const edge = track.halfW[i] + track.shoulder;
    for (const s of [-1, 1]) {
      const a = at(k, s * (edge + half) / 2, -0.1), b = at(k + 1, s * (edge + half) / 2, -0.1);
      const len = a.distanceTo(b);
      const g = box(half - edge, 0.12, len + 0.02, 0, 0, 0);
      g.applyMatrix4(new THREE.Matrix4().lookAt(V(0, 0, 0), b.clone().sub(a), V(0, 1, 0)));
      g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
      m.add(g, 'R3', { tile: [2, 2] });
    }
  }
  // dry-stone abutments under both ends of the deck, built into the rims
  for (const [k, out] of [[0, -1], [last, 1]] as const) {
    const c = at(k, 0, -3.8);
    const g = box(4, 6, half * 2 + 1.6, 0, 0, 0);
    g.rotateY(Math.atan2(t.px, t.pz));
    g.translate(c.x + t.ux * out * 2.2, c.y, c.z + t.uz * out * 2.2);
    m.add(g, 'R16', { tile: [2, 2] });
  }
  ropeLine(m, track, ROPES.east, lod);
  return m;
}

// ---------------------------------------------------------------- the West bench

function benchModel(track: Track, lod: number) {
  const m = new Model(`west-bench-${lod}`);
  m.addModel(sundownArch(lod, mat4(ARCH.x, archBase(track), ARCH.z)));
  if (lod < 2) ropeLine(m, track, ROPES.west, lod);
  return m;
}

// ---------------------------------------------------------------- the Grade

const ROCK_CELLS: CellId[] = ['R12', 'R10', 'R15'];

/** A faceted sandstone boulder: an icosahedron pushed about by noise, its foot flattened. */
function boulder(x: number, y: number, z: number, r: number, h: number, turn: number, detail: number) {
  const g = new THREE.IcosahedronGeometry(1, detail);
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i);
    const k = 1 + 0.22 * fbm3(vx * 1.7 + x, vy * 1.7, vz * 1.7 + z, 2);
    p.setXYZ(i, vx * k, Math.max(-0.35, vy * k + 0.12 * Math.round(vy * 3) / 3), vz * k);
  }
  g.scale(r, h / 1.3, r * 0.85);
  g.rotateY(turn);
  g.translate(x, y + h * 0.18, z);
  g.computeVertexNormals();
  return g;
}

function gradeModel(track: Track, lod: number) {
  const m = new Model(`grade-${lod}`);
  gradeRocks(track).forEach((r) => {
    m.add(boulder(r.x, ground(track, r.x, r.z), r.z, r.r, r.h, r.turn, lod === 0 ? 1 : 0), ROCK_CELLS[r.tone], { tile: [3.4, 3.4] });
  });
  return m;
}

// ---------------------------------------------------------------- the Flats

function flatsModel(track: Track, lod: number) {
  const m = new Model(`flats-${lod}`);
  const posts = fencePosts(track).map((p) => V(p.x, ground(track, p.x, p.z), p.z));
  posts.forEach((p, k) => m.add(box(0.13, 1.35, 0.13, p.x, p.y + 0.55, p.z, k * 0.7, true), 'R2', { tile: [0.5, 1] }));
  if (lod === 0) {
    for (let k = 0; k + 1 < posts.length; k++) for (const y of [0.65, 1.1]) {
      const a = posts[k].clone(), b = posts[k + 1].clone();
      a.y += y; b.y += y;
      m.add(rod(a, b, 0.012, 3), 'R5');
    }
  }
  return m;
}

// ---------------------------------------------------------------- the finish

/** The water stop (LANDMARKS 4.4), ported from lm/kit.ts waterStop(): an 8 m tank on a 6 m timber
 *  tower, a shingled cone, the spout stowed raised over the track (local -z). */
function waterStopModel(lod: number, place: THREE.Matrix4) {
  const m = new Model('water-stop');
  const R = 4, base = 6;
  const add = (g: THREE.BufferGeometry, cell: CellId, o = {}) => m.add(g.applyMatrix4(place), cell, o);
  add(cyl(R, R, 5, lod === 0 ? 20 : 12, 0, base + 2.5, 0, true), 'F37', { repeat: [6, 1] });
  if (lod === 0) for (let k = 0; k < 4; k++) add(cyl(R + 0.05, R + 0.05, 0.12, 20, 0, base + 0.6 + k * 1.3, 0, true), 'R5');
  add(lathe([[R + 0.3, 0], [0.2, 1.3], [0.01, 1.4]], lod === 0 ? 20 : 12).translate(0, base + 5, 0), 'F18', { repeat: [6, 1] });
  for (const x of [-3.5, -1.2, 1.2, 3.5]) for (const z of [-3.5, -1.2, 1.2, 3.5]) {
    if (Math.abs(x) > 2 || Math.abs(z) > 2) add(box(0.35, base, 0.35, x, base / 2, z, 0, true), 'R1', { tile: [1, 2] });
  }
  add(box(8.6, 0.4, 8.6, 0, base - 0.2, 0), 'R1', { tile: [2, 2] });
  add(rod(V(0, base + 0.3, -R + 0.4), V(0, 7.4, -8), 0.3, 8), 'R5');
  return m;
}

/** The lamp on a plain pole: a 4.2 m post, an arm toward the road, the glass glowing at 3.9 m. */
function lampModel(m: Model, x: number, y: number, z: number, toRoad: number) {
  const dx = Math.sin(toRoad), dz = -Math.cos(toRoad);
  m.add(box(0.18, LAMP.post, 0.18, x, y + LAMP.post / 2, z, toRoad, true), 'R1', { tile: [0.5, 2] });
  m.add(beam(V(x, y + 4.05, z), V(x + dx * 0.55, y + 4.05, z + dz * 0.55), 0.08), 'R5');
  const gx = x + dx * 0.5, gz = z + dz * 0.5;
  m.add(box(0.26, 0.34, 0.26, gx, y + LAMP.glass - 0.05, gz, toRoad), 'F40', { glow: LAMP_GLASS });
  m.add(box(0.36, 0.08, 0.36, gx, y + LAMP.glass + 0.16, gz, toRoad), 'R5');
}

/** An old horse-drawn freight wagon, left by the road end: bleached boards, one wheel off. */
function freightWagon(m: Model, x: number, y: number, z: number, turn: number, lod: number) {
  const place = mat4(x, y, z, turn);
  const add = (g: THREE.BufferGeometry, cell: CellId, o = {}) => m.add(g.applyMatrix4(place), cell, o);
  add(box(4.4, 0.25, 1.7, 0, 1.0, 0), 'R2', { tile: [2, 1] });
  for (const s of [-1, 1]) add(box(4.4, 0.7, 0.08, 0, 1.45, s * 0.85), 'R2', { tile: [2, 1] });
  add(box(0.08, 0.7, 1.7, -2.2, 1.45, 0), 'R2', { tile: [2, 1] });
  add(beam(V(2.2, 0.85, 0), V(4.6, 0.12, 0.4), 0.12), 'R1'); // the tongue, down on the ground
  const seg = lod === 0 ? 12 : 8;
  for (const [wx, r, s] of [[-1.5, 0.75, -1], [-1.5, 0.75, 1], [1.4, 0.55, -1]] as const) add(discWheel(r, 0.1, seg).translate(wx, r, s * 0.95), 'R1');
  add(discWheel(0.55, 0.1, seg).rotateX(Math.PI / 2).translate(1.9, 0.06, 1.6), 'R1'); // the fallen wheel
  add(box(0.4, 0.6, 0.4, 1.4, 0.55, 0.95), 'R1'); // the axle propped on a block
}

function finishModel(track: Track, lod: number) {
  const m = new Model(`finish-${lod}`);
  const w = waterStop();
  m.addModel(waterStopModel(lod, mat4(w.x, ground(track, w.x, w.z), w.z, w.turn)));
  for (const l of lamps(track)) {
    const i = track.nearestGlobal(l.x, l.z);
    lampModel(m, l.x, l.y ?? ground(track, l.x, l.z), l.z, Math.atan2(track.x[i] - l.x, -(track.z[i] - l.z)));
  }
  for (const side of [-1, 1] as const) {
    const a = besideRoad(track, FINISH_ROPE.from, side, FINISH_ROPE.off), b = besideRoad(track, FINISH_ROPE.to, side, FINISH_ROPE.off);
    ropeLine(m, track, [[a.x, a.z], [b.x, b.z]], lod);
  }
  const c = closureDress(track);
  freightWagon(m, c.wagon.x, ground(track, c.wagon.x, c.wagon.z), c.wagon.z, c.wagon.heading * -1 + 0.4, lod);
  c.hay.forEach((h, k) => m.add(box(1.1, 0.8, 0.7, h.x, ground(track, h.x, h.z) + 0.38, h.z, k * 0.9), 'R20', { tile: [1, 1] }));
  return m;
}

// ---------------------------------------------------------------- the extras

export function extras(track: Track, ctx: ExtrasContext): CityExtra[] {
  if (track.def.id !== SPRINT) return [];
  return [deferZones('wildwest-gorge-zones', ctx, [
    () => ({ id: 'wildwest-zone-gorge', lods: [gorgeModel(track, 0), gorgeModel(track, 1)], near: NEAR.gorge, lowUsesLod1: true, shadows: 'lod0' }),
    () => ({ id: 'wildwest-zone-west-bench', lods: [benchModel(track, 0), benchModel(track, 1), benchModel(track, 2)], near: NEAR.gorge, far: NEAR.archFar, lowUsesLod1: true, shadows: 'lod0' }),
    () => ({ id: 'wildwest-zone-grade', lods: [gradeModel(track, 0), gradeModel(track, 1)], near: NEAR.works, shadows: 'lod0' }),
    () => ({ id: 'wildwest-zone-flats', lods: [flatsModel(track, 0), flatsModel(track, 1)], near: NEAR.works, shadows: 'none' }),
    () => ({ id: 'wildwest-zone-finish', lods: [finishModel(track, 0), finishModel(track, 1)], near: NEAR.works, shadows: 'lod0' }),
  ])];
}

/** The zones' models, for the selftest's triangle ceilings (§9.3). */
export const MODELS = { gorge: gorgeModel, bench: benchModel, grade: gradeModel, flats: flatsModel, finish: finishModel };
