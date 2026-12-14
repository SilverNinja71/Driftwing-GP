// The San Marco group's recipes (CITY.md §7, LANDMARKS §4 and §6), ported from the design's
// lm/heroes.ts and lm/kits.ts. Each builder returns a Kit in its own local frame: y 0 at the quay,
// metres, the front facing local +z unless its comment says otherwise. lod 0 = near, 1 = to the
// scenery distance, 2 = the skyline. Changes from the prototypes (to fit P1's LM boxes) are noted
// where they happen; sanmarco.ts places them.

import * as THREE from 'three';
import { Kit, box, sbox, sboxNB, cyl, lathe, pyramid, hip, archBay, archPts, archComb, arcade, outline, merlons, balustrade } from '../core/kit';

/** Rotate about y, then translate. */
export const M = (x: number, y: number, z: number, ry = 0) => new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z);
const R = (ry: number) => new THREE.Matrix4().makeRotationY(ry);

/** The city's invented emblem, a winged sea-horse in side view (snout to +x): 1.24 w x 1.55 h, base at y 0. */
export const SEAHORSE: [number, number][] = [
  [0.0, 1.55], [0.2, 1.5], [0.58, 1.42], [0.58, 1.35], [0.26, 1.33], [0.2, 1.2], [0.3, 1.02], [0.33, 0.8], [0.26, 0.56],
  [0.14, 0.42], [0.1, 0.3], [0.14, 0.22], [0.2, 0.2], [0.22, 0.14], [0.14, 0.08], [0.04, 0.08], [-0.02, 0.16], [-0.04, 0.3],
  [-0.1, 0.45], [-0.12, 0.62], [-0.1, 0.86], [-0.06, 1.0], [-0.22, 1.0], [-0.62, 1.06], [-0.3, 1.12], [-0.66, 1.24],
  [-0.3, 1.25], [-0.58, 1.42], [-0.14, 1.34], [-0.06, 1.46],
];
export function seahorse(k: Kit, h: number, cell: string, m: THREE.Matrix4, thick = 0.12) {
  const s = h / 1.55;
  k.add(outline(SEAHORSE.map(([x, y]) => [x * s, y * s] as [number, number]), thick).applyMatrix4(m), cell);
}
/** A draped figure (no attributes): a lathe about h tall. */
export function statue(k: Kit, h: number, x: number, y: number, z: number, cell = 'SW_ISTRIAN', sides = 6) {
  const s = h / 2;
  k.add(lathe([[0.34 * s, 0], [0.36 * s, 0.9 * s], [0.28 * s, 1.45 * s], [0.18 * s, 1.55 * s], [0.15 * s, 1.75 * s], [0.12 * s, 1.95 * s], [0.01, 2 * s]], sides, x, y, z), cell);
}
/** A bronze bell, mouth at y. */
function bell(k: Kit, r: number, x: number, y: number, z: number, seg = 8) {
  k.add(lathe([[r, 0], [0.92 * r, 0.15 * r], [0.62 * r, 0.6 * r], [0.55 * r, 1.2 * r], [0.35 * r, 1.45 * r], [0.02, 1.5 * r]], seg, x, y, z), 'SW_BRONZE');
}
const roundPanel = (w: number, y0: number, ys: number, segs = 8): [number, number][] =>
  [[-w / 2, y0], ...archPts('round', -w / 2, ys, w, w / 2, segs), [w / 2, y0]];

// ================================================================ Campanile d'Oro (BT)
/** 12 m square, 98.4 m to the vane. The Loggetta of the prototype is left out: it stood outside
 *  P1's 12 x 12 m box. Cornices are 12.9 m (12.6-13.2 in the prototype) for the same reason. */
export function campanile(lod: number) {
  const k = new Kit("Campanile d'Oro");
  const W = 12, by = 50.1;
  if (lod === 2) {
    k.add(sboxNB(W, 50.1, W), 'T_BRICK');
    k.add(sboxNB(W + 0.6, 9.7, W + 0.6, 0, by, 0), 'T_BELFRY');
    k.add(sboxNB(11, 7.4, 11, 0, 59.8, 0), 'T_BRICK');
    k.add(pyramid(10.4, 10.4, 25, 0, 67.2, 0), 'T_COPPER');
    k.add(box(0.2, 5, 2.4, 0, 94.9, 0), 'SW_GOLD');
    return k;
  }
  k.add(sboxNB(W + 0.8, 1.2, W + 0.8), 'T_ISTRIAN');
  k.add(sboxNB(W, 46.2, W, 0, 1.2, 0), 'T_BRICK');
  if (lod === 0) {
    // four corner piers and three pilaster strips a face
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.add(sboxNB(1.3, 46.2, 1.3, sx * 5.55, 1.2, sz * 5.55), 'T_BRICK');
    for (let f = 0; f < 4; f++) for (const t of [-2.75, 0, 2.75]) k.add(sboxNB(0.9, 46.2, 0.4, t, 1.2, W / 2 + 0.15).applyMatrix4(R((f * Math.PI) / 2)), 'T_BRICK');
  }
  k.add(sbox(W + 0.5, 2.0, W + 0.5, 0, 47.4, 0), 'T_ARCHETTI');
  k.add(sbox(W + 0.9, 0.7, W + 0.9, 0, 49.4, 0), 'T_ISTRIAN');
  // the belfry: four round arches a face, open right through, balustrades, three bells
  if (lod === 0) {
    for (let f = 0; f < 4; f++) {
      const g = new Kit();
      arcade(g, 'T_ISTRIAN', 4, (W - 0.4) / 4, 9.1, 0.7, 'round', 2.2, 5.4, 1.1, 5);
      g.apply(M(-(W - 0.4) / 2, by, W / 2 - 0.35));
      balustrade(g, W - 0.6, 0, by, W / 2 - 0.2);
      g.apply(R((f * Math.PI) / 2));
      k.take(g);
    }
    for (const s of [-1, 1]) k.add(sbox(W - 1.6, 0.4, 0.4, 0, by + 6.6, s * 1.6), 'SW_TIMBER');
    for (const s of [-1, 1]) k.add(sbox(0.4, 6.6, 0.4, s * 4.6, by, 0), 'SW_TIMBER');
    bell(k, 1.15, 0, by + 6.6 - 1.75, 0, 12); bell(k, 0.9, -2.9, by + 6.6 - 1.4, 0, 12); bell(k, 0.8, 2.9, by + 6.6 - 1.25, 0, 12);
    k.add(sbox(W - 0.8, 0.3, W - 0.8, 0, by + 8.8, 0), 'SW_DARK');
  } else k.add(sboxNB(W - 0.2, 9.1, W - 0.2, 0, by, 0), 'T_BELFRY');
  k.add(sbox(W + 0.9, 0.6, W + 0.9, 0, 59.2, 0), 'T_ISTRIAN');
  // the attic: brick, a white panel each face with a gilded winged sea-horse
  k.add(sboxNB(11, 7.4, 11, 0, 59.8, 0), 'T_BRICK');
  if (lod === 0) for (let f = 0; f < 4; f++) {
    k.add(sbox(6.4, 5.4, 0.3, 0, 60.8, 5.6).applyMatrix4(R((f * Math.PI) / 2)), 'SW_ISTRIAN');
    seahorse(k, 4.4, 'SW_GOLD', R((f * Math.PI) / 2).multiply(M(-0.1, 61.3, 5.86)), 0.12);
  }
  k.add(sbox(11.6, 0.6, 11.6, 0, 67.2, 0), 'T_ISTRIAN');
  k.add(pyramid(10.4, 10.4, 25, 0, 67.8, 0), 'T_COPPER');
  // finial: a gilt drum, an orb and the sea-horse weathervane
  k.add(cyl(0.55, 0.7, 0.8, lod ? 6 : 10, 0, 92.6, 0), 'SW_GOLD');
  k.add(lathe([[0.01, 0], [0.45, 0.15], [0.62, 0.6], [0.45, 1.05], [0.01, 1.2]], lod ? 6 : 10, 0, 93.4, 0), 'SW_GOLD');
  seahorse(k, 4.0, 'SW_GOLD', M(-0.05, 94.4, 0, Math.PI / 2), 0.18);
  return k;
}

// ================================================================ Basilica delle Cinque Cupole (BA)
/** West front on local +z (at z 30, the lower register 2.4 m proud); 58 wide, z -32 .. +32.9. */
export function basilica(lod: number) {
  const k = new Kit('Basilica delle Cinque Cupole');
  const F = 30;
  const DOMES: [number, number, number][] = [[0, -4, 1.1], [0, 13, 1], [0, -21, 1], [-17, -4, 1], [17, -4, 1]];
  const seg = lod === 0 ? 16 : lod === 1 ? 10 : 8;
  const prof: [number, number][] = lod === 2
    ? [[6.4, 0], [6.9, 3], [5.0, 7.5], [0.01, 10.8]]
    : [[6.4, 0], [6.9, 1.5], [7.0, 3.0], [6.6, 5.0], [5.6, 7.0], [4.0, 8.8], [2.2, 10.0], [0.9, 10.6], [0.01, 10.8]];
  for (const [x, z, s] of DOMES) {
    k.add(cyl(6.1 * s, 6.1 * s, 3.4, seg, x, 22, z, true), lod === 2 ? 'SW_LEAD' : 'T_DRUM');
    k.add(lathe(prof.map(([r, y]) => [r * s, y * s] as [number, number]), seg, x, 25.4, z), 'T_LEAD');
    const top = 25.4 + 10.8 * s;
    if (lod < 2) {
      k.add(cyl(0.9, 0.9, 1.8, 6, x, top - 0.2, z, true), 'SW_LEAD');
      k.add(lathe([[1.05, 0], [1.15, 0.5], [0.6, 1.3], [0.01, 1.9]], 6, x, top + 1.6, z), 'T_LEAD');
      k.add(lathe([[0.01, 0], [0.34, 0.25], [0.01, 0.6]], 6, x, top + 3.5, z), 'SW_GOLD');
      k.add(cyl(0.05, 0.08, 1.4, 3, x, top + 4.05, z, true), 'SW_GOLD');
    } else k.add(cyl(0.0001, 0.7, 4.5, 4, x, top - 0.2, z, true), 'SW_LEAD');
  }
  k.add(sboxNB(58, 22, 12, 0, 0, F - 6), lod === 2 ? 'SW_ISTRIAN' : 'T_MARBLE');
  k.add(sboxNB(50, 21, 50, 0, 0, -7), 'T_MARBLE');
  if (lod === 2) { k.add(sboxNB(58, 13.2, 2.4, 0, 0, F + 1.2), 'T_MOSAIC'); return k; }
  const bays = [9.6, 9.6, 13.2, 9.6, 9.6];
  let x = -25.8;
  for (let i = 0; i < 5; i++) {
    const w = bays[i], cx = x + w / 2, big = i === 2, sp = big ? 9.6 : 6.8;
    const lw = big ? 11 : 7.4, mos = i % 2 ? 'T_MOSAIC2' : 'T_MOSAIC';
    if (lod === 0) {
      // lower register: a deep round-arched portal, an abstract gold lunette over bronze doors, jamb columns
      k.add(archBay(w, 13.2, 2.4, 'round', sp, 7.6, sp / 2, 6).applyMatrix4(M(cx, 0, F + 1.2)), 'T_MARBLE');
      k.add(outline(roundPanel(sp, 7.6, 7.6, 6), 0.2).applyMatrix4(M(cx, 0, F + 0.12)), mos);
      k.add(sbox(sp, 7.6, 0.2, cx, 0, F + 0.12), 'SW_BRONZE');
      for (const d of [-1, 1]) k.add(cyl(0.32, 0.34, 7.6, 6, cx + d * (sp / 2 + 0.45), 0, F + 2.55, true), d > 0 ? 'SW_REDMARBLE' : 'SW_GRANITE');
      // upper register: a round lunette (the middle one glazed) under a crocketed ogee crest
      k.add(outline(roundPanel(lw, 13.6, 14.6, 8), 0.3).applyMatrix4(M(cx, 0, F + 0.15)), big ? 'SW_GLASS' : mos);
      k.add(outline(crest(lw, 14.6), 0.5).applyMatrix4(M(cx, 0, F + 0.3)), 'SW_ISTRIAN');
      const tip = 14.6 + (lw + 1.6) * 0.95;
      if (big) statue(k, 3.2, cx, tip - 0.2, F + 0.3, 'SW_GOLD', 6);
      else k.add(lathe([[0.01, 0], [0.4, 0.3], [0.01, 1.9]], 5, cx, tip - 0.3, F + 0.3), 'SW_GOLD');
    } else {
      k.add(outline(roundPanel(sp, 0, 7.6, 4), 0.3).applyMatrix4(M(cx, 0, F + 2.45)), 'SW_DARK');
      k.add(outline(roundPanel(sp - 0.4, 7.6, 7.6, 4), 0.3).applyMatrix4(M(cx, 0, F + 2.5)), mos);
      k.add(outline(crestSimple(lw, 14.6), 0.4).applyMatrix4(M(cx, 0, F + 0.3)), mos);
    }
    x += w;
  }
  if (lod === 1) k.add(sboxNB(58, 13.2, 2.4, 0, 0, F + 1.2), 'T_MARBLE');
  else for (const s of [-1, 1]) k.add(sboxNB(3.2, 13.2, 2.4, s * 27.4, 0, F + 1.2), 'T_MARBLE');
  // pinnacled tabernacles between the crests and at the corners
  for (const px of [-28.2, -16.2, -6.6, 6.6, 16.2, 28.2]) {
    k.add(sbox(1.6, 4.2, 1.6, px, 22, F + 0.3), 'SW_ISTRIAN');
    k.add(pyramid(1.5, 1.5, lod ? 3 : 4.6, px, 26.2, F + 0.3), 'SW_ISTRIAN');
  }
  if (lod === 0) {
    balustrade(k, 57.6, 0, 13.2, F + 2.25);
    // four bronze gulls on the terrace over the central portal
    for (const gx of [-4.8, -1.6, 1.6, 4.8]) gull(k, gx, 13.2, F + 1.1, gx < 0 ? 0.3 : -0.3);
    // both flanks (V8): three portals each with lunettes and crests
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
      const cz = -20 + i * 14, ry = (s * Math.PI) / 2;
      k.add(archBay(10, 12, 1.0, 'round', 7.4, 7, 3.7, 6).applyMatrix4(M(s * 25.5, 0, cz, ry)), 'T_MARBLE');
      k.add(outline(roundPanel(7.4, 7, 7, 6), 0.2).applyMatrix4(M(s * 25.1, 0, cz, ry)), 'T_MOSAIC');
      k.add(outline(crest(8, 13), 0.4).applyMatrix4(M(s * 25.3, 0, cz, ry)), 'SW_ISTRIAN');
    }
  }
  return k;
}
/** Ogee crest hugging a round lunette of width lw springing at ys: crocketed outer edge, round inner edge. */
function crest(lw: number, ys: number): [number, number][] {
  const wo = lw + 1.6, h = wo * 0.95;
  const outer = archPts('ogee', -wo / 2, ys, wo, h, 8);
  const o: [number, number][] = [];
  for (let i = 0; i < outer.length; i++) {
    o.push(outer[i]);
    const q = outer[i + 1];
    if (q && outer[i][1] > ys + h * 0.3 && q[1] > ys + h * 0.3 && i < outer.length - 2) {
      const dx = q[0] - outer[i][0], dy = q[1] - outer[i][1], L = Math.hypot(dx, dy) || 1;
      o.push([(outer[i][0] + q[0]) / 2 - (dy / L) * 0.45, (outer[i][1] + q[1]) / 2 + (dx / L) * 0.45]);
    }
  }
  const inner = archPts('round', -lw / 2 - 0.1, ys, lw + 0.2, lw / 2 + 0.1, 8).reverse();
  return [...o, ...inner];
}
function crestSimple(lw: number, ys: number): [number, number][] {
  const wo = lw + 1.6;
  return [[-wo / 2, ys - 1], ...archPts('ogee', -wo / 2, ys, wo, wo * 0.95, 4), [wo / 2, ys - 1]];
}
function gull(k: Kit, x: number, y: number, z: number, yaw: number) {
  const m = M(x, y, z, yaw);
  k.add(sbox(0.6, 1.3, 0.9).applyMatrix4(m), 'SW_ISTRIAN');
  const body = lathe([[0.01, 0], [0.22, 0.25], [0.3, 0.7], [0.24, 1.1], [0.12, 1.35], [0.14, 1.55], [0.01, 1.75]], 6).rotateX(Math.PI / 2 - 0.45).translate(0, 1.7, -0.6);
  k.add(body.applyMatrix4(m), 'SW_BRONZE');
  for (const s of [-1, 1]) k.add(outline([[0, 0], [1.3 * s, 0.7], [1.9 * s, 1.5], [1.1 * s, 1.0], [0.9 * s, 1.15], [0.35 * s, 0.45]], 0.08).applyMatrix4(M(0, 2.0, 0.1)).applyMatrix4(m), 'SW_BRONZE');
}

// ================================================================ Palazzo dei Rombi (DP)
/** Local x east, z south: 74 x 127, the Molo front the +z face, the Piazzetta front the -x face.
 *  The ceremonial balconies stand 0.5 m proud (1.6 m in the prototype) and the corner aedicules sit
 *  0.2 m in, to stay inside P1's box (+ 0.5 m). */
export function doge(lod: number) {
  const k = new Kit('Palazzo dei Rombi');
  const W = 74, D = 127, xs = -W / 2, zs = D / 2;
  if (lod === 2) {
    k.add(sboxNB(W, 14.6, D), 'T_ARCADE');
    k.add(sbox(W, 11, D, 0, 14.6, 0), 'T_DIAMOND');
    k.add(hip(W, D, 3, 0, 25.6, 0), 'SW_LEAD');
    return k;
  }
  // the portico's inner wall, set 5 m back on the two open fronts; the diamond wall rides on the arcades
  k.add(sboxNB(W - 5, 14.6, D - 5, 2.5, 0, -2.5), 'T_ISTRIAN');
  k.add(sbox(W, 11, D, 0, 14.6, 0), 'T_DIAMOND');
  k.add(sbox(W + 0.6, 0.6, D + 0.6, 0, 25.6, 0), 'T_ISTRIAN');
  k.add(hip(W - 2, D - 2, 3.2, 0, 26.2, 0), 'T_LEAD');
  const fronts = [{ o: [xs, zs], yaw: 0, n: 17, len: W }, { o: [xs, -zs], yaw: -Math.PI / 2, n: 29, len: D }];
  for (const f of fronts) {
    const { len, n } = f, bay = len / n, g = new Kit();
    if (lod === 0) {
      // lower arcade: stout round columns under pointed arches
      g.add(archComb(n, bay, 3.4, 0.9, 'pointed', bay - 1.1, 0, 2.6, 4).translate(0, 4.4, -0.45), 'T_ISTRIAN');
      for (let i = 0; i <= n; i++) {
        const cx = Math.min(len - 0.55, Math.max(0.55, bay * i));
        g.add(cyl(0.5, 0.55, 4.0, 8, cx, 0, -0.45, true), 'SW_ISTRIAN');
        g.add(cyl(0.85, 0.55, 0.45, 4, cx, 3.95, -0.45, true), 'SW_ISTRIAN');
      }
      g.add(sbox(len, 0.6, 5, len / 2, 7.4, -2.5), 'SW_ISTRIAN');
      // upper loggia: twice as many slim columns under the tracery band
      const n2 = n * 2, b2 = len / n2;
      for (let i = 0; i <= n2; i++) g.add(cyl(0.2, 0.22, 3.8, 5, Math.min(len - 0.25, Math.max(0.25, b2 * i)), 8.0, -0.5, true), 'SW_ISTRIAN');
      g.add(sbox(len, 2.8, 0.5, len / 2, 11.8, -0.5), 'T_LOGGIA');
      g.add(sbox(len, 3.8, 0.2, len / 2, 8.0, -4.4), 'SW_DARK');
      balustrade(g, len, len / 2, 8.0, -0.15, 0, 1.0);
      g.add(merlons(len, 1.6, 1.7, 0, 2).applyMatrix4(M(0, 26.2, 0.05)), 'SW_ISTRIAN');
    } else {
      g.add(sbox(len, 7.8, 0.6, len / 2, 0, -0.3), 'T_ARCADE');
      g.add(sbox(len, 6.8, 0.6, len / 2, 7.8, -0.3), 'T_LOGGIA');
      g.add(merlons(len, 3.2, 1.5, 0, 0).applyMatrix4(M(0, 26.2, 0.05)), 'SW_ISTRIAN');
    }
    g.apply(M(f.o[0], 0, f.o[1], f.yaw));
    k.take(g);
  }
  // the great pointed windows of the diamond wall, irregularly spaced
  const win = (m: THREE.Matrix4) => k.add(sbox(3.4, 6.6, 0.2, 0, 16.0, 0).applyMatrix4(m), 'T_DOGE_WIN');
  for (const wx of [-29, -18, 10, 21, 31]) win(M(wx, 0, zs + 0.06));
  for (const wz of [-52, -38, -24, -10, 22, 36, 50]) win(M(xs - 0.06, 0, wz, -Math.PI / 2));
  // the balconied ceremonial window on each front
  for (const [cx, cz, yaw] of [[-4, zs, 0], [xs, 8, -Math.PI / 2]] as const) {
    const g = new Kit();
    g.add(sbox(6.6, 0.4, 0.5, 0, 15.0, 0.25), 'SW_ISTRIAN');
    if (lod === 0) {
      g.add(archBay(6.4, 10.2, 0.4, 'pointed', 3.6, 3.4, 3.2, 4).applyMatrix4(M(0, 15.4, 0.2)), 'SW_ISTRIAN');
      g.add(sbox(3.6, 6.6, 0.1, 0, 15.4, 0.06), 'SW_GLASS');
      for (const d of [-1, 1]) g.add(pyramid(0.5, 0.5, 3.6, d * 3.0, 25.6, 0.2), 'SW_ISTRIAN');
      statue(g, 2.6, 0, 25.6, 0.0);
    } else g.add(sbox(6.4, 10.2, 0.4, 0, 15.4, 0.2), 'T_DOGE_WIN');
    g.apply(M(cx, 0, cz, yaw));
    k.take(g);
  }
  if (lod === 0) {
    for (const [cx, cz] of [[xs + 0.2, zs - 0.2], [xs + 0.2, -zs + 0.2], [-xs - 0.2, zs - 0.2]]) {
      k.add(sbox(1.3, 2.6, 1.3, cx, 26.2, cz), 'SW_ISTRIAN');
      k.add(pyramid(1.2, 1.2, 3.0, cx, 28.8, cz), 'SW_ISTRIAN');
    }
    k.add(sbox(0.3, 11, D - 4, -xs + 0.15, 14.6, 0), 'T_RENAIS');
  }
  return k;
}

// ================================================================ the two columns (C1, C2)
/** The steps are 4 m square at the foot (5.2 m in the prototype) to fit P1's 3 m boxes (+ 0.5 m). */
export function column(kind: 'helmsman' | 'seahorse', lod: number) {
  const k = new Kit(kind === 'helmsman' ? 'Colonna del Timoniere' : 'Colonna del Cavalluccio');
  const seg = lod ? 8 : 12;
  for (let s = 0; s < 3; s++) k.add(cyl(2.0 - s * 0.35, 2.0 - s * 0.35, 0.5, 8, 0, s * 0.5, 0, true), 'SW_ISTRIAN');
  k.add(lathe([[1.25, 0], [1.2, 0.6], [1.0, 1.0], [0.95, 1.6]], seg, 0, 1.5, 0), 'SW_ISTRIAN');
  k.add(cyl(0.72, 0.85, 12.2, seg, 0, 3.1, 0, true), kind === 'helmsman' ? 'SW_GRANITE' : 'SW_REDMARBLE');
  k.add(lathe([[0.75, 0], [1.2, 0.9], [1.3, 1.3]], seg, 0, 15.3, 0), 'SW_ISTRIAN');
  k.add(sbox(2.7, 0.6, 2.7, 0, 16.6, 0), 'SW_ISTRIAN');
  if (kind === 'seahorse') seahorse(k, 3.6, 'SW_GOLD', M(-0.15, 17.2, 0, Math.PI / 2), 0.35);
  else {
    statue(k, 3.0, 0, 17.2, 0, 'SW_BRONZE', lod ? 5 : 8);
    k.add(new THREE.TorusGeometry(0.75, 0.08, 3, lod ? 8 : 12).translate(0.9, 18.4, 0), 'SW_BRONZE');
  }
  return k;
}

// ================================================================ Torre dell'Ora (CT)
/** Front on +z (the Piazza). The wings are 3 m wide at x ±6 (5 m at ±7 in the prototype) to fit
 *  P1's 14 m box, and the bell frame rises to 32 m (§7's height). */
export function torreOra(lod: number) {
  const k = new Kit("Torre dell'Ora");
  k.add(sboxNB(9, 25, 8), 'T_ISTRIAN');
  if (lod === 2) {
    k.add(box(0.5, 7, 0.5, 0, 28.5, 0), 'SW_BRONZE');
    return k;
  }
  for (const s of [-1, 1]) {
    k.add(sboxNB(3, 16, 7, s * 6, 0, -0.5), 'T_RENAIS', '#c08070');
    if (lod === 0) balustrade(k, 2.8, s * 6, 16, 2.9);
  }
  if (lod === 0) k.add(archBay(9, 8, 0.6, 'round', 5, 5, 2.5, 6).applyMatrix4(M(0, 0, 4.2)), 'T_ISTRIAN');
  k.add(sbox(5, 7.5, 0.2, 0, 0, 4.05), 'SW_DARK');
  k.add(sbox(7.6, 7.6, 0.3, 0, 9.6, 4.15), 'SW_ISTRIAN');
  k.add(new THREE.CircleGeometry(3.3, lod ? 16 : 24).translate(0, 13.4, 4.32), 'T_CLOCK');
  k.add(sbox(3, 3, 0.4, 0, 17.8, 4.1), 'SW_BLUE');
  k.add(new THREE.CircleGeometry(1.1, 12).translate(0, 19.3, 4.33), 'SW_GOLD');
  k.add(sbox(7, 3.2, 0.2, 0, 21.3, 4.1), 'T_MOSAIC2');
  if (lod === 0) balustrade(k, 9, 0, 25, 3.8);
  for (const s of [-1, 1]) k.add(sbox(0.4, 6.6, 0.4, s * 1.7, 25, 0), 'SW_IRON');
  k.add(sbox(3.8, 0.4, 0.5, 0, 31.6, 0), 'SW_IRON');
  bell(k, 1.6, 0, 27.8, 0, lod ? 8 : 12);
  // the two bronze bell-ringers with hammers
  for (const s of [-1, 1]) {
    statue(k, 2.8, s * 3.1, 25, 0, 'SW_BRONZE', 6);
    k.add(box(0.15, 1.6, 0.15, s * 2.6, 27.6, 0), 'SW_BRONZE');
  }
  return k;
}

// ================================================================ Portici (PN, PS): one module per 2.8 m arch
/** A run of `n` round-arched bays along +x from 0, the arcade front at z 0 facing +z, depth d, height h. */
export function procuratie(n: number, h: number, lod: number, d = 12) {
  const k = new Kit('Portici');
  const bay = 2.8, len = n * bay, gh = 7;
  if (lod === 2) { k.add(sboxNB(len, h, d, len / 2, 0, -d / 2), 'T_PROC_UP'); return k; }
  k.add(sboxNB(len, gh, d - 5, len / 2, 0, -(d - 5) / 2 - 5), lod ? 'T_ARCADE_R' : 'T_SHOPS');
  if (lod === 0) {
    // a real portico: one comb outline for the arches, 5 m deep, warm cafes behind
    k.add(archComb(n, bay, gh, 0.8, 'round', 1.9, 3.9, 0.95, 3).translate(0, 0, -0.4), 'T_ISTRIAN');
    k.add(sbox(len, 0.4, 5, len / 2, gh - 0.4, -2.5), 'SW_DARK');
  } else k.add(sbox(len, gh, 0.4, len / 2, 0, -0.2), 'T_ARCADE_R');
  k.add(sbox(len, h - gh, d, len / 2, gh, -d / 2), 'T_PROC_UP');
  k.add(sbox(len, 0.7, d + 0.6, len / 2, h, -d / 2), 'SW_ISTRIAN');
  if (lod === 0) k.add(merlons(len, 2.8, 1.1, 0, 0).translate(0, h + 0.7, 0.3), 'SW_ISTRIAN');
  return k;
}

// ================================================================ Arco della Sera (AR)
/** The west wing across the road: 96 m along local x, 22 m deep (z), 20 m tall, one round arch
 *  26 m wide springing at 4.5 m with an 8 m rise (12.5 m clear over the quay) at x 0. The Piazza face
 *  (+z) carries the Portici's arcade band over its piers. */
export function arco(lod: number) {
  const k = new Kit('Arco della Sera');
  const L = 96, D = 22, H = 19.2, SP = 26;
  k.add(archBay(L, H, D, 'round', SP, 4.5, 8, lod === 0 ? 10 : lod === 1 ? 4 : 3), lod === 2 ? 'T_PROC_UP' : 'T_RENAIS', lod === 2 ? undefined : '#e6dccb');
  k.add(sbox(L + 0.6, 0.8, D + 0.6, 0, H, 0), 'SW_ISTRIAN');
  if (lod === 2) return k;
  const pier = (L - SP) / 2, pc = SP / 2 + pier / 2;
  for (const s of [-1, 1]) {
    // the Piazza face: the arcade band and the upper storeys, laid on the plain wall
    k.add(sbox(pier, 7, 0.2, s * pc, 0, D / 2 + 0.1), 'T_ARCADE_R');
    k.add(sbox(pier, H - 7.6, 0.2, s * pc, 7.6, D / 2 + 0.1), 'T_PROC_UP');
  }
  if (lod === 1) return k;
  // the archivolt: an Istrian ring round the opening on both faces
  const ring = archPts('round', -SP / 2, 4.5, SP, 8, 10);
  const outer = ring.map(([x, y]) => [x * 1.08, 4.5 + (y - 4.5) * 1.12] as [number, number]);
  const band: [number, number][] = [[-SP / 2 * 1.08, 0], ...outer, [SP / 2 * 1.08, 0], [SP / 2, 0], ...ring.slice().reverse(), [-SP / 2, 0]];
  for (const s of [-1, 1]) k.add(outline(band, 0.3).translate(0, 0, s * (D / 2 + 0.15)), 'SW_ISTRIAN');
  return k;
}

// ================================================================ Libreria (LI) and the Mint
/** Built along +x from 0 (32 bays of 3.7 m), the front at z 0 facing +z, 18 m deep. */
export function libreria(lod: number, n = 32) {
  const k = new Kit('Libreria');
  const bay = 3.7, len = n * bay, d = 18;
  if (lod === 2) { k.add(sboxNB(len, 19, d, len / 2, 0, -d / 2), 'T_LIB'); return k; }
  k.add(sboxNB(len, 9, d - 4, len / 2, 0, -(d - 4) / 2 - 4), 'T_SHOPS');
  if (lod === 0) {
    k.add(archComb(n, bay, 9, 1.0, 'round', 2.5, 5.2, 1.25, 4).translate(0, 0, -0.5), 'T_ISTRIAN');
    for (let i = 0; i <= n; i++) k.add(sbox(0.7, 5.6, 0.4, Math.min(len - 0.35, Math.max(0.35, i * bay)), 0, 0.2), 'SW_ISTRIAN');
    k.add(sbox(len, 0.5, 4, len / 2, 8.5, -2), 'SW_DARK');
  } else k.add(sbox(len, 9, 0.5, len / 2, 0, -0.25), 'T_ARCADE_R');
  k.add(sbox(len, 8.6, d, len / 2, 9, -d / 2), 'T_LIB');
  k.add(sbox(len + 0.6, 1.2, d + 0.6, len / 2, 17.6, -d / 2), 'SW_ISTRIAN');
  if (lod === 0) {
    balustrade(k, len, len / 2, 18.8, 0.1);
    for (let i = 0; i <= n; i++) {
      const px = Math.min(len - 0.35, Math.max(0.35, i * bay));
      k.add(pyramid(0.7, 0.7, 2.2, px, 18.8, 0.1), 'SW_ISTRIAN');
      if (i % 2) statue(k, 2.2, px, 18.8, 0.1);
    }
  }
  k.add(hip(len, d, 3, len / 2, 18.8, -d / 2), lod ? 'SW_LEAD' : 'T_LEAD');
  return k;
}
/** The Mint: a rusticated Istrian block w x d, 18 m to its cornice, flat roof, centred on the origin. */
export function mint(lod: number, w = 38, d = 60) {
  const k = new Kit('the Mint');
  if (lod === 2) { k.add(sboxNB(w, 18, d), 'SW_ISTRIAN'); return k; }
  k.add(sboxNB(w, 17.2, d), 'T_RUSTIC');
  k.add(sbox(w + 0.6, 0.8, d + 0.6, 0, 17.2, 0), 'SW_ISTRIAN');
  if (lod === 0) k.add(sbox(w + 0.4, 0.5, d + 0.4, 0, 6.2, 0), 'SW_ISTRIAN');
  return k;
}

// ================================================================ the prison block (PR)
/** 60 x 100 m, 20 m to the roof ridge; a 7-bay portico on the Riva front (+z), rusticated storeys, a lead roof. */
export function prigioni(lod: number) {
  const k = new Kit('the prison block');
  const W = 60, D = 100, bay = 5.6, nb = 7, pw = nb * bay, fz = D / 2;
  if (lod === 2) {
    k.add(sboxNB(W, 17.3, D), 'T_RUSTIC');
    k.add(hip(W - 1, D - 1, 2.7, 0, 17.3, 0), 'SW_LEAD');
    return k;
  }
  // ground storey: the portico recessed 4 m in the middle of the Riva front
  k.add(sboxNB(W, 7, D - 4, 0, 0, -2), 'T_RUSTIC');
  for (const s of [-1, 1]) k.add(sboxNB((W - pw) / 2, 7, 4, s * (pw + (W - pw) / 2) / 2, 0, fz - 2), 'T_RUSTIC');
  if (lod === 0) {
    k.add(archComb(nb, bay, 7, 0.8, 'round', 3.6, 4.2, 1.8, 3).translate(-pw / 2, 0, fz - 0.4), 'T_ISTRIAN');
    for (let i = 0; i <= nb; i++) k.add(cyl(0.34, 0.4, 6.4, 8, -pw / 2 + Math.min(pw - 0.5, Math.max(0.5, i * bay)), 0, fz - 0.45, true), 'SW_ISTRIAN');
    k.add(sbox(pw, 0.4, 4, 0, 6.6, fz - 2), 'SW_DARK');
  } else k.add(sbox(pw, 7, 0.4, 0, 0, fz - 0.2), 'T_ARCADE_R');
  k.add(sbox(W, 9.5, D, 0, 7, 0), 'T_RUSTIC');
  k.add(sbox(W + 0.6, 0.8, D + 0.6, 0, 16.5, 0), 'SW_ISTRIAN');
  k.add(hip(W - 1, D - 1, 2.7, 0, 17.3, 0), lod ? 'SW_LEAD' : 'T_LEAD');
  return k;
}

// ================================================================ flagstaffs (FL) and the lions (LN)
/** A bronze flagstaff on a cast pedestal, 24 m with its gilt finial. No banner: P8's pennant extra flies those. */
export function flagstaff(lod: number) {
  const k = new Kit('flagstaff');
  k.add(lathe([[1.1, 0], [1.0, 0.8], [0.7, 1.4], [0.5, 2.6], [0.3, 3.0]], lod ? 6 : 10), 'SW_BRONZE');
  k.add(cyl(0.12, 0.2, 20.6, lod ? 4 : 6, 0, 3.0, 0, true), 'SW_IRON');
  k.add(lathe([[0.01, 0], [0.2, 0.15], [0.01, 0.4]], lod ? 4 : 6, 0, 23.6, 0), 'SW_GOLD');
  return k;
}
/** A crouching red-marble lion, wingless, on a low Istrian plinth (children ride it). */
export function leoncino(lod: number) {
  const k = new Kit('leoncino');
  k.add(sbox(2.6, 0.5, 1.0), 'SW_ISTRIAN');
  k.add(lathe([[0.01, 0], [0.42, 0.3], [0.48, 1.1], [0.36, 1.8], [0.01, 2.0]], lod ? 5 : 8).rotateZ(Math.PI / 2).translate(1.0, 0.85, 0), 'SW_REDMARBLE');
  k.add(lathe([[0.01, 0], [0.38, 0.15], [0.42, 0.45], [0.3, 0.72], [0.01, 0.8]], lod ? 5 : 8, -0.85, 0.95, 0), 'SW_REDMARBLE');
  return k;
}
