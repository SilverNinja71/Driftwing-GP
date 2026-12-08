// The bridge (hero): two original towers, cables, suspenders, deck truss, walkways, lamps and the two
// anchorage gates the road passes through. World coordinates (x = -1640 axis). LOD 0 = near recipe,
// LOD 1 = far recipe (seen from the city, 0.6-3.5 km). S = bay-solid, L = bay-cut (lattice + wires),
// A = glow (night only).
import * as THREE from 'three';
import { Kit, taper, beam, plate, arc, circle, cyl, box, sbox, tube, prism, sweep, rect, V } from './geo.ts';
import { deckY, BX } from './tracks.ts';

export const RED = '#b5402c', RED_DK = '#9c3424', CABLE = '#a53a29', CONC = '#b8b0a2', CONC_DK = '#7f786c', MOUTH = '#2a2420', WALK = '#a19a8e', LAMP_Y = '#ffd9a0', AIR = '#ff3020';
export const T = { north: -1700, nTower: -1530, sTower: -830, south: -660, gateHalf: 15 };
export const CABLE_X = 13.5, LEAN = (2.0 * Math.PI) / 180, TOP = 152, LEG_X = 17;
const tl = Math.tan(LEAN);

/** tower-local helpers: h = height above the deck at the tower */
const legC = (h: number) => LEG_X - h * tl; // leg centre (|x|)
const legW = (h: number) => 5 - (1.5 * h) / 97.8; // across (x)
const legD = (h: number) => 6 - (2 * h) / 97.8; // along (z)
const inner = (h: number) => legC(h) - legW(h) / 2;

export const SAG_LOW = 12; // cable above the deck at mid-span
export const SADDLE_Y = TOP + 1.8;
const zMid = (T.nTower + T.sTower) / 2, half = (T.sTower - T.nTower) / 2;
const mouthZ = (end: 'n' | 's') => (end === 'n' ? T.north + T.gateHalf : T.south - T.gateHalf);
const mouthY = (end: 'n' | 's') => deckY(mouthZ(end)) + 9;
/** main cable height at z (both planes) */
export function cableY(z: number) {
  const low = deckY(zMid) + SAG_LOW;
  if (z >= T.nTower && z <= T.sTower) return low + (SADDLE_Y - low) * ((z - zMid) / half) ** 2;
  const end = z < T.nTower ? 'n' : 's';
  const z0 = end === 'n' ? T.nTower : T.sTower, z1 = mouthZ(end), y0 = SADDLE_Y, y1 = mouthY(end);
  const u = (z - z0) / (z1 - z0);
  const sag = 1.714e-4 * (z1 - z0) ** 2; // same horizontal tension and load as the main span
  return y0 + (y1 - y0) * u - 4 * sag * u * (1 - u);
}

function tower(k: Kit, zt: number, lod: 0 | 1) {
  const yd = deckY(zt);
  const Y = (h: number) => yd + h;
  const hBase = 8 - yd, hTop = TOP - yd;
  // the pier: a rounded concrete stadium in the strait with a stepped cap; dark below the tide line
  const stadium = (hx: number, hz: number) => [...arc(hx - hz, 0, hz, hz, -Math.PI / 2, Math.PI / 2, lod ? 4 : 8), ...arc(-(hx - hz), 0, hz, hz, Math.PI / 2, (3 * Math.PI) / 2, lod ? 4 : 8)] as [number, number][];
  const pierCol = (x: number, y: number) => (y < 2.5 ? CONC_DK : CONC);
  k.add(prism(stadium(27, 9).map(([x, z]) => [BX + x, zt + z]), -8, 14), pierCol);
  k.add(prism(stadium(25, 7.5).map(([x, z]) => [BX + x, zt + z]), 6, 2), CONC);
  // the legs: chamfered boxes tapering 5 x 6 m at the deck to 3.5 x 4 m at the top, leaning in 2 degrees
  for (const s of [-1, 1]) {
    const ring = (h: number, grow = 0) => ({ y: Y(h), cx: BX + s * legC(h), cz: zt, w: legW(h) + grow, d: legD(h) + grow });
    k.add(taper([ring(hBase), ring(hTop)], 0.7), RED);
    if (lod === 0) for (const h of [-7, 27, 48, 67, 84]) k.add(taper([ring(h - 0.35, 0.5), ring(h + 0.35, 0.5)], 0.8), RED_DK);
    // the saddle housing on top, the cable's seat (a half drum along z), and its aircraft lamp
    const sx = BX + s * legC(hTop);
    k.add(taper([{ y: TOP, cx: sx, cz: zt, w: 4.3, d: 4.9 }, { y: TOP + 1.0, cx: sx, cz: zt, w: 4.3, d: 4.9 }], 0.4), RED_DK);
    const drum = new THREE.CylinderGeometry(1.7, 1.7, 5.4, lod ? 6 : 10, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(-Math.PI / 2).translate(sx, TOP + 1.0, zt);
    k.add(drum, RED);
    k.add(box(0.7, 0.7, 0.7, sx, TOP + 3.1, zt), AIR, 'A');
  }
  const D = 3.0; // the portal and panels' depth along the bridge (the legs are 4-6 m deep)
  const at = (g: THREE.BufferGeometry) => g.translate(BX, yd, zt);
  // the lowest portal: an elliptical arch springing 14 m above the deck, crowned at 22 m, beam to 27 m
  const a = inner(14) + 0.2, X = legC(20);
  k.add(at(plate([[-X, 14], [-X, 27], [X, 27], [X, 14], ...arc(0, 14, a, 8, 0, Math.PI, lod ? 8 : 16)], D)), RED);
  // three diamond-lattice (X) panels between struts at 27, 48, 67 and 84 m (21, 19 and 17 m: they
  // diminish upwards, so the tower looks taller than it is)
  const struts = [27, 48, 67, 84];
  for (const h of struts) k.add(at(box(2 * legC(h), 2.0, D + 0.4, 0, h, 0)), RED_DK);
  for (let i = 0; i < 3; i++) {
    const h0 = struts[i] + 1, h1 = struts[i + 1] - 1;
    const p = (s: number, h: number) => V(s * (inner(h) + 0.4), h, 0);
    k.add(at(beam(p(-1, h0), p(1, h1), D - 0.6, 1.5)), RED);
    k.add(at(beam(p(1, h0), p(-1, h1), D - 0.6, 1.5)), RED);
    if (lod === 0) k.add(at(plate([[0, 2.2], [2.2, 0], [0, -2.2], [-2.2, 0]], D).translate(0, (h0 + h1) / 2, 0)), RED_DK);
  }
  // the crown: a deep top beam with a round oculus (ringed), capped across both legs
  const Xc = legC(91);
  k.add(at(plate([[-Xc, 84], [Xc, 84], [Xc, hTop], [-Xc, hTop]], D, [circle(0, 91.4, 4.3, lod ? 10 : 20).reverse()], 12)), RED);
  if (lod === 0) k.add(at(new THREE.TorusGeometry(4.75, 0.5, 5, 20).translate(0, 91.4, 0)), RED_DK);
  k.add(at(box(2 * (legC(hTop) + legW(hTop) / 2 + 0.5), 1.2, legD(hTop) + 0.6, 0, hTop + 0.6, 0)), RED_DK);
  k.add(box(0.9, 0.9, 0.9, BX, TOP + 1.8, zt), AIR, 'A');
  // below the deck: the strut that carries the truss, an X down to the pier and a strut at its foot
  k.add(at(box(2 * legC(-6.5), 2.0, D + 0.4, 0, -6.5, 0)), RED_DK);
  if (lod === 0 || true) {
    const h0 = -8, h1 = hBase + 4;
    const p = (s: number, h: number) => V(s * (inner(h) + 0.4), h, 0);
    k.add(at(beam(p(-1, h0), p(1, h1), D - 0.6, 1.6)), RED);
    k.add(at(beam(p(1, h0), p(-1, h1), D - 0.6, 1.6)), RED);
    k.add(at(box(2 * legC(h1), 1.8, D + 0.4, 0, h1, 0)), RED_DK);
  }
}

/** the anchorage gate: the road passes through it; the cables dive into its face above the opening */
function gate(k: Kit, end: 'n' | 's', lod: 0 | 1) {
  const zc = end === 'n' ? T.north : T.south, dir = end === 'n' ? 1 : -1; // dir: towards the tower (+z for north)
  const yr = deckY(zc), base = (end === 'n' ? 50.9 : 45.2) - 3;
  const open = 12.6, W = 20, top = yr + 14, step = yr + 11, lintel = yr + 7.0;
  const front = zc + dir * T.gateHalf, mid = zc + dir * (T.gateHalf - 10), back = zc - dir * T.gateHalf;
  const zr = (a: number, b: number) => [Math.min(a, b), Math.max(a, b)];
  const blockZ = (za: number, zb: number, x0: number, x1: number, y0: number, y1: number, col: string) => {
    const [z0, z1] = zr(za, zb);
    k.add(box(x1 - x0, y1 - y0, z1 - z0, BX + (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), col);
  };
  for (const s of [-1, 1]) {
    const x0 = s > 0 ? open : -W, x1 = s > 0 ? W : -open;
    blockZ(front, mid, x0, x1, base, step, CONC); // the front step
    blockZ(mid, back, x0, x1, base, top, CONC); // the back block
    if (lod === 0) {
      blockZ(front + dir * 0.4, back - dir * 0.4, x0 - 0.3 * s, x1 + 0.3 * s, yr + 3.6, yr + 4.2, CONC_DK); // band course
      blockZ(front + dir * 0.3, mid, x0 - 0.2, x1 + 0.2, step - 0.6, step, CONC_DK);
    }
    // the cable's mouth: a dark arched recess in the front face just above the opening's corner
    const mx = BX + s * CABLE_X;
    k.add(plate([...arc(0, 0.6, 1.2, 1.0, 0, Math.PI, 8), [-1.2, -1.6], [1.2, -1.6]] as [number, number][], 0.6).translate(mx, yr + 9.0, front + dir * 0.05), MOUTH);
  }
  blockZ(front, mid, -open, open, lintel, step, CONC);
  blockZ(mid, back, -open, open, lintel, top, CONC);
  // a lantern on each top corner (night)
  for (const s of [-1, 1]) {
    k.add(cyl(0.5, 0.6, 2.2, 6, BX + s * (W - 1.5), top, back + dir * 1.5), RED_DK);
    k.add(box(0.8, 0.9, 0.8, BX + s * (W - 1.5), top + 2.6, back + dir * 1.5), LAMP_Y, 'A');
  }
}

/** the cables, suspenders and deck: S = deck, truss, walkways; L = cables, suspenders, railings */
function spanParts(k: Kit, lod: 0 | 1) {
  const zN = mouthZ('n'), zS = mouthZ('s');
  // cables: x = +-13.5, through the saddles; 8 sides near, 6 far
  for (const s of [-1, 1]) {
    const pts: THREE.Vector3[] = [];
    const add = (z0: number, z1: number, n: number) => { for (let i = 0; i <= n; i++) { const z = z0 + ((z1 - z0) * i) / n; if (pts.length && Math.abs(pts[pts.length - 1].z - z) < 0.01) continue; pts.push(V(BX + s * CABLE_X, cableY(z), z)); } };
    add(zN, T.nTower, lod ? 10 : 18); add(T.nTower, T.sTower, lod ? 40 : 72); add(T.sTower, zS, lod ? 10 : 18);
    k.add(tube(pts, pts.map(() => 0.45), lod ? 5 : 8), CABLE, 'L');
  }
  // suspenders every 15 m (the side spans too), from the truss's top chord to the cable (open 4-sided)
  const hangers: number[] = [];
  // main span: symmetric about mid-span (z -1,180 +- 7.5 + 15k), 46 a plane, 12.5 m end bays
  for (let z = zMid - 337.5; z <= zMid + 337.5 + 0.1; z += 15) hangers.push(z);
  for (let z = T.nTower - 15; z > zN + 8; z -= 15) hangers.push(z);
  for (let z = T.sTower + 15; z < zS - 8; z += 15) hangers.push(z);
  for (const z of hangers) for (const s of [-1, 1]) {
    const y0 = deckY(z) - 0.3, y1 = cableY(z) - 0.4;
    k.add(new THREE.CylinderGeometry(0.17, 0.17, y1 - y0, 4, 1, true).translate(BX + s * CABLE_X, (y0 + y1) / 2, z), CABLE, 'L');
  }
  // the deck, swept along the road's own profile: walkways (8.6 to 13.9 m), the soffit under the road,
  // the deck truss at +-13.5 (chords real, the Warren web on the cut material), lateral bracing as a card
  const step = lod ? 30 : 15;
  const st: [number, number, number][] = [];
  for (let z = zN - 1; z < zS + 1; z += step) st.push([BX, deckY(z), z]);
  st.push([BX, deckY(zS + 1), zS + 1]);
  if (lod === 0) {
    for (const s of [-1, 1]) {
      k.add(sweep(st, (s > 0 ? [[8.6, 0], [8.6, 0.15], [13.9, 0.15], [13.9, -0.55], [8.6, -0.55]] : [[-8.6, -0.55], [-13.9, -0.55], [-13.9, 0.15], [-8.6, 0.15], [-8.6, 0]]) as [number, number][]), WALK);
      k.add(sweep(st, rect(s * CABLE_X, -0.95, 0.7, 0.8), true), RED); // top chord
      k.add(sweep(st, rect(s * CABLE_X, -5.0, 0.7, 1.0), true), RED); // bottom chord
      k.add(sweep(st, [[s * CABLE_X, -4.5], [s * CABLE_X, -1.35]]), RED, 'L'); // Warren web (cut cell)
      k.add(sweep(st, [[s * 13.9, 0.15], [s * 13.9, 1.3]]), RED, 'L'); // outer railing (cut cell)
    }
    k.add(sweep(st, [[13.9, -1.0], [-13.9, -1.0]]), RED_DK); // soffit
    k.add(sweep(st, [[-CABLE_X, -5.4], [CABLE_X, -5.4]]), RED_DK, 'L'); // lateral bracing (cut cell)
  } else {
    // far: a closed band, the truss painted on its sides (solid atlas cell), walkway tops
    k.add(sweep(st, [[-13.9, 0.15], [-13.9, -5.5], [13.9, -5.5], [13.9, 0.15]]), RED);
    for (const s of [-1, 1]) k.add(sweep(st, (s > 0 ? [[8.6, 0.15], [13.9, 0.15]] : [[-13.9, 0.15], [-8.6, 0.15]]) as [number, number][]), WALK);
  }
  // lamp standards every 45 m from mid-span (z -1,180 + 45k: hanger midpoints in the main span, 5 m or
  // more from any hanger in the side spans), on the walkways' outer edge at +-13.2 (corridor + 4 m is
  // 12.6 on the bridge); the pools are the road's lampZone { from: 882, to: 1872, spacing: 45 }
  if (lod === 0) for (let z = zMid - 495; z <= zMid + 495 + 0.1; z += 45) for (const s of [-1, 1]) {
    const y = deckY(z);
    k.add(new THREE.CylinderGeometry(0.11, 0.15, 7.4, 4, 1, true).translate(BX + s * 13.2, y + 3.85, z), RED_DK);
    k.add(new THREE.CylinderGeometry(0.07, 0.07, 1.8, 4, 1, true).rotateZ(Math.PI / 2).translate(BX + s * 12.4, y + 7.4, z), RED_DK);
    k.add(box(0.55, 0.42, 0.42, BX + s * 11.6, y + 7.2, z), LAMP_Y, 'A');
  }
}

export function bridge(lod: 0 | 1) {
  const k = new Kit('bridge' + lod);
  tower(k, T.nTower, lod); tower(k, T.sTower, lod);
  gate(k, 'n', lod); gate(k, 's', lod);
  spanParts(k, lod);
  return k;
}
/** separate parts for the cost table */
export function bridgeParts(lod: 0 | 1) {
  const tw = new Kit('tower'); tower(tw, T.nTower, lod);
  const gt = new Kit('gate'); gate(gt, 'n', lod);
  const sp = new Kit('span'); spanParts(sp, lod);
  return { tower: tw, gate: gt, span: sp };
}
