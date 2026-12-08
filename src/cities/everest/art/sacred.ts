// The sacred sites' zones: Windhorse Gompa, its compound wall and prayer-wheel colonnade, the White
// Chorten, chortens in three sizes, the mani walls and the darchors (CITY.md 8, LANDMARKS 5-6, 10.4,
// 11), ported from lm/kits.ts. Spots come from kits/sacred.ts, so what check-world holds is what is
// drawn. Everything goes into the zones (one merged mesh per zone and LOD), the prayer wheels into
// one InstancedMesh, the flags and banners into the city's flags mesh: this file returns no extras.
//
// No statue, deity image, mural or inscription: windows are dark atlas cells, mani stones carry
// carved shapes only, the chorten's eyes are our own drawing (no numeral nose, no third eye).

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import {
  Kit, box, sbox, cyl, cone, lathe, torus, sphere, batter, hip, gable,
  zone, addFlagString, addCloth, defineInstanced, addInstances, type Vec3, type InstanceItem, type PartOpts,
} from './core';
import { PAL } from './materials';
import { sacredSites, COMPOUND_WALL, COMPOUND_X, type SacredSite } from '../kits/sacred';
import { LM } from '../places';

const PI = Math.PI;
const W = '#ffffff'; // a painted atlas cell shows its own colours

// ---------------------------------------------------------------- ground

/** The lowest ground under a footprint (as the placer stands fixed props). */
export function groundUnder(track: Track, x: number, z: number, r: number) {
  const k = Math.min(r, 6) * 0.75;
  return Math.min(
    track.terrainHeight(x, z), track.terrainHeight(x + k, z), track.terrainHeight(x - k, z),
    track.terrainHeight(x, z + k), track.terrainHeight(x, z - k),
  ) - 0.12;
}

/** A stone footing under a kit, from its base down `depth` metres (hides the base on slopes). */
function footing(k: Kit, w: number, d: number, depth: number, col: string = PAL.dstone) {
  k.add(box(w, depth, d, 0, -depth / 2, 0), col, undefined, { cell: 'dryStone', repeat: [Math.max(1, Math.round(w / 3)), 1] });
}

/** a thin painted panel on a wall facing ±x (a window row, a door, a board): w along z, h tall */
function panelX(k: Kit, w: number, h: number, x: number, y: number, z: number, cell: PartOpts['cell'], n = 1) {
  k.add(box(0.08, h, w, x, y + h / 2, z), W, undefined, { cell, repeat: [n, 1], snow: 0 });
}
/** the same on a wall facing ±z: w along x */
function panelZ(k: Kit, w: number, h: number, x: number, y: number, z: number, cell: PartOpts['cell'], n = 1) {
  k.add(box(w, h, 0.08, x, y + h / 2, z), W, undefined, { cell, repeat: [n, 1], snow: 0 });
}

// ---------------------------------------------------------------- Windhorse Gompa (LANDMARKS 5.1)

/** The gompa on its terrace: local y 0 is the terrace top (the proto's 1.2 m base is folded into the
 *  terrace). Its front (stair, gate porch) faces −x. `front` is how far the ground at the stair's foot
 *  lies below the terrace top; `back` the deepest ground under it. */
export function gompa(lod: number, front = 3.5, back = 3.5) {
  const k = new Kit('gompa');
  const y0 = -1.2; // the proto's base was 1.2 m: every height below is the proto's, shifted down
  const depth = Math.max(front, back) + 1.5;
  // the terrace: coursed stone, battered a little, a flagstone top
  k.add(batter(52, 44, depth, 0.4, 0, -depth, 0), W, undefined, { cell: 'masonry', repeat: [12, 2] });
  k.add(sbox(51.2, 0.12, 43.2, 0, -0.1, 0), W, undefined, { cell: 'flagstones', repeat: [12, 10] });
  // the front stair: 12 m wide, 0.25 m steps down to the ground at the foot, stone cheek walls
  const steps = Math.min(16, Math.max(2, Math.round(front / 0.25)));
  for (let i = 0; i < steps; i++) k.add(sbox(0.36, depth - 0.25 * (i + 1) + 0.25, 12, -26 - 0.36 * i, -depth, 0), PAL.stone, undefined, { cell: 'flagstones' });
  for (const s of [-1, 1]) {
    const L = steps * 0.36 + 0.6;
    k.add(sbox(L, depth + 0.6, 0.8, -26 - L / 2 + 0.6, -depth, s * 6.4), W, undefined, { cell: 'masonry', repeat: [3, 2] });
    k.add(sbox(L, 0.2, 0.9, -26 - L / 2 + 0.6, 0.6, s * 6.4), PAL.white);
  }
  const Y = (y: number) => y + y0;
  // the gate porch: two piers, a lintel, the frieze, the beam band and a small gilded roof
  for (const s of [-1, 1]) k.add(sbox(6, 7, 4, -21, Y(1.2), s * 4), W, undefined, { cell: 'whitewash', repeat: [2, 2] });
  k.add(sbox(6, 2.5, 4, -21, Y(5.7), 0), W, undefined, { cell: 'whitewash' });
  k.add(sbox(6.2, 0.9, 12.2, -21, Y(7.0), 0), W, undefined, { cell: 'frieze', repeat: [4, 1], snow: 0.3 });
  if (lod === 0) panelX(k, 4, 0.7, -24.05, Y(4.9), 0, 'beamBand', 2);
  k.add(hip(13, 7.6, 2.4, -21, Y(7.9), 0), W, undefined, { cell: 'gold', snow: 0.4 });
  // the cloister wings round the courtyard: whitewash, two rows of small windows, frieze, green tin
  for (const s of [-1, 1]) {
    k.add(sbox(24, 6.5, 6, -6, Y(1.2), s * 17), W, undefined, { cell: 'whitewash', repeat: [6, 2] });
    if (lod === 0) for (const yy of [2.0, 4.4]) {
      panelZ(k, 22, 1.6, -6, Y(1.2) + yy, s * 20.05, 'cloister', 7);
      panelZ(k, 22, 1.6, -6, Y(1.2) + yy, s * 13.95, 'cloister', 7);
    }
    k.add(sbox(24.2, 0.8, 6.2, -6, Y(7.0), s * 17), W, undefined, { cell: 'frieze', repeat: [8, 1], snow: 0.3 });
    k.add(hip(25.6, 7.4, 2.2, -6, Y(7.8), s * 17), W, undefined, { cell: 'tinGreen', repeat: [6, 2] });
  }
  // the courtyard: flagstones, two lamp shelves of butter lamps, the incense stove
  k.add(sbox(24, 0.06, 27.6, -6, 0.02, 0), W, undefined, { cell: 'flagstones', repeat: [8, 9] });
  if (lod === 0) {
    for (const s of [-1, 1]) {
      k.add(sbox(11, 0.9, 0.6, -8, 0, s * 12.6), PAL.stone);
      panelZ(k, 11, 0.7, -8, 0.9, s * 12.6, 'lampShelf', 7); // 40-odd lamps a shelf (emissive cell)
    }
    k.add(sbox(1, 2.4, 1, -14, 0, -6), PAL.white);
    k.add(cyl(0.12, 0.15, 1.4, 6, -14, 2.4, -6), PAL.dstone);
  }
  // the assembly hall: battered whitewash, a maroon brushwood frieze with gold rosettes
  k.add(batter(18, 22, 11.4, 0.55, 15, Y(1.2), 0), W, undefined, { cell: 'whitewash', repeat: [5, 3] });
  k.add(batter(17.0, 21.0, 1.8, 0.05, 15, Y(12.6), 0), W, undefined, { cell: 'frieze', repeat: [10, 1], snow: 0.3 });
  if (lod === 0) {
    // three rows of trapezoid windows on the front and both sides (the walls lean back 0.55 m over 11.4)
    for (const [yy, lean] of [[3.0, 0.1], [6.2, 0.27], [9.2, 0.42]] as const) {
      panelX(k, 9, 2.2, 6 + lean - 0.05, Y(1.2) + yy, -6.2, 'window', 3);
      panelX(k, 9, 2.2, 6 + lean - 0.05, Y(1.2) + yy, 6.2, 'window', 3);
      for (const s of [-1, 1]) panelZ(k, 14, 2.2, 15, Y(1.2) + yy, s * (11 - lean + 0.05), 'window', 4);
    }
    // the portico: four red pillars, the painted beam band, a maroon beam, red doors with gold studs
    for (const zz of [-6, -2, 2, 6]) k.add(cyl(0.36, 0.4, 5.6, 10, 3.4, Y(1.2), zz), W, undefined, { cell: 'pillar' });
    k.add(sbox(3.6, 1.1, 15, 4.2, Y(6.8), 0), W, undefined, { cell: 'beamBand', repeat: [4, 1], snow: 0 });
    k.add(sbox(4.4, 0.5, 16, 4.2, Y(7.9), 0), PAL.maroon);
    panelX(k, 3.4, 4.4, 5.9, Y(1.2), 0, 'door');
  } else k.add(sbox(3.6, 7.2, 15, 4.2, Y(1.2), 0), PAL.maroon);
  // the upper shrine room and the golden roof with its finial
  k.add(sbox(10, 3.2, 12, 16, Y(14.4), 0), W, undefined, { cell: 'whitewash', repeat: [3, 1] });
  k.add(sbox(10.2, 0.8, 12.2, 16, Y(17.0), 0), W, undefined, { cell: 'frieze', repeat: [4, 1], snow: 0.3 });
  k.add(batter(13.4, 15.4, 0.5, 0, 16, Y(17.8), 0), W, undefined, { cell: 'gold', snow: 0.4 });
  k.add(hip(14.2, 12.4, 3.6, 16, Y(18.3), 0), W, undefined, { cell: 'gold', snow: 0.4 });
  if (lod === 0) {
    k.add(lathe([[0, 0], [0.9, 0.1], [0.75, 0.7], [0.35, 1.2], [0.5, 1.6], [0.12, 2.4], [0, 3.1]], 10, 16, Y(21.6), 0), W, undefined, { cell: 'gold', snow: 0 });
    for (const [xx, zz] of [[6.6, -10.6], [6.6, 10.6], [23.4, -10.6], [23.4, 10.6]]) k.add(cyl(0.42, 0.48, 1.9, 8, xx, Y(14.4), zz), W, undefined, { cell: 'gold', snow: 0 });
    const w = torus(0.85, 0.13, 4, 14); w.rotateY(PI / 2); w.translate(6.2, Y(15.4), 0);
    k.add(w, W, undefined, { cell: 'gold', snow: 0 }); // the wheel (spokes: its own cell behind it)
    panelX(k, 1.6, 1.6, 6.3, Y(14.6), 0, 'wheel');
    for (const s of [-1, 1]) k.add(sbox(0.4, 0.8, 0.9, 6.3, Y(14.4), s * 1.4), W, undefined, { cell: 'gold', snow: 0 }); // the deer (stylised)
  } else k.add(cone(0.8, 3.1, 6, 16, Y(21.6), 0), W, undefined, { cell: 'gold', snow: 0 });
  return k;
}
/** the gompa finial's tip and the courtyard's corners, in the kit's frame (y from the terrace top) */
const GOMPA_TIP: [number, number, number] = [16, 23.4, 0];
const COURT_CORNERS: [number, number][] = [[-17, -13], [-17, 13], [5, -13], [5, 13]];

// ---------------------------------------------------------------- the White Chorten (LANDMARKS 6.1)

export function whiteChorten(lod: number) {
  const k = new Kit('whiteChorten');
  const ww = { cell: 'whitewash' as const };
  k.add(sbox(14, 1.2, 14), W, undefined, ww); k.add(sbox(12, 1.2, 12, 0, 1.2), W, undefined, ww);
  k.add(sbox(10.4, 1.0, 10.4, 0, 2.4), W, undefined, ww); k.add(sbox(8.8, 1.6, 8.8, 0, 3.4), W, undefined, ww);
  k.add(sbox(9.0, 0.2, 9.0, 0, 4.9), PAL.ochre);
  const seg = lod === 0 ? 24 : 10;
  k.add(lathe([[4.25, 0], [4.35, 0.35], [4.3, 1.2], [3.95, 2.3], [3.2, 3.3], [2.1, 3.95], [0.9, 4.2]], seg, 0, 5.1, 0), W, undefined, { ...ww, repeat: [6, 1] });
  k.add(cyl(4.4, 4.45, 0.25, seg, 0, 5.0, 0), W, undefined, { cell: 'gold', snow: 0 });
  // the harmika with the painted eyes on its four sides
  k.add(sbox(2.7, 1.9, 2.7, 0, 9.2), W, undefined, ww);
  if (lod === 0) for (let a = 0; a < 4; a++) {
    const g = box(2.2, 1.2, 0.06, 0, 9.55 + 0.6, 1.38);
    g.rotateY(a * PI / 2);
    k.add(g, W, undefined, { cell: 'eyes', snow: 0 });
  }
  k.add(sbox(3.1, 0.25, 3.1, 0, 11.1), W, undefined, { cell: 'gold', snow: 0 });
  if (lod === 0) {
    const pts: [number, number][] = [[1.25, 0]];
    for (let i = 0; i < 13; i++) { const r = 1.25 - i * 0.055, y = i * 0.42; pts.push([r, y + 0.05], [r - 0.12, y + 0.36]); }
    pts.push([0.5, 5.5]);
    k.add(lathe(pts, 10, 0, 11.35, 0), W, undefined, { cell: 'gold', snow: 0 });
  } else k.add(cone(1.25, 5.5, 8, 0, 11.35, 0), W, undefined, { cell: 'goldRings', snow: 0 });
  k.add(cyl(1.35, 1.2, 0.35, 12, 0, 16.85, 0), W, undefined, { cell: 'gold', snow: 0 });
  k.add(cone(0.35, 0.6, 8, 0, 17.2, 0), W, undefined, { cell: 'gold', snow: 0 });
  if (lod === 0) {
    const m = torus(0.42, 0.09, 4, 8, PI); m.translate(0, 18.05, 0); k.add(m, W, undefined, { cell: 'gold', snow: 0 });
    k.add(sphere(0.24, 8, 6, 0, 18.4, 0), W, undefined, { cell: 'gold', snow: 0 });
    k.add(cone(0.12, 0.5, 6, 0, 18.5, 0), W, undefined, { cell: 'gold', snow: 0 });
    // a lamp shelf of butter lamps on its east side
    k.add(sbox(3, 0.8, 0.6, 7.4, 0, 0, PI / 2), PAL.stone);
    k.add(box(0.06, 0.6, 3, 7.72, 1.1, 0), W, undefined, { cell: 'lampShelf', repeat: [2, 1], snow: 0 });
  }
  return k;
}

// ---------------------------------------------------------------- a chorten (LANDMARKS 6.2)

/** scale 1 = 8.9 m (Chorten Corner); 0.35 = 3.1 m (mani ends, the gompa path) */
export function chorten(scale: number, lod: number) {
  const k = new Kit('chorten');
  const seg = lod === 0 ? 12 : 6;
  const ww = { cell: 'whitewash' as const };
  k.add(sbox(4.2, 0.8, 4.2), W, undefined, ww); k.add(sbox(3.6, 0.7, 3.6, 0, 0.8), W, undefined, ww);
  k.add(sbox(3.0, 0.7, 3.0, 0, 1.5), W, undefined, ww); k.add(sbox(2.5, 1.0, 2.5, 0, 2.2), W, undefined, ww);
  k.add(lathe([[1.0, 0], [1.45, 0.4], [1.6, 1.1], [1.4, 1.7], [0.9, 2.0]], seg, 0, 3.2, 0), W, undefined, ww);
  k.add(sbox(1.1, 0.7, 1.1, 0, 5.2), W, undefined, ww);
  if (lod === 0 && scale > 0.5) for (let a = 0; a < 4; a++) {
    const g = box(0.9, 0.5, 0.04, 0, 5.3 + 0.25, 0.57);
    g.rotateY(a * PI / 2);
    k.add(g, W, undefined, { cell: 'eyes', snow: 0 });
  }
  k.add(cone(0.55, 2.4, seg, 0, 5.9, 0), W, undefined, { cell: lod === 0 ? 'gold' : 'goldRings', snow: 0 });
  k.add(cyl(0.6, 0.5, 0.18, seg, 0, 8.25, 0), W, undefined, { cell: 'gold', snow: 0 });
  if (lod === 0) k.add(cone(0.14, 0.5, 6, 0, 8.43, 0), W, undefined, { cell: 'gold', snow: 0 });
  footing(k, 4.4, 4.4, 1.5);
  return k.apply(new THREE.Matrix4().makeScale(scale, scale, scale));
}
const CHORTEN_TIP = 8.9;

// ---------------------------------------------------------------- mani wall, an 8 m module (LANDMARKS 6.3)

export function maniModule(lod: number) {
  const k = new Kit('mani');
  k.add(batter(8, 1.8, 1.55, 0.18, 0, 0, 0), W, undefined, { cell: 'dryStone', repeat: [4, 1] });
  k.add(sbox(8.1, 0.12, 1.5, 0, 1.55, 0), W, undefined, { cell: 'wallTop', repeat: [4, 1] });
  if (lod === 0) for (let i = 0; i < 6; i++) {
    const s = i % 2 ? 1 : -1;
    const g = box(0.75, 0.5, 0.08, -3.3 + i * 1.3, 1.85, s * 0.42);
    g.rotateX(0);
    k.add(g, i % 3 ? W : PAL.lime, undefined, { cell: 'maniStones', snow: 0.3 });
  }
  footing(k, 8, 1.8, 1.2);
  return k;
}

// ---------------------------------------------------------------- the prayer-wheel colonnade, one 6 m bay (LANDMARKS 5.2)

export function wheelBay(lod: number) {
  const k = new Kit('wheelBay');
  k.add(sbox(6, 3.0, 0.5, 0, 0, 1.0), W, undefined, { cell: 'whitewash', repeat: [2, 1] }); // back wall (the gompa side)
  k.add(sbox(6, 0.45, 2.4, 0, 0, 0), W, undefined, { cell: 'flagstones', repeat: [2, 1] });
  for (const xx of [-2.9, 2.9]) k.add(sbox(0.22, 2.9, 0.22, xx, 0.45, -1.0), W, undefined, { cell: 'darkTimber' });
  k.add(sbox(6.1, 0.3, 0.3, 0, 2.95, -1.0), PAL.red);
  k.add(gable(6.4, 3.0, 0.7, 0, 3.15, 0), W, undefined, { cell: 'tinGreen', repeat: [2, 1] });
  // butter lamps on the back wall over the wheels (emissive cell)
  if (lod === 0) k.add(box(5.6, 0.45, 0.06, 0, 2.15, 0.72), W, undefined, { cell: 'lampShelf', repeat: [4, 1], snow: 0 });
  // the wheels' drums in LOD1 (LOD0's are instanced)
  if (lod === 1) k.add(sbox(5.6, 0.72, 0.5, 0, 0.59, 0.35), PAL.red);
  footing(k, 6, 2.6, 1.2);
  return k;
}
/** one prayer wheel at the origin: a red drum with gold rims on a short axle (about 40 triangles) */
function wheel() {
  const k = new Kit('wheel');
  k.add(cyl(0.27, 0.27, 0.72, 10, 0, 0, 0, true), PAL.red);
  k.add(cyl(0.29, 0.29, 0.08, 10, 0, 0.0, 0, true), W, undefined, { cell: 'gold', snow: 0 });
  k.add(cyl(0.29, 0.29, 0.08, 10, 0, 0.64, 0, true), W, undefined, { cell: 'gold', snow: 0 });
  return k;
}

// ---------------------------------------------------------------- darchor and flag pole (LANDMARKS 5.5, 10.4)

export function darchor(h: number, lod: number) {
  const k = new Kit('darchor');
  k.add(cone(1.4, 1.0, lod === 0 ? 7 : 5, 0, 0, 0), W, undefined, { cell: 'cairnStones' });
  k.add(cyl(0.1, 0.16, h, lod === 0 ? 7 : 4, 0, 0.6, 0), W, undefined, { cell: 'darkTimber' });
  k.add(cone(0.22, 0.8, 6, 0, h + 0.6, 0), W, undefined, { cell: 'gold', snow: 0 });
  footing(k, 2.4, 2.4, 1);
  return k;
}
export function flagPole(h: number) {
  const k = new Kit('pole');
  k.add(cone(0.9, 0.7, 6), W, undefined, { cell: 'cairnStones' });
  k.add(cyl(0.08, 0.12, h, 6, 0, 0.4, 0), W, undefined, { cell: 'darkTimber' });
  k.add(cone(0.16, 0.5, 6, 0, h + 0.4, 0), W, undefined, { cell: 'gold', snow: 0 });
  footing(k, 1.8, 1.8, 1);
  return k;
}

// ---------------------------------------------------------------- the compound wall (LANDMARKS 5.2)

function compoundWall(z0: number, z1: number) {
  const k = new Kit('wall');
  const L = z1 - z0;
  k.add(sbox(0.8, 2.2, L, 0, 0, 0), W, undefined, { cell: 'whitewash', repeat: [Math.round(L / 3), 1] });
  k.add(sbox(1.0, 0.18, L + 0.2, 0, 2.2, 0), W, undefined, { cell: 'slate', repeat: [Math.round(L / 3), 1] });
  k.add(box(0.8, 1.5, L, 0, -0.75, 0), W, undefined, { cell: 'dryStone', repeat: [Math.round(L / 3), 1] });
  return k;
}

// ---------------------------------------------------------------- placing

const tmpM = new THREE.Matrix4();
const tmpV = new THREE.Vector3();

/** a point of a kit placed at (x, y, z) turned by yaw, in world space */
function local(x: number, y: number, z: number, yaw: number, lx: number, ly: number, lz: number): Vec3 {
  tmpM.makeRotationY(yaw).setPosition(x, y, z);
  tmpV.set(lx, ly, lz).applyMatrix4(tmpM);
  return { x: tmpV.x, y: tmpV.y, z: tmpV.z };
}

/** strings from a top point down to `n` anchors on a circle, skipping a sector (the road's side) */
function fanStrings(track: Track, top: Vec3, n: number, r: number, from: number, to: number) {
  for (let i = 0; i < n; i++) {
    const a = from + ((to - from) * (i + 0.5)) / n;
    const x = top.x + Math.cos(a) * r, z = top.z + Math.sin(a) * r;
    addFlagString(top, { x, y: track.terrainHeight(x, z) + 1.2, z });
  }
}

/** The angle (atan2 z, x) that points from (x, z) away from the nearest road. */
function awayFromRoad(track: Track, x: number, z: number) {
  const i = track.nearestGlobal(x, z);
  return Math.atan2(z - track.z[i], x - track.x[i]);
}

/** The gompa's terrace: its top a little over the highest ground under it (and at least 2 m over
 *  the lowest), the lowest ground, and the ground at the stair's foot. */
export function gompaTerrace(track: Track) {
  const x0 = LM.gompa.x, z0 = LM.gompa.z;
  let hi = -Infinity, lo = Infinity;
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
    const h = track.terrainHeight(x0 + i * 12, z0 + j * 10);
    hi = Math.max(hi, h); lo = Math.min(lo, h);
  }
  return { top: Math.max(hi + 0.4, lo + 2.0), lo, foot: track.terrainHeight(x0 - 30, z0) };
}

/** Is (x, z) on the gompa's terrace? */
function onTerrace(x: number, z: number) {
  return Math.abs(x - LM.gompa.x) < 26 && Math.abs(z - LM.gompa.z) < 22;
}

function placeSite(track: Track, s: SacredSite, wheels: InstanceItem[]) {
  const sc = s.scale ?? 1;
  const put = (k0: Kit, k1: Kit, y: number) => {
    k0.place(s.x, y, s.z, s.rot);
    k1.place(s.x, y, s.z, s.rot);
    zone(s.zone).add(k0, k1, 'A');
  };
  switch (s.kind) {
    case 'gompa': {
      const { top, lo, foot } = gompaTerrace(track);
      put(gompa(0, top - foot, top - lo), gompa(1, top - foot, top - lo), top);
      // four strings from the finial to the courtyard's corners
      const tip = local(s.x, top, s.z, s.rot, ...GOMPA_TIP);
      for (const [cx, cz] of COURT_CORNERS) addFlagString(tip, local(s.x, top + 3.2, s.z, s.rot, cx, 0, cz));
      break;
    }
    case 'white-chorten': {
      const y = groundUnder(track, s.x, s.z, 7);
      const k0 = whiteChorten(0), k1 = whiteChorten(1);
      footing(k0, 14.4, 14.4, 2); footing(k1, 14.4, 14.4, 2);
      put(k0, k1, y);
      // eight strings from the spire to anchors 15 m out; the three toward the road only 11 m
      const tip = { x: s.x, y: y + 17.3, z: s.z };
      const away = awayFromRoad(track, s.x, s.z);
      for (let i = 0; i < 8; i++) {
        const a = away + (i / 8) * PI * 2;
        const toward = Math.cos(a - away) < -0.5;
        const r = toward ? 11 : 15;
        const x = s.x + Math.cos(a) * r, z = s.z + Math.sin(a) * r;
        addFlagString(tip, { x, y: track.terrainHeight(x, z) + 1.0, z });
      }
      break;
    }
    case 'chorten': {
      const y = groundUnder(track, s.x, s.z, 3 * sc);
      put(chorten(sc, 0), chorten(sc, 1), y);
      if (sc >= 0.9) {
        // three strings to the ground away from the road, and three to Chorten Corner's pole
        const top = { x: s.x, y: y + CHORTEN_TIP * sc - 0.6, z: s.z };
        const away = awayFromRoad(track, s.x, s.z);
        fanStrings(track, top, 3, 9, away - 0.7, away + 0.7);
        if (Math.hypot(s.x - LM.chortenCornerPole.x, s.z - LM.chortenCornerPole.z) < 60) {
          const px = LM.chortenCornerPole.x, pz = LM.chortenCornerPole.z;
          const py = groundUnder(track, px, pz, 1) + 12;
          for (const dy of [0, -2.5, -5]) addFlagString({ x: top.x, y: top.y + dy * 0.5, z: top.z }, { x: px, y: py + dy, z: pz });
        }
      }
      break;
    }
    case 'mani-module': {
      put(maniModule(0), maniModule(1), groundUnder(track, s.x, s.z, 4));
      break;
    }
    case 'wheel-bay': {
      const y = groundUnder(track, s.x, s.z, 3);
      put(wheelBay(0), wheelBay(1), y);
      for (let i = 0; i < 8; i++) {
        const p = local(s.x, y, s.z, s.rot, -2.45 + i * 0.7, 0.59, 0.35);
        wheels.push({ x: p.x, y: p.y, z: p.z, yaw: s.rot + i * 0.7 });
      }
      break;
    }
    case 'compound-wall':
      break; // drawn as two runs below (the props are check-only segments)
    case 'darchor': {
      const h = s.mast ?? 12;
      const y = onTerrace(s.x, s.z) ? gompaTerrace(track).top : groundUnder(track, s.x, s.z, 1.5);
      put(darchor(h, 0), darchor(h, 1), y);
      addCloth({ x: s.x, y: y + h - 0.2, z: s.z + 0.32, yaw: PI / 2, w: 0.6, h: 9, cell: 5 });
      const top = { x: s.x, y: y + h + 0.2, z: s.z };
      if (s.zone === 'start') {
        // across the courtyard, all round, to the terrace's flagstones
        for (let i = 0; i < 4; i++) {
          const a = PI / 4 + (i * PI) / 2;
          addFlagString(top, { x: s.x + Math.cos(a) * 9, y: y + 1.6, z: s.z + Math.sin(a) * 9 });
        }
      } else fanStrings(track, top, 4, 13, -PI / 6, PI * 0.55); // the col: east round to south
      break;
    }
    case 'flag-pole': {
      const y = groundUnder(track, s.x, s.z, 1);
      put(flagPole(12), flagPole(12), y);
      break;
    }
  }
}

let wheelsDefined = false;

/** The sacred sites: zones start, pilgrim, west and north (the col's darchor), the 56 prayer wheels,
 *  and their flag strings and banners. Everything is registered for buildAll; nothing is returned. */
export function sacredExtras(track: Track, ctx: ExtrasContext): CityExtra[] {
  void ctx;
  if (!wheelsDefined) {
    defineInstanced('wheel', { lod0: wheel, material: 'A', shadows: true });
    wheelsDefined = true;
  }
  const wheels: InstanceItem[] = [];
  for (const s of sacredSites()) placeSite(track, s, wheels);
  addInstances('wheel', wheels);
  // the compound wall: two whitewashed runs with a slate cap and a flag string along the top
  for (const [z0, z1] of COMPOUND_WALL) {
    const zc = (z0 + z1) / 2;
    const y = Math.min(groundUnder(track, COMPOUND_X, z0 + 1, 1), groundUnder(track, COMPOUND_X, zc, 1), groundUnder(track, COMPOUND_X, z1 - 1, 1));
    zone('start').add(compoundWall(z0, z1).place(COMPOUND_X, y, zc), compoundWall(z0, z1).place(COMPOUND_X, y, zc), 'A');
    addFlagString({ x: COMPOUND_X + 0.3, y: y + 3.3, z: z0 + 0.5 }, { x: COMPOUND_X + 0.3, y: y + 3.3, z: z1 - 0.5 }, { sag: 0.03 });
  }
  return [];
}
