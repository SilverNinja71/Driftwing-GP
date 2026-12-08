// Boat and water-prop recipes (LANDMARKS §9, ATMOSPHERE §3.4): gondolas, gondolieri, sandoli and
// topi, motor launches, vaporetti, pontoons, the training ship, mooring piles, paline, bollards,
// bricole and cormorants. Local frame: +x is the bow, y up from the waterline, +z starboard.
// No lettering, numbers or liveries anywhere.

import * as THREE from 'three';
import { Kit, box, cyl, cone, gable, sbox, walls } from '../core/kit';
import { Painter, type P3 } from './paint';

/** Hull paints (ATMOSPHERE §3.4) and the tarps. */
export const HULL_PAINT = ['#1d2a3a', '#f2efe6', '#7a2a22'];
export const TARP = ['#3e6a8a', '#9a8a6a'];
export const GUNWALE = '#d8b26a';

interface Station { x: number; bp: number; bs: number; yg: number; yc: number; keel: number }

/** A lofted hull: five points a section (port gunwale, port chine, keel, starboard chine,
 *  starboard gunwale), sides in `cell` and a deck between the gunwales. `band` paints the top
 *  `band` metres of the sides in another cell (a gunwale strake or a livery band). */
function loft(P: Painter, st: Station[], cell: string, col: string | undefined, deck: { cell: string; col?: string } | null, band?: { h: number; cell: string; col?: string }) {
  const sec = (s: Station): P3[] => [
    [s.x, s.yg, -s.bp], [s.x, s.yc, -s.bp * 0.78], [s.x, s.keel, 0], [s.x, s.yc, s.bs * 0.78], [s.x, s.yg, s.bs],
  ];
  for (let k = 0; k + 1 < st.length; k++) {
    const A = sec(st[k]), B = sec(st[k + 1]);
    const midY = (st[k].yg + st[k].keel) / 2;
    for (let j = 0; j < 4; j++) {
      const a = A[j], b = B[j], c = B[j + 1], d = A[j + 1];
      const cz = (a[2] + b[2] + c[2] + d[2]) / 4, cy = (a[1] + b[1] + c[1] + d[1]) / 4;
      const want: P3 = [0, cy - midY, cz];
      const uv = (p: P3): [number, number] => [p[0], p[1]];
      const top = j === 0 || j === 3;
      if (band && top) {
        // split the gunwale strip: the band above, the hull below
        const g0 = j === 0 ? a : d, g1 = j === 0 ? b : c, c0 = j === 0 ? d : a, c1 = j === 0 ? c : b;
        const lerp = (p: P3, q: P3, t: number): P3 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
        const f0 = Math.min(0.9, band.h / Math.max(0.01, g0[1] - c0[1])), f1 = Math.min(0.9, band.h / Math.max(0.01, g1[1] - c1[1]));
        const m0 = lerp(g0, c0, f0), m1 = lerp(g1, c1, f1);
        P.quad(band.cell, g0, g1, m1, m0, uv(g0), uv(g1), uv(m1), uv(m0), want, band.col);
        P.quad(cell, m0, m1, c1, c0, uv(m0), uv(m1), uv(c1), uv(c0), want, col);
      } else P.quad(cell, a, b, c, d, uv(a), uv(b), uv(c), uv(d), want, col);
    }
    if (deck) {
      const a = A[0], b = B[0], c = B[4], d = A[4];
      P.quad(deck.cell, a, b, c, d, [a[0], a[2]], [b[0], b[2]], [c[0], c[2]], [d[0], d[2]], [0, 1, 0], deck.col);
    }
  }
  // close the transoms where a section still has width
  for (const s of [st[0], st[st.length - 1]]) {
    if (s.bp + s.bs < 0.15) continue;
    const S = sec(s), want: P3 = [s === st[0] ? -1 : 1, 0, 0];
    P.quad(cell, S[0], S[1], S[3], S[4], [S[0][2], S[0][1]], [S[1][2], S[1][1]], [S[3][2], S[3][1]], [S[4][2], S[4][1]], want, col);
    P.tri(cell, S[1], S[2], S[3], [S[1][2], S[1][1]], [S[2][2], S[2][1]], [S[3][2], S[3][1]], want, col);
  }
}

/** Stations along a hull of length L, beam B, gunwale height D over the keel, sheer rising to
 *  `bow` and `stern` at the ends, the beam taken in to `endB` at the ends. */
function stations(n: number, L: number, B: number, D: number, bow: number, stern: number, opts: { keel?: number; endB?: number; asym?: number; fine?: number } = {}): Station[] {
  const out: Station[] = [];
  const keel = opts.keel ?? 0, endB = opts.endB ?? 0.04, asym = opts.asym ?? 0, fine = opts.fine ?? 2;
  for (let k = 0; k <= n; k++) {
    const t = -1 + (2 * k) / n;
    const b = Math.max(endB, (B / 2) * Math.pow(Math.max(0, 1 - Math.abs(t) ** fine), 0.55));
    const sheer = t > 0 ? bow * t ** 4 : stern * t ** 4;
    out.push({ x: (t * L) / 2, bp: b * (1 + asym), bs: b, yg: keel + D + sheer, yc: keel + D * 0.35 + sheer * 0.6, keel });
  }
  return out;
}

/** A flat plate in the xy plane at z, both faces. */
function plate(P: Painter, cell: string, pts: [number, number][], z: number, col?: string) {
  const tris = THREE.ShapeUtils.triangulateShape(pts.map((p) => new THREE.Vector2(p[0], p[1])), []);
  for (const [a, b, c] of tris) {
    const A: P3 = [pts[a][0], pts[a][1], z], B: P3 = [pts[b][0], pts[b][1], z], C: P3 = [pts[c][0], pts[c][1], z];
    for (const w of [1, -1]) P.tri(cell, A, B, C, [A[0], A[1]], [B[0], B[1]], [C[0], C[1]], [0, 0, w], col);
  }
}

/** A gondola: an 11 m asymmetric black hull (the port side 0.24 m fuller), a six-toothed bow iron,
 *  a red velvet seat. LOD0 about 120 triangles, LOD1 about 72. */
export function gondola(lod: 0 | 1): Kit {
  const k = new Kit('gondola'), P = new Painter();
  loft(P, stations(lod === 0 ? 7 : 4, 11, 1.4, 0.5, 0.75, 0.55, { keel: -0.12, asym: 0.17, fine: 2.4 }), 'SW_LACQUER', undefined, { cell: 'SW_LACQUER' });
  // the ferro: a blade with six teeth forward
  const ferro: [number, number][] = [[5.35, 0.95], [5.6, 0.95]];
  const teeth = lod === 0 ? 6 : 2;
  for (let t = 0; t < teeth; t++) { const y = 1.02 + t * (0.66 / teeth); ferro.push([5.6, y], [5.86, y + 0.03], [5.6, y + 0.6 / teeth]); }
  ferro.push([5.66, 1.72], [5.5, 1.84], [5.38, 1.72]);
  plate(P, 'SW_WHITE', ferro, 0);
  P.into(k);
  k.add(sbox(0.9, 0.32, 0.9, -0.9, 0.38, 0), 'SW_VELVET');
  if (lod === 0) k.add(sbox(0.12, 0.6, 0.12, -5.3, 0.8, 0), 'SW_LACQUER');
  return k;
}

/** A gondolier standing at the stern: dark trousers, a striped shirt, a straw hat and an oar. */
export function gondolier(): Kit {
  const k = new Kit('gondolier');
  k.add(sbox(0.28, 0.85, 0.34, -3.9, 0.45, 0.1), 'SW_NAVY');
  // the shirt's stripes run round the body: swap the tile's axes
  const shirt = sbox(0.36, 0.6, 0.42, -3.9, 1.3, 0.1);
  const uv = shirt.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * 1.0, uv.getX(i));
  k.add(shirt, 'T_AWNING', '#24364f');
  k.add(sbox(0.2, 0.22, 0.2, -3.9, 1.9, 0.1), 'SW_PINK');
  k.add(cyl(0.27, 0.27, 0.05, 8, -3.9, 2.12, 0.1), 'SW_CANVAS');
  k.add(sbox(0.16, 0.12, 0.16, -3.9, 2.16, 0.1), 'SW_CANVAS');
  const oar = box(0.07, 4.0, 0.07, 0, 0, 0).rotateZ(0.5).translate(-3.3, 1.0, 0.45);
  k.add(oar, 'SW_TIMBER');
  return k;
}

/** A work boat: a sandolo (7.6 m, low) or a topo (9 m, beamy, with a tarp), about 16 triangles. */
export function workBoat(type: 'sandolo' | 'topo', paint: number): Kit {
  const k = new Kit(type), P = new Painter();
  const topo = type === 'topo';
  const L = topo ? 9 : 7.6, B = topo ? 2.2 : 1.4, D = topo ? 0.75 : 0.5;
  const st: Station[] = [-1, 0, 1].map((t) => ({ x: (t * L) / 2, bp: t ? 0.05 : B / 2, bs: t ? 0.05 : B / 2, yg: D + (t > 0 ? 0.25 : t < 0 ? 0.12 : 0), yc: D * 0.4, keel: -0.15 }));
  // three points a section: the chines collapse onto the gunwale-keel line
  for (const s of st) s.yc = (s.yg + s.keel) / 2;
  loft(P, st, 'SW_PLASTER', HULL_PAINT[paint % 3], { cell: 'SW_TIMBER' });
  P.into(k);
  if (topo) k.add(gable(B * 0.8, 0.5, L * 0.35, -0.6, D, 0, Math.PI / 2), 'SW_PLASTER', TARP[paint % 2]);
  return k;
}

/** A 9 m varnished motor launch with a cabin and a red-and-gold pennant. */
export function launch(lod: 0 | 1): Kit {
  const k = new Kit('launch'), P = new Painter();
  loft(P, stations(lod === 0 ? 4 : 2, 9, 2.4, 0.85, 0.3, 0.1, { keel: -0.3, endB: 0.06, fine: 1.6 }), 'T_TIMBER', undefined, { cell: 'SW_TIMBER' }, lod === 0 ? { h: 0.16, cell: 'SW_WHITE' } : undefined);
  P.into(k);
  k.add(walls(2.6, 0.9, 1.6, 0.6, 0.55, 0), 'SW_WHITE');
  k.add(box(2.8, 0.1, 1.8, 0.6, 1.5, 0), 'SW_TIMBER');
  if (lod === 0) {
    k.add(walls(2.62, 0.35, 1.62, 0.6, 1.0, 0), 'SW_GLASS');
    const Q = new Painter();
    plate(Q, 'SW_VRED', [[-3.6, 1.6], [-3.0, 1.75], [-3.6, 1.9]], 0);
    Q.into(k);
    k.add(box(0.05, 0.9, 0.05, -3.62, 1.45, 0), 'SW_GOLD');
  }
  return k;
}

/** A 23 m vaporetto: a white hull with a green band, a cream cabin with a window strip, an open
 *  stern deck and a short mast. No livery, no numbers. */
export function vaporetto(lod: 0 | 1): Kit {
  const k = new Kit('vaporetto'), P = new Painter();
  loft(P, stations(lod === 0 ? 4 : 2, 23, 4.6, 1.5, 0.35, 0.1, { keel: -0.6, endB: 0.5, fine: 3 }), 'SW_WHITE', undefined, { cell: 'SW_TIMBER' }, { h: 0.35, cell: 'SW_GREENBAND' });
  P.into(k);
  k.add(walls(13, 2.2, 3.6, 1.5, 0.9, 0), 'SW_PLASTER', '#efe6cf');
  if (lod === 0) k.add(walls(13.04, 0.8, 3.64, 1.5, 1.95, 0), 'SW_GLASS');
  k.add(box(14.2, 0.18, 4.0, 1.2, 3.18, 0), 'SW_PLASTER', '#e2dccd');
  k.add(sbox(0.6, 0.9, 1.6, 7.4, 3.27, 0), 'SW_WHITE');
  if (lod === 0) k.add(cyl(0.05, 0.07, 1.8, 4, 7.4, 4.1, 0, true), 'SW_WHITE');
  return k;
}

/** A pontoon: a floating 18 x 5.6 m box with a roofed waiting cabin (cream walls, green roof, no
 *  sign) and a gangway to the quay (local -z). The café pontoons get a shorter cabin. */
export function pontoon(cafe: boolean): Kit {
  const k = new Kit('pontoon');
  k.add(walls(18, 1.0, 5.6, 0, -0.45, 0), 'SW_PLASTER', '#55534e');
  k.add(box(18, 0.08, 5.6, 0, 0.6, 0), 'SW_TIMBER');
  const cw = cafe ? 6 : 11;
  k.add(walls(cw, 2.4, 3.4, cafe ? -5 : 0, 0.62, 0.4), 'SW_PLASTER', '#efe6cf');
  k.add(box(cw + 1.2, 0.22, 4.4, cafe ? -5 : 0, 3.12, 0.4), 'SW_GREENBAND');
  // the gangway: up from the pontoon's quay side onto the coping
  const P = new Painter();
  const a: P3 = [-1.1, 0.64, -2.8], b: P3 = [1.1, 0.64, -2.8], c: P3 = [1.1, 2.12, -9.6], d: P3 = [-1.1, 2.12, -9.6];
  P.face('SW_TIMBER', a, b, c, d, [0, 1, 0]);
  for (const x of [-1.1, 1.1]) P.face('SW_IRON', [x, 0.64, -2.8], [x, 2.12, -9.6], [x, 3.0, -9.6], [x, 1.52, -2.8], [Math.sign(x), 0, 0]);
  P.into(k);
  return k;
}

/** The café sets on a Zattere pontoon: four tables with parasols (dropped on Low). */
export function cafeSets(): Kit {
  const k = new Kit('cafe');
  for (let t = 0; t < 4; t++) {
    const x = 0.5 + (t % 2) * 4, z = (t < 2 ? -1.2 : 1.4);
    k.add(cyl(0.45, 0.45, 0.06, 6, x, 1.35, z), 'SW_WHITE');
    k.add(cyl(0.05, 0.05, 2.3, 4, x, 0.66, z, true), 'SW_IRON');
    k.add(cone(1.3, 0.5, 6, x, 2.6, z), 'SW_PLASTER', t % 2 ? '#c8473a' : '#e9e1cc');
  }
  return k;
}

/** The training ship (TS): a 70 x 14 m hull, white with a single blue band and a buff deck, a
 *  bowsprit, three masts to 40 m above the water with four yards each and furled sails; stays as
 *  thin quads only with `rigging` (High and Ultra). LOD 0 about 900, LOD1 about 200, LOD2 about 40. */
export function trainingShip(lod: 0 | 1 | 2, rigging: boolean): Kit {
  const k = new Kit('ship');
  if (lod === 2) {
    k.add(sboxNBox(68, 8, 12, 0, -3.5, 0), 'SW_WHITE');
    for (const x of [20, 0, -20]) k.add(sbox(0.8, 36, 0.8, x, 4.5, 0), 'SW_TIMBER');
    return k;
  }
  const P = new Painter();
  loft(P, stations(lod === 0 ? 10 : 5, 70, 14, 8.6, 1.4, 0.8, { keel: -3.6, endB: lod === 0 ? 0.3 : 0.6, fine: 2.6 }), 'SW_WHITE', undefined, { cell: 'SW_PLASTER', col: '#d8c7a0' }, { h: 1.1, cell: 'SW_BLUE' });
  P.into(k);
  const deck = 5.0;
  k.add(cyl(0.25, 0.4, 16, lod === 0 ? 6 : 4, 0, 0, 0, true).translate(0, -8, 0).rotateZ(-Math.PI / 2 + 0.25).translate(36, deck + 1.4, 0), 'SW_TIMBER');
  const masts: [number, number][] = [[20, 40], [0, 40], [-20, 36]];
  for (const [x, top] of masts) {
    k.add(cyl(0.22, 0.42, top - deck, lod === 0 ? 8 : 4, x, deck, 0, true), 'SW_TIMBER');
    const yards = [0.42, 0.6, 0.76, 0.9];
    yards.forEach((f, j) => {
      const y = deck + (top - deck) * f, len = 18 - j * 3.2;
      k.add(cyl(0.12, 0.12, len, 4, 0, 0, 0, true).translate(0, -len / 2, 0).rotateX(Math.PI / 2).translate(x, y, 0), 'SW_TIMBER');
      if (lod === 0) k.add(cyl(0.38, 0.38, len * 0.9, 6, 0, 0, 0, true).translate(0, -len * 0.45, 0).rotateX(Math.PI / 2).translate(x + 0.2, y - 0.35, 0), 'SW_CANVAS');
    });
  }
  if (lod === 0) k.add(sbox(12, 2.4, 6, -24, deck, 0), 'SW_PLASTER', '#d8c7a0');
  if (lod === 0 && rigging) {
    const Q = new Painter();
    const stay = (a: P3, b: P3) => {
      const w = 0.06;
      Q.face('SW_IRON', a, b, [b[0], b[1] - w, b[2]], [a[0], a[1] - w, a[2]], [0, 0, 1]);
      Q.face('SW_IRON', a, b, [b[0], b[1] - w, b[2]], [a[0], a[1] - w, a[2]], [0, 0, -1]);
    };
    stay([20, 40, 0], [50, deck + 6, 0]);
    stay([20, 40, 0], [0, 40, 0]);
    stay([0, 40, 0], [-20, 36, 0]);
    stay([-20, 36, 0], [-34, deck + 1, 0]);
    for (const [x, top] of masts) for (const s of [-1, 1]) {
      Q.face('SW_IRON', [x, top - 4, 0], [x - 3, deck, s * 6.6], [x - 3.08, deck, s * 6.6], [x - 0.08, top - 4, 0], [0, 0, s]);
      Q.face('SW_IRON', [x, top - 4, 0], [x - 3, deck, s * 6.6], [x - 3.08, deck, s * 6.6], [x - 0.08, top - 4, 0], [0, 0, -s]);
    }
    Q.into(k);
  }
  return k;
}

/** A box without its bottom face (for the far ship). */
function sboxNBox(w: number, h: number, d: number, x: number, y: number, z: number) {
  return walls(w, h, d, x, y, z);
}

/** Three oak piles with an iron band (24 triangles), standing in the water. */
export function piles(): Kit {
  const k = new Kit('piles');
  const pos: [number, number][] = [[0, 0], [0.34, 0.2], [0.34, -0.2]];
  for (const [x, z] of pos) k.add(walls(0.26, 3.6, 0.26, x, -1.2, z), 'SW_TIMBER');
  k.add(walls(0.86, 0.18, 0.74, 0.2, 1.8, 0), 'SW_IRON');
  return k;
}

/** A striped palina, 4.3 m: white with a spiral band in `colour`, a gilt knob. */
export function palina(colour: string): Kit {
  const k = new Kit('palina');
  k.add(cyl(0.11, 0.13, 4.6, 8, 0, -0.6, 0, true), 'T_PALINA', colour);
  k.add(cone(0.14, 0.24, 6, 0, 4.0, 0), 'SW_GOLD');
  return k;
}

/** An Istrian bollard, 0.7 m. */
export function bollard(): Kit {
  return new Kit('bollard').add(cyl(0.15, 0.19, 0.7, 6, 0, -0.05, 0), 'SW_ISTRIAN');
}

/** A bricola: three 6 m piles leaning together, bound with iron, about 32 triangles. */
export function bricola(): Kit {
  const k = new Kit('bricola');
  for (let j = 0; j < 3; j++) {
    const a = (j * Math.PI * 2) / 3;
    const g = walls(0.32, 7.6, 0.32, 0, 0, 0).rotateZ(0.05).rotateY(a).translate(0.3 * Math.cos(a), -1.6, 0.3 * Math.sin(a));
    k.add(g, 'SW_TIMBER');
  }
  k.add(walls(0.9, 0.22, 0.9, 0, 4.8, 0), 'SW_IRON');
  return k;
}

/** A cormorant drying its wings on a bricola's top (10 triangles). */
export function cormorant(): Kit {
  const k = new Kit('cormorant');
  k.add(cone(0.14, 0.55, 4, 0, 6.0, 0), 'SW_LACQUER');
  const P = new Painter();
  for (const w of [1, -1]) P.tri('SW_LACQUER', [0, 6.4, 0], [0, 6.25, 0.55], [0, 6.05, 0.1], [0, 0], [0.5, 0], [0, 0.5], [w, 0, 0]);
  for (const w of [1, -1]) P.tri('SW_LACQUER', [0, 6.4, 0], [0, 6.25, -0.55], [0, 6.05, -0.1], [0, 0], [0.5, 0], [0, 0.5], [w, 0, 0]);
  P.into(k);
  return k;
}

