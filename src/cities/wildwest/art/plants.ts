// Sundown Mesas' plants (CITY.md §10.1, §10.4, ATMOSPHERE 3.2): the six scenery kinds' shapes and
// colours, saguaro() (LANDMARKS 2.5's J-elbowed candelabra), and the five hero saguaros, one THREE.LOD
// each (D29).
//
// The kinds are built from the engine's tree parts (world/treeShapes.ts), with vertex colours and a
// sway weight per part: scrub 0.5, cactus 0.12, pear 0, yucca 0.6, boulder 0; the cottonwood's crown
// 0.9, limbs 0.2, trunk 0.05. The per-instance colour (sceneryColour) multiplies the vertex colour:
// boulders take a stratum's red, cacti vary +-8 % in value, cottonwoods run from #7d9a5c to #6b8a4c.

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { C, posHash, blob, assemble, type Part } from '../../../world/treeShapes';
import { Model } from './model';
import { lathe, cyl } from './geo';
import { zone, NEAR, type ZoneExtra } from './zone';
import { heroes, type Hero } from '../fixed/plants';

// ---------------------------------------------------------------- colours (ATMOSPHERE 3.2)

const COL = {
  sage: C('#8e9a7b'), creosote: C('#6c7442'),
  cactus: C('#5d7344'), cactusRib: C('#465a33'), crown: C('#7d9a5c'),
  pad: C('#5f8a4a'), padOld: C('#8a9a5a'), fruit: C('#b8324a'),
  yucca: C('#6f8a5a'), yuccaDead: C('#b39a6c'), yuccaTrunk: C('#7d6a50'),
  rockA: C('#a8482c'), rockB: C('#c4552d'), rockC: C('#e2c19a'), rockD: C('#8a3e2c'),
  bark: C('#cdc4ad'), leaf: C('#74924f'),
};
/** The boulders' strata (§10.2), and the mottle's mean, which the instance colour is measured from. */
const STRATA = [C('#98553a'), C('#ad6440'), C('#cf9670')]; // the earthy strata of land.ts
const ROCK_MEAN = new THREE.Color(0, 0, 0);
for (const [c, w] of [[COL.rockA, 0.42], [COL.rockB, 0.3], [COL.rockC, 0.18], [COL.rockD, 0.1]] as [THREE.Color, number][]) ROCK_MEAN.add(c.clone().multiplyScalar(w));
const LEAF_A = C('#7d9a5c'), LEAF_B = C('#6b8a4c');

// ---------------------------------------------------------------- shape helpers

/** An open tube standing on y 0 (h tall, radius r0 at the foot, r1 at the top). */
function tube(h: number, r0: number, r1: number, sides: number, segs: number) {
  return new THREE.CylinderGeometry(r1, r0, h, sides, segs, true).translate(0, h / 2, 0);
}

/** Multiply every triangle on an odd facet (counted round the axis at ax, az) by `k`: rib stripes. */
function stripe(g: THREE.BufferGeometry, sides: number, k: THREE.Color, ax = 0, az = 0) {
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  const c = g.getAttribute('color') as THREE.BufferAttribute;
  for (let i = 0; i + 2 < p.count; i += 3) {
    const cx = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3 - ax, cz = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3 - az;
    const a = (Math.atan2(cz, cx) + Math.PI * 2) % (Math.PI * 2);
    if (Math.floor((a / (Math.PI * 2)) * sides) % 2 === 0) continue;
    for (let j = i; j < i + 3; j++) c.setXYZ(j, c.getX(j) * k.r, c.getY(j) * k.g, c.getZ(j) * k.b);
  }
  return g;
}

// ---------------------------------------------------------------- saguaro (LANDMARKS 2.5)

/** An arm: [height on the trunk, bearing (rad, x = cos, z = sin), reach out, rise]. */
export type Arm = [y: number, ang: number, out: number, rise: number];

interface SaguaroDetail {
  /** sides round the trunk and the arms; geometric ribs (0: none) */
  around: number; armAround: number; ribs: number;
  /** lathe rows up the trunk and its crown, up an arm and its crown */
  steps: number; cap: number; armSteps: number; armCap: number;
  /** the elbow's torus [round the tube, along the bend], or null for a square bend */
  elbow: [number, number] | null;
}

/** The detail of the heroes' LOD0-2 (about 1,300 / 450 / 120 triangles at 14 m with four arms) and of
 *  the scenery kind's two levels (about 210 / 60). */
const HERO_DETAIL: SaguaroDetail[] = [
  { around: 16, armAround: 12, ribs: 8, steps: 6, cap: 4, armSteps: 3, armCap: 3, elbow: [10, 4] },
  { around: 10, armAround: 6, ribs: 5, steps: 3, cap: 2, armSteps: 1, armCap: 1, elbow: [6, 2] },
  { around: 6, armAround: 4, ribs: 0, steps: 1, cap: 1, armSteps: 1, armCap: 1, elbow: null },
];
const KIND_DETAIL: SaguaroDetail[] = [
  { around: 8, armAround: 5, ribs: 0, steps: 2, cap: 1, armSteps: 1, armCap: 1, elbow: [4, 2] },
  { around: 5, armAround: 4, ribs: 0, steps: 1, cap: 1, armSteps: 1, armCap: 1, elbow: null },
];

interface SaguaroParts {
  /** ribbed shafts, each with its axis (for stripes) */
  body: { geo: THREE.BufferGeometry; ax: number; az: number; sides: number }[];
  crown: THREE.BufferGeometry[];
  elbow: THREE.BufferGeometry[];
}

/** A ribbed shaft h tall of radius rr, standing on y 0: the body (to h - rr) and the rounded crown. */
function shaft(h: number, rr: number, around: number, steps: number, cap: number, ribs: number) {
  const body: [number, number][] = [];
  for (let k = 0; k <= steps; k++) { const t = k / steps; body.push([rr * (1 - 0.05 * t), t * (h - rr)]); }
  const crown: [number, number][] = [];
  for (let k = 0; k <= cap; k++) {
    const a = (k / cap) * (Math.PI / 2);
    crown.push([Math.max(1e-3, rr * 0.95 * Math.cos(a)), h - rr + rr * 0.9 * Math.sin(a)]);
  }
  const rib = (g: THREE.BufferGeometry) => {
    if (!ribs) return g;
    const p = g.getAttribute('position') as THREE.BufferAttribute;
    for (let q = 0; q < p.count; q++) {
      const x = p.getX(q), z = p.getZ(q), k = 1 + 0.09 * Math.cos(Math.atan2(z, x) * ribs);
      p.setX(q, x * k); p.setZ(q, z * k);
    }
    g.computeVertexNormals();
    return g;
  };
  return { body: rib(lathe(body, around)), crown: rib(lathe(crown, around)) };
}

function saguaroParts(H: number, arms: Arm[], d: SaguaroDetail, r: number): SaguaroParts {
  const out: SaguaroParts = { body: [], crown: [], elbow: [] };
  const trunk = shaft(H, r, d.around, d.steps, d.cap, d.ribs);
  out.body.push({ geo: trunk.body, ax: 0, az: 0, sides: d.around });
  out.crown.push(trunk.crown);
  const ar = r * 0.74, Re = Math.max(0.55, ar * 1.7);
  for (const [y, ang, reach, rise] of arms) {
    const dx = Math.cos(ang), dz = Math.sin(ang);
    const turn = new THREE.Matrix4().makeRotationY(-ang); // local +x along (cos ang, 0, sin ang)
    if (d.elbow) {
      const stub = Math.max(0.05, reach - Re);
      out.body.push({ geo: cyl(ar, ar, stub, d.armAround, 0, 0, 0, true).rotateZ(-Math.PI / 2).translate(stub / 2, 0, 0).applyMatrix4(turn).translate(0, y, 0), ax: 1e9, az: 1e9, sides: 0 });
      // a quarter torus from (stub, 0) heading out to (stub + Re, Re) heading up
      const tor = new THREE.TorusGeometry(Re, ar, d.elbow[0], d.elbow[1], Math.PI / 2).rotateZ(-Math.PI / 2).translate(stub, Re, 0);
      out.elbow.push(tor.applyMatrix4(turn).translate(0, y, 0));
      const up = shaft(rise, ar, d.armAround, d.armSteps, d.armCap, d.ribs ? Math.max(4, d.ribs - 2) : 0);
      out.body.push({ geo: up.body.translate(dx * reach, y + Re, dz * reach), ax: dx * reach, az: dz * reach, sides: d.armAround });
      out.crown.push(up.crown.translate(dx * reach, y + Re, dz * reach));
    } else {
      // a square bend: the arm straight out, then straight up from its end
      out.body.push({ geo: cyl(ar, ar, reach, d.armAround, 0, 0, 0, true).rotateZ(-Math.PI / 2).translate(reach / 2, 0, 0).applyMatrix4(turn).translate(0, y, 0), ax: 1e9, az: 1e9, sides: 0 });
      const up = shaft(rise + ar, ar, d.armAround, d.armSteps, d.armCap, 0);
      out.body.push({ geo: up.body.translate(dx * reach, y - ar, dz * reach), ax: dx * reach, az: dz * reach, sides: d.armAround });
      out.crown.push(up.crown.translate(dx * reach, y - ar, dz * reach));
    }
  }
  return out;
}

/** A saguaro as an atlas Model: ribbed trunk and arms (R17), crowns (R18), J-elbows (R17). `lod` 0-2
 *  is the heroes' detail; arms are [height on trunk, bearing, reach out, rise]. */
export function saguaro(H: number, arms: Arm[], lod = 0, r = 0.36): Model {
  const m = new Model('saguaro');
  const p = saguaroParts(H, arms, HERO_DETAIL[Math.max(0, Math.min(2, lod))], r);
  for (const b of p.body) m.add(b.geo, 'R17', { repeat: [3, Math.max(1, Math.round(H / 4))] });
  m.add(p.elbow, 'R17', { repeat: [2, 1] });
  m.add(p.crown, 'R18', { repeat: [2, 1] });
  return m;
}

// ---------------------------------------------------------------- the six kinds (ATMOSPHERE 3.2)

const place = (g: THREE.BufferGeometry, rotZ: number, rotY: number, at: [number, number, number]) => g.rotateZ(rotZ).rotateY(rotY).translate(...at);

function scrub(lod: number) {
  const parts: Part[] = lod === 0
    ? [{ geo: blob(0, [0.78, 0.52, 0.72], [0, 0.42, 0], 0.5), colour: COL.sage, sway: 0.5, shade: [0.6, 1.1] },
      { geo: blob(0, [0.5, 0.42, 0.52], [0.42, 0.55, 0.22], 0.5), colour: COL.creosote, sway: 0.5, shade: [0.6, 1.1] }]
    : [{ geo: blob(0, [0.85, 0.55, 0.8], [0.1, 0.45, 0.05], 0.45), colour: COL.sage, sway: 0.4, shade: [0.65, 1.05] }];
  return assemble(parts, new THREE.Vector3(0.1, 0.45, 0.05));
}

/** The stands' saguaro: 7.4 m, three arms (LOD1: the first two, square bends). */
const KIND_ARMS: Arm[] = [[2.6, 0.3, 1.1, 2.6], [3.4, 2.4, 0.9, 2.2], [2.2, 4.3, 0.8, 1.6]];
function cactus(lod: number) {
  const d = KIND_DETAIL[lod ? 1 : 0];
  const p = saguaroParts(7.4, lod ? KIND_ARMS.slice(0, 2) : KIND_ARMS, d, 0.42);
  const rib = new THREE.Color(COL.cactusRib.r / COL.cactus.r, COL.cactusRib.g / COL.cactus.g, COL.cactusRib.b / COL.cactus.b);
  const geos: THREE.BufferGeometry[] = [];
  for (const b of p.body) {
    const g = assemble([{ geo: b.geo, colour: COL.cactus, sway: 0.12, shade: [0.7, 1.05] }], null);
    geos.push(b.sides && lod === 0 ? stripe(g, b.sides, rib, b.ax, b.az) : g);
  }
  if (p.elbow.length) geos.push(assemble(p.elbow.map((geo) => ({ geo, colour: COL.cactusRib, sway: 0.12 })), null));
  geos.push(assemble(p.crown.map((geo) => ({ geo, colour: lod ? COL.cactus : COL.crown, sway: 0.12 })), null));
  const m = mergeGeometries(geos)!;
  geos.forEach((g) => g.dispose());
  m.computeBoundingSphere();
  return m;
}

function pear(lod: number) {
  const parts: Part[] = [];
  const pads: [number, number, number, number, number][] = [ // x, y, z, tilt, yaw
    [0, 0.35, 0, 0.1, 0], [0.35, 0.75, 0.05, -0.35, 0.6], [-0.3, 0.7, 0.1, 0.4, 1.4], [0.05, 1.1, -0.05, 0.15, 2.2], [0.55, 0.35, 0.35, -0.6, 2.9], [-0.45, 0.32, -0.3, 0.7, 0.9],
  ];
  for (const [x, y, z, tilt, yaw] of lod === 0 ? pads.slice(0, 5) : pads.slice(0, 3)) { // five pads near: the budget (§13)
    const g = blob(0, [0.32, 0.4, 0.09], [0, 0, 0], 0.2).rotateZ(tilt).rotateY(yaw).translate(x, y, z);
    parts.push({ geo: g, colour: y > 0.9 ? COL.pad : x > 0.4 ? COL.padOld : COL.pad, sway: 0, shade: [0.75, 1.05] });
  }
  if (lod === 0) for (const [x, y, z] of [[0.3, 1.13, 0.05], [0.12, 1.46, -0.05], [-0.25, 1.04, 0.12]] as [number, number, number][])
    parts.push({ geo: new THREE.TetrahedronGeometry(0.09).translate(x, y, z), colour: COL.fruit, sway: 0 });
  return assemble(parts, null);
}

function yucca(lod: number) {
  const parts: Part[] = [{ geo: tube(1.0, 0.16, 0.13, lod === 0 ? 5 : 4, 1), colour: COL.yuccaTrunk, sway: 0 }];
  if (lod === 0) {
    parts.push({ geo: place(new THREE.ConeGeometry(0.42, 0.7, 6, 1, true), Math.PI, 0, [0, 0.95, 0]), colour: COL.yuccaDead, sway: 0 });
    for (let i = 0; i < 16; i++) {
      const yaw = i * 2.39996, tilt = 0.25 + (i % 4) * 0.28;
      const g = new THREE.ConeGeometry(0.06, 0.95, 3, 1, true).translate(0, 0.475, 0).rotateZ(tilt).rotateY(yaw).translate(0, 1.05, 0);
      parts.push({ geo: g, colour: COL.yucca, sway: 0.6, shade: [0.8, 1.15] });
    }
  } else parts.push({ geo: blob(0, [0.7, 0.55, 0.7], [0, 1.4, 0], 0.9), colour: COL.yucca, sway: 0.6, shade: [0.8, 1.1] });
  return assemble(parts, null);
}

/** A talus block, mottled red, vermilion, cream and dark red by vertex. */
function boulder(lod: number) {
  const g = assemble([{ geo: blob(lod === 0 ? 1 : 0, [1.0, 0.72, 0.9], [0, 0.45, 0], 0.38), colour: new THREE.Color(1, 1, 1), sway: 0, shade: [0.72, 1.06] }], null);
  const p = g.getAttribute('position') as THREE.BufferAttribute, c = g.getAttribute('color') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const h = posHash(Math.round(p.getX(i) * 2), Math.round(p.getY(i) * 2), Math.round(p.getZ(i) * 2));
    const m = h < 0.42 ? COL.rockA : h < 0.72 ? COL.rockB : h < 0.9 ? COL.rockC : COL.rockD;
    c.setXYZ(i, c.getX(i) * m.r, c.getY(i) * m.g, c.getZ(i) * m.b);
  }
  return g;
}

function cottonwood(lod: number) {
  const parts: Part[] = [{ geo: tube(lod === 0 ? 5 : 4.5, 0.38, 0.24, lod === 0 ? 6 : 4, lod === 0 ? 2 : 1), colour: COL.bark, sway: 0.05, shade: [0.7, 1.0] }];
  if (lod === 0) for (const [yaw, tilt] of [[0.4, 0.55], [2.6, 0.6]] as [number, number][])
    parts.push({ geo: place(tube(2.8, 0.18, 0.1, 5, 1), tilt, yaw, [0, 4.2, 0]), colour: COL.bark, sway: 0.2 });
  const crown: [number, number, number, number, number][] = lod === 0
    ? [[1, 0, 8.2, 0, 3.2], [1, 1.9, 7.4, 0.9, 2.5], [1, -1.7, 7.6, -0.8, 2.6], [0, 0.4, 10.2, -0.3, 2.1]]
    : [[0, 0, 8.0, 0, 3.6], [0, 0.6, 9.8, 0.2, 2.5]];
  for (const [d, x, y, z, r] of crown) parts.push({ geo: blob(d, [r, r * 0.86, r], [x, y, z], 0.34), colour: COL.leaf, sway: 0.9, shade: [0.55, 1.05] });
  return assemble(parts, new THREE.Vector3(0, 8.2, 0));
}

const KINDS: Record<string, (lod: number) => THREE.BufferGeometry> = { scrub, cactus, pear, yucca, boulder, cottonwood };

export function sceneryGeometry(kind: string, lod: number): THREE.BufferGeometry {
  return (KINDS[kind] ?? scrub)(lod ? 1 : 0);
}

/** Per-instance colour from a 0..1 tint, multiplying the vertex colours (§10.2). */
export function sceneryColour(kind: string, t: number, out: THREE.Color): void {
  switch (kind) {
    case 'boulder': {
      // the strata #98553a -> #ad6440 -> #cf9670, measured against the mottle's mean
      const u = t * 2, a = STRATA[Math.min(1, Math.floor(u))], b = STRATA[Math.min(2, Math.floor(u) + 1)];
      out.copy(a).lerp(b, Math.min(1, u - Math.floor(u)));
      out.setRGB(out.r / ROCK_MEAN.r, out.g / ROCK_MEAN.g, out.b / ROCK_MEAN.b);
      return;
    }
    case 'cactus':
      out.setScalar(0.92 + 0.16 * t);
      return;
    case 'cottonwood':
      out.copy(LEAF_A).lerp(LEAF_B, t);
      out.setRGB(out.r / COL.leaf.r, out.g / COL.leaf.g, out.b / COL.leaf.b);
      return;
    default: // a little lighter, darker, greener or drier
      out.setRGB(0.9 + 0.2 * t, 0.9 + 0.2 * ((t * 7.3) % 1), 0.9 + 0.16 * ((t * 3.1) % 1));
  }
}

// ---------------------------------------------------------------- the hero cacti (§10.4)

/** LANDMARKS' hero spec at 14 m: four arms. */
export const HERO_ARMS: Arm[] = [[4.4, 0.2, 2.1, 4.6], [6.6, 2.5, 1.8, 3.4], [5.4, 4.0, 2.2, 5.0], [8.8, 5.6, 1.5, 2.4]];
const HERO_H = 14;
/** LOD0 radius by preset (the arch's, with Low's LOD0 kept close) and LOD2 from the arch's far. */
const HERO_NEAR: [number, number, number, number] = [150, NEAR.gorge[1], NEAR.gorge[2], NEAR.gorge[3]];
/** How far back along the road the approaching car is taken to stand (m). */
const APPROACH = 120;

/** The yaw that spreads the arms widest across the line from the approaching car to the cactus,
 *  which looks toward the sun at the spots LAYOUT chose (ATMOSPHERE 3.5). */
export function heroYaw(track: Track, c: Hero): number {
  const i = track.nearestGlobal(c.x, c.z);
  let j = i - Math.round(APPROACH / track.ds);
  j = track.closed ? ((j % track.n) + track.n) % track.n : Math.max(0, j);
  let vx = c.x - track.x[j], vz = c.z - track.z[j];
  const l = Math.hypot(vx, vz) || 1;
  vx /= l; vz /= l;
  const px = -vz, pz = vx; // across the line of sight
  let best = 0, bestSpread = -1;
  for (let k = 0; k < 144; k++) {
    const yaw = (k / 144) * Math.PI * 2, cy = Math.cos(yaw), sy = Math.sin(yaw);
    let lo = 0, hi = 0;
    for (const [, ang, out] of HERO_ARMS) {
      const ax = Math.cos(ang) * out, az = Math.sin(ang) * out;
      // RotationY(yaw): x' = x cos + z sin, z' = -x sin + z cos
      const s = (ax * cy + az * sy) * px + (-ax * sy + az * cy) * pz;
      lo = Math.min(lo, s); hi = Math.max(hi, s);
    }
    if (hi - lo > bestSpread + 1e-6) { bestSpread = hi - lo; best = yaw; }
  }
  return best;
}

/** One hero's three levels, in world coordinates, standing 0.3 m into the ground. */
export function heroModels(track: Track, c: Hero): Model[] {
  const s = c.h / HERO_H;
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(c.x, track.terrainHeight(c.x, c.z) - 0.3 * s, c.z),
    new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), heroYaw(track, c)),
    new THREE.Vector3(s, s, s),
  );
  return [0, 1, 2].map((lod) => new Model(`hero-${c.id}-lod${lod}`).addModel(saguaro(HERO_H, HERO_ARMS, lod, 0.5), m));
}

export const heroTriangles = () => [0, 1, 2].map((lod) => saguaro(HERO_H, HERO_ARMS, lod, 0.5).triangles());

export function extras(track: Track, ctx: ExtrasContext): CityExtra[] {
  return heroes(track).map((c): ZoneExtra => zone({
    id: `wildwest-${c.id.replace(/[A-Z]/g, (ch) => '-' + ch.toLowerCase())}`,
    lods: heroModels(track, c),
    near: HERO_NEAR,
    far: NEAR.archFar,
    shadows: 'lod0',
  }, ctx));
}


