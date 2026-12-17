// D1 Torres (P3): the four copper-and-glass towers north of the rail cutting (Lumbre, Abanico,
// Celosía, Gnomon), Las Gemelas with their sky-bridge over the Gran Paseo, the tower plazas and
// the grid's pennants and kiosks, and the dressing of the x 0 rail bridge (CITY.md 7, LANDMARKS 5
// and 6.2). Every form is our own: nothing leans, no real tower's crown, plan or skin. Built in world
// metres at LOD0 (full recipe) and LOD2 (boxes, prisms and lathes at 8-12 segments).

import * as THREE from 'three';
import type { DistrictDef, Kit, Lod, Paint } from './core';
import { GLOW, MAT } from './materials';
import { CELL_A, CELL_C } from './atlas';
import { GEMELAS, LM, RAIL, type Place } from '../places';
import { land } from '../land';

type Plan = [number, number][];

/** Heights above each tower's ground (CITY.md 7): what the test holds the geometry to. */
export const TOWER_HEIGHTS = {
  /** Lumbre: the crown ring's top, and the mast's red light */
  lumbreCrown: 230, lumbre: 240,
  abanico: 205, celosia: 182, gnomon: 191, gemelas: GEMELAS.h,
};

// --- paints -----------------------------------------------------------------------------------

const city = (cls: number, cell: number, extra: Partial<Paint> = {}): Paint => ({ cls, cell, ...extra });
const glow = (mode: number, cell: number, tint: string, power: number, extra: Partial<Paint> = {}): Paint =>
  ({ mat: 'glow', cls: mode, cell, tint, power, ...extra });

const COPPER = city(MAT.COPPER, CELL_A.COPPER);
const COPPER_LIT = city(MAT.COPPER, CELL_A.COPPER, { tint: '#f0b080' });
const SANDSTONE = city(MAT.STONE, CELL_A.SANDSTONE_BANDS);
const GRANITE = city(MAT.STONE, CELL_A.GRANITE_ASHLAR);
const PALE = city(MAT.STONE, CELL_A.LIMESTONE, { tint: '#f4f0e6' });
const WHITE = city(MAT.STUCCO, CELL_A.FLAT, { tint: '#ece8de' });
const BRONZE = city(MAT.BRONZE, CELL_A.PATINA, { tint: '#b08a64' });
const IRON = city(MAT.IRON, CELL_A.FLAT, { tint: '#2f3336' });
const PAVING = city(MAT.PAVING, CELL_A.SETTS, { ao: 0 });
const LANTERN = glow(GLOW.NIGHT, CELL_C.LANTERN, '#ffd9a0', 2.2);
const RED = glow(GLOW.NIGHT, CELL_C.WHITE, '#ff3b30', 3);

// --- small helpers ----------------------------------------------------------------------------

/** chamfered square: half size s, chamfer c, as a plan polygon round (x, z) */
const chamfer = (s: number, c: number, x = 0, z = 0): Plan =>
  [[s - c, -s], [s, -s + c], [s, s - c], [s - c, s], [-s + c, s], [-s, s - c], [-s, -s + c], [-s + c, -s]].map(([a, b]) => [a + x, b + z]);

/** the lowest ground under a square footprint (half size h) round (x, z), less 0.6 m: where a base starts */
function footing(x: number, z: number, h: number) {
  let lo = Infinity;
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) lo = Math.min(lo, land.height(x + (i * h) / 2, z + (j * h) / 2));
  return lo - 0.6;
}

/** a matrix: turn yaw round y, roll round z, then move to (x, y, z) */
function mat(x: number, y: number, z: number, yaw = 0) {
  return new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z);
}

const _q = new THREE.Quaternion(), _up = new THREE.Vector3(0, 1, 0), _dir = new THREE.Vector3(), _one = new THREE.Vector3(1, 1, 1);
/** a square bar of width w from a to b */
function strut(k: Kit, w: number, a: THREE.Vector3, b: THREE.Vector3, p: Paint) {
  _dir.subVectors(b, a);
  const len = _dir.length();
  _q.setFromUnitVectors(_up, _dir.divideScalar(len));
  k.box(w, len, w, p, new THREE.Matrix4().compose(a, _q, _one));
}

/** paving draped on the ground (0.06 m above it), x0..x1 by z0..z1, cells about `cell` m */
function paving(k: Kit, x0: number, x1: number, z0: number, z1: number, cell: number, p: Paint = PAVING) {
  const nx = Math.max(1, Math.round((x1 - x0) / cell)), nz = Math.max(1, Math.round((z1 - z0) / cell));
  const rows: THREE.Vector3[][] = [];
  for (let j = 0; j <= nz; j++) {
    const z = z0 + ((z1 - z0) * j) / nz, row: THREE.Vector3[] = [];
    for (let i = 0; i <= nx; i++) { const x = x0 + ((x1 - x0) * i) / nx; row.push(new THREE.Vector3(x, land.height(x, z) + 0.06, z)); }
    rows.push(row);
  }
  k.grid(rows, p);
}

/** a stone planter with a clipped bush (olive trees would be scenery; this is the planter's own green) */
function planter(k: Kit, x: number, z: number) {
  const y = land.height(x, z) - 0.2;
  k.box(2.4, 1.1, 2.4, GRANITE, [x, y, z]);
  k.lathe([[0, 0], [1.1, 0.2], [1.2, 0.8], [0.7, 1.5], [0, 1.7]], 6, city(MAT.STUCCO, CELL_A.FLAT_SPECKLE, { tint: '#6f7a4a', ao: 0 }), [x, y + 1.1, z]);
}

// --- the towers -------------------------------------------------------------------------------

/** Torre Lumbre: a chamfered bronze shaft with copper bands and fins, crowned by a copper lantern cage. */
function lumbre(k: Kit, lod: Lod, P: Place) {
  const { x, z, y: g } = P, base = footing(x, z, 22);
  const lo = lod === 0;
  // lobby (recessed 1 m), shaft, setback
  k.prism(chamfer(21, 5.6, x, z), base, g + 8 - base, city(MAT.GLASS_BRONZE, CELL_A.GROUND_BRONZE_DOORS));
  k.prism(chamfer(22, 6, x, z), g + 8, 188, city(MAT.GLASS_BRONZE, CELL_A.TOWER_BRONZE_WALL));
  k.prism(chamfer(19, 5, x, z), g + 196, 10, city(MAT.GLASS_BRONZE, CELL_A.TOWER_BRONZE_WALL));
  k.prism(chamfer(19.4, 5.1, x, z), g + 205.4, 0.8, COPPER);
  // copper bands every 24 m (6 floors); every 48 m far away
  for (let y = lo ? 24 : 48; y < 196; y += lo ? 24 : 48) k.prism(chamfer(22.35, 6.1, x, z), g + y, 0.8, COPPER);
  if (lo) {
    // a sandstone plinth course and copper bands every 24 m (6 floors)
    k.prism(chamfer(22.4, 6.1, x, z), base, g + 1.2 - base, SANDSTONE);
    // copper mullion fins: every 4 m on the faces, three on each chamfer
    for (let q = 0; q < 4; q++) {
      const a = (q * Math.PI) / 2, nx = Math.cos(a), nz = Math.sin(a);
      for (let t = -14; t <= 14; t += 4) k.box(0.7, 188, 0.3, COPPER, mat(x + nx * 22.3 - nz * t, g + 8, z + nz * 22.3 + nx * t, -a));
      const c = a + Math.PI / 4, cx = Math.cos(c), cz = Math.sin(c), d = 19 * Math.SQRT2 + 0.3;
      for (const t of [-2.6, 0, 2.6]) k.box(0.7, 188, 0.3, COPPER, mat(x + cx * d - cz * t, g + 8, z + cz * d + cx * t, -c));
    }
  }
  // the lantern: copper posts round a glowing core, rings, the crown ring at 230
  const posts = lo ? 8 : 4;
  for (let i = 0; i < posts; i++) {
    const a = (i / posts) * Math.PI * 2 + Math.PI / 8;
    k.box(1.2, 22.6, 1.2, COPPER, mat(x + Math.cos(a) * 15, g + 206, z + Math.sin(a) * 15, -a));
  }
  if (lo) {
    for (const y of [212, 218, 224]) k.torus(15, 0.45, 4, 48, COPPER, new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(x, g + y, z));
    // X-bracing in each bay of the cage, below the first ring
    for (let i = 0; i < posts; i++) {
      const a0 = (i / posts) * Math.PI * 2 + Math.PI / 8, a1 = ((i + 1) / posts) * Math.PI * 2 + Math.PI / 8;
      const p0 = (y: number, a: number) => new THREE.Vector3(x + Math.cos(a) * 15, g + y, z + Math.sin(a) * 15);
      strut(k, 0.35, p0(206.4, a0), p0(211.6, a1), COPPER);
      strut(k, 0.35, p0(206.4, a1), p0(211.6, a0), COPPER);
    }
  }
  k.cylinder(9, 11, 18, lo ? 16 : 8, glow(GLOW.NIGHT, CELL_C.WINDOW_WARM, '#ffc27a', 2.4, { tile: [6, 6] }), [x, g + 206, z]);
  k.cylinder(10, 10, 0.6, lo ? 16 : 8, COPPER, [x, g + 224, z]);
  k.cylinder(16.2, 16.2, 1.4, lo ? 32 : 12, COPPER_LIT, [x, g + TOWER_HEIGHTS.lumbreCrown - 1.4, z]);
  // spire, mast and the red light at 240
  k.cylinder(0.25, 2.2, 6, 8, COPPER, [x, g + 230, z]);
  k.cylinder(0.12, 0.2, 3.4, 6, IRON, [x, g + 236, z]);
  k.add('glow', new THREE.SphereGeometry(0.6, lo ? 8 : 6, lo ? 6 : 4), RED.cls, RED.cell, mat(x, g + TOWER_HEIGHTS.lumbre - 0.6, z), RED);
}

/** Torre Abanico: a fan plan whose curved east face is nine glass pleats stepping 188-205 m. */
function abanico(k: Kit, lod: Lod, P: Place) {
  const { x: cx, z: cz, y: g } = P, base = footing(cx, cz, 22);
  const lo = lod === 0;
  const R = 50, r0 = 8, half = (22 * Math.PI) / 180, pleats = 9, poke = 2.2;
  const ox = cx - (r0 * Math.cos(half) + R + poke) / 2; // the apex's x: the plan's box centred on the place
  const pt = (a: number, r: number): [number, number] => [ox + Math.cos(a) * r, cz + Math.sin(a) * r];
  // podium on the whole plan
  const steps = lo ? 18 : 9, plan: Plan = [];
  for (let i = 0; i <= steps; i++) plan.push(pt(-half + (2 * half * i) / steps, R));
  for (let i = steps; i >= 0; i--) plan.push(pt(-half + (2 * half * i) / steps, r0));
  k.prism(plan, base, g + 10 - base, city(MAT.STONE, CELL_A.GROUND_ARCADE, { tint: '#efe6d4' }));
  if (lo) k.prism(plan, g + 10, 0.8, WHITE);
  for (let p = 0; p < pleats; p++) {
    const a0 = -half + (2 * half * p) / pleats, a1 = -half + (2 * half * (p + 1)) / pleats, am = (a0 + a1) / 2;
    const h = TOWER_HEIGHTS.abanico - 20 + 20 * Math.sin(((p + 0.5) / pleats) * Math.PI);
    const poly: Plan = [pt(a0, r0), pt(a0, R), pt(am, R + poke), pt(a1, R), pt(a1, r0)];
    const cap = lo ? 1.2 : 0;
    k.prism(poly, g + 10, h - cap - 10, city(MAT.GLASS_OFFICE, CELL_A.TOWER_PLEATS, { tint: p % 2 ? '#d8e6ff' : '#d0fff6' }));
    if (lo) {
      k.prism(poly, g + h - cap, cap, WHITE); // the white rib cap
      const [fx, fz] = pt(am, R + poke + 0.2);
      k.box(0.6, h - cap - 10, 0.6, WHITE, mat(fx, g + 10, fz, -am)); // the fold's crease
      // white spandrel bands every 30 m, a little proud of the glass
      const proud: Plan = [pt(a0 + 0.002, r0), pt(a0 + 0.002, R + 0.25), pt(am, R + poke + 0.25), pt(a1 - 0.002, R + 0.25), pt(a1 - 0.002, r0)];
      for (let y = 40; y < h - 12; y += 30) k.prism(proud, g + y, 0.7, WHITE);
    }
  }
}

/** Torre Celosía: a square turning 45 degrees as it rises, a white diagrid over dark glass. */
function celosia(k: Kit, lod: Lod, P: Place) {
  const { x, z, y: g } = P, base = footing(x, z, 22);
  const lo = lod === 0;
  const H = TOWER_HEIGHTS.celosia - 8, slices = lo ? 30 : 8, r = 20 * Math.SQRT2;
  const rows: THREE.Vector3[][] = [];
  for (let i = 0; i <= slices; i++) {
    const t = i / slices, y = g + 6 + t * (H - 6), a = t * (Math.PI / 4), ring: THREE.Vector3[] = [];
    for (let c = 0; c <= 4; c++) { const ca = a + (c % 4) * (Math.PI / 2) + Math.PI / 4; ring.push(new THREE.Vector3(x + Math.cos(ca) * r, y, z + Math.sin(ca) * r)); }
    rows.push(ring);
  }
  // the white base (6 m) and the twisting faces
  k.box(42, g + 6 - base, 42, city(MAT.STONE, CELL_A.GROUND_DOORS, { tint: '#f2eee4' }), [x, base, z]);
  for (let f = 0; f < 4; f++) k.grid(rows.map((q) => [q[f], q[f + 1]]), city(MAT.GLASS_OFFICE, CELL_A.TOWER_LATTICE, { tile: [7, 7] }));
  // the crown plate
  const top = rows[slices].slice(0, 4).map((p) => [x + (p.x - x) * 1.02, z + (p.z - z) * 1.02] as [number, number]);
  k.prism(top, g + H, 1, WHITE);
  if (lo) {
    // white corner columns following the twist
    for (let c = 0; c < 4; c++) k.tube(rows.map((q) => new THREE.Vector3(x + (q[c].x - x) * 1.025, q[c].y, z + (q[c].z - z) * 1.025)), 0.9, slices, 6, WHITE);
    // a lattice band round the lens
    k.prism(rows[slices].slice(0, 4).map((p) => [x + (p.x - x) * 0.8, z + (p.z - z) * 0.8] as [number, number]), g + H + 1, 1.6, city(MAT.STUCCO, CELL_A.TOWER_LATTICE, { tile: [3, 1.6] }));
  }
  // the lens, glowing teal at night
  k.lathe([[0, 0], [10, 0], [9, 6], [0, 7]], lo ? 16 : 8, glow(GLOW.NIGHT, CELL_C.LED_TEAL, '#22d3c5', 2), [x, g + H + 1, z]);
}

/** Torre del Gnomon: a stone-ribbed square with a bronze sundial blade on its roof, its edge
 *  rising to the north at 40.4 degrees (Madrid's latitude). */
function gnomon(k: Kit, lod: Lod, P: Place) {
  const { x, z, y: g } = P, base = footing(x, z, 21);
  const lo = lod === 0;
  k.prism(chamfer(21, 2, x, z), base, g + 172 - base, city(MAT.GLASS_OFFICE, CELL_A.TOWER_STONE_RIBS));
  if (lo) {
    k.prism(chamfer(21.5, 2.2, x, z), base, g + 4 - base, PALE);
    for (let q = 0; q < 4; q++) {
      const a = (q * Math.PI) / 2, nx = Math.cos(a), nz = Math.sin(a);
      for (let i = -3; i <= 3; i++) k.box(1.0, 168, 0.8, PALE, mat(x + nx * 21.4 - nz * i * 6, g + 4, z + nz * 21.4 + nx * i * 6, -a + Math.PI / 2));
    }
  }
  // the dial plate (hour lines in the texture)
  k.prism(chamfer(21.6, 2.2, x, z), g + 172, 1, city(MAT.STONE, CELL_A.SUNDIAL, { tile: [43.2, 43.2], ao: 0 }));
  // the blade: 0.8 m thick in the north-south plane, 21 m along the roof, its tip to the north (-z)
  const rise = 21 * Math.tan((40.4 * Math.PI) / 180);
  const shape = new THREE.Shape([new THREE.Vector2(3, 0), new THREE.Vector2(-18, 0), new THREE.Vector2(-18, rise)]);
  const blade = new THREE.ExtrudeGeometry(shape, { depth: 0.8, bevelEnabled: false }).translate(0, 0, -0.4).rotateY(-Math.PI / 2);
  k.add('city', blade, BRONZE.cls, BRONZE.cell, mat(x, g + 173, z), BRONZE);
  blade.dispose();
  // the red light at the tip (191 m)
  k.add('glow', new THREE.SphereGeometry(0.45, 6, 4), RED.cls, RED.cell, mat(x, g + TOWER_HEIGHTS.gnomon - 0.45, z - 18), RED);
}

/** One of Las Gemelas: a square sand-stone shaft with stone piers, flat stepped crown. */
function gemela(k: Kit, lod: Lod, P: Place) {
  const { x, z, y: g } = P, base = footing(x, z, 20);
  const lo = lod === 0, S = GEMELAS.shaft;
  const sand = city(MAT.STONE, CELL_A.TOWER_SAND_VERTICAL);
  const [[s1, y1], [s2, y2]] = GEMELAS.setbacks;
  k.box(40, g + 6 - base, 40, city(MAT.STONE, CELL_A.GRANITE_RUSTICATED), [x, base, z]); // podium
  k.box(S, y1 - 6, S, sand, [x, g + 6, z]);
  k.box(s1, y2 - y1, s1, sand, [x, g + y1, z]);
  k.box(s2, GEMELAS.h - 0.6 - y2, s2, sand, [x, g + y2, z]);
  k.box(s2 + 1, 0.6, s2 + 1, SANDSTONE, [x, g + GEMELAS.h - 0.6, z]);
  // stone string courses every 26 m
  for (let y = 25; y < y1; y += 26) k.box(S + 0.6, 1.2, S + 0.6, SANDSTONE, [x, g + y, z]);
  if (!lo) return;
  // podium steps on the north side (towards the grid) and a cornice on the podium
  for (let i = 0; i < 3; i++) {
    const sz = z - 20 - 0.55 - i * 1.1;
    k.box(22, 0.4 * (3 - i) + 0.4, 1.1, GRANITE, [x, land.height(x, sz) - 0.4, sz]);
  }
  k.box(40.8, 0.8, 40.8, SANDSTONE, [x, g + 5.6, z]);
  // vertical piers on every face
  for (let q = 0; q < 4; q++) {
    const a = (q * Math.PI) / 2, nx = Math.cos(a), nz = Math.sin(a);
    for (const t of [-14, -7, 0, 7, 14]) k.box(1.2, y1 - 6, 0.6, SANDSTONE, mat(x + nx * (S / 2 + 0.25) - nz * t, g + 6, z + nz * (S / 2 + 0.25) + nx * t, -a + Math.PI / 2));
  }
  // the crown's loggia: seven stone piers a face round the top block's recessed glass
  for (let q = 0; q < 4; q++) {
    const a = (q * Math.PI) / 2, nx = Math.cos(a), nz = Math.sin(a);
    for (let t = -12; t <= 12; t += 4) k.box(1.4, GEMELAS.h - 0.6 - y2 - 1.5, 1.0, SANDSTONE, mat(x + nx * (s2 / 2 + 0.5) - nz * t, g + y2 + 1.5, z + nz * (s2 / 2 + 0.5) + nx * t, -a + Math.PI / 2));
  }
  // copper coping on the setbacks
  k.box(s1 + 0.4, 0.5, s1 + 0.4, COPPER, [x, g + y2 - 0.5, z]);
  k.box(S + 0.4, 0.5, S + 0.4, COPPER, [x, g + y1 - 0.5, z]);
}

/** The sky-bridge: a 68 m glass tube between the inner faces, its underside 42 m over the road,
 *  with copper Warren trusses on both faces and teal LED lines along its lower edges. */
function skyBridge(k: Kit, lod: Lod) {
  const B = GEMELAS.bridge, z = GEMELAS.z, U = B.under, L = B.half * 2 + 1; // 0.5 m into each shaft
  k.box(L, 0.4, B.depth + 0.6, city(MAT.ZINC, CELL_A.ZINC_SEAM), [0, U, z]); // the soffit: the underside
  k.box(L, B.height - 0.4, B.depth, city(MAT.GLASS_OFFICE, CELL_A.GLASS_ROOF, { tint: '#b8e0dc' }), [0, U + 0.4, z]);
  if (lod !== 0) return;
  k.box(L, 0.5, B.depth + 0.4, COPPER, [0, U + B.height - 0.5, z]); // the roof's copper edge
  const zf = B.depth / 2 + 0.3, panels = 10, pw = (B.half * 2) / panels, h0 = U + 0.8, h1 = U + B.height - 0.8;
  for (const side of [-1, 1]) {
    const zs = z + side * zf;
    k.box(B.half * 2, 0.8, 0.6, COPPER, [0, U, zs]); // bottom chord
    k.box(B.half * 2, 0.8, 0.6, COPPER, [0, h1, zs]); // top chord
    for (let i = 0; i < panels; i++) {
      const xa = -B.half + i * pw, xb = xa + pw, up = i % 2 === 0;
      strut(k, 0.5, new THREE.Vector3(xa, up ? h0 : h1, zs), new THREE.Vector3(xb, up ? h1 : h0, zs), COPPER);
    }
    // teal LED line on the bottom chord's outer face (never below the underside)
    k.box(B.half * 2, 0.25, 0.12, glow(GLOW.LED_DAY, CELL_C.LED_TEAL, '#22d3c5', 3), [0, U + 0.3, z + side * (zf + 0.36)]);
  }
}

/** The x 0 rail bridge: a box girder under the road deck with bronze-green fascias, and four
 *  granite corner pylons with iron lanterns at 14.7 m from the road's centre. */
function railBridge(k: Kit, lod: Lod) {
  const [z0, z1] = RAIL.deck;
  // the deck's height from the road's control points either side (58.4 at z -1520, 57.5 at -1428)
  const roadY = (z: number) => 58.4 + ((z + 1520) * (57.5 - 58.4)) / 92;
  const top = Math.min(roadY(z0), roadY(z1)) - 0.8, depth = 2.0;
  const zc = (z0 + z1) / 2, len = z1 - z0 + 2;
  k.box(18, depth, len, city(MAT.STONE, CELL_A.CONCRETE_BOARD), [0, top - depth, zc]);
  for (const sx of [-1, 1]) k.box(0.4, depth + 0.3, len, city(MAT.IRON, CELL_A.FLAT_SPECKLE, { tint: '#4f6450' }), [sx * 9.25, top - depth - 0.3, zc]);
  const P = RAIL.pylon;
  for (const sx of [-1, 1]) for (const pz of [z0 - P.size / 2 - 0.6, z1 + P.size / 2 + 0.6]) {
    const px = sx * P.off, y = land.height(px, pz) - 0.4;
    k.box(P.size, P.h + 0.4, P.size, city(MAT.STONE, CELL_A.GRANITE_RUSTICATED), [px, y, pz]);
    if (lod !== 0) continue;
    k.box(P.size + 0.3, 0.3, P.size + 0.3, GRANITE, [px, y + P.h + 0.4, pz]);
    k.cylinder(0.08, 0.12, 1.0, 6, IRON, [px, y + P.h + 0.7, pz]);
    k.box(0.44, 0.62, 0.44, LANTERN, [px, y + P.h + 1.7, pz]);
    k.cylinder(0.05, 0.38, 0.35, 4, IRON, [px, y + P.h + 2.32, pz]);
  }
}

/** The tower plazas, the grid's plazas with benches and two kiosks, and 16 pennant poles. */
function plazas(k: Kit) {
  const around = (P: Place, m: number) => paving(k, P.x - P.w / 2 - m, P.x + P.w / 2 + m, P.z - P.d / 2 - m, P.z + P.d / 2 + m, 9);
  around(LM.lumbre, 14); around(LM.abanico, 10); around(LM.celosia, 12); around(LM.gnomon, 12);
  for (const sx of [-1, 1]) {
    paving(k, sx < 0 ? -84 : 26, sx < 0 ? -26 : 84, GEMELAS.z - 30, GEMELAS.z + 30, 10);
    paving(k, sx < 0 ? -62 : 15, sx < 0 ? -15 : 62, -1858, -1800, 10, city(MAT.PAVING, CELL_A.PAVING_RADIAL, { ao: 0 }));
  }
  // planters at the plazas' corners
  for (const P of [LM.lumbre, LM.abanico, LM.celosia, LM.gnomon]) {
    const hx = P.w / 2 + 7, hz = P.d / 2 + 7;
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) planter(k, P.x + sx * hx, P.z + sz * hz);
  }
  for (const sx of [-1, 1]) {
    for (const pz of [GEMELAS.z - 26, GEMELAS.z + 26]) planter(k, sx * 30, pz);
    for (const pz of [-1852, -1806]) planter(k, sx * 58, pz);
    // low stone benches facing the grid
    for (let i = 0; i < 6; i++) {
      const bz = -1850 + i * 9, bx = sx * 19;
      k.box(0.7, 0.55, 3, GRANITE, [bx, land.height(bx, bz) - 0.1, bz]);
    }
    // a kiosk on each side: octagonal timber body, copper roof
    const kx = sx * 34, kz = -1826, ky = land.height(kx, kz) - 0.2;
    k.cylinder(2.6, 2.6, 3.2, 8, city(MAT.TIMBER, CELL_A.GROUND_SHOP_AWNING, { tint: '#e8d8c0' }), [kx, ky, kz]);
    k.cylinder(0.3, 3.4, 1.6, 8, COPPER, [kx, ky + 3.2, kz]);
    k.cylinder(0.08, 0.3, 0.8, 6, COPPER, [kx, ky + 4.8, kz]);
  }
  // 16 pennant poles along the start's avenue, each with a plain GP pennant (ink, chequer, cream and chevron bands: no plain amber board)
  const pennants: Paint[] = [
    city(MAT.STUCCO, CELL_A.FLAT, { tint: '#0e1116', ao: 0 }), city(MAT.STUCCO, CELL_A.GP_CHEQUER, { tile: [1.2, 1.04], ao: 0 }),
    city(MAT.STUCCO, CELL_A.FLAT, { tint: '#f4f1ea', ao: 0 }), city(MAT.STUCCO, CELL_A.GP_CHEVRONS, { tile: [1.2, 3.2], ao: 0 }),
  ];
  for (let i = 0; i < 8; i++) for (const sx of [-1, 1]) {
    const px = sx * 15.6, pz = -1848 + i * 24, y = land.height(px, pz) - 0.2;
    k.cylinder(0.08, 0.13, 8.2, 6, IRON, [px, y, pz]);
    k.box(0.06, 0.06, 1.4, IRON, [px, y + 7.9, pz + 0.7]);
    // three bands of the GP colours, in an order that changes along the row, with the chevron band
    // somewhere in each: graphics only, never a plain colour board
    const v = (i * 2 + (sx > 0 ? 1 : 0)) % 6;
    const order = [[0, 3, 1], [2, 1, 3], [3, 0, 2], [1, 3, 0], [0, 1, 3], [3, 2, 1]][v];
    order.forEach((c, b) => k.box(0.05, 1.04, 1.2, pennants[c], [px + sx * 0.05, y + 4.7 + 2.16 - b * 1.08, pz + 0.75]));
  }
}

// --- the district -----------------------------------------------------------------------------

export function towers(): DistrictDef[] {
  const band = (P: Place, h: number) => ({ x: P.x, z: P.z, r: P.r, y0: P.y, y1: P.y + h });
  return [{
    id: 'D1',
    build(lod, kit) {
      lumbre(kit, lod, LM.lumbre);
      abanico(kit, lod, LM.abanico);
      celosia(kit, lod, LM.celosia);
      gnomon(kit, lod, LM.gnomon);
      gemela(kit, lod, LM.gemelasW);
      gemela(kit, lod, LM.gemelasE);
      skyBridge(kit, lod);
      railBridge(kit, lod);
      if (lod === 0) plazas(kit);
    },
    bands: [
      band(LM.lumbre, TOWER_HEIGHTS.lumbre), band(LM.abanico, TOWER_HEIGHTS.abanico), band(LM.celosia, TOWER_HEIGHTS.celosia),
      band(LM.gnomon, TOWER_HEIGHTS.gnomon), band(LM.gemelasW, GEMELAS.h), band(LM.gemelasE, GEMELAS.h),
    ],
  }];
}
