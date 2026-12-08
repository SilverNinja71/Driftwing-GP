// Las Torres del Norte: the four towers and Las Gemelas (prototype geometry, local coordinates: base centre at 0, +y up).
import { Kit, V, grid, prism, sbox, box, cyl, cone, lathe, torus, THREE } from './helpers';

const C = { bronzeGlass: '#5b4a3e', copper: '#b8673a', copperLit: '#e09a5a', stone: '#d8c7a6', sand: '#cdb48c', blueGlass: '#3f6274', tealGlass: '#3d6f73',
  white: '#ece8de', darkGlass: '#2e3a44', steel: '#9aa0a6', bronze: '#7a5634', glow: '#ffc27a', red: '#ff3b30', teal: '#22c3b4', pale: '#c9c3b6' };

/** chamfered square (half size s, chamfer c) as a plan polygon */
const chamfer = (s: number, c: number): [number, number][] => [[s - c, -s], [s, -s + c], [s, s - c], [s - c, s], [-s + c, s], [-s, s - c], [-s, -s + c], [-s + c, -s]];

/** Torre Lumbre: 44 m chamfered square, bronze glass with copper mullions; a copper lattice lantern crown 206-230 m that glows at dusk */
export function lumbre(lod: number) {
  const k = new Kit('Torre Lumbre');
  k.add(prism(chamfer(22, 6), 0, 8), C.stone); // podium lobby band (stone)
  k.add(prism(chamfer(22, 6), 8, 188), C.bronzeGlass, 'G');
  if (lod === 0) for (let y = 24; y < 196; y += 24) k.add(prism(chamfer(22.35, 6.1), y, 0.8), C.copper); // copper bands every 6 floors
  k.add(prism(chamfer(19, 5), 196, 10), C.bronzeGlass, 'G');
  k.add(prism(chamfer(19.4, 5.1), 205.4, 0.8), C.copper);
  // the lantern: 8 copper posts, rings, a glowing core
  const posts = lod === 0 ? 8 : 4;
  for (let i = 0; i < posts; i++) { const a = (i / posts) * Math.PI * 2 + Math.PI / 8; k.add(sbox(1.2, 24, 1.2, Math.cos(a) * 15, 206, Math.sin(a) * 15, -a), C.copper); }
  if (lod === 0) for (const y of [212, 218, 224]) k.add(torus(15, 0.45, 4, 24).rotateX(Math.PI / 2).translate(0, y, 0), C.copper);
  k.add(cyl(9, 11, 18, lod ? 8 : 16, 0, 206), C.glow, 'E');
  k.add(cyl(16.2, 16.2, 1.4, lod ? 8 : 24, 0, 229.4), C.copperLit); // crown ring at 230
  k.add(cone(2.2, 6, 8, 0, 230), C.copper);
  k.add(cyl(0.25, 0.25, 4, 6, 0, 236), C.steel);
  k.add(sphere0(0.6, 0, 240.3, 0), C.red, 'E');
  return k;
}
const sphere0 = (r: number, x: number, y: number, z: number) => new THREE.SphereGeometry(r, 8, 6).translate(x, y, z);

/** Torre Abanico: a fan plan (sector r 46 m, 48 degrees) whose curved face is nine glass pleats; the pleats stop at stepped heights, 185-205 m, like the ribs of an open fan */
export function abanico(lod: number) {
  const k = new Kit('Torre Abanico');
  const R = 46, r0 = 12, half = (24 * Math.PI) / 180, pleats = 9;
  // the fan's apex points west (-x); the arc faces east (+x) towards the avenue
  const plan: [number, number][] = [];
  const steps = lod ? 9 : 36;
  for (let i = 0; i <= steps; i++) { const a = -half + (2 * half * i) / steps; plan.push([Math.cos(a) * R - 23, Math.sin(a) * R]); }
  for (let i = steps; i >= 0; i--) { const a = -half + (2 * half * i) / steps; plan.push([Math.cos(a) * r0 - 23, Math.sin(a) * r0]); }
  k.add(prism(plan, 0, 10), C.stone);
  // each pleat a vertical V-fold, its own height
  for (let p = 0; p < pleats; p++) {
    const a0 = -half + (2 * half * p) / pleats, a1 = -half + (2 * half * (p + 1)) / pleats, am = (a0 + a1) / 2;
    const h = 185 + 20 * Math.sin(((p + 0.5) / pleats) * Math.PI);
    const poly: [number, number][] = [[Math.cos(a0) * r0 - 23, Math.sin(a0) * r0], [Math.cos(a0) * R - 23, Math.sin(a0) * R], [Math.cos(am) * (R + 2.2) - 23, Math.sin(am) * (R + 2.2)], [Math.cos(a1) * R - 23, Math.sin(a1) * R], [Math.cos(a1) * r0 - 23, Math.sin(a1) * r0]];
    k.add(prism(poly, 10, h - 10), p % 2 ? C.blueGlass : C.tealGlass, 'G');
    k.add(prism(poly.map(([x, z]) => [x, z]), h, 1.2), C.white); // white rib cap
    if (lod === 0) k.add(sbox(0.6, h - 10, 0.6, Math.cos(am) * (R + 2.2) - 23, 10, Math.sin(am) * (R + 2.2)), C.white); // the pleat's crease, white
  }
  return k;
}

/** Torre Celosia: a 40 m square that turns 45 degrees over 180 m, dark glass behind a white lattice (the lattice is the facade texture; corners are white columns) */
export function celosia(lod: number) {
  const k = new Kit('Torre Celosia');
  const H = 180, slices = lod ? 6 : 30, s = 20;
  const rows: THREE.Vector3[][] = [];
  for (let i = 0; i <= slices; i++) {
    const y = (i / slices) * H, a = (i / slices) * (Math.PI / 4);
    const ring: THREE.Vector3[] = [];
    for (let c = 0; c <= 4; c++) { const ca = a + (c % 4) * (Math.PI / 2) + Math.PI / 4; ring.push(V(Math.cos(ca) * s * Math.SQRT2, y, Math.sin(ca) * s * Math.SQRT2)); }
    rows.push(ring);
  }
  // facade: flat faces need their own vertices; build per face
  for (let f = 0; f < 4; f++) k.add(grid(rows.map((r) => [r[f], r[f + 1]])), C.white, 'G');
  // white corner columns, slightly proud, twisting with the tower
  for (let c = 0; c < 4; c++) k.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rows.map((r) => r[c].clone().multiplyScalar(1.02).setY(r[c].y))), slices, 0.9, 4), C.white);
  // crown: a lattice ring and a glowing top plate
  k.add(prism(rows[slices].slice(0, 4).map((p) => [p.x * 0.98, p.z * 0.98] as [number, number]), H, 1.2), C.white);
  k.add(lathe([[0, 0], [10, 0], [9, 6], [0, 7]], lod ? 8 : 16, 0, H + 1.2, 0), C.teal, 'E');
  return k;
}

/** Torre del Gnomon: a 42 m square of pale stone ribs and glass; on its roof a bronze sundial blade (gnomon) whose edge rises north at Madrid's latitude (40.4 degrees) */
export function gnomon(lod: number) {
  const k = new Kit('Torre del Gnomon');
  k.add(prism(chamfer(21, 2), 0, 172), C.pale, 'G');
  if (lod === 0) for (let i = -3; i <= 3; i++) for (const side of [0, 1, 2, 3]) { const a = (side * Math.PI) / 2; const x = Math.cos(a) * 21.4, z = Math.sin(a) * 21.4; const t = i * 6; k.add(sbox(side % 2 ? 1.0 : 0.8, 172, side % 2 ? 0.8 : 1.0, x - Math.sin(a) * t, 0, z + Math.cos(a) * t), C.stone); }
  k.add(prism(chamfer(21.6, 2.2), 172, 1.0), C.stone); // the dial plate (hour lines in the texture)
  // the blade: a triangle in the north-south plane, thick 0.8 m; north is -z
  const L = 21, tan = Math.tan((40.4 * Math.PI) / 180);
  const s = new THREE.Shape([new THREE.Vector2(3, 0), new THREE.Vector2(-18, 0), new THREE.Vector2(-18, L * tan)]);
  const blade = new THREE.ExtrudeGeometry(s, { depth: 0.8, bevelEnabled: false }).translate(0, 0, -0.4).rotateY(Math.PI / 2).translate(0, 173, 0);
  k.add(blade, C.bronze);
  k.add(sphere0(0.5, 0, 173 + L * tan + 0.4, 18), C.red, 'E');
  return k;
}

/** Las Gemelas: twin 36 m stone towers 150 m tall either side of the avenue (+-52 m), a glass sky-bridge between them, 42 m over the road */
export function gemelas(lod: number, roadY = 58.4, groundY = 57.6) {
  const k = new Kit('Las Gemelas');
  for (const sx of [-1, 1]) {
    const x = sx * 52;
    k.add(sbox(36, 130, 36, x, 0, 0), C.sand, 'G');
    k.add(sbox(32, 10, 32, x, 130, 0), C.sand, 'G');
    k.add(sbox(26, 10, 26, x, 140, 0), C.sand, 'G');
    k.add(sbox(27, 1, 27, x, 150, 0), C.stone);
    if (lod === 0) for (let y = 0; y < 130; y += 26) k.add(sbox(36.6, 1.2, 36.6, x, y + 25, 0), C.stone); // stone string courses
    k.add(sbox(40, 6, 40, x, 0, 0), C.stone); // podium
  }
  // sky-bridge: a 9 m wide glass tube 100.4-107.4 over the 68 m gap, copper Warren trusses on both faces
  const yb = roadY + 42 - groundY;
  k.add(sbox(68, 7, 9, 0, yb, 0), C.tealGlass, 'G');
  if (lod === 0) {
    for (const zf of [-4.8, 4.8]) {
      k.add(sbox(68, 0.8, 0.6, 0, yb - 0.4, zf), C.copper); k.add(sbox(68, 0.8, 0.6, 0, yb + 7, zf), C.copper);
      for (let i = 0; i < 10; i++) { const x0 = -34 + i * 6.8; const g = box(0.5, 9.8, 0.5); g.rotateZ((i % 2 ? 1 : -1) * Math.atan2(6.8, 7.4)); g.translate(x0 + 3.4, yb + 3.5, zf); k.add(g, C.copper); }
    }
  }
  k.add(sbox(68, 0.3, 0.3, 0, yb - 0.6, 4.8), C.teal, 'E'); k.add(sbox(68, 0.3, 0.3, 0, yb - 0.6, -4.8), C.teal, 'E');
  return k;
}
