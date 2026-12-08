// The secondary buildings' recipes (CITY.md §8.1, LANDMARKS §6; package P4a). Each builds one tag in
// a local frame: origin at its LM box's centre on the ground (y 0), +x east, +z south. lod 0 = near,
// 1 = to the scenery distance (arcades and loggias as atlas bands), 2 = silhouette (shadow proxy and,
// for the tall ones, the skyline). Cheap on purpose: most are 100-600 triangles at LOD0.

import * as THREE from 'three';
import { Kit, box, sbox, sboxNB, walls, cyl, cone, lathe, pyramid, gable, hip, archPts, arcade, outline, merlons, balustrade, deg, type ArchKind } from '../core/kit';

export const M = (x: number, y: number, z: number, ry = 0) => new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z);
const R = (ry: number) => new THREE.Matrix4().makeRotationY(ry);

// ---------------------------------------------------------------- small shared parts

/** A flat polygon (xy plane, facing +z): one face, no thickness. */
function face(pts: [number, number][]) {
  const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) s.lineTo(p[0], p[1]); s.closePath();
  return new THREE.ShapeGeometry(s, 1);
}
/** A whole arcade front as ONE flat face (facing +z) with n arched notches, bays `bay` wide from x 0:
 *  far cheaper than an extruded comb; a dark portico behind gives it depth. */
export function combFace(n: number, bay: number, h: number, kind: ArchKind, sp: number, sy: number, r: number, segs = 2) {
  const o: [number, number][] = [[0, 0]];
  for (let i = 0; i < n; i++) {
    const c = bay * (i + 0.5);
    o.push([c - sp / 2, 0], ...archPts(kind, c - sp / 2, sy, sp, r, segs), [c + sp / 2, 0]);
  }
  o.push([bay * n, 0], [bay * n, h], [0, h]);
  return face(o);
}
/** A flat face plus its mirror behind it (facing -z), `t` apart: both sides of a thin arcade. */
function combBoth(k: Kit, cell: string, g: THREE.BufferGeometry, m: THREE.Matrix4, len: number, t = 0.5) {
  k.add(g.clone().applyMatrix4(m), cell);
  k.add(g.clone().applyMatrix4(m.clone().multiply(M(len, 0, -t, Math.PI))), cell);
}
/** The fabric-scale funnel chimney (4 sides, 24 tris), 2.6 m tall from y. */
function chimney(k: Kit, x: number, y: number, z: number) {
  k.add(cyl(0.24, 0.28, 1.6, 4, x, y, z, true), 'PL_TERRA');
  k.add(lathe([[0.26, 0], [0.7, 0.8], [0.55, 1.0]], 4, x, y + 1.6, z), 'PL_TERRA');
}
/** A palazzo (axis-aligned, base at y 0): the water storey, the style storeys, a hip roof (eaves `eave`
 *  except on the sides listed in `flush`), a chimney. lod 1: one far wall box; lod 2: a box. */
function palazzo(k: Kit, lod: number, x: number, z: number, w: number, d: number, h: number, style: string, tint: string, o: { rise?: number; chim?: boolean; flushZ?: 1 | -1 } = {}) {
  const rise = o.rise ?? 2.2;
  if (lod === 2) { k.add(sboxNB(w, h + rise * 0.5, d, x, 0, z), 'SW_PLASTER', tint); return; }
  // eaves 0.6 m all round, but none on a flush side (a box face the roof must not pass)
  const ez = o.flushZ ? 0.3 : 0.6, rz = z - (o.flushZ ?? 0) * 0.3;
  if (lod === 1) {
    k.add(walls(w, h, d, x, 0, z), 'T_FAR', tint);
    k.add(hip(w + 1.2, d + 2 * ez, rise, x, h, rz), 'SW_ROOF');
    return;
  }
  k.add(walls(w, 4.5, d, x, 0, z), 'T_WATERDOOR', tint);
  k.add(walls(w, h - 4.5, d, x, 4.5, z), style, tint);
  k.add(hip(w + 1.2, d + 2 * ez, rise, x, h, rz), 'T_ROOF');
  if (o.chim !== false) chimney(k, x + w * 0.28, h + rise * 0.25, z - d * 0.2);
}
/** Bell (bronze), mouth at y. */
function bell(k: Kit, r: number, x: number, y: number, z: number, seg = 6) {
  k.add(lathe([[r, 0], [0.62 * r, 0.6 * r], [0.35 * r, 1.45 * r], [0.02, 1.5 * r]], seg, x, y, z), 'SW_BRONZE');
}
/** Swallow-tail (Ghibelline) merlons along x from 0 to len, one flat face facing +z. */
function swallow(len: number, step: number, mh: number) {
  const pts: [number, number][] = [[0, 0]];
  const n = Math.max(1, Math.round(len / step)), st = len / n, a = st * 0.3;
  for (let i = 0; i < n; i++) { const c = st * (i + 0.5); pts.push([c - a, 0], [c - a, mh], [c, mh * 0.62], [c + a, mh], [c + a, 0]); }
  pts.push([len, 0]);
  return face(pts);
}
/** A face's copy on each of a square's four sides (half width hw), facing out. */
function fourSides(k: Kit, g: THREE.BufferGeometry, cell: string, hw: number, len: number, y: number) {
  for (let f = 0; f < 4; f++) k.add(g.clone().applyMatrix4(R((f * Math.PI) / 2).multiply(M(-len / 2, y, hw))), cell);
}

export interface TowerOpts { h: number; w: number; top: 'pyramid' | 'cone' | 'octcone' | 'cupola'; brick?: boolean; open?: boolean }
/** LANDMARKS §7's tower(): a shaft (0.6 h), a belfry (open at LOD0 when `open`), an attic and a top. */
export function tower(o: TowerOpts, lod: number) {
  const k = new Kit('tower');
  const { h, w } = o, shaft = h * 0.6, bel = Math.max(5, h * 0.11), wall = o.brick === false ? 'T_ISTRIAN' : 'T_BRICK';
  if (lod === 2) {
    k.add(sboxNB(w, shaft + bel + 0.5, w), o.brick === false ? 'SW_ISTRIAN' : 'SW_BRICK');
  } else {
    if (lod === 0) k.add(walls(w + 0.4, 0.8, w + 0.4), 'T_ISTRIAN');
    k.add(walls(w, shaft - (lod ? 0 : 0.8), w, 0, lod ? 0 : 0.8, 0), wall);
    if (lod === 0) {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.add(walls(0.8, shaft - 0.8, 0.8, sx * (w / 2 - 0.3), 0.8, sz * (w / 2 - 0.3)), wall);
      k.add(sbox(w + 0.3, 1.2, w + 0.3, 0, shaft - 1.2, 0), wall === 'T_BRICK' ? 'T_ARCHETTI' : 'T_ISTRIAN');
      k.add(sbox(w + 0.8, 0.5, w + 0.8, 0, shaft, 0), 'SW_ISTRIAN');
    }
    if (lod === 0 && o.open) {
      const sp = (w - 0.2) / 2 - 0.9;
      for (let f = 0; f < 4; f++) { const g = new Kit(); arcade(g, 'T_ISTRIAN', 2, (w - 0.2) / 2, bel, 0.5, 'round', sp, bel * 0.55, sp / 2, 3); g.apply(M(-(w - 0.2) / 2, shaft + 0.5, w / 2 - 0.25)); g.apply(R((f * Math.PI) / 2)); k.take(g); }
      k.add(sbox(w - 1.4, 0.3, w - 1.4, 0, shaft + 0.5 + bel - 0.3, 0), 'SW_DARK');
      bell(k, w * 0.12, 0, shaft + 0.5 + bel * 0.42, 0);
    } else k.add(walls(w + 0.2, bel + 0.5, w + 0.2, 0, shaft, 0), 'T_BELFRY');
  }
  const y2 = shaft + 0.5 + bel;
  if (lod === 0) k.add(sbox(w + 0.6, 0.5, w + 0.6, 0, y2, 0), 'SW_ISTRIAN');
  const att = h * 0.07, y3 = y2 + 0.5 + att, rest = h - y3;
  k.add(walls(w * 0.9, att + (lod ? 0.5 : 0), w * 0.9, 0, y2 + (lod ? 0 : 0.5), 0), lod === 2 ? 'SW_BRICK' : wall);
  const seg = lod ? 6 : 8;
  if (o.top === 'pyramid') k.add(pyramid(w * 0.86, w * 0.86, rest * 0.92, 0, y3, 0), lod === 2 ? 'SW_COPPER' : 'T_COPPER');
  else if (o.top === 'cone') k.add(cone(w * 0.48, rest * 0.92, seg, 0, y3, 0), lod === 2 ? 'SW_COPPER' : 'T_COPPER');
  else if (o.top === 'octcone') { k.add(cyl(w * 0.36, w * 0.4, rest * 0.25, 8, 0, y3, 0, true), 'T_ISTRIAN'); k.add(cone(w * 0.4, rest * 0.67, 8, 0, y3 + rest * 0.25, 0), lod === 2 ? 'SW_COPPER' : 'T_COPPER'); }
  else { k.add(cyl(w * 0.32, w * 0.34, rest * 0.3, seg, 0, y3, 0, true), lod === 2 ? 'SW_ISTRIAN' : 'T_DRUMB'); k.add(lathe([[w * 0.36, 0], [w * 0.33, rest * 0.2], [w * 0.18, rest * 0.42], [0.01, rest * 0.5]], seg, 0, y3 + rest * 0.3, 0), lod === 2 ? 'SW_LEAD' : 'T_LEAD'); }
  if (lod === 0) k.add(lathe([[0.01, 0], [0.25, 0.2], [0.01, rest * 0.08 + 0.6]], 4, 0, h - rest * 0.08 - 0.6, 0), 'SW_GOLD');
  return k;
}
/** A temple front (pediment and giant half-columns) on +z, w wide, the entablature's top at h, at z. */
function templeFront(k: Kit, lod: number, x: number, z: number, w: number, h: number, ped: number, cols = 4) {
  if (lod === 2) { k.add(outline([[-w / 2, 0], [w / 2, 0], [w / 2, h], [0, h + ped], [-w / 2, h]], 1).translate(x, 0, z - 0.5), 'SW_ISTRIAN'); return; }
  k.add(sbox(w, h, 1.0, x, 0, z - 0.5), 'T_ISTRIAN');
  k.add(gable(w + 0.6, ped, 1.4, x, h, z - 0.5), 'SW_ISTRIAN');
  if (lod === 1) {
    const p = new THREE.PlaneGeometry(w, h); p.translate(x, h / 2, z + 0.02);
    k.add(p, 'T_PALLADIO');
    return;
  }
  k.add(sbox(w + 0.4, 1.2, 1.4, x, h - 1.2, z - 0.5), 'SW_ISTRIAN');
  const step = (w - 3) / (cols - 1);
  for (let i = 0; i < cols; i++) k.add(cyl(0.55, 0.62, h - 2.2, 6, x - (w - 3) / 2 + i * step, 1.0, z, true), 'SW_ISTRIAN');
  k.add(sbox(w * 0.16, h * 0.3, 0.2, x, 0, z + 0.1), 'SW_DARK');
}
const awning = (k: Kit, x: number, y: number, z: number, w: number, d: number, tilt: number, tint: string, ry = 0) =>
  k.add(box(w, 0.06, d).rotateX(tilt).applyMatrix4(M(x, y, z, ry)), 'T_AWNING', tint);
const AWN = ['#c8473a', '#2e6b4f', '#20407e'];

// ---------------------------------------------------------------- the San Marco side

/** MW, the Palazzi del Molo: four Gothic palazzi (z -22…10, ≤ 16 m with chimneys) and the 9.5 m
 *  strip in front (z 10…22): a café arcade, its terrace and awnings. Origin (-206, 78). */
export function molo(lod: number) {
  const k = new Kit('MW');
  const hs = [12.4, 12.9, 12.0, 12.6], st = ['T_GOTHIC_POLI', 'T_GOTHIC', 'T_GOTHIC_POLI', 'T_RENAIS'];
  const tn = ['#e7b59c', '#e9cf9e', '#dca08a', '#efe0c4'];
  for (let i = 0; i < 4; i++) palazzo(k, lod, -25.2 + i * 16.8, -5.7, 16.8, 31.4, hs[i], st[i], tn[i], { rise: 1.8, flushZ: 1 });
  // the strip
  if (lod === 2) { k.add(sboxNB(68, 6, 12, 0, 0, 16), 'SW_ISTRIAN'); return k; }
  if (lod === 0) {
    k.add(sboxNB(68, 5.6, 8, 0, 0, 14), 'T_SHOPS', '#efe5d2');
    k.add(combFace(12, 68 / 12, 5.6, 'round', 3.6, 2.6, 1.8).translate(-34, 0, 22), 'T_ISTRIAN');
    k.add(sbox(68, 0.4, 4, 0, 5.2, 20), 'SW_DARK');
    for (const s of [-1, 1]) k.add(sbox(0.6, 5.6, 4, s * 33.7, 0, 20), 'SW_ISTRIAN');
    balustrade(k, 68, 0, 5.95, 21.8);
  } else k.add(sboxNB(68, 5.6, 12, 0, 0, 16), 'T_ARCADE_R');
  k.add(sbox(68.2, 0.35, 12.2, 0, 5.6, 16), 'SW_ISTRIAN');
  for (let i = 0; i < 6; i++) awning(k, -28 + i * 11.2, 8.6, 12.2, 9.4, 4.4, 0.32, AWN[i % 3]);
  return k;
}

/** GR, the Giardini del Molo: a neoclassical pavilion 14 × 10 m, 8.6 m, and a timber pergola along
 *  the Molo. Trees are P6's. Origin (-120, 82). */
export function giardini(lod: number) {
  const k = new Kit('GR');
  const pz = -6;
  k.add(sboxNB(14, 7, 10, 0, 0, pz), lod === 2 ? 'SW_PLASTER' : 'SW_PLASTER', '#efe3c8');
  k.add(hip(14.6, 10.6, 1.6, 0, 7, pz), lod === 2 ? 'SW_ROOF' : 'T_ROOF');
  if (lod === 2) return k;
  k.add(sbox(12, 0.4, 3.6, 0, 0, pz + 6.6), 'SW_ISTRIAN');
  if (lod === 0) for (let i = 0; i < 4; i++) k.add(cyl(0.32, 0.38, 5.6, 6, -4.5 + i * 3, 0.4, pz + 7.2, true), 'SW_ISTRIAN');
  k.add(sbox(11, 0.8, 3.2, 0, 6.0, pz + 6.6), 'SW_ISTRIAN');
  k.add(gable(11.4, 1.6, 3.2, 0, 6.8, pz + 6.6), 'T_ISTRIAN');
  // the pergola walk, z 14…20
  if (lod === 0) for (let i = 0; i < 12; i++) for (const z of [14.2, 19.8]) k.add(walls(0.22, 2.8, 0.22, -45 + i * (90 / 11), 0, z), 'SW_TIMBER');
  for (const z of [14.2, 19.8]) k.add(sbox(90.4, 0.22, 0.24, 0, 2.8, z), 'SW_TIMBER');
  k.add(sbox(90, 0.06, 6, 0, 3.02, 17), 'T_TIMBER');
  return k;
}

/** RE: the Palazzo delle Lanterne (rose, Gothic piano nobile, a three-light balcony) and the Chiesa
 *  della Riva at its east end, a white temple front on a plaster nave. Origin (255, 80). */
export function riva(lod: number) {
  const k = new Kit('RE');
  palazzo(k, lod, -10.5, 0, 43, 37.6, 20.6, 'T_GOTHIC_POLI', '#e2a596', { rise: 3, chim: false });
  if (lod === 0) { k.add(sbox(10, 0.25, 1.2, -10.5, 8.6, 19.4), 'SW_ISTRIAN'); balustrade(k, 10, -10.5, 8.85, 19.85); }
  k.add(sboxNB(20, 14, 30, 23, 0, 3), 'SW_PLASTER', '#efe3cc');
  k.add(gable(20.4, 4, 30, 23, 14, 3), lod === 2 ? 'SW_ROOF' : 'T_ROOF');
  templeFront(k, lod, 23, 19.3, 20, 17.2, 4);
  return k;
}

/** ZA, the Chiesa dei Marinai: a 30 × 46 m church, its Istrian front in three tiers under a
 *  semicircular crown (34 m) with quarter-circle side crowns, a lead roof, and a 45 m campanile. Origin (290, -40). */
export function marinai(lod: number) {
  const k = new Kit('ZA');
  const cx = -5, fz = 20;
  k.add(sboxNB(30, 20, 46, cx, 0, fz - 23), lod === 2 ? 'SW_PLASTER' : 'T_RENAIS', '#efe0c4');
  k.add(gable(30.4, 6, 46, cx, 20, fz - 23), lod === 2 ? 'SW_LEAD' : 'T_LEAD');
  const seg = lod === 0 ? 8 : 5;
  const half: [number, number][] = []; for (let i = 0; i <= seg; i++) { const a = (Math.PI * i) / seg; half.push([7 * Math.cos(a), 7 * Math.sin(a)]); }
  const fcell = lod === 2 ? 'SW_ISTRIAN' : 'T_ISTRIAN';
  k.add(sbox(30, 11, 1.2, cx, 0, fz + 0.6), fcell);
  k.add(sbox(22, 9, 1.2, cx, 11, fz + 0.6), fcell);
  k.add(sbox(14, 7, 1.2, cx, 20, fz + 0.6), fcell);
  k.add(outline(half, 1.2).translate(cx, 27, fz + 0.6), 'SW_ISTRIAN');
  for (const s of [-1, 1]) {
    const q: [number, number][] = [[0, 0]]; for (let i = 0; i <= seg / 2; i++) { const a = (Math.PI / 2) * (i / (seg / 2)); q.push([4 * Math.cos(a), 4 * Math.sin(a)]); }
    k.add(outline(q.map(([x, y]) => [s * x, y] as [number, number]), 1.2).translate(cx + s * 11, 11, fz + 0.6), 'SW_ISTRIAN');
  }
  if (lod === 0) {
    for (const [w, y] of [[30.6, 10.6], [22.6, 19.6], [14.6, 26.6]] as [number, number][]) k.add(sbox(w, 0.5, 1.5, cx, y, fz + 0.6), 'SW_ISTRIAN');
    k.add(sbox(4, 6.5, 0.2, cx, 0, fz + 1.3), 'SW_DARK');
    const ro = new THREE.CircleGeometry(2, 10); ro.translate(cx, 15.5, fz + 1.25); k.add(ro, 'T_ROSE');
  }
  k.take(tower({ h: 45, w: 8, top: 'cone' }, lod).apply(M(15, 0, -20)));
  return k;
}

/** LT, the Torre Pendente: an Istrian campanile, 42 m, open belfry and cupola, leaning 1.5° towards the
 *  Rio dei Greci (world -x); its base sits 0.6 m east so the lean stays in its 7 m box. Origin (400, -50). */
export const LT_LEAN = 1.5 * deg;
export function pendente(lod: number) {
  return tower({ h: 42, w: 5.8, top: 'cupola', brick: false, open: true }, lod)
    .apply(new THREE.Matrix4().makeRotationZ(LT_LEAN)).apply(M(0.6, 0, 0));
}

/** AS, the Torri della Darsena: two crenellated brick towers either side of the Rio dell'Arsenale, a
 *  timber footbridge between them at 12.5 m, a crenellated wall either side; on water (y 0 = the sea).
 *  Fitted to the 70 m box. Origin (615, -20). */
export function darsena(lod: number) {
  const k = new Kit('AS');
  for (const s of [-1, 1]) {
    k.add(sboxNB(10, 22.6, 10, s * 12, -0.6, 0), lod === 2 ? 'SW_BRICK' : 'T_BRICK');
    k.add(sbox(11.2, 1.0, 11.2, s * 12, 22, 0), 'SW_ISTRIAN');
    if (lod < 2) fourSidesAt(k, merlons(11, 1.6, 2.6, 0, lod ? 0 : 1), 'T_BRICK', 5.62, 11, 23, s * 12);
    else k.add(walls(11, 2.6, 11, s * 12, 23, 0), 'SW_BRICK');
    k.add(sboxNB(18, 12.6, 3, s * 26, -0.6, 1), lod === 2 ? 'SW_BRICK' : 'T_BRICK');
    if (lod < 2) k.add(merlons(18, 1.6, 2.2, 0, lod ? 0 : 1).translate(s * 26 - 9, 12, 2.55), 'T_BRICK');
  }
  k.add(sbox(14, 1.0, 3, 0, 12.5, 0), 'SW_TIMBER');
  if (lod === 0) for (const s of [-1, 1]) k.add(sbox(14, 1.0, 0.12, 0, 13.5, s * 1.4), 'SW_TIMBER');
  return k;
}
function fourSidesAt(k: Kit, g: THREE.BufferGeometry, cell: string, hw: number, len: number, y: number, x: number) {
  for (let f = 0; f < 4; f++) k.add(g.clone().applyMatrix4(new THREE.Matrix4().makeTranslation(x, 0, 0).multiply(R((f * Math.PI) / 2)).multiply(M(-len / 2, y, hw))), cell);
}

/** SL, the San Lorenzo blocks: three plain blocks (16-18 m) and a 20 m brick church with an unfinished
 *  front of three blind arches. Origin (232.5, -95). */
export function lorenzo(lod: number) {
  const k = new Kit('SL');
  palazzo(k, lod, -48, -18.75, 48, 27.5, 14, 'T_HOUSE', '#d98f6a', { rise: 2 });
  palazzo(k, lod, -48, 18.75, 48, 27.5, 15, 'T_RENAIS', '#e3c79e', { rise: 2 });
  palazzo(k, lod, 3, 0, 42, 65, 16, 'T_HOUSE2', '#e0b77e', { rise: 2 });
  k.add(sboxNB(30, 16, 50, 47, 0, 0), lod === 2 ? 'SW_BRICK' : 'T_BRICK');
  k.add(gable(30.4, 4, 50.4, 47, 16, 0), lod === 2 ? 'SW_ROOF' : 'T_ROOF');
  if (lod < 2) {
    k.add(gable(30, 4, 0.8, 47, 16, 25.4), 'T_BRICK');
    k.add(sbox(30, 16, 0.8, 47, 0, 25.4), 'T_BRICK');
    if (lod === 0) for (const [x, w, hh] of [[38, 6, 9], [47, 8, 12], [56, 6, 9]] as [number, number, number][]) {
      const a = archPts('round', -w / 2, hh - w / 2, w, w / 2, 3);
      k.add(outline([[-w / 2, 0], ...a, [w / 2, 0]], 0.3).translate(x, 0.6, 25.95), 'SW_BRICK');
    }
  }
  return k;
}

// ---------------------------------------------------------------- the San Polo and Dorsoduro side

/** MK, the Pescheria: an open Gothic loggia hall 60.5 × 16 m on 11 pointed arches a side, a low hip
 *  roof (9.2 m, under the 9.5 m cap), striped awnings over 12 stalls, crates. Origin (-427, -111). */
export const MK_TOP = 9.2;
export function pescheria(lod: number) {
  const k = new Kit('MK');
  const L = 60.5, D = 16, H = 6.2;
  if (lod === 0) {
    const long = combFace(11, L / 11, H, 'pointed', 4.2, 3.4, 2.0);
    for (const s of [-1, 1]) combBoth(k, 'T_ISTRIAN', long, M(0, 0, s * D / 2, s > 0 ? 0 : Math.PI).multiply(M(-L / 2, 0, 0)), L);
    const end = combFace(3, D / 3, H, 'pointed', 3.4, 3.4, 1.7);
    for (const s of [-1, 1]) combBoth(k, 'T_ISTRIAN', end, M(s * L / 2, 0, 0, s * Math.PI / 2).multiply(M(-D / 2, 0, 0)), D);
    k.add(box(L, 0.2, D, 0, H - 0.1, 0), 'SW_TIMBER');
    let i = 0;
    for (const s of [-1, 1]) for (let b = 0; b < 6; b++) {
      const x = -L / 2 + (L / 11) * (2 * b + (s > 0 ? 0.5 : 1.5));
      awning(k, x, 3.3, s * (D / 2 + 1.3), 4.2, 2.8, s * 0.38, AWN[i++ % 3]);
      if (b % 2 === 0) k.add(sbox(1.4, 0.7, 0.9, x, 0, s * (D / 2 + 1.0)), 'SW_TIMBER');
    }
  } else {
    k.add(sboxNB(L, H, D), lod === 2 ? 'SW_ISTRIAN' : 'T_ARCADE');
    if (lod === 1) { let i = 0; for (const s of [-1, 1]) for (let b = 0; b < 6; b++) awning(k, -L / 2 + (L / 11) * (2 * b + 1), 3.3, s * (D / 2 + 1.3), 4.2, 2.8, s * 0.38, AWN[i++ % 3]); }
  }
  k.add(hip(L + 1.2, D + 1.2, MK_TOP - H, 0, H, 0), lod === 2 ? 'SW_ROOF' : 'T_ROOF');
  return k;
}

/** GE, the east-bank palazzi: four Gothic and Renaissance palazzi facing the Grand Canal (world -x)
 *  and two lower blocks behind. Origin (-246.5, -7): x −23.5…23.5, z −33…33 (P1 trimmed the box to z -40). */
export function eastBank(lod: number) {
  const k = new Kit('GE');
  const hs = [17, 18.6, 16, 18], st = ['T_GOTHIC_POLI', 'T_RENAIS', 'T_GOTHIC', 'T_GOTHIC_POLI'], tn = ['#e7b59c', '#efe0c4', '#d9a47a', '#e9cf9e'];
  for (let i = 0; i < 4; i++) {
    const z = -24.6 + i * 16.4;
    palazzo(k, lod, -11, z, 24, 16.2, hs[i], st[i], tn[i]);
    if (lod === 0) k.add(sbox(0.9, 0.2, 6, -23.45, 8, z), 'SW_ISTRIAN');
  }
  for (const s of [-1, 1]) palazzo(k, lod, 12, s * 16.5, 22, 32, 14, 'T_HOUSE', s > 0 ? '#d98f6a' : '#e0b77e', { rise: 2 });
  return k;
}

/** GW, the west-bank palazzi: two palazzi facing the Grand Canal (world +x) and a block behind, all
 *  south of the Rio Foscari, which crosses the box's north part. Origin (-410, -10). */
export function westBank(lod: number) {
  const k = new Kit('GW');
  palazzo(k, lod, 16.5, 1.75, 25, 15.5, 18, 'T_GOTHIC', '#dca08a');
  palazzo(k, lod, 16.5, 16.95, 25, 14.9, 16.5, 'T_RENAIS', '#e9cf9e');
  if (lod === 0) for (const z of [1.75, 16.95]) k.add(sbox(0.9, 0.2, 5, 29.45, 8, z), 'SW_ISTRIAN');
  palazzo(k, lod, -12.5, 9.2, 32, 30.4, 13, 'T_HOUSE2', '#e3c08a', { rise: 2 });
  return k;
}

/** ZT, the salt warehouses (12 m, arched timber doors, a low gable) and the Chiesa delle Due Torri (a
 *  white temple front, twin 30 m bell towers with lead cupolas). Origin (-507.5, 145). */
export function zattere(lod: number) {
  const k = new Kit('ZT');
  if (lod === 2) k.add(sboxNB(28, 12, 28.8, -13, 0, 0), 'SW_BRICK');
  else { k.add(walls(28, 9, 28.8, -13, 0, 0), 'T_WAREHOUSE'); k.add(walls(28, 3, 28.8, -13, 9, 0), 'T_BRICK'); }
  k.add(gable(29.4, 2.5, 28.6, -13, 12, 0, Math.PI / 2), lod === 2 ? 'SW_ROOF' : 'T_ROOF');
  k.add(sboxNB(18, 18, 27.4, 15, 0, -0.3), 'SW_PLASTER', '#efe7da');
  k.add(gable(18.4, 4, 27.4, 15, 18, -0.3), lod === 2 ? 'SW_LEAD' : 'T_ROOF');
  templeFront(k, lod, 15, 14.7, 22, 18, 4.5);
  for (const x of [6.5, 23.5]) {
    if (lod === 2) { k.add(sboxNB(4, 25, 4, x, 0, 9.5), 'SW_ISTRIAN'); k.add(lathe([[2.1, 0], [1.6, 2.6], [0.01, 4.6]], 6, x, 25, 9.5), 'SW_LEAD'); continue; }
    k.add(walls(4, 20, 4, x, 0, 9.5), 'T_BRICK');
    k.add(walls(4.2, 5, 4.2, x, 20, 9.5), 'T_BELFRY');
    if (lod === 0) k.add(sbox(4.6, 0.4, 4.6, x, 25, 9.5), 'SW_ISTRIAN');
    k.add(lathe([[2.1, 0], [1.9, 1.4], [1.0, 3.2], [0.01, 4.6]], lod ? 6 : 8, x, 25.4, 9.5), 'T_LEAD');
  }
  return k;
}

/** CR, the squero's shed at Campo dei Remi: a timber shed 14 × 10 m, its tiled roof sloping down to the
 *  water side (north), a slipway. The campo's wellhead, trees and tables are P6's. Origin (-605, -105). */
export function squero(lod: number) {
  const k = new Kit('CR');
  const x = 14, z = -6;
  const tilt = Math.atan2(2.4, 11);
  k.add(box(15, 0.15, 11.4).rotateX(-tilt).translate(x, 4.4, z), lod === 2 ? 'SW_ROOF' : 'T_ROOF');
  if (lod === 2) return k;
  k.add(sboxNB(14, 5.2, 0.3, x, 0, z + 5), 'SW_TIMBER');
  for (const px of [-6.8, 0, 6.8]) k.add(walls(0.25, 3.3, 0.25, x + px, 0, z - 4.8), 'SW_TIMBER');
  if (lod === 0) { for (const px of [-6.8, 6.8]) k.add(walls(0.25, 4.4, 0.25, x + px, 0, z), 'SW_TIMBER'); k.add(sbox(5, 0.2, 9, x, 0, z - 1), 'T_TIMBER'); }
  return k;
}

/** FR, Ca' dei Mattoni: a brick Gothic basilica (28 × 82 m, 24 m to the eaves) with a gabled front,
 *  three Istrian pinnacles, an oculus and a portal; a 70 m open campanile on its east side. Origin (-560, -300). */
export function mattoni(lod: number) {
  const k = new Kit('FR');
  const cx = -5.6, fz = 40;
  k.add(sboxNB(28, 24, 82, cx, 0, -1), lod === 2 ? 'SW_BRICK' : 'T_BRICK');
  k.add(gable(28.6, 8, 82.6, cx, 24, -1), lod === 2 ? 'SW_ROOF' : 'T_ROOF');
  k.add(outline([[-14, 0], [14, 0], [14, 24], [0, 34], [-14, 24]], 1).translate(cx, 0, fz + 0.5), lod === 2 ? 'SW_BRICK' : 'T_BRICK');
  for (const [px, py] of [[0, 34], [-14, 24], [14, 24]]) k.add(cone(0.6, 3, 4, cx + px, py - 0.4, fz + 0.5), 'SW_ISTRIAN');
  if (lod < 2) {
    const ro = new THREE.CircleGeometry(3, lod ? 8 : 12); ro.translate(cx, 21, fz + 1.05); k.add(ro, 'T_ROSE');
    k.add(sbox(5, 8, 0.4, cx, 0, fz + 1.1), 'SW_ISTRIAN');
    k.add(sbox(3, 6.2, 0.1, cx, 0, fz + 1.35), 'SW_DARK');
    if (lod === 0) k.add(sbox(28.4, 1.2, 82.4, cx, 22.6, -1), 'T_ARCHETTI');
  }
  k.take(tower({ h: 70, w: 10, top: 'octcone', open: true }, lod).apply(M(14, 0, -30)));
  return k;
}

/** CD, Ca' Dorata: an asymmetric Gothic front on the canal (+z): a five-arch water loggia and two
 *  seven-light loggias on the left, a solid right part, a spiky crest, gilded touches. Origin (-870, -818). */
export function dorata(lod: number) {
  const k = new Kit('CD');
  k.add(sboxNB(26, 20, 19.4, 0, 0, -0.3), lod === 2 ? 'SW_PINK' : 'SW_PINK');
  k.add(hip(26, 19.4, 1.4, 0, 20, -0.3), lod === 2 ? 'SW_ROOF' : 'T_ROOF');
  if (lod === 2) return k;
  const fz = 9.4;
  if (lod === 0) {
    k.add(combFace(5, 3.2, 5, 'ogee', 2.2, 2.8, 1.5).translate(-13, 0, fz + 0.6), 'T_ISTRIAN');
    k.add(sbox(16, 5, 0.2, -5, 0, fz + 0.1), 'SW_DARK');
  } else k.add(box(16, 5, 0.2, -5, 2.5, fz + 0.5), 'T_ARCADE');
  for (const y of [6.5, 11.5]) {
    k.add(box(16, 2.8, 0.3, -5, y + 1.4, fz + 0.45), 'T_LOGGIA');
    if (lod === 0) k.add(sbox(16, 0.15, 0.12, -5, y + 2.85, fz + 0.62), 'SW_GOLD');
  }
  k.add(box(10, 5, 0.3, 8, 2.5, fz + 0.45), 'T_WATERDOOR', '#e6bba9');
  k.add(box(10, 15, 0.3, 8, 12.5, fz + 0.45), 'T_GOTHIC_POLI', '#e6bba9');
  k.add(merlons(26, 1.3, 1.6, 0, lod ? 0 : 2).translate(-13, 20, fz + 0.6), 'SW_ISTRIAN');
  if (lod === 0) for (const s of [-1, 1]) k.add(cyl(0.15, 0.15, 20, 4, s * 12.85, 0, fz + 0.45, true), 'SW_GOLD');
  return k;
}

/** SP, the church on Campo San Polo: a low brick church (10 m) with a gabled front and an oculus at
 *  the campo's north end, its 38 m campanile detached across a lane. The campo stays open. Origin (-612, -350). */
export function sanPolo(lod: number) {
  const k = new Kit('SP');
  const cx = -3, fz = -12;
  k.add(sboxNB(14, 7.5, 17.2, cx, 0, fz - 9), lod === 2 ? 'SW_BRICK' : 'T_BRICK');
  k.add(gable(14.4, 2.5, 17.4, cx, 7.5, fz - 9), lod === 2 ? 'SW_ROOF' : 'T_ROOF');
  k.add(outline([[-7.2, 0], [7.2, 0], [7.2, 7.5], [0, 10], [-7.2, 7.5]], 0.8).translate(cx, 0, fz - 0.4), lod === 2 ? 'SW_BRICK' : 'T_BRICK');
  if (lod < 2) {
    const ro = new THREE.CircleGeometry(1.5, lod ? 8 : 10); ro.translate(cx, 6.4, fz + 0.05); k.add(ro, 'T_ROSE');
    k.add(sbox(2.6, 4, 0.3, cx, 0, fz + 0.1), 'SW_ISTRIAN');
  }
  k.take(tower({ h: 38, w: 5.6, top: 'cone' }, lod).apply(M(9.5, 0, -26)));
  return k;
}

// ---------------------------------------------------------------- the sprint's own: the mainland and the causeway

/** VI, Villa Brentella: a cream Palladian block with a six-column portico and pediment up a flight of
 *  steps, facing north (-z), and two arcaded barchesse. Origin (-2600, -560), on the mainland. */
export function villa(lod: number) {
  const k = new Kit('VI');
  k.add(sboxNB(30, 13, 18, 0, 0, 5), 'SW_PLASTER', '#efe3c8');
  k.add(hip(31.2, 19.2, 3.5, 0, 13, 5), lod === 2 ? 'SW_ROOF' : 'T_ROOF');
  k.add(sboxNB(18, 2.2, 6.5, 0, 0, -7.2), 'SW_ISTRIAN');
  k.add(gable(17.4, 2.8, 6.4, 0, 10.6, -7.1), lod === 2 ? 'SW_ISTRIAN' : 'T_ISTRIAN');
  k.add(sbox(17, 1.0, 6.2, 0, 9.6, -7.1), 'SW_ISTRIAN');
  if (lod === 0) {
    for (let i = 0; i < 6; i++) k.add(cyl(0.42, 0.48, 7.4, 6, -7.5 + i * 3, 2.2, -9.6, true), 'SW_ISTRIAN');
    k.add(sbox(10, 0.7, 1.4, 0, 0, -11.1), 'SW_ISTRIAN');
    for (const s of [-1, 1]) chimney(k, s * 9, 14.3, 8);
  } else if (lod === 1) k.add(box(16, 7.4, 0.1, 0, 5.9, -9.6), 'SW_DARK');
  for (const s of [-1, 1]) {
    const x = s * 22.5;
    k.add(sboxNB(15, 6.4, lod === 0 ? 5 : 8, x, 0, lod === 0 ? 3.5 : 2), lod === 2 ? 'SW_PLASTER' : lod === 1 ? 'T_ARCADE_R' : 'SW_PLASTER', '#efe3c8');
    if (lod === 0) {
      k.add(combFace(6, 2.5, 6.4, 'round', 1.8, 2.8, 0.9).translate(-7.5, 0, 0).applyMatrix4(M(x, 0, -2, Math.PI)), 'T_ISTRIAN');
      k.add(sbox(15, 0.3, 3, x, 6.1, -0.5), 'SW_DARK');
      k.add(box(15, 6.1, 0.05, x, 3.05, 0.97), 'SW_DARK');
    }
    k.add(gable(8.6, 1.6, 15.4, x, 6.4, 2, Math.PI / 2), lod === 2 ? 'SW_ROOF' : 'T_ROOF');
  }
  return k;
}

/** GS, the mainland grandstand: six timber tiers rising north, a Venetian-red canvas roof on nine
 *  posts (the crowd spot stands on it). Origin (-2520, -620). */
export function grandstand(lod: number) {
  const k = new Kit('GS');
  for (let i = 0; i < 6; i++) k.add(sboxNB(80, 0.9 * (i + 1), 1.8, 0, 0, 4.9 - 1.8 * i), lod === 2 ? 'SW_TIMBER' : 'T_TIMBER');
  const tilt = Math.atan2(0.8, 11);
  k.add(box(80.4, 0.1, 11.2).rotateX(-tilt).translate(0, 7.45, 0), 'T_AWNING', '#8e1b1b');
  if (lod < 2) for (let i = 0; i < 9; i++) k.add(walls(0.2, 7.0, 0.2, -40 + i * 10, 0, 5.4), 'SW_TIMBER');
  return k;
}

/** RS, the railway station: a generic low hall (stone piers, tall glazing, a flat roof, a higher
 *  centre), and a long platform canopy on iron columns. Origin (-1440, -655). */
export function station(lod: number) {
  const k = new Kit('RS');
  const c = lod === 2 ? 'SW_ISTRIAN' : 'T_STATION';
  k.add(sboxNB(88, 12, 26, 0, 0, -6), c);
  k.add(sboxNB(24, 13.6, 22, 0, 0, -6), c);
  if (lod < 2) k.add(sbox(88.6, 0.6, 26.6, 0, 11.6, -6), 'SW_LEAD');
  k.add(sbox(88, 0.3, 9, 0, 5.2, 13.5), 'SW_IRON');
  if (lod < 2) for (let i = 0; i < 12; i++) k.add(cyl(0.15, 0.15, 5.2, 4, -41 + i * (82 / 11), 0, 16.5, true), 'SW_IRON');
  return k;
}

/** IF, Isola del Faro: a small chapel (gable, bell-cote, round window) and a 22 m lighthouse (a white
 *  shaft with a red band, a gallery, a glass lantern, a lead dome). Cypresses P6; the beam P7. Origin (-2050, -770). */
export const IF_LAMP: [number, number, number] = [14, 17.6, 4];
export function faro(lod: number) {
  const k = new Kit('IF');
  k.add(sboxNB(12, 6.5, 20, -12, 0, 0), 'SW_PLASTER', '#efe7da');
  k.add(gable(12.6, 2.5, 20.6, -12, 6.5, 0), lod === 2 ? 'SW_ROOF' : 'T_ROOF');
  const [lx, , lz] = IF_LAMP, seg = lod === 0 ? 10 : 6;
  k.add(cyl(1.9, 2.2, 16, seg, lx, 0, lz, true), lod === 2 ? 'SW_ISTRIAN' : 'T_ISTRIAN');
  k.add(cyl(1.0, 1.3, 2.6, seg, lx, 16.3, lz, true), 'SW_LAMP');
  k.add(lathe([[1.5, 0], [1.2, 1.0], [0.05, 2.2]], seg, lx, 18.9, lz), 'SW_LEAD');
  if (lod === 2) return k;
  k.add(cyl(1.97, 2.02, 1.6, seg, lx, 9, lz, true), 'SW_VRED');
  k.add(cyl(2.8, 2.8, 0.3, seg, lx, 16, lz), 'SW_IRON');
  k.add(sbox(1.6, 2.0, 0.6, -12, 8.0, 9.8), 'SW_ISTRIAN');
  if (lod === 0) {
    const ro = new THREE.CircleGeometry(1, 8); ro.translate(-12, 5, 10.02); k.add(ro, 'T_ROSE');
    k.add(sbox(1.8, 2.6, 0.1, -12, 0, 10.03), 'SW_TIMBER');
    bell(k, 0.35, -12, 8.5, 9.8, 5);
    k.add(cone(0.3, 0.9, 4, lx, 21.1, lz), 'SW_IRON');
  }
  return k;
}

/** PT, a Porta di Terra tower: a brick shaft 11 m square with Istrian quoins, a machicolated crown,
 *  swallow-tail merlons and a low pyramid cap, 24 m. The shaft reaches 2.6 m under the ground (PT2's
 *  west side stands in the water). Origin: the tower's centre. */
export const PT_H = 24;
export function portaTower(lod: number) {
  const k = new Kit('PT');
  if (lod === 2) { k.add(sboxNB(11, 22.6, 11, 0, -2.6, 0), 'SW_BRICK'); k.add(walls(12, 2.4, 12, 0, 20, 0), 'SW_BRICK'); k.add(pyramid(10, 10, 3.6, 0, 20, 0), 'SW_ROOF'); return k; }
  k.add(walls(11, 20.6, 11, 0, -2.6, 0), 'T_BRICK');
  k.add(sbox(12, 2.0, 12, 0, 18, 0), 'T_ARCHETTI');
  fourSides(k, lod === 0 ? swallow(12, 2, 2.4) : merlons(12, 2, 2.4, 0, 0), 'T_BRICK', 6.0, 12, 20);
  k.add(pyramid(10, 10, 3.6, 0, 20, 0), 'T_ROOF');
  if (lod === 0) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.add(walls(0.8, 20.6, 0.8, sx * 5.3, -2.6, sz * 5.3), 'SW_ISTRIAN');
    for (let f = 0; f < 4; f++) k.add(box(0.5, 1.8, 0.1).applyMatrix4(R((f * Math.PI) / 2).multiply(M(0, 11, 5.52))), 'SW_DARK');
  }
  return k;
}
