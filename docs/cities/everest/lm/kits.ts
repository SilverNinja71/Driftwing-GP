// Everest landmarks scratch: prototype kits for the Himal props (stand-ins for the game's art module).
// Each builder returns a Kit at the origin; local +x is the kit's right, -z its front unless noted.
// Windows, carvings, painted eyes and mantra marks are atlas cells in the game: here a few are drawn as
// thin dark boxes in a separate 'deco' kit so previews read, and they are NOT in the triangle counts.
// Run: npx tsx kits.ts -> a triangle table, out/kits_*.pos/.col for previews.
import * as THREE from 'three';
import { Kit, box, sbox, cyl, cone, lathe, torus, sphere, dump, V } from './helpers';

const deco = new Kit('deco'); // preview-only details (atlas cells in the game)
const PI = Math.PI;

/** a battered (tapering) block: base w x d, top shrunk by `lean` m per side, standing on y0 */
export function batter(w: number, d: number, h: number, lean: number, x = 0, y0 = 0, z = 0) {
  const g = new THREE.CylinderGeometry(Math.SQRT1_2, Math.SQRT1_2, 1, 4, 1, false, PI / 4);
  g.scale(1, 1, 1);
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const top = p.getY(i) > 0;
    const sx = p.getX(i) > 0 ? 1 : -1, sz = p.getZ(i) > 0 ? 1 : -1;
    p.setXYZ(i, sx * (w / 2 - (top ? lean : 0)), top ? h : 0, sz * (d / 2 - (top ? lean : 0)));
  }
  g.computeVertexNormals();
  return g.translate(x, y0, z);
}
/** a hip roof: eaves w x d at y0, ridge along x of length (w - d) at y0 + h (d < w) */
export function hip(w: number, d: number, h: number, x = 0, y0 = 0, z = 0) {
  const r = Math.max(0.01, (w - d) / 2);
  const pts = [V(-w / 2, 0, -d / 2), V(w / 2, 0, -d / 2), V(w / 2, 0, d / 2), V(-w / 2, 0, d / 2), V(-r, h, 0), V(r, h, 0)];
  const idx = [0, 4, 5, 0, 5, 1, 1, 5, 2, 2, 5, 4, 2, 4, 3, 3, 4, 0];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flatMap((v) => [v.x, v.y, v.z]), 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g.translate(x, y0, z);
}
/** a gable roof (ridge along x) */
export function gable(w: number, d: number, h: number, x = 0, y0 = 0, z = 0) {
  const s = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, h)]);
  const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false });
  g.rotateY(PI / 2);
  return g.translate(x - w / 2, y0, z);
}

const C = {
  white: '#efe9dc', lime: '#e6dfcf', maroon: '#6c1e18', red: '#a8261c', gold: '#d6a63a', green: '#3f7b5a',
  stone: '#8b8174', dstone: '#6a6158', flag: '#7d7466', timber: '#6b4a2e', dtimber: '#3e2a1b', ochre: '#c48a3a',
  blue: '#2f5f8f', black: '#1c1a19', tin: '#4d7f8c', rtin: '#9b3b2a', snow: '#eef2f6', ice: '#a9d6e6', dirt: '#6f665c',
  orange: '#e8742a', yellow: '#efc23a', tred: '#c8392b', tgreen: '#3f8f4f', tblue: '#3b7fc4', yak: '#2a2320', hair: '#3a302a',
  alu: '#b8bec6', rope: '#d9c27a',
};

// ---------------------------------------------------------------- Windhorse Gompa (hero building)
/** front (steps, gate porch) faces -x: the road. 48 x 40 m, 24 m to the finial. */
export function gompa(lod = 0) {
  const k = new Kit('gompa');
  k.add(sbox(48, 1.2, 40, 0, 0, 0), C.stone);
  for (let i = 0; i < 3; i++) k.add(sbox(1, 0.4 * (i + 1), 12, -24.5 - (2 - i), 0, 0), C.stone);
  // gate porch: two piers, a lintel, a small gilded roof
  for (const s of [-1, 1]) k.add(sbox(6, 7, 4, -21, 1.2, s * 4), C.white);
  k.add(sbox(6, 2.5, 4, -21, 5.7, 0), C.white);
  k.add(sbox(6.2, 0.9, 12.2, -21, 7.0, 0), C.maroon);
  k.add(hip(13, 7.6, 2.4, -21, 7.9, 0).rotateY(0), C.gold);
  // cloister wings (monks' rooms) round the courtyard
  for (const s of [-1, 1]) {
    k.add(sbox(24, 6.5, 6, -6, 1.2, s * 17), C.white);
    k.add(sbox(24.2, 0.8, 6.2, -6, 7.0, s * 17), C.maroon);
    k.add(hip(25.6, 7.4, 2.2, -6, 7.8, s * 17), C.green);
  }
  k.add(sbox(24, 0.12, 28, -6, 1.2, 0), C.flag);
  // the assembly hall: battered whitewashed walls, maroon frieze, portico of red pillars
  k.add(batter(18, 22, 11.4, 0.55, 15, 1.2, 0), C.white);
  k.add(batter(17.0, 21.0, 1.8, 0.05, 15, 12.6, 0), C.maroon);
  if (lod === 0) {
    for (const zz of [-6, -2, 2, 6]) k.add(cyl(0.36, 0.4, 5.6, 10, 3.4, 1.2, zz), C.red);
    k.add(sbox(3.6, 1.1, 15, 4.2, 6.8, 0), C.blue); // the painted beam band (atlas: colour bands)
    k.add(sbox(4.4, 0.5, 16, 4.2, 7.9, 0), C.maroon);
    k.add(sbox(0.3, 4.4, 3.4, 5.9, 1.2, 0), C.red); // the doors (atlas: gold studs)
  } else k.add(sbox(3.6, 7.2, 15, 4.2, 1.2, 0), C.maroon);
  // the upper shrine room and the golden roof with its finial
  k.add(sbox(10, 3.2, 12, 16, 14.4, 0), C.white);
  k.add(sbox(10.2, 0.8, 12.2, 16, 17.0, 0), C.maroon);
  k.add(batter(13.4, 15.4, 0.5, -0.0, 16, 17.8, 0), C.gold); // up-turned eave skirt
  k.add(hip(14.2, 12.4, 3.6, 16, 18.3, 0).rotateY(0), C.gold);
  if (lod === 0) {
    k.add(lathe([[0, 0], [0.9, 0.1], [0.75, 0.7], [0.35, 1.2], [0.5, 1.6], [0.12, 2.4], [0, 3.1]], 10, 16, 21.6, 0), C.gold);
    for (const [xx, zz] of [[6.6, -10.6], [6.6, 10.6], [23.4, -10.6], [23.4, 10.6]]) k.add(cyl(0.42, 0.48, 1.9, 8, xx, 14.4, zz), C.gold);
    const w = torus(0.85, 0.13, 4, 14); w.rotateY(PI / 2); w.translate(6.2, 15.4, 0); k.add(w, C.gold); // the wheel (spokes: atlas)
    for (const s of [-1, 1]) k.add(sbox(0.4, 0.8, 0.9, 6.3, 14.4, s * 1.4), C.gold); // the deer (stylised)
  }
  // windows: atlas cells (preview only)
  for (const zz of [-8, -4, 4, 8]) for (const yy of [4.5, 8.5]) deco.add(sbox(0.12, 2.0, 1.4, 5.7 + 0.2, yy, zz), C.black);
  return k;
}

// ---------------------------------------------------------------- the White Chorten (stupa), 14 m base, 19 m
export function whiteChorten(lod = 0) {
  const k = new Kit('whiteChorten');
  k.add(sbox(14, 1.2, 14), C.white); k.add(sbox(12, 1.2, 12, 0, 1.2), C.white); k.add(sbox(10.4, 1.0, 10.4, 0, 2.4), C.white);
  k.add(sbox(8.8, 1.6, 8.8, 0, 3.4), C.white);
  k.add(sbox(9.0, 0.2, 9.0, 0, 4.9), C.ochre);
  const seg = lod === 0 ? 24 : 10;
  // the dome (bumpa): a full, slightly bell-shaped dome on a gold ring
  k.add(lathe([[4.25, 0], [4.35, 0.35], [4.3, 1.2], [3.95, 2.3], [3.2, 3.3], [2.1, 3.95], [0.9, 4.2]], seg, 0, 5.1, 0), C.white);
  k.add(cyl(4.4, 4.45, 0.25, seg, 0, 5.0, 0), C.gold);
  // the harmika with the painted eyes on its four sides (atlas)
  k.add(sbox(2.7, 1.9, 2.7, 0, 9.2), C.white);
  k.add(sbox(3.1, 0.25, 3.1, 0, 11.1), C.gold);
  // the 13 rings: a stepped gold spire (lod 0 modelled, lod 1 a cone with the rings painted)
  if (lod === 0) {
    const pts: [number, number][] = [[1.25, 0]];
    for (let i = 0; i < 13; i++) { const r = 1.25 - i * 0.055, y = i * 0.42; pts.push([r, y + 0.05], [r - 0.12, y + 0.36]); }
    pts.push([0.5, 5.5]);
    k.add(lathe(pts, 10, 0, 11.35, 0), C.gold);
  } else k.add(cone(1.25, 5.5, 8, 0, 11.35, 0), C.gold);
  // parasol, crescent, sun and jewel
  k.add(cyl(1.35, 1.2, 0.35, 12, 0, 16.85, 0), C.gold);
  k.add(cone(0.35, 0.6, 8, 0, 17.2, 0), C.gold);
  if (lod === 0) {
    const m = torus(0.42, 0.09, 4, 8, PI); m.translate(0, 18.05, 0); k.add(m, C.gold);
    k.add(sphere(0.24, 8, 6, 0, 18.4, 0), C.gold);
    k.add(cone(0.12, 0.5, 6, 0, 18.5, 0), C.gold);
  }
  for (const a of [0, 1, 2, 3]) deco.add(sbox(0.05, 0.5, 1.6, 1.36 * Math.cos(a * PI / 2), 9.9, 1.36 * Math.sin(a * PI / 2), a * PI / 2), C.black);
  return k;
}

// ---------------------------------------------------------------- a chorten in three sizes
/** size: 1 = the 9 m roadside chorten (Chorten Corner, the hairpins, the rift's head); 0.6 = 5 m; 0.35 = 3 m (mani wall ends) */
export function chorten(scale = 1, lod = 0) {
  const k = new Kit('chorten');
  const seg = lod === 0 ? 12 : 6;
  k.add(sbox(4.2, 0.8, 4.2), C.white); k.add(sbox(3.6, 0.7, 3.6, 0, 0.8), C.white); k.add(sbox(3.0, 0.7, 3.0, 0, 1.5), C.white);
  k.add(sbox(2.5, 1.0, 2.5, 0, 2.2), C.white);
  // a vase-shaped dome (Tibetan style: wider at the shoulder)
  k.add(lathe([[1.0, 0], [1.45, 0.4], [1.6, 1.1], [1.4, 1.7], [0.9, 2.0]], seg, 0, 3.2, 0), C.white);
  k.add(sbox(1.1, 0.7, 1.1, 0, 5.2), C.white);
  k.add(cone(0.55, 2.4, seg, 0, 5.9, 0), C.gold);
  k.add(cyl(0.6, 0.5, 0.18, seg, 0, 8.25, 0), C.gold);
  k.add(cone(0.14, 0.5, 6, 0, 8.43, 0), C.gold);
  return k.apply(new THREE.Matrix4().makeScale(scale, scale, scale));
}

// ---------------------------------------------------------------- mani wall, an 8 m module
export function maniModule(lod = 0) {
  const k = new Kit('mani');
  // dry stone, battered, its top capped with slabs; carved stones on both faces are atlas cells
  k.add(batter(8, 1.8, 1.55, 0.18, 0, 0, 0).rotateY(0), C.dstone);
  k.add(sbox(8.1, 0.12, 1.5, 0, 1.55, 0), C.stone);
  if (lod === 0) for (let i = 0; i < 6; i++) {
    const s = i % 2 ? 1 : -1;
    const g = box(0.75, 0.5, 0.08, -3.3 + i * 1.3, 1.85, s * 0.42);
    g.rotateX(0); k.add(g.translate(0, 0, 0), i % 3 ? C.stone : C.white);
  }
  return k;
}

// ---------------------------------------------------------------- prayer-wheel colonnade, one 6 m bay
export function wheelBay(lod = 0) {
  const k = new Kit('wheelBay');
  k.add(sbox(6, 3.0, 0.5, 0, 0, 1.0), C.white); // back wall (the gompa side)
  k.add(sbox(6, 0.45, 2.4, 0, 0, 0), C.stone);
  for (const xx of [-2.9, 2.9]) k.add(sbox(0.22, 2.9, 0.22, xx, 0.45, -1.0), C.timber);
  k.add(sbox(6.1, 0.3, 0.3, 0, 2.95, -1.0), C.red);
  k.add(gable(6.4, 3.0, 0.7, 0, 3.15, 0).rotateY(0), C.green);
  // 8 wheels on axles: red drums with gold bands (instanced separately so they can turn)
  const n = lod === 0 ? 8 : 0;
  for (let i = 0; i < n; i++) k.add(cyl(0.27, 0.27, 0.72, lod === 0 ? 10 : 6, -2.45 + i * 0.7, 0.95, 0.35), i % 2 ? C.red : C.gold);
  return k;
}

// ---------------------------------------------------------------- kani gate: a chorten gateway over the foot path
export function kaniGate(lod = 0) {
  const k = new Kit('kani');
  // the passage runs along z (the foot path); piers either side, a lintel block, a flat roof, a chorten on top
  for (const s of [-1, 1]) k.add(sbox(2.2, 5, 5.5, s * 2.6, 0, 0), C.white);
  k.add(sbox(7.4, 1.4, 5.5, 0, 3.6, 0), C.white);
  k.add(sbox(7.6, 0.6, 5.7, 0, 5.0, 0), C.maroon);
  k.add(sbox(7.0, 0.1, 5.1, 0, 3.55, 0), C.blue); // the painted mandala ceiling (atlas)
  const c = chorten(0.62, lod); c.place(0, 5.6, 0); k.take(c);
  return k;
}

// ---------------------------------------------------------------- darchor: a 16 m prayer-flag mast
export function darchor(h = 16) {
  const k = new Kit('darchor');
  k.add(cone(1.4, 1.0, 7, 0, 0, 0), C.stone); // its cairn
  k.add(cyl(0.1, 0.16, h, 7, 0, 0.6, 0), C.timber);
  k.add(cone(0.22, 0.8, 6, 0, h + 0.6, 0), C.gold);
  // the long vertical banner (5-colour cloth, flags material): 0.6 m x 9 m on the pole
  const b = box(0.02, 9, 0.6, 0, h - 4.2, 0.32); k.add(b, C.yellow, 'F');
  return k;
}

// ---------------------------------------------------------------- tea-house lodge (3 variants by roof colour)
export function lodge(lod = 0, roof = C.green) {
  const k = new Kit('lodge');
  k.add(sbox(11, 1.0, 9, 0, -1.0, 0), C.dstone); // its terrace footing
  k.add(sbox(10, 6, 8, 0, 0, 0), C.white);
  k.add(gable(10.8, 9.0, 2.4, 0, 6.0, 0), roof);
  if (lod === 0) {
    k.add(sbox(6, 3.0, 2.2, 0, 0, -5.1), C.timber); // a glazed sun room on the front
    k.add(sbox(6.2, 0.15, 2.4, 0, 3.0, -5.1), roof);
    k.add(cyl(0.18, 0.18, 1.6, 6, 3.6, 7.6, 1.5), C.dstone); // stove pipe
    k.add(sbox(11, 0.9, 0.5, 0, 0, -6.6), C.dstone); // the terrace wall
  }
  for (const xx of [-3, 0, 3]) deco.add(sbox(1.2, 1.2, 0.1, xx, 3.8, -4.06), C.blue);
  return k;
}

// ---------------------------------------------------------------- base camp
export function domeTent(lod = 0) {
  const k = new Kit('domeTent');
  const seg = lod === 0 ? 7 : 5;
  k.add(lathe([[1.15, 0], [1.08, 0.5], [0.8, 0.95], [0.35, 1.2], [0.01, 1.25]], seg).scale(1.1, 1, 0.8), C.orange);
  if (lod === 0) k.add(gable(0.9, 1.3, 0.85, 0, 0, -1.05).rotateY(PI / 2), C.orange); // the vestibule
  k.add(sbox(3.0, 0.2, 2.6, 0, -0.2, 0), C.stone); // its levelled stone platform
  return k;
}
export function aFrame() {
  const k = new Kit('aFrame');
  k.add(gable(2.4, 1.8, 1.3), C.yellow);
  k.add(sbox(3.0, 0.2, 2.4, 0, -0.2, 0), C.stone);
  return k;
}
export function messDome() {
  const k = new Kit('messDome');
  k.add(lathe([[6, 0], [5.8, 1.4], [4.9, 2.8], [3.3, 3.7], [1.4, 4.1], [0.01, 4.2]], 12), C.yellow);
  k.add(gable(3.0, 2.6, 2.2, 0, 0, -6.6).rotateY(PI / 2), C.yellow);
  return k;
}
export function barrel() { const k = new Kit('barrel'); k.add(cyl(0.29, 0.29, 0.9, 7), C.tblue); return k; }

// ---------------------------------------------------------------- yak and the black tent
export function yak(lod = 0) {
  const k = new Kit('yak');
  if (lod === 0) {
    k.add(sphere(0.62, 8, 5).scale(1.75, 1.0, 0.85).translate(0, 1.15, 0), C.yak); // body with the hump forward
    k.add(sphere(0.45, 6, 4).scale(1, 1, 1).translate(0.75, 1.45, 0), C.yak); // hump
    k.add(lathe([[0.7, 0], [0.66, 0.45]], 8).scale(1.6, 1, 0.9).translate(0, 0.45, 0), C.hair); // the long-hair skirt
    k.add(box(0.5, 0.42, 0.42, 1.35, 1.2, 0).rotateZ(-0.3), C.yak); // head, low
    for (const s of [-1, 1]) k.add(cone(0.06, 0.45, 5).rotateX(s * 1.1).translate(1.45, 1.5, s * 0.25), C.lime); // horns
    for (const [xx, zz] of [[0.65, 0.28], [0.65, -0.28], [-0.7, 0.28], [-0.7, -0.28]]) k.add(sbox(0.16, 0.6, 0.16, xx, 0, zz), C.yak);
    k.add(cone(0.12, 0.6, 5).rotateZ(PI * 0.8).translate(-1.15, 1.25, 0), C.lime); // white tail
  } else {
    k.add(sbox(2.2, 0.9, 0.9, 0, 0.5, 0), C.yak);
    k.add(sbox(0.5, 0.45, 0.45, 1.3, 0.85, 0), C.yak);
  }
  return k;
}
export function blackTent() {
  const k = new Kit('blackTent');
  k.add(hip(8, 6, 2.4), C.yak);
  k.add(cyl(0.06, 0.06, 3.6, 5, 0, 0, 0), C.timber);
  return k;
}

// ---------------------------------------------------------------- glacier and cave ice
/** an ice pinnacle: a fin, thin and pointed, with a debris band at its foot (height 1 = 10 m) */
export function pinnacle(lod = 0) {
  const k = new Kit('pinnacle');
  const ring = (y: number, w: number, d: number, n: number, tw: number) =>
    Array.from({ length: n }, (_, i) => { const a = (i / n) * PI * 2 + tw; return V(Math.cos(a) * w, y, Math.sin(a) * d); });
  const n = lod === 0 ? 6 : 4;
  const rows = [ring(0, 2.6, 1.5, n, 0), ring(1.2, 2.4, 1.3, n, 0.1), ring(5.5, 1.5, 0.75, n, 0.25), ring(8.8, 0.5, 0.25, n, 0.35)];
  const top = V(0.2, 10, 0.05);
  const pos: number[] = [];
  for (let r = 0; r + 1 < rows.length; r++) for (let i = 0; i < n; i++) {
    const a = rows[r][i], b = rows[r][(i + 1) % n], c = rows[r + 1][i], d = rows[r + 1][(i + 1) % n];
    pos.push(a.x, a.y, a.z, c.x, c.y, c.z, b.x, b.y, b.z, b.x, b.y, b.z, c.x, c.y, c.z, d.x, d.y, d.z);
  }
  for (let i = 0; i < n; i++) { const a = rows[3][i], b = rows[3][(i + 1) % n]; pos.push(a.x, a.y, a.z, top.x, top.y, top.z, b.x, b.y, b.z); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  k.add(g, C.ice, 'I');
  return k;
}
export function serac() {
  const k = new Kit('serac');
  const g = new THREE.BoxGeometry(6, 8, 5, 1, 2, 1);
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (1 - 0.15 * (p.getY(i) / 8 + 0.5)) + 0.6 * Math.sin(i * 1.7), p.getY(i) + 4 + 0.7 * Math.cos(i * 2.3), p.getZ(i) + 0.5 * Math.sin(i * 3.1));
  g.computeVertexNormals();
  k.add(g, C.ice, 'I');
  return k;
}
/** an icicle stalactite (length 1 = 1 m, hangs down from y 0) and a rounded stalagmite */
export function stalactite(lod = 0) {
  const k = new Kit('stalactite');
  const seg = lod === 0 ? 6 : 4;
  k.add(lod === 0 ? lathe([[0.01, -1], [0.05, -0.8], [0.12, -0.45], [0.16, -0.1], [0.2, 0]], seg) : cone(0.2, 1, seg).rotateX(PI).translate(0, 0, 0), C.ice, 'I');
  return k;
}
export function stalagmite(lod = 0) {
  const k = new Kit('stalagmite');
  k.add(lathe([[0.5, 0], [0.45, 0.3], [0.3, 0.7], [0.12, 0.95], [0.01, 1]], lod === 0 ? 7 : 4), C.ice, 'I');
  return k;
}
export function ladderBridge(span = 9) {
  const k = new Kit('ladder');
  for (const s of [-1, 1]) k.add(box(span, 0.08, 0.05, 0, 0, s * 0.22), C.alu);
  for (let i = 0; i < Math.round(span / 0.3); i++) k.add(cyl(0.015, 0.015, 0.44, 4).rotateX(PI / 2).translate(-span / 2 + 0.15 + i * 0.3, 0, 0), C.alu);
  for (const s of [-1, 1]) k.add(box(span + 2, 0.02, 0.02, 0, 0.9, s * 0.45), C.rope);
  return k;
}

// ---------------------------------------------------------------- the portal and the Sky Gate
/** the rock bore's timber frame: 22 x 10 m opening, posts, a painted lintel, butter-lamp shelves */
export function portalFrame() {
  const k = new Kit('portal');
  for (const s of [-1, 1]) {
    k.add(sbox(1.0, 10.6, 1.0, s * 11.6, 0, 0), C.timber);
    k.add(box(0.5, 5.0, 0.5, s * 10.2, 7.6, 0).rotateZ(0), C.timber);
    k.add(sbox(2.6, 1.0, 1.4, s * 13.6, 0, -0.6), C.stone); // butter-lamp shelf (lamps: emissive atlas)
  }
  k.add(sbox(25.4, 1.1, 1.2, 0, 10.4, 0), C.red);
  k.add(sbox(25.8, 0.6, 1.4, 0, 11.5, 0), C.maroon);
  k.add(sbox(25.0, 0.5, 1.0, 0, 9.8, -0.1), C.blue); // the painted beam band (atlas)
  return k;
}
/** the Sky Gate: an ice arch 30 m wide and 23 m tall at the cave mouth, 6 m deep, with an icicle fringe */
export function skyGate(lod = 0) {
  const k = new Kit('skyGate');
  const seg = lod === 0 ? 22 : 12;
  // an arch profile: a pointed (Gothic-like) ice opening, thick rim, built as a swept band
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, a = PI * t;
    const x = -15 * Math.cos(a), y = 23 * Math.pow(Math.sin(a), 0.75);
    pts.push(V(x, y, 0));
  }
  const pos: number[] = [];
  const rimOut = 4.5, depth = 6;
  for (let i = 0; i < seg; i++) {
    const a = pts[i], b = pts[i + 1];
    const na = V(a.x, a.y - 9, 0).normalize(), nb = V(b.x, b.y - 9, 0).normalize();
    const ao = a.clone().addScaledVector(na, rimOut), bo = b.clone().addScaledVector(nb, rimOut);
    for (const [z0, z1] of [[-depth / 2, depth / 2]]) {
      const q = (p: THREE.Vector3, z: number) => [p.x, p.y, z];
      // inner soffit, front face, back face
      pos.push(...q(a, z0), ...q(b, z0), ...q(a, z1), ...q(b, z0), ...q(b, z1), ...q(a, z1));
      pos.push(...q(a, z0), ...q(ao, z0), ...q(b, z0), ...q(b, z0), ...q(ao, z0), ...q(bo, z0));
      pos.push(...q(a, z1), ...q(b, z1), ...q(ao, z1), ...q(b, z1), ...q(bo, z1), ...q(ao, z1));
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  k.add(g, C.ice, 'I');
  if (lod === 0) for (let i = 2; i < seg - 1; i++) {
    const p = pts[i]; const L = 1.2 + 3.5 * Math.abs(Math.sin(i * 2.7));
    k.add(stalactite(1).parts[0].g.clone().scale(1.1, L, 1.1).translate(p.x * 0.97, p.y - 0.2, -2.6), C.ice, 'I');
  }
  return k;
}

// ---------------------------------------------------------------- start / finish gantry (timber, flags)
export function gantry(span = 22) {
  // tall and slender: the board's underside 8.5 m over the road, so from every grid slot's chase camera the
  // summit's window (10.3 deg up from the front row) stays open under it; flags run along the beam's top
  const k = new Kit('gantry');
  for (const s of [-1, 1]) {
    k.add(sbox(1.0, 11.8, 1.0, s * (span / 2 + 0.6), 0, 0), C.timber);
    k.add(sbox(1.8, 1.4, 1.8, s * (span / 2 + 0.6), 0, 0), C.stone);
    k.add(cone(0.4, 1.4, 6, s * (span / 2 + 0.6), 11.8, 0), C.gold);
  }
  k.add(sbox(span - 2, 1.0, 0.12, 0, 8.5, -0.6), C.white); // the game's own START / FINISH board (atlas)
  k.add(sbox(span + 3, 0.9, 0.8, 0, 9.7, 0), C.red);
  k.add(sbox(span + 3.6, 0.4, 1.2, 0, 10.6, 0), C.maroon);
  return k;
}

// ---------------------------------------------------------------- crowds: a timber stand (6 x 4 m, 2 tiers)
export function stand() {
  const k = new Kit('stand');
  k.add(sbox(8, 0.6, 4, 0, 0, 0), C.dstone);
  k.add(sbox(8, 0.5, 2, 0, 0.6, 1), C.timber);
  for (const xx of [-3.9, 0, 3.9]) k.add(sbox(0.12, 1.1, 0.12, xx, 0.6, -1.9), C.timber);
  k.add(sbox(8, 0.1, 0.1, 0, 1.6, -1.9), C.timber);
  return k;
}

// ---------------------------------------------------------------- a prayer flag (one quad, instanced on strings)
export function flag() { const k = new Kit('flag'); k.add(box(0.32, 0.26, 0.001).translate(0, -0.15, 0), C.tblue, 'F'); return k; }

// ---------------------------------------------------------------- the Sky Rift footbridge (proposed)
export function footbridge(span = 46) {
  const k = new Kit('footbridge');
  // a Himalayan suspension footbridge: steel cables sag 1/14, a 1.2 m mesh deck, towers of stone
  const sag = span / 14, N = 16;
  for (const s of [-1, 1]) {
    k.add(sbox(1.6, 3.2, 1.6, s * (span / 2 + 0.8), 0, -1.0), C.stone);
    k.add(sbox(1.6, 3.2, 1.6, s * (span / 2 + 0.8), 0, 1.0), C.stone);
  }
  for (let i = 0; i < N; i++) {
    const x0 = -span / 2 + (span * i) / N, x1 = -span / 2 + (span * (i + 1)) / N;
    const y = (x: number) => 2.2 - sag * (1 - (2 * x / span) ** 2);
    const xm = (x0 + x1) / 2, ym = (y(x0) + y(x1)) / 2, ang = Math.atan2(y(x1) - y(x0), x1 - x0), L = Math.hypot(x1 - x0, y(x1) - y(x0));
    k.add(box(L, 0.06, 1.2).rotateZ(ang).translate(xm, ym, 0), C.alu);
    for (const s of [-1, 1]) k.add(box(L, 0.05, 0.05).rotateZ(ang).translate(xm, ym + 1.0, s * 0.65), C.alu);
  }
  return k;
}

// ---------------------------------------------------------------- the triangle table
if (process.argv[1]?.endsWith('kits.ts')) {
  const rows: [string, () => Kit, () => Kit | null][] = [
    ['gompa', () => gompa(0), () => gompa(1)],
    ['whiteChorten', () => whiteChorten(0), () => whiteChorten(1)],
    ['chorten 9 m', () => chorten(1, 0), () => chorten(1, 1)],
    ['mani module 8 m', () => maniModule(0), () => maniModule(1)],
    ['wheel bay 6 m', () => wheelBay(0), () => wheelBay(1)],
    ['kani gate', () => kaniGate(0), () => kaniGate(1)],
    ['darchor 16 m', () => darchor(16), () => null],
    ['lodge', () => lodge(0), () => lodge(1)],
    ['dome tent', () => domeTent(0), () => domeTent(1)],
    ['A-frame', () => aFrame(), () => null],
    ['mess dome', () => messDome(), () => null],
    ['barrel', () => barrel(), () => null],
    ['yak', () => yak(0), () => yak(1)],
    ['black tent', () => blackTent(), () => null],
    ['ice pinnacle', () => pinnacle(0), () => pinnacle(1)],
    ['serac', () => serac(), () => null],
    ['stalactite', () => stalactite(0), () => stalactite(1)],
    ['stalagmite', () => stalagmite(0), () => stalagmite(1)],
    ['ladder bridge 9 m', () => ladderBridge(9), () => null],
    ['portal frame', () => portalFrame(), () => null],
    ['Sky Gate arch', () => skyGate(0), () => skyGate(1)],
    ['gantry', () => gantry(22), () => null],
    ['crowd stand', () => stand(), () => null],
    ['flag', () => flag(), () => null],
    ['footbridge 46 m', () => footbridge(46), () => null],
  ];
  for (const [name, a, b] of rows) {
    const k0 = a(), k1 = b();
    console.log(`${name.padEnd(18)} LOD0 ${String(k0.tris()).padStart(5)}  LOD1 ${k1 ? String(k1.tris()).padStart(5) : '    -'}  bbox ${(() => { const bb = k0.bbox(); return `${(bb.max.x - bb.min.x).toFixed(1)} x ${(bb.max.y - bb.min.y).toFixed(1)} x ${(bb.max.z - bb.min.z).toFixed(1)}`; })()}`);
  }
}
export { deco, C };
