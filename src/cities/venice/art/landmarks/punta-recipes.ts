// The Punta and across the water: the recipes (CITY.md §7, LANDMARKS §5), ported from the design's
// lm/heroes.ts. Each function returns a Kit in its landmark's local frame: y 0 at the ground, the
// origin where punta.ts places it. lod 0 = near, 1 = to the scenery distance, 2 = the skyline.

import * as THREE from 'three';
import { Kit, archPts, box, sbox, sboxNB, walls, cyl, cone, lathe, pyramid, gable, hip, archBay, arcade, outline } from '../core/kit';

const M = (x: number, y: number, z: number, ry = 0) => new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z);
const R = (ry: number) => new THREE.Matrix4().makeRotationY(ry);

/** A draped figure (no attributes): a lathe about h tall. */
function statue(k: Kit, h: number, x: number, y: number, z: number, cell = 'SW_ISTRIAN', sides = 6) {
  const s = h / 2;
  k.add(lathe([[0.34 * s, 0], [0.36 * s, 0.9 * s], [0.28 * s, 1.45 * s], [0.18 * s, 1.55 * s], [0.15 * s, 1.75 * s], [0.12 * s, 1.95 * s], [0.01, 2 * s]], sides, x, y, z), cell);
}
/** Bell (bronze), mouth at y. */
function bell(k: Kit, r: number, x: number, y: number, z: number, seg = 8) {
  k.add(lathe([[r, 0], [0.92 * r, 0.15 * r], [0.62 * r, 0.6 * r], [0.55 * r, 1.2 * r], [0.35 * r, 1.45 * r], [0.02, 1.5 * r]], seg, x, y, z), 'SW_BRONZE');
}
const roundPanel = (w: number, y0: number, ys: number, segs = 8): [number, number][] =>
  [[-w / 2, y0], ...archPts('round', -w / 2, ys, w, w / 2, segs), [w / 2, y0]];

/** A flat polygon in the xy plane facing +z (one-sided: seen from the front only). */
function flatShape(pts: [number, number][]) {
  const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) s.lineTo(p[0], p[1]); s.closePath();
  return new THREE.ShapeGeometry(s, 1);
}

// ================================================================ Santa Maria della Bonaccia (SA)
/** Octagon centre at the origin; the triumphal-arch main front faces +x (the Grand Canal's mouth); the
 *  choir dome and the twin campanili stand behind it on -x. 62 m to the statue's head. */
export function bonaccia(lod: number) {
  const k = new Kit('SA');
  const RO = 19.5, AP = RO * Math.cos(Math.PI / 8);
  const oct = (r: number) => Array.from({ length: 8 }, (_, i) => { const a = (i + 0.5) * (Math.PI / 4); return [r * Math.cos(a), r * Math.sin(a)] as [number, number]; });
  const prism = (r: number, h: number, y: number, cell: string, top = true) => {
    const p = oct(r);
    // the eight sides as quads, and the top as one octagon (no bottom: it stands on the ground)
    const pos: number[] = [], uv: number[] = [];
    for (let i = 0; i < 8; i++) {
      const a = p[i], b = p[(i + 1) % 8], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const q = [[a[0], y, a[1], 0, 0], [b[0], y, b[1], L, 0], [b[0], y + h, b[1], L, h], [a[0], y + h, a[1], 0, h]];
      for (const t of [0, 2, 1, 0, 3, 2]) { pos.push(q[t][0], q[t][1], q[t][2]); uv.push(q[t][3], q[t][4]); }
    }
    if (top) for (let i = 1; i < 7; i++) for (const j of [0, i + 1, i]) { pos.push(p[j][0], y + h, p[j][1]); uv.push(p[j][0], p[j][1]); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    k.add(g, cell);
  };
  const seg = lod === 0 ? 24 : lod === 1 ? 12 : 10;
  prism(RO, 21, 0, 'T_ISTRIAN');
  if (lod < 2) prism(RO + 0.5, 0.8, 20.6, 'SW_ISTRIAN', false);
  k.add(cyl(12.6, 12.6, 11, seg, 0, 21, 0, true), lod === 2 ? 'SW_ISTRIAN' : 'T_DRUMB');
  const dome: [number, number][] = lod === 2 ? [[13.3, 0], [12, 8.5], [7, 13.8], [0.01, 16.2]]
    : lod === 1 ? [[13.3, 0], [13.0, 5], [11.2, 9.6], [7, 13.8], [3.4, 15.6], [0.01, 16.2]]
      : [[13.3, 0], [13.4, 2], [13.0, 5], [11.9, 8.5], [9.8, 11.5], [7, 13.8], [4, 15.3], [2.2, 15.9], [0.01, 16.2]];
  if (lod < 2) k.add(cyl(13.4, 13.4, 0.8, seg, 0, 31.6, 0, true), 'SW_ISTRIAN');
  k.add(lathe(dome, seg, 0, 32, 0), 'T_LEAD');
  k.add(cyl(3.0, 3.2, 5.5, lod ? 8 : 12, 0, 47.6, 0, true), lod === 2 ? 'SW_ISTRIAN' : 'T_DRUMB');
  k.add(lathe([[3.5, 0], [3.0, 1.6], [1.6, 3.2], [0.01, 3.9]], lod ? 8 : 12, 0, 53.1, 0), 'T_LEAD');
  if (lod === 0) {
    k.add(lathe([[0.01, 0], [0.5, 0.4], [0.35, 1.4], [0.6, 2.2], [0.01, 3.0]], 6, 0, 56.9, 0), 'SW_GOLD');
    // the bronze figure on the lantern: its head at 62 m (the LM height; the design's 62.8 trimmed by 0.8)
    statue(k, 2.2, 0, 59.8, 0, 'SW_BRONZE', 5);
  } else k.add(cone(0.6, 5.1, 4, 0, 56.9, 0), 'SW_GOLD');
  // behind: the choir with the second, smaller dome, and the twin slim campanili
  k.add(sboxNB(16, 18, 26, -26, 0, 0), 'T_ISTRIAN');
  k.add(cyl(7.0, 7.0, 5, lod ? 10 : 16, -26, 18, 0, true), lod === 2 ? 'SW_ISTRIAN' : 'T_DRUMB');
  k.add(lathe([[7.4, 0], [6.8, 3], [4.2, 6.6], [0.01, 8.2]], lod ? 10 : 16, -26, 23, 0), 'T_LEAD');
  if (lod === 0) k.add(lathe([[1.0, 0], [0.9, 1.4], [0.01, 3.2]], 6, -26, 31, 0), 'T_LEAD');
  for (const s of [-1, 1]) {
    k.add(lod === 2 ? walls(4.2, 32, 4.2, -33, 0, s * 10.5) : sboxNB(4.2, 32, 4.2, -33, 0, s * 10.5), 'T_ISTRIAN');
    k.add(lod === 2 ? walls(4.6, 4.4, 4.6, -33, 32, s * 10.5) : sboxNB(4.6, 4.4, 4.6, -33, 32, s * 10.5), lod === 2 ? 'SW_ISTRIAN' : 'T_BELFRY');
    k.add(lathe([[2.5, 0], [2.3, 1.4], [1.2, 2.9], [0.01, 4.8]], lod === 2 ? 4 : lod ? 6 : 8, -33, 36.4, s * 10.5), 'T_LEAD');
    if (lod === 0) k.add(lathe([[0.01, 0], [0.3, 0.3], [0.01, 1.4]], 4, -33, 41.1, s * 10.5), 'SW_GOLD');
  }
  if (lod === 2) return k;
  // sixteen scroll buttresses, paired on each side of the octagon, with a statue on every other one
  const scroll: [number, number][] = lod === 0
    ? [[-0.4, 0], [5.0, 0], [5.6, 0.6], [5.6, 1.5], [4.9, 2.1], [4.1, 1.8], [3.9, 1.1], [3.4, 2.2], [2.6, 4.6], [1.6, 7.0], [0.6, 9.2], [-0.4, 10.2]]
    : [[-0.4, 0], [5.4, 0], [5.4, 1.8], [3.2, 2.8], [1.4, 7.4], [-0.4, 10.2]];
  const n = lod === 0 ? 16 : 8;
  for (let i = 0; i < n; i++) {
    const a = lod === 0 ? ((Math.floor(i / 2) + 1) * Math.PI) / 4 + (i % 2 ? 0.16 : -0.16) : ((i + 1) * Math.PI) / 4;
    k.add(outline(scroll, 1.3).translate(12.6, 21.4, 0).applyMatrix4(R(-a)), 'SW_ISTRIAN');
    if (lod === 0 && i % 2 === 0) statue(k, 2.6, 17.4 * Math.cos(a), 23.3, 17.4 * Math.sin(a));
  }
  // a temple front on each side; the main front (+x) is a triumphal arch with statues on its pediment
  const P = oct(RO);
  for (let i = 0; i < 8; i++) {
    const p = P[i], q = P[(i + 1) % 8], mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2;
    const yaw = Math.atan2(mx, mz), main = Math.abs(mx - AP) < 0.5, back = mx < -AP + 0.5;
    if (back) continue;
    const g = new Kit();
    if (main) {
      g.add(archBay(13, 22, 1.4, 'round', 6.2, 11, 3.1, lod ? 3 : 6), 'T_ISTRIAN');
      g.add(sbox(6.2, 14, 0.2, 0, 0, -0.75), 'SW_DARK');
      if (lod === 0) for (const d of [-5.2, -3.2, 3.2, 5.2]) g.add(cyl(0.55, 0.6, 15, 8, d, 0, 1.0, true), 'SW_ISTRIAN');
      g.add(sbox(13.6, 1.6, 1.8, 0, 15, 0.6), 'SW_ISTRIAN');
      g.add(gable(14, 3.4, 1.6, 0, 22, 0.3), 'SW_ISTRIAN');
      if (lod === 0) { for (const d of [-6.4, 0, 6.4]) statue(g, 2.8, d, d ? 22 : 25.3, 0.4); }
      const steps = lod ? 2 : 4;
      for (let st = 0; st < steps; st++) g.add(sbox(18 - st * 1.4, 1.8 / steps, 4 - st * 0.9, 0, (st * 1.8) / steps, 3 - st * 0.45), 'SW_ISTRIAN');
    } else if (lod === 0) {
      g.add(sbox(11.6, 1.2, 0.8, 0, 15.2, 0.3), 'SW_ISTRIAN');
      g.add(gable(11.6, 2.8, 0.8, 0, 16.4, 0.3), 'SW_ISTRIAN');
      for (const d of [-4.6, 4.6]) g.add(sbox(1.0, 15.2, 0.6, d, 0, 0.3), 'SW_ISTRIAN');
      g.add(outline(roundPanel(3.2, 2, 8, 5), 0.2).translate(0, 0, 0.1), 'SW_GLASS');
    } else {
      g.add(gable(11.6, 2.8, 0.8, 0, 16.4, 0.3), 'SW_ISTRIAN');
    }
    g.apply(M(mx, 0, mz, yaw));
    k.take(g);
  }
  return k;
}

// ================================================================ the Torre del Globo (DT)
/** The globe's centre and radius (CITY.md §7): the test reads these. */
export const GLOBE = { y: 20.3, r: 2.1 } as const;
/** The sail vane: its pivot height on the figure's raised hand. */
export const VANE_Y = 23.2;

/** A 9 m square white tower, its balustrade, a plinth with two kneeling bronze bearers holding the
 *  gilded globe and a gilded figure on top. The sail the figure holds is `globoVane` (it turns with the
 *  wind), except at LOD2 where a flat gold card stands in for figure and sail. */
export function globo(lod: number) {
  const k = new Kit('DT');
  const globe = (segs: number, rings: number) => lathe(Array.from({ length: rings + 1 }, (_, i) => {
    const a = -Math.PI / 2 + (Math.PI * i) / rings;
    return [GLOBE.r * Math.cos(a) + 0.001, GLOBE.r * Math.sin(a)] as [number, number];
  }), segs, 0, GLOBE.y, 0);
  if (lod === 2) {
    k.add(walls(9, 15.6, 9), 'SW_ISTRIAN');
    k.add(globe(5, 3), 'SW_GOLD');
    k.add(box(0.2, 3.4, 2, 0, 23.9, 0), 'SW_GOLD');
    return k;
  }
  k.add(sboxNB(9, 13, 9), 'T_RENAIS', '#f6f1e6');
  // rusticated corners: Istrian quoins
  if (lod === 0) for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.add(walls(0.9, 12.8, 0.9, sx * 4.1, 0, sz * 4.1), 'T_RUSTIC');
  k.add(sbox(9.6, 0.6, 9.6, 0, 12.8, 0), 'SW_ISTRIAN');
  if (lod === 0) {
    // the balustrade: balusters painted on a ring of thin walls, an Istrian rail on top
    k.add(walls(8.8, 0.9, 8.8, 0, 13.4, 0), 'T_BALU');
    k.add(walls(9.0, 0.14, 9.0, 0, 14.3, 0), 'SW_ISTRIAN');
  }
  k.add(sbox(5, 2.2, 2.6, 0, 13.4, 0), 'SW_ISTRIAN');
  // two kneeling bronze bearers shoulder the gilded globe, arms raised
  for (const s of [-1, 1]) {
    k.add(lathe([[0.7, 0], [0.8, 0.8], [0.55, 1.8], [0.42, 2.6], [0.01, 3.0]], lod ? 4 : 8, s * 1.3, 15.6, 0), 'SW_BRONZE');
    k.add(box(0.35, 1.6, 0.35, s * 0.9, 18.4, 0), 'SW_BRONZE');
  }
  k.add(globe(lod ? 8 : 16, lod ? 5 : 12), 'SW_GOLD');
  // the gilded figure standing on the globe, a hand raised for the sail
  k.add(lathe([[0.3, 0], [0.35, 1.0], [0.2, 2.0], [0.15, 2.6], [0.01, 3.0]], lod ? 4 : 6, 0, GLOBE.y + GLOBE.r, 0), 'SW_GOLD');
  return k;
}
/** The sail the gilded figure holds: a flat outline about its pivot (y 0 here; placed at VANE_Y). */
export function globoVane() {
  const k = new Kit('DT-vane');
  const sail: [number, number][] = [[0, 0], [2.2, 0.5], [2.0, 2.4], [0.1, 2.2]];
  k.add(outline(sail, 0.08).translate(0.1, 0, 0), 'SW_GOLD');
  return k;
}

// ================================================================ the Magazzini della Punta (DO)
/** W x D m (its LM box: 10 x 54), 12 m to the ridge: rusticated Istrian, seven arched water doors on
 *  the canal side (+x), a lead hip roof. Centred on its box. */
export function magazzini(lod: number, W = 10, D = 54) {
  const k = new Kit('DO');
  const H = 10;
  k.add(walls(W, H, D), lod === 2 ? 'SW_ISTRIAN' : 'T_RUSTIC');
  if (lod === 0) k.add(sbox(W + 0.6, 0.6, D + 0.6, 0, H - 0.4, 0), 'SW_ISTRIAN');
  k.add(hip(W + 0.4, D + 0.4, 12 - H - 0.2, 0, H + 0.2, 0), lod === 2 ? 'SW_LEAD' : 'T_LEAD');
  if (lod === 2) return k;
  const step = D / 7;
  for (let i = 0; i < 7; i++) {
    const z = -D / 2 + step * (i + 0.5);
    if (lod === 0) {
      const frame = flatShape([[-2.0, 0], ...archPts('round', -2.0, 2.6, 4.0, 2.0, 3), [2.0, 0]]);
      k.add(frame.rotateY(Math.PI / 2).translate(W / 2 + 0.02, 0, z), 'SW_ISTRIAN');
    }
    const door = flatShape(lod ? [[-1.5, 0], [1.5, 0], [1.5, 3.6], [-1.5, 3.6]] : [[-1.5, 0], ...archPts('round', -1.5, 2.6, 3.0, 1.5, 3), [1.5, 0]]);
    k.add(door.rotateY(Math.PI / 2).translate(W / 2 + 0.04, 0, z), 'SW_DARK');
  }
  return k;
}

// ================================================================ a campanile (for the Chiesa dell'Isola)
interface TowerOpts { h: number; w: number; open?: boolean }
/** Brick shaft, open belfry (two arches a face), attic, an Istrian octagonal drum and a green cone. */
function tower(o: TowerOpts, lod: number) {
  const k = new Kit('campanile');
  const { h, w } = o, shaft = h * 0.6, bel = Math.max(5, h * 0.11), wall = 'T_BRICK';
  if (lod === 0) k.add(walls(w + 0.4, 0.8, w + 0.4), 'T_ISTRIAN');
  k.add(walls(w, shaft - (lod ? 0 : 0.8), w, 0, lod ? 0 : 0.8, 0), lod === 2 ? 'SW_BRICK' : wall);
  if (lod === 0) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.add(walls(0.8, shaft - 0.8, 0.8, sx * (w / 2 - 0.3), 0.8, sz * (w / 2 - 0.3)), wall);
    k.add(sbox(w + 0.3, 1.2, w + 0.3, 0, shaft - 1.2, 0), 'T_ARCHETTI');
    k.add(sbox(w + 0.8, 0.5, w + 0.8, 0, shaft, 0), 'SW_ISTRIAN');
  }
  if (lod === 0 && o.open) {
    const sp = (w - 0.2) / 2 - 0.9;
    for (let f = 0; f < 4; f++) { const g = new Kit(); arcade(g, 'T_ISTRIAN', 2, (w - 0.2) / 2, bel, 0.5, 'round', sp, bel * 0.55, sp / 2, 4); g.apply(M(-(w - 0.2) / 2, shaft + 0.5, w / 2 - 0.25)); g.apply(R((f * Math.PI) / 2)); k.take(g); }
    k.add(sbox(w - 1.4, 0.3, w - 1.4, 0, shaft + 0.5 + bel - 0.3, 0), 'SW_DARK');
    bell(k, w * 0.12, 0, shaft + 0.5 + bel * 0.42, 0, 6);
  } else k.add(walls(w + 0.2, bel + 0.5, w + 0.2, 0, shaft, 0), lod === 2 ? 'SW_ISTRIAN' : 'T_BELFRY');
  const y2 = shaft + 0.5 + bel;
  if (lod === 0) k.add(sbox(w + 0.6, 0.5, w + 0.6, 0, y2, 0), 'SW_ISTRIAN');
  const att = h * 0.07, y3 = y2 + 0.5 + att, rest = h - y3;
  k.add(walls(w * 0.9, att + (lod ? 0.5 : 0), w * 0.9, 0, y2 + (lod ? 0 : 0.5), 0), lod === 2 ? 'SW_BRICK' : wall);
  k.add(cyl(w * 0.36, w * 0.4, rest * 0.25, 8, 0, y3, 0, true), lod === 2 ? 'SW_ISTRIAN' : 'T_ISTRIAN');
  k.add(cone(w * 0.4, rest * (lod === 0 ? 0.67 : 0.75), 8, 0, y3 + rest * 0.25, 0), lod === 2 ? 'SW_COPPER' : 'T_COPPER');
  if (lod === 0) k.add(lathe([[0.01, 0], [0.25, 0.2], [0.01, rest * 0.08 + 0.6]], 4, 0, h - rest * 0.08 - 0.6, 0), 'SW_GOLD');
  return k;
}

// ================================================================ the Chiesa dell'Isola (SG), on San Giorgio
/** Origin at (150, 430); the Palladian front on local -z faces the Molo. The campanile stands behind
 *  the left transept, the cloister wings either side, the small lighthouse on the island's north-west
 *  corner (inside the LM box). punta.ts shifts the whole kit so its front stands on the facade line. */
export function isola(lod: number) {
  const k = new Kit('SG');
  const Z = -28;
  k.add(sboxNB(24, 26, 58, 0, 0, Z + 29), 'T_ISTRIAN');
  k.add(gable(24.6, 7, 58, 0, 26, Z + 29), lod === 2 ? 'SW_ROOF' : 'T_ROOF');
  k.add(sboxNB(52, 24, 14, 0, 0, Z + 36), 'T_ISTRIAN');
  k.add(gable(14.6, 6, 52, 0, 24, Z + 36, Math.PI / 2), lod === 2 ? 'SW_ROOF' : 'T_ROOF');
  for (const s of [-1, 1]) k.add(sboxNB(10, 15, 22, s * 17, 0, Z + 11), 'T_ISTRIAN');
  if (lod < 2) k.add(sboxNB(22, 22, 20, 0, 0, Z + 62), 'T_ISTRIAN');
  const seg = lod === 0 ? 20 : lod === 1 ? 10 : 8;
  k.add(cyl(8.6, 8.6, 9, seg, 0, 26, Z + 36, true), lod === 2 ? 'SW_ISTRIAN' : 'T_DRUMB');
  k.add(lathe(lod === 2 ? [[9.2, 0], [7.8, 6], [0.01, 12]] : [[9.2, 0], [9.0, 2.5], [7.8, 6], [5.5, 9], [2.6, 11.2], [0.01, 12]], seg, 0, 35, Z + 36), 'T_LEAD');
  if (lod < 2) {
    k.add(cyl(1.6, 1.7, 3.6, lod ? 6 : 10, 0, 46.6, Z + 36, true), 'SW_ISTRIAN');
    k.add(lathe([[1.9, 0], [1.4, 1.2], [0.01, 2.4]], lod ? 6 : 10, 0, 50.2, Z + 36), 'T_LEAD');
    if (lod === 0) statue(k, 2.4, 0, 52.4, Z + 36, 'SW_BRONZE', 5);
    else k.add(cone(0.5, 2.4, 4, 0, 52.4, Z + 36), 'SW_BRONZE');
  }
  // the white Palladian front: a giant temple front of four columns on pedestals, half-pediments over the aisles
  if (lod === 2) {
    // the front as a painted card on the nave's end
    const card = flatShape([[-17, 0], [17, 0], [17, 14.4], [12, 14.4], [12, 24], [0, 30.6], [-12, 24], [-12, 14.4], [-17, 14.4]]);
    const uv = card.getAttribute('uv') as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + 17) / 34, uv.getY(i) / 30.6);
    k.add(card.rotateY(Math.PI).translate(0, 0, Z - 0.05), 'T_PALLADIO');
  } else {
    k.add(sbox(24, 24, 0.8, 0, 0, Z - 0.4), 'T_ISTRIAN');
    for (const s of [-1, 1]) k.add(sbox(10, 14.4, 0.8, s * 17, 0, Z - 0.4), 'T_ISTRIAN');
    for (const cx of [-8.4, -2.8, 2.8, 8.4]) {
      if (lod === 0) k.add(sbox(2.4, 4, 2.0, cx, 0, Z - 1.4), 'SW_ISTRIAN');
      k.add(cyl(0.85, 0.95, lod ? 21.8 : 17.8, lod ? 6 : 10, cx, lod ? 0 : 4, Z - 1.4, true), 'SW_ISTRIAN');
    }
    k.add(sbox(24.4, 2.4, 1.8, 0, 21.8, Z - 1.3), 'SW_ISTRIAN');
    k.add(gable(25.6, 6.4, 1.8, 0, 24.2, Z - 1.3), 'SW_ISTRIAN');
    for (const s of [-1, 1]) {
      if (lod === 0) for (const cx of [13.4, 20.6]) k.add(cyl(0.55, 0.6, 12, 6, s * cx, 0, Z - 1.0, true), 'SW_ISTRIAN');
      k.add(sbox(10.4, 1.4, 1.4, s * 17, 12, Z - 1.0), 'SW_ISTRIAN');
      k.add(outline(s > 0 ? [[12, 0], [22.2, 0], [12, 3.4]] : [[-22.2, 0], [-12, 0], [-12, 3.4]], 1.4).translate(0, 13.4, Z - 1.0), 'SW_ISTRIAN');
    }
    k.add(sbox(4.2, 8, 0.3, 0, 0, Z - 0.85), 'SW_BRONZE');
    if (lod === 0) { statue(k, 2.6, 0, 30.6, Z - 1.3); for (const s of [-1, 1]) statue(k, 2.4, s * 12.4, 24.2, Z - 1.3); }
  }
  // the campanile (75 m): brick shaft, white belfry, an octagonal drum and a green cone
  const t = tower({ h: 75, w: 9, open: true }, lod);
  t.apply(M(-20, 0, Z + 62));
  k.take(t);
  // the cloister wings, low and long, hipped tile roofs
  for (const [cx, cz, ww, dd] of [[46, Z + 30, 52, 30], [-47.5, Z + 40, 49, 36]] as const) {
    k.add(lod === 2 ? walls(ww, 14, dd, cx, 0, cz) : sboxNB(ww, 14, dd, cx, 0, cz), lod === 2 ? 'SW_ISTRIAN' : 'T_RENAIS');
    k.add(hip(ww + 1, dd + 1, 4, cx, 14, cz), lod === 2 ? 'SW_ROOF' : 'T_ROOF');
  }
  // the small lighthouse on the island's north-west corner: base, shaft, gallery, glass lantern, lead cap
  if (lod < 2) {
    const lx = -66, lz = Z + 6;
    k.add(sboxNB(4, 2, 4, lx, 0, lz), 'SW_ISTRIAN');
    k.add(cyl(1.4, 1.6, 9, lod ? 6 : 10, lx, 2, lz, true), lod ? 'SW_ISTRIAN' : 'T_ISTRIAN');
    if (lod === 0) k.add(cyl(2.0, 2.0, 0.3, 10, lx, 11, lz), 'SW_IRON');
    k.add(cyl(1.0, 1.0, 1.6, lod ? 6 : 8, lx, 11.3, lz, true), 'SW_LAMP');
    k.add(cone(1.3, 1.2, lod ? 6 : 8, lx, 12.9, lz), 'SW_LEAD');
  }
  return k;
}

// ================================================================ Il Voto (GU), on the Giudecca
/** Origin at (-600, 420); the facade on local -z faces the Zattere. Two slim round turrets flank the
 *  dome: its signature. punta.ts shifts the kit so the steps' front stands on the facade line. */
export function voto(lod: number) {
  const k = new Kit('GU');
  const Z = -25, seg = lod === 0 ? 20 : lod === 1 ? 10 : 8;
  k.add(sboxNB(22, 23, 50, 0, 0, 0), 'T_ISTRIAN');
  k.add(gable(22.6, 6, 50, 0, 23, 0), lod === 2 ? 'SW_ROOF' : 'T_ROOF');
  for (const s of [-1, 1]) k.add(sboxNB(8, 14, 34, s * 15, 0, -6), 'T_ISTRIAN');
  k.add(cyl(8.4, 8.4, 8, seg, 0, 23, 12, true), lod === 2 ? 'SW_ISTRIAN' : 'T_DRUMB');
  k.add(lathe(lod === 2 ? [[9.0, 0], [7.6, 5.4], [0.01, 11]] : [[9.0, 0], [8.8, 2.2], [7.6, 5.4], [5.2, 8.4], [2.4, 10.4], [0.01, 11]], seg, 0, 31, 12), 'T_LEAD');
  k.add(cyl(1.5, 1.6, 3.2, lod ? 6 : 10, 0, 41.6, 12, true), 'SW_ISTRIAN');
  k.add(lathe([[1.8, 0], [1.3, 1.0], [0.01, 2.0]], lod ? 6 : 10, 0, 44.8, 12), 'T_LEAD');
  if (lod === 0) statue(k, 3.2, 0, 46.8, 12, 'SW_BRONZE', 5);
  else k.add(cone(0.6, 3.2, 4, 0, 46.8, 12), 'SW_BRONZE');
  for (const s of [-1, 1]) {
    const ts = lod ? 6 : 12;
    k.add(cyl(2.0, 2.1, 31, ts, s * 11.5, 0, 22, true), 'T_ISTRIAN');
    k.add(cyl(2.3, 2.3, 3.4, ts, s * 11.5, 31, 22, true), lod === 2 ? 'SW_ISTRIAN' : 'T_BELFRY');
    k.add(lathe(lod === 2 ? [[2.5, 0], [0.01, 5.2]] : [[2.5, 0], [2.2, 1.2], [1.0, 3.2], [0.01, 5.2]], ts, s * 11.5, 34.4, 22), 'T_LEAD');
    if (lod === 0) k.add(lathe([[0.01, 0], [0.35, 0.3], [0.01, 1.2]], 4, s * 11.5, 39.5, 22), 'SW_GOLD');
  }
  // the front: a broad flight of steps, a temple front, and a tall attic with a second pediment behind it
  const steps = lod ? 2 : 5, sh = lod ? 1.5 : 0.6;
  for (let st = 0; st < steps; st++) k.add(sbox(30 - st * 1.2, sh, 6 - st * 1.0, 0, st * sh, Z - 3 + st * 0.5), 'SW_ISTRIAN');
  k.add(sbox(22, 31, 0.8, 0, 0, Z - 0.4), 'T_ISTRIAN');
  k.add(gable(23, 4.6, 0.8, 0, 31, Z - 0.4), 'SW_ISTRIAN');
  if (lod < 2) {
    for (const cx of [-8.4, -2.8, 2.8, 8.4]) k.add(cyl(0.75, 0.85, 15, lod ? 6 : 10, cx, 3, Z - 1.2, true), 'SW_ISTRIAN');
    k.add(sbox(21, 2.0, 1.6, 0, 18, Z - 1.2), 'SW_ISTRIAN');
    k.add(gable(22, 5.0, 1.6, 0, 20, Z - 1.2), 'SW_ISTRIAN');
    for (const s of [-1, 1]) k.add(outline(s > 0 ? [[11, 0], [19, 0], [11, 3]] : [[-19, 0], [-11, 0], [-11, 3]], 1.0).translate(0, 14, Z - 0.6), 'SW_ISTRIAN');
    k.add(sbox(4, 7, 0.3, 0, 3, Z - 0.85), 'SW_BRONZE');
    if (lod === 0) for (const d of [-11, 0, 11]) statue(k, 2.4, d, d ? 31.2 : 35.6, Z - 0.4);
  }
  return k;
}

// ================================================================ Il Granaio (GU-mill), the brick mill
/** A 90 x 30 m red-brick block, its roofline broken by five stepped gables on the front (local -z,
 *  north) and four corner turrets, and a 58 m tower at its east end. No clock, no lettering. */
export function granaio(lod: number) {
  const k = new Kit('GU-mill');
  const x0 = -45, x1 = 36, D = 28, H = 32, cx = (x0 + x1) / 2, W = x1 - x0;
  const wall = lod === 2 ? 'SW_BRICK' : 'T_MILL';
  k.add(lod === 2 ? walls(W, H, D, cx, 0, 0) : sboxNB(W, H, D, cx, 0, 0), wall);
  k.add(hip(W + 0.6, D + 0.6, 5, cx, H, 0), lod === 2 ? 'SW_LEAD' : 'T_LEAD', '#6c7279');
  if (lod < 2) {
    k.add(sbox(W + 0.4, 0.5, D + 0.4, cx, 12, 0), 'SW_ISTRIAN');
    k.add(sbox(W + 0.4, 0.6, D + 0.4, cx, H - 0.6, 0), 'SW_ISTRIAN');
  }
  // five stepped gables along the front, standing on the eaves
  const gw = 13.4, gap = W / 5;
  const stepped: [number, number][] = [[-gw / 2, 0], [gw / 2, 0], [gw / 2, 2], [gw / 2 - 2.2, 2], [gw / 2 - 2.2, 4], [gw / 2 - 4.4, 4], [gw / 2 - 4.4, 6], [1.2, 6], [1.2, 8], [-1.2, 8], [-1.2, 6], [-gw / 2 + 4.4, 6], [-gw / 2 + 4.4, 4], [-gw / 2 + 2.2, 4], [-gw / 2 + 2.2, 2], [-gw / 2, 2]];
  for (let i = 0; i < 5; i++) {
    const gx = x0 + gap * (i + 0.5);
    if (lod === 0) k.add(outline(stepped, 0.8).translate(gx, H, -D / 2 + 0.4), wall);
    else if (lod === 1) k.add(gable(gw, 8, 0.8, gx, H, -D / 2 + 0.4), wall);
  }
  // four corner turrets with pyramid caps
  if (lod < 2) {
    for (const [tx, tz] of [[x0 + 1.2, -D / 2 + 1.2], [x1 - 1.2, -D / 2 + 1.2], [x0 + 1.2, D / 2 - 1.2], [x1 - 1.2, D / 2 - 1.2]]) {
      if (lod === 0) k.add(cyl(1.4, 1.4, 6, 8, tx, H - 2, tz, true), wall);
      k.add(pyramid(2.8, 2.8, 4, tx, lod ? H : H + 4, tz), 'SW_LEAD', '#5d636b');
    }
  }
  // the tower at the east end: brick shaft, white string courses, a steep slate pyramid, four pinnacles
  const tx = 40, tz = -4, tw = 9, th = 44;
  k.add(lod === 2 ? walls(tw, th, tw, tx, 0, tz) : sboxNB(tw, th, tw, tx, 0, tz), wall);
  if (lod < 2) for (const y of [H - 0.6, th - 0.8]) k.add(sbox(tw + 0.4, 0.6, tw + 0.4, tx, y, tz), 'SW_ISTRIAN');
  k.add(pyramid(tw - 0.6, tw - 0.6, 58 - th, tx, th, tz), lod === 2 ? 'SW_LEAD' : 'T_LEAD', '#5d636b');
  if (lod < 2) for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.add(cone(0.6, 4.5, 4, tx + sx * (tw / 2 - 0.6), th, tz + sz * (tw / 2 - 0.6)), 'SW_LEAD', '#5d636b');
  return k;
}
