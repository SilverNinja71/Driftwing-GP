// Venice hero and major landmarks (prototype recipes). Local frames: origin at the footprint centre on the quay
// (y 0 = QUAY_Y), main front on +z unless said otherwise. lod 0 = near (under ~220 m on Medium), 1 = mid (to the
// scenery distance), 2 = skyline (beyond it, always drawn).
import * as THREE from 'three';
import { Kit, box, sbox, sboxNB, walls, cyl, cone, lathe, pyramid, gable, hip, archBay, archPts, archComb, arcade, outline, merlons, balustrade } from './kit';

export const M = (x: number, y: number, z: number, ry = 0) => new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z);
const R = (ry: number) => new THREE.Matrix4().makeRotationY(ry);

/** The city's emblem, a winged sea-horse in side view (snout to +x): 1.24 w x 1.55 h, base at y 0. */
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
/** Bell (bronze), mouth at y. */
function bell(k: Kit, r: number, x: number, y: number, z: number, seg = 8) {
  k.add(lathe([[r, 0], [0.92 * r, 0.15 * r], [0.62 * r, 0.6 * r], [0.55 * r, 1.2 * r], [0.35 * r, 1.45 * r], [0.02, 1.5 * r]], seg, x, y, z), 'SW_BRONZE');
}
const roundPanel = (w: number, y0: number, ys: number, segs = 8): [number, number][] =>
  [[-w / 2, y0], ...archPts('round', -w / 2, ys, w, w / 2, segs), [w / 2, y0]];

// ================================================================ Campanile d'Oro (BT)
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
    // five pilaster strips a face: four shared corner piers and three between, joined by arches in the frieze
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.add(sboxNB(1.3, 46.2, 1.3, sx * 5.55, 1.2, sz * 5.55), 'T_BRICK');
    for (let f = 0; f < 4; f++) for (const t of [-2.75, 0, 2.75]) k.add(sboxNB(0.9, 46.2, 0.4, t, 1.2, W / 2 + 0.15).applyMatrix4(R((f * Math.PI) / 2)), 'T_BRICK');
  }
  k.add(sbox(W + 0.5, 2.0, W + 0.5, 0, 47.4, 0), 'T_ARCHETTI');
  k.add(sbox(W + 1.2, 0.7, W + 1.2, 0, 49.4, 0), 'T_ISTRIAN');
  // the belfry: four round arches a face, open right through (sky shows between the bells), balustrades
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
    bell(k, 1.15, 0, by + 6.6 - 1.75, 0); bell(k, 0.9, -2.9, by + 6.6 - 1.4, 0); bell(k, 0.8, 2.9, by + 6.6 - 1.25, 0);
    k.add(sbox(W - 0.8, 0.3, W - 0.8, 0, by + 8.8, 0), 'SW_DARK');
  } else k.add(sboxNB(W - 0.2, 9.1, W - 0.2, 0, by, 0), 'T_BELFRY');
  k.add(sbox(W + 1.0, 0.6, W + 1.0, 0, 59.2, 0), 'T_ISTRIAN');
  // the attic: brick cube, a white panel each face with a gilded winged sea-horse (where the original has its lions)
  k.add(sboxNB(11, 7.4, 11, 0, 59.8, 0), 'T_BRICK');
  if (lod === 0) for (let f = 0; f < 4; f++) {
    k.add(sbox(6.4, 5.4, 0.3, 0, 60.8, 5.6).applyMatrix4(R((f * Math.PI) / 2)), 'SW_ISTRIAN');
    seahorse(k, 4.4, 'SW_GOLD', R((f * Math.PI) / 2).multiply(M(-0.1, 61.3, 5.86)), 0.12);
  }
  k.add(sbox(11.6, 0.6, 11.6, 0, 67.2, 0), 'T_ISTRIAN');
  k.add(pyramid(10.4, 10.4, 25, 0, 67.8, 0), 'T_COPPER');
  // finial: a gilt drum, an orb and the winged sea-horse weathervane (it turns slowly with the wind in the shader)
  k.add(cyl(0.55, 0.7, 0.8, lod ? 6 : 10, 0, 92.6, 0), 'SW_GOLD');
  k.add(lathe([[0.01, 0], [0.45, 0.15], [0.62, 0.6], [0.45, 1.05], [0.01, 1.2]], lod ? 6 : 10, 0, 93.4, 0), 'SW_GOLD');
  seahorse(k, 4.0, 'SW_GOLD', M(-0.05, 94.4, 0, Math.PI / 2), 0.18);
  // the Loggetta: a three-arch red-and-white marble loggia on the east face (local +x)
  const g = new Kit();
  if (lod === 0) {
    arcade(g, 'SW_REDMARBLE', 3, 4.4, 8.4, 0.9, 'round', 2.6, 3.8, 1.3, 5);
    g.apply(M(-6.6, 0, 0));
    for (let i = 0; i <= 3; i++) for (const d of [-0.55, 0.55]) g.add(cyl(0.22, 0.24, 7.0, 8, -6.6 + i * 4.4 + (i === 0 ? 0.7 : i === 3 ? -0.7 : d), 0, 0.75), 'SW_ISTRIAN');
    g.add(sbox(13.8, 0.6, 3.4, 0, 8.4, -1.2), 'SW_ISTRIAN');
    balustrade(g, 13.6, 0, 9.0, 0.3);
    g.add(sbox(13.2, 8.4, 2.6, 0, 0, -1.75), 'SW_DARK');
    for (let st = 0; st < 3; st++) g.add(sbox(14.4, 0.3, 1.2 - st * 0.35, 0, st * 0.3, 1.3), 'SW_ISTRIAN');
  } else g.add(sbox(13.8, 9.6, 3.4, 0, 0, -1.2), 'SW_REDMARBLE');
  g.apply(M(W / 2 + 2.6, 0, 0, Math.PI / 2));
  k.take(g);
  return k;
}

// ================================================================ Basilica delle Cinque Cupole (BA)
/** West front on local +z (place with yaw -PI/2 so it faces the Piazza); local x 58 wide, z -32..+32.4. */
export function basilica(lod: number) {
  const k = new Kit('Basilica delle Cinque Cupole');
  const F = 30; // the upper register's face; the lower register stands 2.4 m proud of it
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
    } else k.add(cone(0.7, 4.5, 4, x, top - 0.2, z), 'SW_LEAD');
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
      // lower register: a deep round-arched portal; a gold lunette over a bronze door; marble columns either side
      k.add(archBay(w, 13.2, 2.4, 'round', sp, 7.6, sp / 2, 6).applyMatrix4(M(cx, 0, F + 1.2)), 'T_MARBLE');
      k.add(outline(roundPanel(sp, 7.6, 7.6, 6), 0.2).applyMatrix4(M(cx, 0, F + 0.12)), mos);
      k.add(sbox(sp, 7.6, 0.2, cx, 0, F + 0.12), 'SW_BRONZE');
      for (const d of [-1, 1]) k.add(cyl(0.32, 0.34, 7.6, 6, cx + d * (sp / 2 + 0.45), 0, F + 2.7, true), d > 0 ? 'SW_REDMARBLE' : 'SW_GRANITE');
      // upper register: a round lunette in gold (the middle one is the great window) under an ogee crest with crockets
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
    // four bronze gulls on the terrace over the central portal (the originals there are horses)
    for (const gx of [-4.8, -1.6, 1.6, 4.8]) gull(k, gx, 13.2, F + 1.1, gx < 0 ? 0.3 : -0.3);
    // both flanks: the north one (local -x) on the Leoncini road, the south one (local +x) seen up the Piazzetta
    // from the grid: three portals with lunettes and crests each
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

// ================================================================ Palazzo del Doge (DP)
/** Local x east, z south, no turn: 74 x 127, the Molo front is the +z face and the Piazzetta front the -x face. */
export function doge(lod: number) {
  const k = new Kit('Palazzo del Doge');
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
      // lower arcade: stout round columns (no bases) under pointed arches, 17 on the Molo, 29 on the Piazzetta
      g.add(archComb(n, bay, 3.4, 0.9, 'pointed', bay - 1.1, 0, 2.6, 4).translate(0, 4.4, -0.45), 'T_ISTRIAN');
      for (let i = 0; i <= n; i++) {
        const cx = Math.min(len - 0.55, Math.max(0.55, bay * i));
        g.add(cyl(0.5, 0.55, 4.0, 8, cx, 0, -0.45, true), 'SW_ISTRIAN');
        g.add(cyl(0.85, 0.55, 0.45, 4, cx, 3.95, -0.45, true).rotateY(0), 'SW_ISTRIAN');
      }
      g.add(sbox(len, 0.6, 5, len / 2, 7.4, -2.5), 'SW_ISTRIAN');
      // upper loggia: twice as many slim columns under the tracery band (arch heads and quatrefoils, painted)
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
  // the great pointed windows of the diamond wall, and the balconied ceremonial window on each front
  const win = (m: THREE.Matrix4) => k.add(sbox(3.4, 6.6, 0.2, 0, 16.0, 0).applyMatrix4(m), 'T_DOGE_WIN');
  for (const wx of [-29, -18, 10, 21, 31]) win(M(wx, 0, zs + 0.06));
  for (const wz of [-52, -38, -24, -10, 22, 36, 50]) win(M(xs - 0.06, 0, wz, -Math.PI / 2));
  for (const [cx, cz, yaw] of [[-4, zs, 0], [xs, 8, -Math.PI / 2]] as const) {
    const g = new Kit();
    g.add(sbox(6.6, 0.4, 1.6, 0, 15.0, 0.8), 'SW_ISTRIAN');
    if (lod === 0) {
      g.add(archBay(6.4, 10.2, 0.7, 'pointed', 3.6, 3.4, 3.2, 4).applyMatrix4(M(0, 15.4, 0.35)), 'SW_ISTRIAN');
      g.add(sbox(3.6, 6.6, 0.1, 0, 15.4, 0.06), 'SW_GLASS');
      for (const d of [-1, 1]) g.add(pyramid(0.7, 0.7, 3.6, d * 3.0, 25.6, 0.35), 'SW_ISTRIAN');
      statue(g, 2.6, 0, 25.6, 0.35);
    } else g.add(sbox(6.4, 10.2, 0.6, 0, 15.4, 0.3), 'T_DOGE_WIN');
    g.apply(M(cx, 0, cz, yaw));
    k.take(g);
  }
  if (lod === 0) {
    for (const [cx, cz] of [[xs, zs], [xs, -zs], [-xs, zs]]) {
      k.add(sbox(1.3, 2.6, 1.3, cx, 26.2, cz), 'SW_ISTRIAN');
      k.add(pyramid(1.2, 1.2, 3.0, cx, 28.8, cz), 'SW_ISTRIAN');
    }
    k.add(sbox(0.3, 11, D - 4, -xs + 0.15, 14.6, 0), 'T_RENAIS');
  }
  return k;
}

// ================================================================ Santa Maria della Bonaccia (SA)
/** Octagon centre at the origin; the triumphal-arch main front faces +x (the Grand Canal); the second dome and the
 *  twin campanili stand behind it on -x. Place the origin at (-437, 105). */
export function bonaccia(lod: number) {
  const k = new Kit('Santa Maria della Bonaccia');
  const RO = 19.5, AP = RO * Math.cos(Math.PI / 8);
  const oct = (r: number) => Array.from({ length: 8 }, (_, i) => { const a = (i + 0.5) * (Math.PI / 4); return [r * Math.cos(a), r * Math.sin(a)] as [number, number]; });
  const prism = (r: number, h: number, y: number, cell: string) => {
    const p = oct(r), s = new THREE.Shape(); s.moveTo(p[0][0], -p[0][1]); for (const q of p.slice(1)) s.lineTo(q[0], -q[1]); s.closePath();
    k.add(new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y, 0), cell);
  };
  const seg = lod === 0 ? 24 : lod === 1 ? 16 : 10;
  prism(RO, 21, 0, 'T_ISTRIAN');
  if (lod < 2) prism(RO + 0.5, 0.8, 20.6, 'SW_ISTRIAN');
  k.add(cyl(12.6, 12.6, 11, seg, 0, 21, 0, true), lod === 2 ? 'SW_ISTRIAN' : 'T_DRUMB');
  const dome: [number, number][] = lod === 2 ? [[13.3, 0], [12, 8.5], [7, 13.8], [0.01, 16.2]]
    : [[13.3, 0], [13.4, 2], [13.0, 5], [11.9, 8.5], [9.8, 11.5], [7, 13.8], [4, 15.3], [2.2, 15.9], [0.01, 16.2]];
  k.add(cyl(13.4, 13.4, 0.8, seg, 0, 31.6, 0, true), 'SW_ISTRIAN');
  k.add(lathe(dome, seg, 0, 32, 0), 'T_LEAD');
  k.add(cyl(3.0, 3.2, 5.5, lod ? 8 : 12, 0, 47.6, 0, true), lod === 2 ? 'SW_ISTRIAN' : 'T_DRUMB');
  k.add(lathe([[3.5, 0], [3.0, 1.6], [1.6, 3.2], [0.01, 3.9]], lod ? 8 : 12, 0, 53.1, 0), 'T_LEAD');
  k.add(lathe([[0.01, 0], [0.5, 0.4], [0.35, 1.4], [0.6, 2.2], [0.01, 3.0]], 6, 0, 56.9, 0), 'SW_GOLD');
  statue(k, 3.0, 0, 59.8, 0, 'SW_BRONZE', 5);
  // behind: the choir with the second, smaller dome, and the twin slim campanili
  k.add(sboxNB(16, 18, 26, -26, 0, 0), 'T_ISTRIAN');
  k.add(cyl(7.0, 7.0, 5, lod ? 10 : 16, -26, 18, 0, true), lod === 2 ? 'SW_ISTRIAN' : 'T_DRUMB');
  k.add(lathe([[7.4, 0], [6.8, 3], [4.2, 6.6], [0.01, 8.2]], lod ? 10 : 16, -26, 23, 0), 'T_LEAD');
  k.add(lathe([[1.0, 0], [0.9, 1.4], [0.01, 3.2]], 6, -26, 31, 0), 'T_LEAD');
  for (const s of [-1, 1]) {
    k.add(sboxNB(4.2, 32, 4.2, -33, 0, s * 10.5), 'T_ISTRIAN');
    k.add(sboxNB(4.6, 4.4, 4.6, -33, 32, s * 10.5), lod === 2 ? 'SW_ISTRIAN' : 'T_BELFRY');
    k.add(lathe([[2.5, 0], [2.3, 1.4], [1.2, 2.9], [0.01, 4.8]], 8, -33, 36.4, s * 10.5), 'T_LEAD');
    k.add(lathe([[0.01, 0], [0.3, 0.3], [0.01, 1.4]], 4, -33, 41.1, s * 10.5), 'SW_GOLD');
  }
  if (lod === 2) return k;
  // sixteen scroll buttresses, paired on each side of the octagon, with a statue on every other one
  const scroll: [number, number][] = lod === 0
    ? [[-0.4, 0], [5.0, 0], [5.6, 0.6], [5.6, 1.5], [4.9, 2.1], [4.1, 1.8], [3.9, 1.1], [3.4, 2.2], [2.6, 4.6], [1.6, 7.0], [0.6, 9.2], [-0.4, 10.2]]
    : [[-0.4, 0], [5.4, 0], [5.4, 1.8], [3.2, 2.8], [1.4, 7.4], [-0.4, 10.2]];
  for (let i = 0; i < 16; i++) {
    const a = ((Math.floor(i / 2) + 1) * Math.PI) / 4 + (i % 2 ? 0.16 : -0.16);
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
      g.add(archBay(13, 22, 1.4, 'round', 6.2, 11, 3.1, lod ? 4 : 6), 'T_ISTRIAN');
      g.add(sbox(6.2, 14, 0.2, 0, 0, -0.75), 'SW_DARK');
      for (const d of [-5.2, -3.2, 3.2, 5.2]) g.add(cyl(0.55, 0.6, 15, lod ? 6 : 8, d, 0, 1.0, true), 'SW_ISTRIAN');
      g.add(sbox(13.6, 1.6, 1.8, 0, 15, 0.6), 'SW_ISTRIAN');
      g.add(gable(14, 3.4, 1.6, 0, 22, 0.3), 'SW_ISTRIAN');
      if (lod === 0) { for (const d of [-6.4, 0, 6.4]) statue(g, 2.8, d, d ? 22 : 25.3, 0.4); }
      for (let st = 0; st < 4; st++) g.add(sbox(18 - st * 1.4, 0.45, 4 - st * 0.9, 0, st * 0.45, 3 - st * 0.45), 'SW_ISTRIAN');
    } else if (lod === 0) {
      g.add(sbox(11.6, 1.2, 0.8, 0, 15.2, 0.3), 'SW_ISTRIAN');
      g.add(gable(11.6, 2.8, 0.8, 0, 16.4, 0.3), 'SW_ISTRIAN');
      for (const d of [-4.6, 4.6]) g.add(sbox(1.0, 15.2, 0.6, d, 0, 0.3), 'SW_ISTRIAN');
      g.add(outline(roundPanel(3.2, 2, 8, 5), 0.2).translate(0, 0, 0.1), 'SW_GLASS');
    }
    g.apply(M(mx, 0, mz, yaw));
    k.take(g);
  }
  return k;
}

// ================================================================ Dogana tower and globe (DT)
export function doganaTower(lod: number) {
  const k = new Kit('Dogana tower');
  if (lod === 2) {
    k.add(sboxNB(9, 15.6, 9), 'SW_ISTRIAN');
    k.add(lathe([[0.01, -2.1], [2.1, 0], [0.01, 2.1]], 6, 0, 20.3, 0), 'SW_GOLD');
    k.add(box(0.2, 3.5, 2, 0, 24.2, 0), 'SW_GOLD');
    return k;
  }
  k.add(sboxNB(9, 13, 9), 'T_RENAIS');
  k.add(sbox(9.6, 0.6, 9.6, 0, 12.8, 0), 'SW_ISTRIAN');
  if (lod === 0) for (let f = 0; f < 4; f++) { const g = new Kit(); balustrade(g, 8.8, 0, 13.4, 4.5); g.apply(R((f * Math.PI) / 2)); k.take(g); }
  k.add(sbox(5, 2.2, 5, 0, 13.4, 0), 'SW_ISTRIAN');
  // two kneeling bronze bearers shoulder the gilded globe; a gilded figure on it turns with the wind, holding a sail
  for (const s of [-1, 1]) {
    k.add(lathe([[0.7, 0], [0.8, 0.8], [0.55, 1.8], [0.42, 2.6], [0.01, 3.0]], lod ? 5 : 8, s * 1.3, 15.6, 0), 'SW_BRONZE');
    k.add(box(0.35, 1.6, 0.35, s * 0.9, 18.4, 0), 'SW_BRONZE');
  }
  k.add(lathe(Array.from({ length: 9 }, (_, i) => { const a = -Math.PI / 2 + (Math.PI * i) / 8; return [2.1 * Math.cos(a) + 0.001, 2.1 * Math.sin(a)] as [number, number]; }), lod ? 10 : 16, 0, 20.3, 0), 'SW_GOLD');
  k.add(lathe([[0.3, 0], [0.35, 1.0], [0.2, 2.0], [0.15, 2.6], [0.01, 3.0]], 6, 0, 22.4, 0), 'SW_GOLD');
  k.add(outline([[0, 0], [2.2, 0.5], [2.0, 2.4], [0.1, 2.2]], 0.08).applyMatrix4(M(0.1, 23.2, 0, 0.4)), 'SW_GOLD');
  return k;
}

// ================================================================ the two columns of the Piazzetta (C1, C2)
export function column(kind: 'helmsman' | 'seahorse', lod: number) {
  const k = new Kit(kind === 'helmsman' ? 'Column of the Helmsman' : 'Column of the Sea-horse');
  const seg = lod ? 8 : 12;
  for (let s = 0; s < 3; s++) k.add(cyl(2.6 - s * 0.55, 2.6 - s * 0.55, 0.5, 8, 0, s * 0.5, 0, true), 'SW_ISTRIAN');
  k.add(lathe([[1.4, 0], [1.3, 0.6], [1.0, 1.0], [0.95, 1.6]], seg, 0, 1.5, 0), 'SW_ISTRIAN');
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
/** Front on +z (the Piazza). */
export function torreOra(lod: number) {
  const k = new Kit("Torre dell'Ora");
  k.add(sboxNB(9, 25, 8), 'T_ISTRIAN');
  if (lod === 2) { k.add(box(0.5, 4, 0.5, 0, 27, 0), 'SW_BRONZE'); return k; }
  for (const s of [-1, 1]) {
    k.add(sboxNB(5, 16, 7, s * 7, 0, -0.5), 'T_RENAIS');
    if (lod === 0) balustrade(k, 5, s * 7, 16, 2.9);
  }
  if (lod === 0) k.add(archBay(9, 8, 0.6, 'round', 5, 5, 2.5, 6).applyMatrix4(M(0, 0, 4.2)), 'T_ISTRIAN');
  k.add(sbox(5, 7.5, 0.2, 0, 0, 4.05), 'SW_DARK');
  k.add(sbox(7.6, 7.6, 0.3, 0, 9.6, 4.15), 'SW_ISTRIAN');
  k.add(new THREE.CircleGeometry(3.3, lod ? 16 : 32).translate(0, 13.4, 4.32), 'T_CLOCK');
  k.add(sbox(3, 3, 0.4, 0, 17.8, 4.1), 'SW_BLUE');
  k.add(new THREE.CircleGeometry(1.1, 12).translate(0, 19.3, 4.33), 'SW_GOLD');
  k.add(sbox(7, 3.2, 0.2, 0, 21.3, 4.1), 'T_MOSAIC2');
  if (lod === 0) balustrade(k, 9, 0, 25, 3.8);
  for (const s of [-1, 1]) k.add(sbox(0.4, 5.4, 0.4, s * 1.7, 25, 0), 'SW_IRON');
  k.add(sbox(3.8, 0.4, 0.5, 0, 30.4, 0), 'SW_IRON');
  bell(k, 1.6, 0, 27.8, 0, lod ? 8 : 12);
  // the two bronze bell-ringers with hammers
  for (const s of [-1, 1]) {
    statue(k, 2.8, s * 3.1, 25, 0, 'SW_BRONZE', 6);
    k.add(box(0.15, 1.6, 0.15, s * 2.6, 27.6, 0), 'SW_BRONZE');
  }
  return k;
}

// ================================================================ a campanile (scenery kind and named towers)
export interface TowerOpts { h: number; w: number; brick?: boolean; top: 'pyramid' | 'cone' | 'cupola' | 'octcone'; lean?: number; name?: string; open?: boolean }
/** Shaft, belfry (two arches a face), attic and a top; base at y 0. */
export function tower(o: TowerOpts, lod: number) {
  const k = new Kit(o.name ?? 'campanile');
  const { h, w } = o, shaft = h * 0.6, bel = Math.max(5, h * 0.11), wall = o.brick === false ? 'T_ISTRIAN' : 'T_BRICK';
  if (lod === 0) k.add(walls(w + 0.4, 0.8, w + 0.4), 'T_ISTRIAN');
  k.add(walls(w, shaft - (lod ? 0 : 0.8), w, 0, lod ? 0 : 0.8, 0), wall);
  if (lod === 0) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.add(sboxNB(0.8, shaft - 0.8, 0.8, sx * (w / 2 - 0.3), 0.8, sz * (w / 2 - 0.3)), wall);
    k.add(sbox(w + 0.3, 1.2, w + 0.3, 0, shaft - 1.2, 0), wall === 'T_BRICK' ? 'T_ARCHETTI' : 'T_ISTRIAN');
  }
  if (lod === 0) k.add(sbox(w + 0.8, 0.5, w + 0.8, 0, shaft, 0), 'SW_ISTRIAN');
  if (lod === 0 && o.open) {
    const sp = (w - 0.2) / 2 - 0.9;
    for (let f = 0; f < 4; f++) { const g = new Kit(); arcade(g, 'T_ISTRIAN', 2, (w - 0.2) / 2, bel, 0.5, 'round', sp, bel * 0.55, sp / 2, 4); g.apply(M(-(w - 0.2) / 2, shaft + 0.5, w / 2 - 0.25)); g.apply(R((f * Math.PI) / 2)); k.take(g); }
    k.add(sbox(w - 1.4, 0.3, w - 1.4, 0, shaft + 0.5 + bel - 0.3, 0), 'SW_DARK');
    bell(k, w * 0.12, 0, shaft + 0.5 + bel * 0.42, 0, 6);
  } else k.add(walls(w + 0.2, bel + 0.5, w + 0.2, 0, shaft, 0), lod === 2 ? 'SW_ISTRIAN' : 'T_BELFRY');
  const y2 = shaft + 0.5 + bel;
  if (lod === 0) k.add(sbox(w + 0.6, 0.5, w + 0.6, 0, y2, 0), 'SW_ISTRIAN');
  const att = h * 0.07, y3 = y2 + 0.5 + att, rest = h - y3;
  k.add(walls(w * 0.9, att + (lod ? 0.5 : 0), w * 0.9, 0, y2 + (lod ? 0 : 0.5), 0), wall);
  if (o.top === 'pyramid') k.add(pyramid(w * 0.86, w * 0.86, rest * 0.92, 0, y3, 0), 'T_COPPER');
  else if (o.top === 'cone') k.add(cone(w * 0.48, rest * 0.92, lod ? 6 : 10, 0, y3, 0), 'T_COPPER');
  else if (o.top === 'octcone') { k.add(cyl(w * 0.36, w * 0.4, rest * 0.25, 8, 0, y3, 0, true), 'T_ISTRIAN'); k.add(cone(w * 0.4, rest * 0.67, 8, 0, y3 + rest * 0.25, 0), 'T_COPPER'); }
  else { k.add(cyl(w * 0.32, w * 0.34, rest * 0.3, lod ? 8 : 10, 0, y3, 0, true), 'T_DRUMB'); k.add(lathe([[w * 0.36, 0], [w * 0.33, rest * 0.2], [w * 0.18, rest * 0.42], [0.01, rest * 0.5]], lod ? 8 : 10, 0, y3 + rest * 0.3, 0), 'T_LEAD'); }
  if (lod === 0) k.add(lathe([[0.01, 0], [0.25, 0.2], [0.01, rest * 0.08 + 0.6]], 4, 0, h - rest * 0.08 - 0.6, 0), 'SW_GOLD');
  if (o.lean) k.apply(new THREE.Matrix4().makeRotationZ(-o.lean));
  return k;
}

// ================================================================ San Giorgio (SG): Palladian church facing San Marco
/** Facade on local -z (north, towards the Molo). Place the origin at (150, 430). Campanile behind the left transept. */
export function sanGiorgio(lod: number) {
  const k = new Kit('San Giorgio');
  const Z = -28;
  k.add(sboxNB(24, 26, 58, 0, 0, Z + 29), 'T_ISTRIAN');
  k.add(gable(24.6, 7, 58, 0, 26, Z + 29), lod === 2 ? 'SW_ROOF' : 'T_ROOF');
  k.add(sboxNB(52, 24, 14, 0, 0, Z + 36), 'T_ISTRIAN');
  k.add(gable(14.6, 6, 52, 0, 24, Z + 36, Math.PI / 2), lod === 2 ? 'SW_ROOF' : 'T_ROOF');
  for (const s of [-1, 1]) k.add(sboxNB(10, 15, 22, s * 17, 0, Z + 11), 'T_ISTRIAN');
  k.add(sboxNB(22, 22, 20, 0, 0, Z + 62), 'T_ISTRIAN');
  const seg = lod === 0 ? 20 : lod === 1 ? 12 : 8;
  k.add(cyl(8.6, 8.6, 9, seg, 0, 26, Z + 36, true), lod === 2 ? 'SW_ISTRIAN' : 'T_DRUMB');
  k.add(lathe([[9.2, 0], [9.0, 2.5], [7.8, 6], [5.5, 9], [2.6, 11.2], [0.01, 12]], seg, 0, 35, Z + 36), 'T_LEAD');
  k.add(cyl(1.6, 1.7, 3.6, lod ? 6 : 10, 0, 46.6, Z + 36, true), 'SW_ISTRIAN');
  k.add(lathe([[1.9, 0], [1.4, 1.2], [0.01, 2.4]], lod ? 6 : 10, 0, 50.2, Z + 36), 'T_LEAD');
  statue(k, 2.4, 0, 52.4, Z + 36, 'SW_BRONZE', 5);
  // the white Palladian front: a giant temple front of four columns on pedestals, half-pediments over the aisles
  k.add(sbox(24, 24, 0.8, 0, 0, Z - 0.4), 'T_ISTRIAN');
  for (const s of [-1, 1]) k.add(sbox(10, 14.4, 0.8, s * 17, 0, Z - 0.4), 'T_ISTRIAN');
  if (lod < 2) {
    for (const cx of [-8.4, -2.8, 2.8, 8.4]) {
      k.add(sbox(2.4, 4, 2.0, cx, 0, Z - 1.4), 'SW_ISTRIAN');
      k.add(cyl(0.85, 0.95, 17.8, lod ? 6 : 10, cx, 4, Z - 1.4, true), 'SW_ISTRIAN');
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
  // the campanile (75 m): brick shaft, white belfry, an octagonal drum and a green cone with a statue
  const t = tower({ h: 75, w: 9, top: 'octcone', name: 'San Giorgio campanile', open: true }, lod);
  t.apply(M(-20, 0, Z + 62));
  k.take(t);
  // the cloister wings, low and long, hipped tile roofs
  for (const [cx, cz, ww, dd] of [[46, Z + 30, 52, 30], [-48, Z + 40, 50, 36]] as const) {
    k.add(sboxNB(ww, 14, dd, cx, 0, cz), lod === 2 ? 'SW_ISTRIAN' : 'T_RENAIS');
    k.add(hip(ww + 1, dd + 1, 4, cx, 14, cz), lod === 2 ? 'SW_ROOF' : 'T_ROOF');
  }
  return k;
}

// ================================================================ Il Voto (GU): Palladian votive church, Giudecca
/** Facade on local -z (north, towards the Zattere). Two slim round turrets flank the dome: its signature. */
export function ilVoto(lod: number) {
  const k = new Kit('Il Voto');
  const Z = -25, seg = lod === 0 ? 20 : lod === 1 ? 12 : 8;
  k.add(sboxNB(22, 23, 50, 0, 0, 0), 'T_ISTRIAN');
  k.add(gable(22.6, 6, 50, 0, 23, 0), lod === 2 ? 'SW_ROOF' : 'T_ROOF');
  for (const s of [-1, 1]) k.add(sboxNB(8, 14, 34, s * 15, 0, -6), 'T_ISTRIAN');
  k.add(cyl(8.4, 8.4, 8, seg, 0, 23, 12, true), lod === 2 ? 'SW_ISTRIAN' : 'T_DRUMB');
  k.add(lathe([[9.0, 0], [8.8, 2.2], [7.6, 5.4], [5.2, 8.4], [2.4, 10.4], [0.01, 11]], seg, 0, 31, 12), 'T_LEAD');
  k.add(cyl(1.5, 1.6, 3.2, lod ? 6 : 10, 0, 41.6, 12, true), 'SW_ISTRIAN');
  k.add(lathe([[1.8, 0], [1.3, 1.0], [0.01, 2.0]], lod ? 6 : 10, 0, 44.8, 12), 'T_LEAD');
  statue(k, 3.2, 0, 46.8, 12, 'SW_BRONZE', 5);
  for (const s of [-1, 1]) {
    k.add(cyl(2.0, 2.1, 31, lod ? 8 : 12, s * 11.5, 0, 22, true), 'T_ISTRIAN');
    k.add(cyl(2.3, 2.3, 3.4, lod ? 8 : 12, s * 11.5, 31, 22, true), lod === 2 ? 'SW_ISTRIAN' : 'T_BELFRY');
    k.add(lathe([[2.5, 0], [2.2, 1.2], [1.0, 3.2], [0.01, 5.2]], lod ? 8 : 12, s * 11.5, 34.4, 22), 'T_LEAD');
    k.add(lathe([[0.01, 0], [0.35, 0.3], [0.01, 1.2]], 4, s * 11.5, 39.5, 22), 'SW_GOLD');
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

// ================================================================ Arsenale gate (AS)
/** Two crenellated brick towers on the canal entrance, a timber footbridge between them, the wall either side. */
export function arsenale(lod: number) {
  const k = new Kit('Arsenale gate');
  for (const s of [-1, 1]) {
    k.add(sboxNB(10, 22, 10, s * 12, 0, 0), 'T_BRICK');
    k.add(sbox(11.2, 1.0, 11.2, s * 12, 22, 0), 'SW_ISTRIAN');
    if (lod < 2) for (let f = 0; f < 4; f++) k.add(merlons(11, 1.6, 2.6, 0, lod ? 0 : 1).applyMatrix4(new THREE.Matrix4().makeTranslation(s * 12, 0, 0).multiply(R((f * Math.PI) / 2)).multiply(M(-5.5, 23, 5.62))), 'T_BRICK');
    else k.add(sboxNB(11, 2.6, 11, s * 12, 23, 0), 'SW_BRICK');
    k.add(sboxNB(21, 12, 3, s * 32.5, 0, 1), 'T_BRICK');
    if (lod < 2) k.add(merlons(21, 1.6, 2.2, 0, lod ? 0 : 1).applyMatrix4(M(s * 32.5 - 10.5, 12, 2.55)), 'T_BRICK');
  }
  k.add(sbox(14, 1.0, 3, 0, 12.5, 0), 'SW_TIMBER');
  if (lod === 0) for (const s of [-1, 1]) k.add(sbox(14, 1.0, 0.12, 0, 13.5, s * 1.4), 'SW_TIMBER');
  return k;
}
