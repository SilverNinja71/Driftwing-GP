// New York art module: the Granite Bridge (P3, CITY.md 7.1; LANDMARKS 3.1). Two rain-dark granite
// towers at x ±215, each pierced by ONE tall equilateral pointed arch (26 m clear, springing at
// 39.5 m, apex 62 m; the deck passes through at about 27 m): battered legs, corner buttresses, a
// pale archivolt, blind lancets on the legs, a medallion, a corbelled cornice and an attic with a
// blind arcade, and two copper-roofed saddle houses at 86 m with steady red aviation lights. Main
// cables y = 34 + 52·(x/215)² and back-stays to the anchorages (x −300 and 400), about 220 vertical
// hangers, the steel deck's walkways, railings and stiffening trusses outside the guardrails, a
// steel underside with floor beams, and 44 twin-globe lamps. An original design: one lancet per
// tower, no diagonal stays.
//
// Everything stands in the two hero meshes (near and far, switched by the camera's distance from
// each piece's own centre: the west side span, each tower, the main span, the east side span), so
// the whole bridge costs no draw call of its own. The railings and trusses are in the lattice. On
// the circuit (which doesn't drive it) the bridge's road deck is built too.

import * as THREE from 'three';
import type { ArtModule, Kit, NyCtx, PartOpts } from './core';
import { GRANITE, graniteDeckY } from '../places';
import { nyNaturalHeight } from '../land';
import { P3C, SPRINT, tbox, tquad, tgeo, twinGlobe, lampLight, deckSlab, spanIdx, UP, DOWN } from './approaches';

type Hide = [number, number, 1 | 2 | 3];
const G = GRANITE;
const ARCH = { clear: G.archClearWidth, spring: G.archSpring, r: 26, sill: 23.5, apex: G.archApex };
const TOWER = { base: 6, shaftTop: 74, halfX: 9, halfZ: 20, topHalfX: 8, topHalfZ: 18.7, jamb: 13.4 };
/** the cables' shoes on the anchorages (x) */
const SHOE = { e: 386, w: -286 };

/** The piece of the bridge a part at x belongs to (its hide centre). */
function centre(x: number): number {
  if (x < -236) return -258;
  if (x < -194) return -215;
  if (x <= 194) return 0;
  if (x <= 236) return 215;
  return 310;
}
const nearHide = (x: number): Hide => [centre(x), 0, 2];
const farHide = (x: number): Hide => [centre(x), 0, 3];

/** A pointed (two-centred) arch outline from (-w/2, spring) over the apex to (w/2, spring). */
function pointedArch(w: number, spring: number, r: number, segs: number): [number, number][] {
  const h = w / 2, cx = r - h;
  const top = Math.sqrt(r * r - cx * cx);
  const a0 = Math.PI, a1 = Math.atan2(top, -cx);
  const pts: [number, number][] = [];
  for (let k = 0; k <= segs; k++) { const a = a0 + (a1 - a0) * (k / segs); pts.push([cx + r * Math.cos(a), spring + r * Math.sin(a)]); }
  for (let k = segs - 1; k >= 0; k--) { const [x, y] = pts[k]; pts.push([-x, y]); }
  return pts;
}

/** An extruded face shape (shape x = across the bridge (z), shape y = up), `depth` along x, centred. */
function faceSlab(shape: THREE.Shape, depth: number, segs = 1): THREE.BufferGeometry {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: segs });
  g.translate(0, 0, -depth / 2);
  g.rotateY(Math.PI / 2);
  return g;
}

/** A prism from a plan polygon (x, z) between y0 and y0 + h. */
function prism(poly: [number, number][], y0: number, h: number): THREE.BufferGeometry {
  const s = new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x, -z)));
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 1 });
  g.rotateX(-Math.PI / 2);
  g.translate(0, y0, 0);
  return g;
}

/** The batter: the river faces lean in from ±9 to ±8 m and the legs' outer faces from ±20 to
 *  ±18.7 m by 74 m; the jambs stay plumb. */
function batter(g: THREE.BufferGeometry) {
  const T = TOWER;
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const t = Math.min(1, Math.max(0, (y - T.base) / (T.shaftTop - T.base)));
    const ax = x * (1 - (1 - T.topHalfX / T.halfX) * t);
    const az = Math.abs(z) > T.jamb + 0.01 ? Math.sign(z) * (T.jamb + (Math.abs(z) - T.jamb) * (1 - (1 - (T.topHalfZ - T.jamb) / (T.halfZ - T.jamb)) * t)) : z;
    p.setXYZ(i, ax, y, az);
  }
}

const M = (x: number, y = 0, z = 0) => new THREE.Matrix4().makeTranslation(x, y, z);

/** One tower at x = tx. near: full detail (LANDMARKS' L0); otherwise the far version. */
function tower(c: NyCtx, k: Kit, tx: number, near: boolean) {
  const T = TOWER, A = ARCH;
  const hide: Hide = near ? [tx, 0, 2] : [tx, 0, 3];
  const segs = near ? 9 : 3;
  const gr: PartOpts = { colour: P3C.granite, rough: 0.8, hide };
  const gp: PartOpts = { colour: P3C.granitePale, rough: 0.78, hide };
  const gd: PartOpts = { colour: P3C.graniteDark, rough: 0.85, hide };
  const wet: PartOpts = { colour: P3C.graniteWet, rough: 0.5, hide };
  // logical boxes for the audit: the pier, the two legs, the head over the opening, the sill
  const legs = [
    [tx - 11, -3, -28, tx + 11, 6, 28],
    [tx - 10, 6, -21, tx + 10, 74, -13], [tx - 10, 6, 13, tx + 10, 74, 21],
    [tx - 10, 54, -13, tx + 10, 74, 13], [tx - 10, 6, -13, tx + 10, A.sill, 13],
  ];
  // 1. the pier and its cutwaters, wet and dark below 4 m
  const p1 = prism([[-11, -20.5], [0, -28], [11, -20.5], [11, 20.5], [0, 28], [-11, 20.5]], -3, 7);
  tgeo(k, 'tower', p1, M(tx), wet, [legs[0]]);
  const p2 = prism([[-10, -20], [0, -26.5], [10, -20], [10, 20], [0, 26.5], [-10, 20]], 4, 2);
  tgeo(k, 'tower', p2, M(tx), gd, [legs[0]]);
  if (near) {
    // cutwater copings
    const p3 = prism([[-10.4, -20.2], [0, -27.2], [10.4, -20.2], [10.4, 20.2], [0, 27.2], [-10.4, 20.2]], 3.6, 0.5);
    tgeo(k, 'tower', p3, M(tx), gp, [legs[0]]);
    p3.dispose();
  }
  p1.dispose(); p2.dispose();
  // 2. the shaft: the face with the opening, extruded through the tower, battered
  const V2 = (x: number, y: number) => new THREE.Vector2(x, y);
  const archPts = pointedArch(A.clear, A.spring, A.r, segs);
  const face = new THREE.Shape([V2(-T.halfZ, T.base), V2(T.halfZ, T.base), V2(T.halfZ, T.shaftTop), V2(-T.halfZ, T.shaftTop)]);
  face.holes.push(new THREE.Path([V2(-A.clear / 2, A.sill), V2(A.clear / 2, A.sill), ...archPts.slice().reverse().map(([x, y]) => V2(x, y))]));
  const shaft = faceSlab(face, 2 * T.halfX);
  batter(shaft);
  tgeo(k, 'tower', shaft, M(tx), gr, legs.slice(1));
  shaft.dispose();
  // 3. on both river faces: the archivolt, the corner buttresses, the string course; near: the
  //    blind lancets on the legs and the medallion over the apex
  for (const sx of [-1, 1]) {
    const band = new THREE.Shape();
    const outer = pointedArch(A.clear + 2.8, A.spring, A.r + 1.4, segs);
    band.moveTo(-A.clear / 2 - 1.4, A.sill);
    for (const [x, y] of outer) band.lineTo(x, y);
    band.lineTo(A.clear / 2 + 1.4, A.sill);
    band.lineTo(A.clear / 2, A.sill);
    for (const [x, y] of archPts.slice().reverse()) band.lineTo(x, y);
    band.lineTo(-A.clear / 2, A.sill);
    const bg = faceSlab(band, 0.7);
    bg.translate(sx * (T.halfX + 0.3), 0, 0);
    batter(bg);
    tgeo(k, 'tower', bg, M(tx), gp, legs.slice(1));
    bg.dispose();
    for (const sz of [-1, 1]) {
      const bt = new THREE.BoxGeometry(2 * T.halfX + 1.6, T.shaftTop - T.base - 2, 2.2);
      bt.translate(0, T.base + (T.shaftTop - T.base - 2) / 2, sz * (T.halfZ - 0.7));
      batter(bt);
      tgeo(k, 'tower', bt, M(tx), gr);
      bt.dispose();
      // the string course at the spring line, across the leg (not the opening)
      const wLeg = T.halfZ - A.clear / 2 - 1.4;
      const sc = new THREE.BoxGeometry(2 * T.halfX + 1.0, 0.8, wLeg);
      sc.translate(0, A.spring + 0.4, sz * (A.clear / 2 + 1.4 + wLeg / 2));
      batter(sc);
      tgeo(k, 'tower', sc, M(tx), gp);
      sc.dispose();
      if (near) {
        const lan = new THREE.Shape();
        lan.moveTo(-1.6, 28);
        for (const [x, y] of pointedArch(3.2, 52, 3.2, 3)) lan.lineTo(x, y);
        lan.lineTo(1.6, 28);
        const lg = faceSlab(lan, 0.4);
        lg.translate(sx * (T.halfX + 0.1), 0, sz * 16.6);
        batter(lg);
        tgeo(k, 'tower', lg, M(tx), gd);
        lg.dispose();
      }
    }
    if (near) {
      const md = new THREE.CylinderGeometry(1.9, 1.9, 0.5, 12);
      md.rotateZ(Math.PI / 2);
      md.translate(sx * (T.halfX - 0.85 + 0.2), 68, 0);
      tgeo(k, 'tower', md, M(tx), gp);
      md.dispose();
    }
  }
  // 4. the crown: corbel table, cornice, attic and cap
  const hx = T.topHalfX, hz = T.topHalfZ;
  tbox(k, 'tower', 2 * hx + 1.0, 1.5, 2 * hz + 1.0, tx, 74, 0, 0, gp);
  tbox(k, 'tower', 2 * hx + 2.6, 2.0, 2 * hz + 2.6, tx, 75.5, 0, 0, gr);
  tbox(k, 'tower', 2 * hx - 1.2, 7, 2 * hz - 1.2, tx, 77.5, 0, 0, gr);
  tbox(k, 'tower', 2 * hx - 0.4, 1, 2 * hz - 0.4, tx, 84.5, 0, 0, gp);
  if (near) for (const sx of [-1, 1]) for (const zz of [-12, -6, 0, 6, 12]) {
    const lan = new THREE.Shape();
    lan.moveTo(-1.2, 78.6);
    for (const [x, y] of pointedArch(2.4, 81.6, 2.4, 3)) lan.lineTo(x, y);
    lan.lineTo(1.2, 78.6);
    const lg = faceSlab(lan, 0.3);
    lg.translate(sx * (hx - 0.6 + 0.05), 0, zz);
    tgeo(k, 'tower', lg, M(tx), gd);
    lg.dispose();
  }
  // 5. the saddle houses (copper half-barrel roofs along the cable), the aviation lights and the
  //    four corner lanterns
  for (const sz of [-1, 1]) {
    const zc = sz * G.cablePlanes[1];
    tbox(k, 'tower', 12, 3, 3.4, tx, 85.5, zc, 0, gr);
    const roof = new THREE.CylinderGeometry(1.7, 1.7, 12, near ? 8 : 4, 1, false, 0, Math.PI);
    roof.rotateZ(Math.PI / 2);
    tgeo(k, 'tower', roof, M(tx, 88.5, zc), { colour: P3C.copper, rough: 0.5, metal: 0.5, hide });
    roof.dispose();
    const av = new THREE.OctahedronGeometry(0.45, 0);
    tgeo(k, 'tower', av, M(tx, 90.6, zc), { colour: '#ff2a1a', glow: 4, hide });
    av.dispose();
    if (near) c.glows.push({ x: tx, y: 90.6, z: zc, colour: '#ff2a1a', size: 2.6, intensity: 3, kind: 'aviation', noFog: true });
    for (const sx of [-1, 1]) {
      const px = tx + sx * (hx - 0.9), pz = sz * (hz - 0.9);
      if (near) {
        tbox(k, 'tower', 0.32, 2.6, 0.32, px, 85.5, pz, 0, { colour: P3C.iron, rough: 0.5, metal: 0.6, hide });
        tbox(k, 'tower', 0.9, 1.2, 0.9, px, 88.1, pz, 0, { colour: '#ffb866', glow: 2.5, hide });
        const cap = new THREE.ConeGeometry(0.75, 0.6, 4);
        cap.rotateY(Math.PI / 4);
        tgeo(k, 'tower', cap, M(px, 89.6, pz), { colour: P3C.iron, rough: 0.5, metal: 0.6, hide });
        cap.dispose();
        c.glows.push({ x: px, y: 88.7, z: pz, colour: '#ffb866', size: 1.6, intensity: 2.2, kind: 'lantern' });
      } else tbox(k, 'tower', 0.9, 3.8, 0.9, px, 85.5, pz, 0, { colour: '#ffb866', glow: 2.5, hide });
    }
  }
  if (near) c.lights.push({ x: tx, y: 80, z: 0, colour: '#ffb866', radius: 30, gain: 0.6 });
}

/** An anchorage at x = ax (deck = the road's height there). */
function anchorage(k: Kit, ax: number, deck: number, near: boolean) {
  const hide: Hide = near ? [centre(ax), 0, 2] : [centre(ax), 0, 3];
  const g = nyNaturalHeight(ax, 0);
  const top = deck + 2;
  const gr: PartOpts = { colour: P3C.granite, rough: 0.82, hide };
  const gp: PartOpts = { colour: P3C.granitePale, rough: 0.8, hide };
  const gd: PartOpts = { colour: P3C.graniteDark, rough: 0.85, hide };
  const W = G.anchorage.alongX;
  tbox(k, 'anchorage', W + 2, 1.5, W + 2, ax, g - 0.5, 0, 0, gd);
  // the core under the road
  tbox(k, 'anchorage-core', W, deck - 1.3 - g, 19, ax, g, 0, 0, gr);
  for (const sz of [-1, 1]) {
    // the side masses beside the roadway, battered 1 m
    const m = new THREE.BoxGeometry(W, top - 2.5 - g, 12.5);
    m.translate(0, (top - 2.5 - g) / 2, sz * 15.75);
    const p = m.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const t = p.getY(i) / (top - 2.5 - g);
      const z = p.getZ(i);
      p.setXYZ(i, p.getX(i) * (1 - 0.02 * t), p.getY(i), Math.abs(z) > 15.75 ? z - Math.sign(z) * t : z);
    }
    tgeo(k, 'anchorage', m, M(ax, g), gr, [[ax - W / 2, g, sz > 0 ? 9.5 : -22, ax + W / 2, top, sz > 0 ? 22 : -9.5]]);
    m.dispose();
    tbox(k, 'anchorage', W, 1.0, 13.0, ax, top - 2.5, sz * 15.6, 0, gp);
    tbox(k, 'anchorage', W - 1, 1.5, 12.2, ax, top - 1.5, sz * 15.7, 0, gr);
    // the cable shoe
    const sx = ax > 0 ? SHOE.e : SHOE.w;
    tbox(k, 'anchorage', 5, 1.4, 2.2, sx, top, sz * G.cablePlanes[1], 0, { colour: P3C.iron, rough: 0.5, metal: 0.6, hide });
    if (near) {
      // a blind round arch on each side face: 18 m wide
      const s = new THREE.Shape();
      const crown = Math.min(top - 4, g + 17);
      const rr = 9, spring = crown - rr;
      s.moveTo(-9, g + 0.5);
      for (let a = 0; a <= 10; a++) s.lineTo(-rr * Math.cos((a / 10) * Math.PI), spring + rr * Math.sin((a / 10) * Math.PI));
      s.lineTo(9, g + 0.5);
      const ag = new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: false });
      ag.translate(0, 0, sz > 0 ? 21.9 : -22.4);
      tgeo(k, 'anchorage', ag, M(ax), gd);
      ag.dispose();
    }
  }
}

export const granite: ArtModule = (c) => {
  const S = c.tracks[SPRINT];
  // the road's height on the axis by x, from the sprint's own track (the bridge is on z 0)
  const deckY = (x: number) => {
    if (!S) return graniteDeckY(x);
    const i = S.nearestGlobal(x, 0, graniteDeckY(x));
    return Math.abs(S.z[i]) < 3 ? S.y[i] : graniteDeckY(x);
  };
  const N = c.heroes.near(), F = c.heroes.far();
  for (const tx of G.towerX) { tower(c, N, tx, true); tower(c, F, tx, false); }
  for (const ax of G.anchorX) { anchorage(N, ax, deckY(ax), true); anchorage(F, ax, deckY(ax), false); }

  // ---- the cables
  const saddle = G.cableSaddle, low = G.cableLow, T = G.towerX[1];
  const shoeY = { e: deckY(G.anchorX[1]) + 2.6, w: deckY(G.anchorX[0]) + 2.6 };
  const cableY = (x: number) => {
    if (Math.abs(x) <= T) return low + (saddle - low) * (x / T) ** 2;
    if (x > 0) { const t = (x - T) / (SHOE.e - T); return saddle + (shoeY.e - saddle) * t - 5 * 4 * t * (1 - t); }
    const t = (-T - x) / (-T - SHOE.w); return saddle + (shoeY.w - saddle) * t - 2 * 4 * t * (1 - t);
  };
  const lowPreset = c.preset.name === 'low';
  for (const sz of [-1, 1]) {
    const zc = sz * G.cablePlanes[1];
    for (const [a, b] of [[SHOE.e, T], [T, -T], [-T, SHOE.w]] as const) {
      for (const near of [true, false]) {
        const step = near ? 7 : 30;
        const n = Math.max(3, Math.round(Math.abs(a - b) / step));
        const pts: THREE.Vector3[] = [];
        for (let i = 0; i <= n; i++) { const x = a + (b - a) * (i / n); pts.push(new THREE.Vector3(x, cableY(x), zc)); }
        const path = new THREE.CurvePath<THREE.Vector3>();
        for (let i = 1; i < pts.length; i++) path.add(new THREE.LineCurve3(pts[i - 1], pts[i]));
        const tube = new THREE.TubeGeometry(path as unknown as THREE.Curve<THREE.Vector3>, n, 0.55, near ? 6 : 4, false);
        const mid = (a + b) / 2;
        tgeo(near ? N : F, 'cable', tube, undefined, { colour: P3C.steelBlack, rough: 0.45, metal: 0.7, hide: near ? nearHide(mid) : farHide(mid) });
        tube.dispose();
      }
    }
    // the necklace: a bulb every 6 m (12 on Low) along the cable
    for (let x = SHOE.e - 3; x > SHOE.w; x -= lowPreset ? 12 : 6) {
      if (Math.abs(Math.abs(x) - T) < 4) continue;
      c.glows.push({ x, y: cableY(x) + 0.6, z: zc, colour: '#fff1c8', size: 0.9, intensity: 2, kind: 'necklace' });
    }
  }

  // ---- hangers every 6 m on both planes (none within 5 m of a tower), thin steel posts
  const hang: PartOpts = { colour: P3C.steelBlack, rough: 0.5, metal: 0.7 };
  for (let x = SHOE.e; x >= SHOE.w - 0.01; x -= 6) {
    if (Math.abs(Math.abs(x) - T) < 5) continue;
    const top = cableY(x) - 0.3, bot = deckY(x) - 0.1;
    if (top - bot < 1.2) continue;
    const o = { ...hang, hide: nearHide(x) };
    for (const sz of [-1, 1]) {
      const zc = sz * G.cablePlanes[1], w = 0.07;
      const P = (dx: number, dz: number, y: number) => new THREE.Vector3(x + dx, y, zc + dz);
      tquad(N, 'hanger', P(-w, -w, bot), P(w, -w, bot), P(w, -w, top), P(-w, -w, top), o, new THREE.Vector3(0, 0, -1));
      tquad(N, 'hanger', P(w, w, bot), P(-w, w, bot), P(-w, w, top), P(w, w, top), o, new THREE.Vector3(0, 0, 1));
      tquad(N, 'hanger', P(w, -w, bot), P(w, w, bot), P(w, w, top), P(w, -w, top), o, new THREE.Vector3(1, 0, 0));
      tquad(N, 'hanger', P(-w, w, bot), P(-w, -w, bot), P(-w, -w, top), P(-w, w, top), o, new THREE.Vector3(-1, 0, 0));
    }
  }

  // ---- the deck's steel: walkways, railings, stiffening trusses, the underside, floor beams
  const step = 6;
  for (let x = G.anchorX[1] - G.anchorage.alongX / 2; x > G.anchorX[0] + G.anchorage.alongX / 2 + 0.01; x -= step) {
    const xb = Math.max(x - step, G.anchorX[0] + G.anchorage.alongX / 2);
    const ya = deckY(x), yb = deckY(xb);
    const inTower = (q: number) => G.towerX.some((tx) => Math.abs(q - tx) < TOWER.halfX + 0.2);
    const hide = nearHide((x + xb) / 2);
    for (const sz of [-1, 1]) {
      const zi = sz * 8.4, zo = sz * 12;
      const V = (px: number, y: number, z: number) => new THREE.Vector3(px, y, z);
      tquad(N, 'walkway', V(x, ya - 0.1, zi), V(xb, yb - 0.1, zi), V(xb, yb - 0.1, zo), V(x, ya - 0.1, zo), { colour: P3C.granitePale, rough: 0.7, hide }, UP);
      tquad(c.lattice, 'railing', V(x, ya - 0.1, zo), V(xb, yb - 0.1, zo), V(xb, yb + 1.0, zo), V(x, ya + 1.0, zo), { colour: P3C.steelBlack, rough: 0.5, metal: 0.6, pattern: 2 });
      if (!inTower(x) || !inTower(xb)) {
        tquad(c.lattice, 'truss', V(x, ya - 0.2, zo), V(xb, yb - 0.2, zo), V(xb, yb - 3.8, zo), V(x, ya - 3.8, zo), { colour: P3C.steelBlue, rough: 0.5, metal: 0.6, pattern: 1 });
      }
      // the far version: a solid fascia, every 4 steps
      if (Math.round((G.anchorX[1] - G.anchorage.alongX / 2 - x) / step) % 4 === 0) {
        const xf = Math.max(x - step * 4, G.anchorX[0] + G.anchorage.alongX / 2), yf = deckY(xf);
        tquad(F, 'truss', V(x, ya - 3.8, zo), V(xf, yf - 3.8, zo), V(xf, yf + 0.9, zo), V(x, ya + 0.9, zo), { colour: P3C.steelBlue, rough: 0.6, metal: 0.4, hide: farHide((x + xf) / 2) }, new THREE.Vector3(0, 0, sz));
        if (sz > 0) tquad(F, 'deck-under', V(x, ya - 3.8, -12), V(xf, yf - 3.8, -12), V(xf, yf - 3.8, 12), V(x, ya - 3.8, 12), { colour: P3C.steelBlue, hide: farHide((x + xf) / 2) }, DOWN);
      }
    }
    // the underside and a floor beam every 12 m (seen from the Quay and the river)
    const V = (px: number, y: number, z: number) => new THREE.Vector3(px, y, z);
    tquad(N, 'deck-under', V(x, ya - 3.8, -12), V(xb, yb - 3.8, -12), V(xb, yb - 3.8, 12), V(x, ya - 3.8, 12), { colour: P3C.steelBlue, rough: 0.7, metal: 0.4, hide }, DOWN);
    if (Math.round((G.anchorX[1] - G.anchorage.alongX / 2 - x) / step) % 2 === 0) {
      tbox(N, 'deck-under', 0.5, 1.1, 24, x, ya - 4.9, 0, 0, { colour: P3C.steelBlue, rough: 0.7, metal: 0.4, hide });
    }
  }

  // ---- the 44 twin-globe lamps: every 30 m on both walkways, kept 12 m from the towers
  for (const sz of [-1, 1]) for (let x = 380; x > SHOE.w; x -= 30) {
    if (Math.abs(Math.abs(x) - T) <= 12) continue;
    const y = deckY(x) - 0.1, z = sz * 10.6;
    lampLight(c, twinGlobe(N, x, y, z, Math.PI / 2, nearHide(x)), '#ffc98a');
    twinGlobe(F, x, y, z, Math.PI / 2, farHide(x), true);
  }

  // ---- the circuit doesn't drive the bridge: its road deck
  if (S && c.route !== SPRINT) {
    const span = (S.def.dressedSpans ?? []).find((d) => d.dress === 'newyork-suspended');
    if (span) {
      const [i0, i1] = spanIdx(S, span.from, span.to);
      deckSlab(c, S, i0, i1, { style: 'steel', far: true, kitFor: (x, _z, far) => ({ kit: far ? F : N, hide: far ? farHide(x) : nearHide(x) }) });
    }
  }

  // ---- replay-camera blockers: the towers' legs and heads, the anchorages' side masses
  for (const tx of G.towerX) {
    for (const sz of [-1, 1]) c.bands.push({ x: tx, z: sz * 16.5, r: 5, y0: -3, y1: 86 });
    c.bands.push({ x: tx, z: 0, r: 9, y0: 60, y1: 90 });
  }
  for (const ax of G.anchorX) for (const sz of [-1, 1]) c.bands.push({ x: ax, z: sz * 16, r: 6, y0: 4, y1: deckY(ax) + 2 });
  return [];
};
