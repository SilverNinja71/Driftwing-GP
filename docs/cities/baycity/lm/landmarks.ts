// The other landmarks, in world coordinates at the layout's sites. Each returns a Kit (S solid, L cut and
// wire, A glow). lod 0 = near recipe, 1 = far.
import * as THREE from 'three';
import { Kit, box, sbox, cyl, lathe, plate, arc, circle, prism, hipRoof, beam, taper, tube, mesh, quad, rng, V } from './geo.ts';
import { bayHeight } from '../scripts/bayRegion.ts';
import { victorian, PASTEL } from './houses.ts';

const BRICK = '#9a5040', BRICK_DK = '#7a3d31', STONE = '#cdbfa6', SAND = '#d9bd94', SLATE = '#59606a', COPPER = '#6f9c8a', CONC = '#c4bcae', WHITE = '#efece4', TIMBER = '#7b6650', IRON = '#2f3438', GLASSY = '#9fb8c4', LAMP = '#ffd49a', AIR = '#ff3020', CREAM = '#efe3c2', MAROON = '#7a2630';

/** The clock pier: an Italianate campanile on the pier's head, the long arched-window shed, the deck */
export function clockPier(lod: 0 | 1) {
  const k = new Kit('clock pier');
  const X = 130, Z = -655, Y = 3.2;
  k.add(box(160, 0.8, 120, 130, Y - 0.4, -705), TIMBER); // deck x 50-210, z -645..-765
  if (lod === 0) for (let x = 54; x <= 206; x += 19) for (const z of [-647, -763]) k.add(new THREE.CylinderGeometry(0.35, 0.35, 12, 5, 1, true).translate(x, Y - 6.8, z), TIMBER);
  // the shed: x 60-200, z -665..-700, 12 m, a shallow gable with a clerestory; arched windows from the atlas
  k.add(sbox(140, 9, 35, 130, Y, -682.5), STONE);
  k.add(plate([[-18.5, 0], [18.5, 0], [0, 3.6]], 141).rotateY(Math.PI / 2).translate(130, Y + 9, -682.5), SLATE);
  if (lod === 0) {
    k.add(sbox(141, 0.6, 36, 130, Y + 8.8, -682.5), WHITE); // cornice
    k.add(sbox(120, 2.4, 6, 130, Y + 10.6, -682.5), STONE); // clerestory
    k.add(plate([[-3.4, 0], [3.4, 0], [0, 1.2]], 121).rotateY(Math.PI / 2).translate(130, Y + 13, -682.5), SLATE);
  }
  // the campanile: plinth, brick shaft with corner pilasters and stone bands, clock stage, open belfry,
  // low pyramid cap; top at 65.2
  k.add(sbox(14.5, 4, 14.5, X, Y, Z), STONE);
  k.add(sbox(12, 40, 12, X, Y + 4, Z), BRICK);
  if (lod === 0) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.add(sbox(1.4, 40, 1.4, X + sx * 5.6, Y + 4, Z + sz * 5.6), BRICK_DK);
    for (const h of [14, 24, 34]) k.add(sbox(12.6, 0.6, 12.6, X, Y + h, Z), STONE);
  }
  k.add(sbox(13.2, 7.5, 13.2, X, Y + 44, Z), STONE); // clock stage 47.2..54.7
  for (const [dx, dz, ry] of [[0, 6.65, 0], [0, -6.65, Math.PI], [6.65, 0, Math.PI / 2], [-6.65, 0, -Math.PI / 2]] as [number, number, number][]) {
    k.add(new THREE.CylinderGeometry(2.7, 2.7, 0.3, lod ? 10 : 20).rotateX(Math.PI / 2).rotateY(ry).translate(X + dx, Y + 47.8, Z + dz), CREAM);
    if (lod === 0) k.add(new THREE.TorusGeometry(2.85, 0.22, 4, 20).rotateY(ry).translate(X + dx, Y + 47.8, Z + dz), IRON);
  }
  // belfry 54.7..61.7: corner piers and an arcade plate on each face with two round-arched openings
  const bfY = Y + 51.5;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.add(sbox(2.2, 7, 2.2, X + sx * 5.4, bfY, Z + sz * 5.4), STONE);
  if (lod === 0) {
    const holes = [-2.3, 2.3].map((cx) => [...arc(cx, 4.2, 1.5, 1.5, 0, Math.PI, 8), [cx - 1.5, 0.6], [cx + 1.5, 0.6]].reverse() as [number, number][]);
    for (const ry of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      const g = plate([[-4.4, 0], [4.4, 0], [4.4, 7], [-4.4, 7]], 0.6, holes).rotateY(ry);
      const off = new THREE.Vector3(0, 0, 5.6).applyAxisAngle(new THREE.Vector3(0, 1, 0), ry);
      k.add(g.translate(X + off.x, bfY, Z + off.z), STONE);
    }
  }
  k.add(sbox(13.6, 0.9, 13.6, X, bfY + 7, Z), WHITE);
  k.add(hipRoof(13.0, 13.0, 3.6).translate(X, bfY + 7.9, Z), COPPER);
  k.add(box(0.5, 0.5, 0.5, X, bfY + 12, Z), AIR, 'A');
  return k;
}

/** Pelican Island: the cellhouse, the lighthouse, the water tower on its trestle, the dock shed, ruins */
export function island(lod: 0 | 1) {
  const k = new Kit('island');
  // cellhouse 90 x 25 x 14, flat roof with a parapet and a row of roof vents
  k.add(sbox(90, 14, 25, 310, 37, -1460), CONC);
  k.add(sbox(91, 1.2, 26, 310, 51, -1460), '#b0a898');
  if (lod === 0) {
    for (let x = 274; x <= 346; x += 12) k.add(sbox(3, 2.2, 3, x, 52, -1460), '#8f897e');
    k.add(sbox(24, 9, 14, 248, 37, -1452), CONC); // the low admin wing towards the lighthouse
    k.add(sbox(22, 6, 16, 362, 36, -1478), '#b7ae9e');
  }
  // lighthouse: octagonal tapering concrete tower, gallery, lantern room, dome (top at 58)
  const LX = 240, LZ = -1460, LY = 34.2;
  k.add(taper([{ y: LY, cx: LX, cz: LZ, w: 5.2, d: 5.2 }, { y: LY + 17.5, cx: LX, cz: LZ, w: 3.6, d: 3.6 }], 1.4), WHITE);
  k.add(cyl(2.9, 2.9, 0.6, lod ? 8 : 12, LX, LY + 17.5, LZ), IRON); // gallery
  k.add(cyl(1.6, 1.6, 3.0, lod ? 8 : 12, LX, LY + 18.1, LZ, true), GLASSY, lod ? 'S' : 'S'); // lantern room
  k.add(lathe([[1.9, 0], [1.6, 0.9], [0.9, 1.8], [0.2, 2.6], [0.05, 3.2]], lod ? 8 : 12).translate(LX, LY + 21.1, LZ), IRON);
  k.add(box(1.0, 1.4, 1.0, LX, LY + 19.6, LZ), LAMP, 'A');
  // water tower: tank 9 m across x 8 m on a 4-leg braced trestle; top 30 m above the ground (25.9)
  const WX = 380, WZ = -1440, WY = 25.9;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.add(beam(V(WX + sx * 4.5, WY, WZ + sz * 4.5), V(WX + sx * 3, WY + 21, WZ + sz * 3), 0.5, 0.5), IRON, lod ? 'L' : 'S');
  if (lod === 0) for (const h of [7, 14]) for (const [a, b] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]] as number[][][]) {
    const r = 4.5 - (1.5 * h) / 21;
    k.add(beam(V(WX + a[0] * r, WY + h, WZ + a[1] * r), V(WX + b[0] * r, WY + h, WZ + b[1] * r), 0.3, 0.3), IRON, 'L');
  }
  k.add(cyl(4.5, 4.5, 8, lod ? 10 : 16, WX, WY + 21, WZ), '#c9c2b4');
  k.add(lathe([[4.7, 0], [3.0, 1.0], [0.3, 1.8]], lod ? 10 : 16).translate(WX, WY + 29, WZ), '#8f897e');
  // the dock shed by the landing and the guardhouse ruin
  k.add(sbox(36, 7, 12, 445, 3, -1418), '#a39a8c');
  k.add(hipRoof(37, 13, 2.2, 24).translate(445, 10, -1418), SLATE);
  if (lod === 0) for (const [x, z, w, h] of [[200, -1420, 10, 3.5], [206, -1426, 2, 2.2], [194, -1414, 1.2, 4.5]] as number[][]) k.add(sbox(w, h, 1.2, x, bayHeight(x, z) - 0.5, z), '#a8a090');
  return k;
}

/** The Brick Fort under the south side span: casemate walls in three tiers, corner bastions, parapet, mast */
export function brickFort(lod: 0 | 1) {
  const k = new Kit('fort');
  const X = -1640, Z = -750, Y = 8.8, H = 14;
  const wall = (cx: number, cz: number, w: number, d: number) => k.add(sbox(w, H, d, cx, Y, cz), BRICK);
  wall(X - 22, Z, 6, 80); wall(X + 22, Z, 6, 80); wall(X, Z - 37, 50, 6); wall(X, Z + 37, 50, 6);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.add(sbox(11, H + 1.5, 11, X + sx * 25, Y - 0.5, Z + sz * 40), BRICK_DK);
  if (lod === 0) {
    for (const h of [4.6, 9.2]) k.add(sbox(51, 0.5, 81, X, Y + h, Z), STONE); // tier lines (the openings are atlas)
    // the parapet's crenels on the cut material, a flag mast with a plain two-colour pennant
    k.add(new THREE.PlaneGeometry(160, 1.4).rotateY(0).translate(0, 0, 0), BRICK, 'L');
    k.parts.pop();
    for (const [cx, cz, w, ry] of [[X - 22, Z, 80, Math.PI / 2], [X + 22, Z, 80, Math.PI / 2], [X, Z - 37, 50, 0], [X, Z + 37, 50, 0]] as number[][]) {
      const off = ry ? [Math.sign(cx - X) * 2.8, 0] : [0, Math.sign(cz - Z) * 2.8];
      k.add(new THREE.PlaneGeometry(w, 1.4).rotateY(ry).translate(cx + off[0], Y + H + 0.7, cz + off[1]), BRICK, 'L');
    }
    k.add(new THREE.CylinderGeometry(0.15, 0.2, 14, 5, 1, true).translate(X + 22, Y + H + 7, Z - 30), WHITE, 'L');
    k.add(new THREE.PlaneGeometry(3.6, 1.6).translate(X + 22 + 1.8, Y + H + 12.8, Z - 30), '#c23a2c', 'L');
  }
  return k;
}

/** The Rotunda: an open Doric ring 40 m across under a dome to 38 m */
const DOME = '#c98f5d';
export function rotunda(lod: 0 | 1) {
  const k = new Kit('rotunda');
  const X = -605, Z = -470, Y = 13;
  k.add(cyl(21, 21.5, 2.2, lod ? 16 : 32, X, Y - 0.6, Z), STONE); // stylobate
  const n = lod ? 12 : 20;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    k.add(new THREE.CylinderGeometry(0.75, 0.9, 11, lod ? 5 : 8, 1, true).translate(X + Math.cos(a) * 19, Y + 1.6 + 5.5, Z + Math.sin(a) * 19), SAND);
  }
  k.add(cyl(20.2, 20.2, 2.6, lod ? 16 : 32, X, Y + 12.6, Z, true), SAND); // entablature ring (open)
  if (lod === 0) k.add(new THREE.RingGeometry(12.5, 20.2, 32, 1).rotateX(-Math.PI / 2).translate(X, Y + 15.2, Z), SAND); // its roof
  k.add(cyl(12.5, 12.5, 10, lod ? 12 : 24, X, Y + 13, Z), SAND); // drum, 7.8 m showing above the ring's roof
  k.add(cyl(13.2, 13.2, 0.8, lod ? 12 : 24, X, Y + 23, Z), STONE); // its cornice
  k.add(lathe([[12.6, 0], [12.3, 2.6], [11.3, 5.2], [9.6, 7.6], [7.2, 9.6], [4.2, 11], [1.6, 11.6]], lod ? 12 : 24).translate(X, Y + 23.8, Z), DOME);
  k.add(cyl(1.6, 1.6, 1.6, lod ? 6 : 8, X, Y + 35.4, Z), SAND); // the lantern on top: the dome reaches 38 m
  k.add(lathe([[1.9, 0], [0.1, 1.0]], lod ? 6 : 8).translate(X, Y + 37, Z), DOME);
  return k;
}

/** Tower Hill lookout: a plain round stone tower 12 m across, 48 m, a corbelled gallery and a glazed lantern room */
export function lookout(lod: 0 | 1) {
  const k = new Kit('lookout');
  const X = 650, Z = -330, Y = 70.5;
  k.add(cyl(7.5, 8, 3, lod ? 10 : 16, X, Y - 1, Z), STONE);
  k.add(new THREE.CylinderGeometry(5.6, 6.0, 38, lod ? 10 : 16, 1, true).translate(X, Y + 2 + 19, Z), '#d8cdb8');
  k.add(cyl(7.0, 5.6, 2.2, lod ? 10 : 16, X, Y + 40, Z), STONE); // corbel
  k.add(cyl(7.0, 7.0, 1.0, lod ? 10 : 16, X, Y + 42.2, Z), STONE); // gallery floor + parapet
  k.add(cyl(4.4, 4.4, 4.2, lod ? 10 : 16, X, Y + 43.2, Z, true), GLASSY);
  k.add(lathe([[4.8, 0], [4.2, 1.0], [2.4, 2.0], [0.1, 2.6]], lod ? 10 : 16).translate(X, Y + 47.4, Z), COPPER);
  k.add(box(1.6, 1.6, 1.6, X, Y + 45, Z), LAMP, 'A');
  return k;
}

/** Grand Hill's two hotels (40 x 25 m, 45 and 60 m) with mansard roofs and dormers */
export function hotels(lod: 0 | 1) {
  const k = new Kit('hotels');
  for (const [x, z, h, ry] of [[352, 338, 45, 0], [408, 318, 60, 0.12]] as number[][]) {
    const y = bayHeight(x, z) - 1;
    const g = (geo: THREE.BufferGeometry) => geo.rotateY(ry).translate(x, 0, z);
    k.add(g(sbox(40, h - 8, 25, 0, y, 0)), '#d9cbb0');
    k.add(g(sbox(41, 1.2, 26, 0, y + h - 8, 0)), WHITE);
    k.add(g(hipRoof(40, 25, 7, 18).translate(0, y + h - 6.8, 0)), SLATE); // mansard, steep
    if (lod === 0) for (let i = -3; i <= 3; i++) for (const s of [-1, 1]) k.add(g(sbox(2.2, 2.4, 1.6, i * 5, y + h - 6, s * 11.6)), WHITE);
  }
  return k;
}

/** The Twin Summits mast: a square lattice tower, 110 m, red and white bands, three aircraft lights */
export function mast(lod: 0 | 1) {
  const k = new Kit('mast');
  const X = -360, Z = 1360, Y = 259.1, H = 110;
  const half = (h: number) => 4 - (3 * h) / H;
  for (let b = 0; b < 11; b++) {
    const h0 = b * 10, h1 = h0 + 10, col = b % 2 ? WHITE : '#d0352a';
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.add(beam(V(X + sx * half(h0), Y + h0, Z + sz * half(h0)), V(X + sx * half(h1), Y + h1, Z + sz * half(h1)), 0.5, 0.5), col, 'L');
    // lattice faces on the cut material (one quad per face per band)
    for (const [a, c] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]] as number[][][])
      k.add(mesh(quad([X + a[0] * half(h0), Y + h0, Z + a[1] * half(h0)], [X + c[0] * half(h0), Y + h0, Z + c[1] * half(h0)], [X + c[0] * half(h1), Y + h1, Z + c[1] * half(h1)], [X + a[0] * half(h1), Y + h1, Z + a[1] * half(h1)])), col, 'L');
  }
  for (const h of [40, 80]) k.add(sbox(2 * half(h) + 2, 0.8, 2 * half(h) + 2, X, Y + h, Z), '#9a9a9a');
  for (const h of [40, 80, 111]) k.add(box(0.8, 0.8, 0.8, X, Y + h + 1.2, Z), AIR, 'A');
  return k;
}

/** Downtown: about 30 set-back towers (40-180 m) and low blocks between them on the grid's east end */
export function downtown(lod: 0 | 1) {
  const k = new Kit('downtown');
  const R = rng(77);
  const TONES = ['#b9b6ae', '#a9b1b8', '#c7bba7', '#8f9aa3', '#d2c9b8', '#9fa7a6', '#b3a58f'];
  let towers = 0;
  // four sites per downtown block (block centres x = 360 + 120i, z = -25 + 110j), towers taller to the middle
  for (let bx = 840; bx <= 1080; bx += 120) for (let bz = -245; bz <= 195; bz += 110) for (const [ox, oz] of [[-26, -24], [26, -24], [-26, 24], [26, 24]]) {
    const x = bx + ox, z = bz + oz;
    if (z < -300 || z > 300) continue;
    const r = R();
    const y = bayHeight(x, z) - 1;
    const cx = x + (R() - 0.5) * 6, cz = z + (R() - 0.5) * 6;
    const tone = TONES[Math.floor(R() * TONES.length)];
    const centre = 1 - Math.min(1, Math.hypot((x - 960) / 200, (z - 20) / 260));
    if (r < 0.62) { // a tower with one or two set-backs, 40-180 m
      const H = Math.min(180, 40 + centre * 115 + R() * 30);
      const w = 20 + R() * 12, d = 18 + R() * 12;
      const t1 = H * (0.55 + R() * 0.2);
      k.add(sbox(w, t1, d, cx, y, cz), tone);
      k.add(sbox(w * 0.78, H - t1, d * 0.78, cx, y + t1, cz), tone);
      if (H > 110) k.add(sbox(w * 0.5, 8, d * 0.5, cx, y + H, cz), tone);
      if (lod === 0) k.add(sbox(w * 0.3, 4, d * 0.3, cx + w * 0.1, y + H + (H > 110 ? 8 : 0), cz), '#7d8288');
      towers++;
    } else { // a low block, 4-10 storeys
      const H = 14 + R() * 24;
      k.add(sbox(44, H, 40, cx, y, cz), tone);
    }
  }
  return { k, towers };
}

/** The Drawbridge Leap: two raised leaves with side girders and heel pits, booms, the two operator houses */
export function drawbridge(lod: 0 | 1) {
  const k = new Kit('drawbridge');
  const Z = -605, ry = 5; // road level at the slip about 5 m
  for (const s of [-1, 1]) {
    // leaf from the heel (x -300 + s*11) up to the tip at the slip's middle (1.7 m up, 0.5 m short)
    const heel = -300 + s * 11, tip = -300 + s * 0.5;
    for (const side of [-1, 1]) k.add(beam(V(heel, ry - 0.2, Z + side * 9.3), V(tip, ry + 1.5, Z + side * 9.3), 0.6, 1.5), '#6a7f8a');
    k.add(sbox(4, 4.5, 22, heel + s * 2, ry - 5, Z), CONC); // the heel pit (counterweight below)
    if (lod === 0) {
      // traffic booms, raised (vertical) beside the road, beyond the corridor + 4 m (12.35 m)
      k.add(sbox(0.5, 1.2, 0.5, heel + s * 1.5, ry, Z + 12.9), '#c8c2b8');
      k.add(box(0.18, 5.5, 0.18, heel + s * 1.5, ry + 1.2 + 2.75, Z + 12.9), '#e8e4dc'); // striped in the atlas
      k.add(box(0.4, 0.4, 0.4, heel + s * 1.5, ry + 1.5, Z - 12.9), AIR, 'A');
    }
  }
  // operator houses: 6 x 6 x 7 brick, hipped slate roofs, a lookout window band
  for (const [x, z] of [[-282, -622], [-318, -588]]) {
    const y = bayHeight(x, z);
    k.add(sbox(6, 5.4, 6, x, y, z), BRICK);
    if (lod === 0) k.add(sbox(6.2, 1.4, 6.2, x, y + 5.4, z), WHITE);
    k.add(hipRoof(7, 7, 2.2).translate(x, y + (lod ? 5.4 : 6.8), z), SLATE);
  }
  return k;
}

/** The canal bridge: one 16 m leaf (lowered) and its overhead counterweight frame, lintel 8 m up */
export function canalBridge(lod: 0 | 1) {
  const k = new Kit('canal');
  const X = -455, Z = -605, ry = 5;
  for (const side of [-1, 1]) k.add(box(16, 1.2, 0.6, X, ry - 0.2, Z + side * 9.3), '#6a7f8a');
  // the frame's A-posts stand 11.8 m off the centreline (the arch rule wants 8.75 + 2.5 = 11.25 plus the post)
  for (const side of [-1, 1]) for (const dx of [-1.6, 1.6]) k.add(beam(V(X - 8 + dx, ry, Z + side * 11.8), V(X - 8, ry + 8.6, Z + side * 11.8), 0.5, 0.5), '#6a7f8a');
  k.add(box(4, 3, 24.6, X - 8, ry + 9.6, Z), CONC); // the counterweight over the road (underside 8.1 m up)
  return k;
}

/** Cable-car turntable with a parked car (cream and maroon, open benches at both ends) */
export function turntable(lod: 0 | 1) {
  const k = new Kit('turntable');
  const X = 300, Z = -632, Y = 4;
  k.add(cyl(6, 6, 0.35, lod ? 12 : 24, X, Y, Z), TIMBER);
  if (lod === 0) k.add(new THREE.TorusGeometry(6.0, 0.12, 3, 24).rotateX(Math.PI / 2).translate(X, Y + 0.36, Z), IRON);
  // the car: 8.5 x 2.5 x 3.5, along z (the line runs north-south)
  const cy = Y + 0.35;
  k.add(box(2.3, 0.9, 8.3, X, cy + 0.9, Z), MAROON); // underframe and skirt
  k.add(box(2.2, 2.0, 4.0, X, cy + 2.35, Z), CREAM); // closed middle cabin
  if (lod === 0) {
    for (const s of [-1, 1]) {
      k.add(box(2.2, 0.5, 2.1, X, cy + 1.6, Z + s * 3.1), TIMBER); // outward-facing benches
      for (const sx of [-1, 1]) k.add(box(0.12, 1.9, 0.12, X + sx * 1.05, cy + 2.4, Z + s * 4.05), MAROON); // posts
    }
    for (const s of [-1, 1]) for (const sz of [-1, 1]) k.add(box(0.3, 0.6, 0.6, X + s * 0.8, cy + 0.3, Z + sz * 2.8), IRON);
  }
  k.add(box(2.6, 0.25, 8.6, X, cy + 3.45, Z), MAROON); // roof
  if (lod === 0) k.add(box(1.4, 0.35, 6.6, X, cy + 3.7, Z), CREAM); // clerestory
  return k;
}

/** Lantern Hill's lantern: a 14 m cast-iron column on a stone base, four arm lanterns and the big head */
export function lantern(lod: 0 | 1) {
  const k = new Kit('lantern');
  const X = 300, Z = -20, Y = 88.4;
  k.add(sbox(3.2, 1.6, 3.2, X, Y, Z), STONE);
  k.add(sbox(2.2, 0.8, 2.2, X, Y + 1.6, Z), STONE);
  k.add(new THREE.CylinderGeometry(0.32, 0.5, 9.2, lod ? 6 : 8, 1, true).translate(X, Y + 2.4 + 4.6, Z), IRON);
  k.add(cyl(0.8, 0.5, 0.7, 8, X, Y + 11.6, Z), IRON);
  if (lod === 0) for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2, ax = X + Math.cos(a) * 1.6, az = Z + Math.sin(a) * 1.6;
    k.add(beam(V(X, Y + 10.5, Z), V(ax, Y + 11.3, az), 0.12, 0.12), IRON);
    k.add(box(0.5, 0.7, 0.5, ax, Y + 10.9, az), LAMP, 'A');
  }
  k.add(taper([{ y: Y + 12.3, cx: X, cz: Z, w: 1.1, d: 1.1 }, { y: Y + 13.6, cx: X, cz: Z, w: 1.5, d: 1.5 }], 0.3), LAMP, 'A');
  k.add(hipRoof(1.9, 1.9, 0.9).translate(X, Y + 13.6, Z), IRON);
  return k;
}

/** The reservoir gatehouse (6 x 6 x 8, brick, slate) and the rim's brick coping */
export function reservoir(lod: 0 | 1) {
  const k = new Kit('reservoir');
  k.add(sbox(6, 5.6, 6, -195, 58.5, -40), BRICK);
  k.add(hipRoof(7, 7, 2.4).translate(-195, 64.1, -40), SLATE);
  if (lod === 0) {
    const pts: [number, number][] = [];
    for (let i = 0; i <= 48; i++) { const a = (i / 48) * Math.PI * 2; pts.push([-195.6 + Math.cos(a) * 45.6, -80 + Math.sin(a) * 35.6]); }
    const G = [-303.2, -75.5, -77.9, -80]; // the reservoir glide's line
    const gd = (x: number, z: number) => { const dx = G[2] - G[0], dz = G[3] - G[1], u = Math.max(0, Math.min(1, ((x - G[0]) * dx + (z - G[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - G[0] - u * dx, z - G[1] - u * dz); };
    for (let i = 0; i < 48; i++) {
      const [x0, z0] = pts[i], [x1, z1] = pts[i + 1];
      if (Math.min(gd(x0, z0), gd(x1, z1)) < 8.6) continue; // the railing gap under the glide
      const y0 = bayHeight(x0, z0), y1 = bayHeight(x1, z1);
      k.add(mesh(quad([x0, y0 + 0.6, z0], [x1, y1 + 0.6, z1], [x1, y1 - 0.4, z1], [x0, y0 - 0.4, z0])), BRICK_DK);
    }
  }
  return k;
}

/** The headland viewpoint: a stone terrace, a low wall and three coin telescopes */
export function viewpoint(lod: 0 | 1) {
  const k = new Kit('viewpoint');
  const X = -1100, Z = -1959, Y = 117.5; // 13-25 m right of the start straight (corridor + 4 m = 12.6)
  k.add(sbox(30, 1.2, 12, X, Y - 1, Z), STONE);
  k.add(sbox(30, 0.9, 0.6, X, Y + 0.2, Z - 6), STONE);
  if (lod === 0) for (const dx of [-8, 0, 8]) {
    k.add(new THREE.CylinderGeometry(0.12, 0.15, 1.2, 5, 1, true).translate(X + dx, Y + 0.8, Z - 4.8), IRON);
    k.add(box(0.5, 0.35, 0.8, X + dx, Y + 1.5, Z - 4.9), IRON);
  }
  return k;
}

/** Marina boats: two hull types (a 10 m sloop and a 14 m ketch), masts on the wire material */
export function boats(lod: 0 | 1) {
  const k = new Kit('boats');
  const R = rng(5);
  const COVERS = ['#2f5d8a', '#8a2f2f', '#2f6a4a', '#d0c8b8', '#1e3a5f'];
  let n = 0;
  for (let row = 0; row < 3; row++) for (let i = 0; i < 20; i++) {
    const x = -880 + i * 22 + (R() - 0.5) * 3, z = -770 + row * 40;
    const L = R() < 0.6 ? 10 : 14, wdt = L * 0.32;
    const hull = plate([[-L / 2, 0], [L / 2 - 1.5, 0], [L / 2, 1.4], [-L / 2 - 0.3, 1.4]], wdt).rotateY(Math.PI / 2).translate(x, -0.6, z);
    k.add(hull, WHITE);
    k.add(box(wdt * 0.6, 0.9, L * 0.3, x, 1.2, z - L * 0.05), COVERS[n % COVERS.length]);
    const mh = L === 10 ? 9 + R() * 2 : 13 + R();
    k.add(new THREE.CylinderGeometry(0.08, 0.1, mh, 4, 1, true).translate(x, 0.8 + mh / 2, z - L * 0.1), '#d8d8d8', 'L');
    n++;
  }
  return { k, n };
}

/** Finger piers east of the clock pier: long sheds with arched bulkhead fronts on the seawall (no numbers) */
export function piers(lod: 0 | 1) {
  const k = new Kit('piers');
  for (const x of [420, 540, 660, 780, 900]) {
    k.add(box(30, 0.8, 150, x, 2.8, -722), TIMBER);
    k.add(sbox(24, 9, 140, x, 3.2, -725), '#cfc6b4');
    k.add(plate([[-12.5, 0], [12.5, 0], [0, 3.2]], 141).translate(x, 12.2, -725), SLATE);
    // the bulkhead front facing the waterfront road: a taller parapet with an arch (the arch is atlas)
    k.add(plate([[-13, 0], [13, 0], [13, 12], [7, 14.5], [-7, 14.5], [-13, 12]], 1.2).translate(x, 3.2, -654.4), '#d9d0be');
  }
  return k;
}
