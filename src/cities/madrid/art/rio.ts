// D6 Cuesta and D7 Río (CITY.md 7, LANDMARKS 9). D6: the Jardines de la Cuesta on the
// escarpment (terrace walls, stair flights, basins, pergolas; massing), the timber mirador beside
// R2's lip, the Palacio del Ocaso (massing) and the Basílica de San Telmo (full recipe). D7: the
// canal's granite walls with their railing, steps and the LED rail along the promenade's open edge,
// the Playa de los Surtidores (jet pads, nozzles, wet film, parasols, loungers, showers, kiosk),
// the nine-arch Puente de las Nueve Lunas with its land arch over the run-off, the Pasarela de la
// Cinta and the teleférico's stations, pylons and cables (its cabins are Tier 2). The jets and the
// ponds' water are other modules'; this one builds the stone, the basins and the structures.
// Every name is invented; nothing carries lettering.

import * as THREE from 'three';
import type { DistrictDef, Kit, Lod, Paint } from './core';
import { MAT, GLOW } from './materials';
import { CELL_A, CELL_C } from './atlas';
import { LM, PROMENADE, PUENTE, TELEFERICO, MADRID } from '../places';
import { madridHeight, bluffToeX, bluffTopX } from '../land';
import { PASEO } from '../routes';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const H = (x: number, z: number) => madridHeight(x, z);
const UP = V(0, 1, 0);

// ---------------------------------------------------------------------------------------------
// paints

const GRANITE: Paint = { cls: MAT.STONE, cell: CELL_A.GRANITE_ASHLAR, tint: '#b1a796' };
const GRANITE_RUST: Paint = { cls: MAT.STONE, cell: CELL_A.GRANITE_RUSTICATED, tint: '#b1a796' };
const COPING: Paint = { cls: MAT.STONE, cell: CELL_A.FLAT_SPECKLE, tint: '#b0aa9e' };
/** the canal wall's face: one tile is 9.4 m tall, so its waterline stain sits at the water */
const CANAL: Paint = { cls: MAT.WATER_STONE, cell: CELL_A.CANAL_WALL, tile: [8, 9.4] };
const CREAM: Paint = { cls: MAT.STONE, cell: CELL_A.STOREY_GRAND_ORDER };
const CREAM_PLAIN: Paint = { cls: MAT.STONE, cell: CELL_A.LIMESTONE, tint: '#e7d9bd' };
const CORNICE: Paint = { cls: MAT.STONE, cell: CELL_A.CORNICE };
const BALUSTRADE: Paint = { cls: MAT.STONE, cell: CELL_A.BALUSTERS, tile: [3, 1.1] };
const SLATE: Paint = { cls: MAT.SLATE, cell: CELL_A.ROOF_SLATE_GILT };
const SLATE_PLAIN: Paint = { cls: MAT.SLATE, cell: CELL_A.FLAT_SPECKLE, tint: '#4f5b66' };
const TILES: Paint = { cls: MAT.BRICK, cell: CELL_A.ROOF_TILES };
const GILT: Paint = { cls: MAT.GILT, cell: CELL_A.FLAT, tint: '#c9a24a' };
const BRONZE: Paint = { cls: MAT.BRONZE, cell: CELL_A.PATINA };
const IRON: Paint = { cls: MAT.IRON, cell: CELL_A.FLAT, tint: '#1c1c1c' };
const RAILING: Paint = { cls: MAT.IRON, cell: CELL_A.RAILING, tint: '#2a2a2a', tile: [2.2, 1.1] };
const TIMBER: Paint = { cls: MAT.TIMBER, cell: CELL_A.TIMBER_DECK };
const BEAM: Paint = { cls: MAT.TIMBER, cell: CELL_A.FLAT_SPECKLE, tint: '#7a5238' };
const PAVING: Paint = { cls: MAT.PAVING, cell: CELL_A.SETTS };
const STAIRS: Paint = { cls: MAT.STONE, cell: CELL_A.GROUND_STAIRS, tint: '#c9c0b0' };
const PAD: Paint = { cls: MAT.PAVING, cell: CELL_A.GRANITE_ASHLAR, tint: '#c8c0b2' };
/** the beach's wet film round the jets: glossy, `#5fb3b0` (ATMOSPHERE 4.1) */
const WET: Paint = { cls: MAT.GLASS_OFFICE, cell: CELL_A.FLAT, tint: '#5fb3b0', ao: 0 };
const WHITE_STEEL: Paint = { cls: MAT.ZINC, cell: CELL_A.FLAT, tint: '#eef0f0', ao: 0 };
const ZINC: Paint = { cls: MAT.ZINC, cell: CELL_A.ZINC_SEAM };
const GLASS: Paint = { cls: MAT.GLASS_OFFICE, cell: CELL_A.DARK_GLASS };
const CONCRETE: Paint = { cls: MAT.STONE, cell: CELL_A.CONCRETE_BOARD };
const STEEL_GREY: Paint = { cls: MAT.IRON, cell: CELL_A.FLAT, tint: '#5d6266' };
const ROSE: Paint = { cls: MAT.STONE, cell: CELL_A.ROSE_WINDOW };
const DOORS: Paint = { cls: MAT.BRONZE, cell: CELL_A.GROUND_BRONZE_DOORS };
const DARK: Paint = { cls: MAT.STONE, cell: CELL_A.FLAT, tint: '#2a2824', ao: 0 };

const GLOBE_LAMP: Paint = { mat: 'glow', cls: GLOW.NIGHT, cell: CELL_C.GLOBE, tint: '#e6ecff', power: 3 };
const LANTERN: Paint = { mat: 'glow', cls: GLOW.NIGHT, cell: CELL_C.LANTERN, tint: '#ffd9a0', power: 2.5 };
const LED_WHITE: Paint = { mat: 'glow', cls: GLOW.NIGHT, cell: CELL_C.WHITE, tint: '#f2f4ff', power: 2.2 };
const RIBBON_LINE: Paint = { mat: 'glow', cls: GLOW.NIGHT, cell: CELL_C.WHITE, tint: '#f2f4ff', power: 1.5 };
const WARM_WINDOW: Paint = { mat: 'glow', cls: GLOW.NIGHT, cell: CELL_C.WINDOW_WARM, tint: '#ffd8a0', power: 1.2 };
const KIOSK_SIGN: Paint = { mat: 'glow', cls: GLOW.NEON, cell: CELL_C.NEON_SUN, power: 2.5 };

/** the parasols' three plain colourways: straw, teal stripes, terracotta */
const PARASOL_COLOURS: [string, string][] = [['#e2c88a', '#e2c88a'], ['#22c3b4', '#f4f1ea'], ['#b5563a', '#b5563a']];

// ---------------------------------------------------------------------------------------------
// small geometry helpers

/** A surface through two rows of points, turned so its first cell faces `face` (or both ways). */
function sheet(kit: Kit, a: THREE.Vector3[], b: THREE.Vector3[], p: Paint, face: THREE.Vector3 | 'both') {
  if (face === 'both') { kit.grid([a, b], p); kit.grid([b, a], p); return; }
  const n = new THREE.Vector3().subVectors(b[0], a[0]).cross(new THREE.Vector3().subVectors(a[1], a[0]));
  kit.grid(n.dot(face) >= 0 ? [a, b] : [b, a], p);
}

/** An open cylinder (seg sides) from a to b. */
function beam(kit: Kit, a: THREE.Vector3, b: THREE.Vector3, r: number, seg: number, p: Paint) {
  const d = new THREE.Vector3().subVectors(b, a);
  const len = d.length();
  if (len < 1e-4) return;
  const q = new THREE.Quaternion().setFromUnitVectors(UP, d.normalize());
  kit.cylinder(r, r, len, seg, p, new THREE.Matrix4().compose(a, q, new THREE.Vector3(1, 1, 1)), true);
}

/** A gabled roof or pediment: the triangle `w` wide and `h` high across local x, `len` along local z, eaves at y 0. */
function gable(kit: Kit, w: number, len: number, h: number, p: Paint, m: THREE.Matrix4) {
  const s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)]);
  const g = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false, curveSegments: 1 }).translate(0, 0, -len / 2);
  kit.add(p.mat ?? 'city', g, p.cls, p.cell, m, p);
  g.dispose();
}

const mat = (x: number, y: number, z: number, yaw = 0) => new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z);

/** Plan distance from (x, z) to the Paseo's control polyline (close to the built road on the Cuesta). */
function paseoDist(x: number, z: number) {
  let best = Infinity;
  for (let i = 0; i + 1 < PASEO.length; i++) {
    const [ax, az] = PASEO[i], [bx, bz] = PASEO[i + 1];
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
    const t = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}

/** The east wall's railing stops here, north of the open edge (z 375), where the road leaves the River Bend and
 *  closes on the wall (its corridor edge comes within 4 m of the railing by z 365). */
export const RAIL_END_N = 350;

/** Stand back from the road on the Cuesta: the corridor edge (9.6) + the 4 m rule + room for the spline and the cut. */
const ROAD_KEEP = 18;

// ---------------------------------------------------------------------------------------------
// numbers the tests (and other modules) read

/** The springing level of every arch of the Puente: the promenade's level. */
export const PUENTE_SPRING = MADRID.parkY;

/** The Puente's arches east to west, [east springing x, west springing x]; the land arch is index 5. */
export function puenteArches(): [number, number][] {
  const posts = [PUENTE.x0, ...PUENTE.piers.slice(0, 4), ...PUENTE.landPosts, ...PUENTE.piers.slice(4), PUENTE.x1];
  const half = PROMENADE.landArch.piers / 2;
  const out: [number, number][] = [];
  for (let i = 0; i + 1 < posts.length; i++) {
    out.push([i === 0 ? posts[i] : posts[i] - half, i + 2 === posts.length ? posts[i + 1] : posts[i + 1] + half]);
  }
  return out;
}

/** The Puente's six piers and the land arch's two posts: centre x, width, and whether it stands in the canal. */
export function puentePiers() {
  const wE = MADRID.riverEastWall, wW = wE - 2 * MADRID.riverHalfW;
  return [...PUENTE.piers, ...PUENTE.landPosts].map((x) => ({ x, w: PROMENADE.landArch.piers, wet: x < wE && x > wW }));
}

/** The underside of the arch from xa to xb (xa > xb, springing at PUENTE_SPRING, `rise`) at x; null outside it. */
export function archUnderside(xa: number, xb: number, x: number, rise = PROMENADE.landArch.rise) {
  if (x > xa || x < xb) return null;
  const half = (xa - xb) / 2, c = (xa + xb) / 2;
  const R = (half * half + rise * rise) / (2 * rise);
  return PUENTE_SPRING + rise - R + Math.sqrt(Math.max(0, R * R - (x - c) ** 2));
}

/** The Pasarela's two abutments, east then west: centre and half sizes across (x) and along (z), on the banks
 *  (the east one stops short of the wall's 1.5 m slope cell). */
export const PASARELA_ENDS: { x: number; z: number; hx: number; hz: number }[] = [
  { x: LM.pasarela.x + LM.pasarela.w / 2, z: LM.pasarela.z, hx: 1.4, hz: 2.2 },
  { x: LM.pasarela.x - LM.pasarela.w / 2, z: LM.pasarela.z, hx: 1.4, hz: 2.2 },
];

/** The teleférico's supports east to west: plan point, ground, cable height, kind and height. */
export function telefericoSupports() {
  const heights = [42, 48, 46, 32];
  const station = ([x, z]: readonly [number, number]) => ({ x, z, ground: H(x, z), top: H(x, z) + 7, kind: 'station' as const, h: 10 });
  return [
    station(TELEFERICO.from),
    ...TELEFERICO.pylons.map(([x, z], i) => ({ x, z, ground: H(x, z), top: H(x, z) + heights[i], kind: 'pylon' as const, h: heights[i] })),
    station(TELEFERICO.to),
  ];
}

/** The parasols' canopy radius. */
export const PARASOL_R = 1.3;

/** The beach's furniture: jet pads, parasols, loungers, the kiosk and two showers (plan). */
export function beachLayout() {
  const B = PROMENADE.beach;
  const pads = [520, 655, 790].map((z) => ({ x: -1385, z, w: 16, d: 10 }));
  const parasols: { x: number; z: number; k: number }[] = [];
  const cols = [-1405, -1366, -1347];
  for (let r = 0; r < 20; r++) for (let c = 0; c < cols.length; c++) {
    parasols.push({ x: cols[c] + ((r * 7 + c * 3) % 5) * 0.6, z: B.z0 + 16 + r * 19.5 + (c % 2) * 6, k: (r + c) % 3 });
  }
  const loungers: { x: number; z: number; yaw: number }[] = [];
  parasols.forEach((p, i) => {
    loungers.push({ x: p.x + 1.6, z: p.z + 0.4, yaw: 0.1 });
    if (i % 3 !== 2) loungers.push({ x: p.x + 1.6, z: p.z - 1.6, yaw: -0.08 });
  });
  return {
    pads, parasols, loungers: loungers.slice(0, 80),
    kiosk: { x: -1333, z: 600, w: 4, d: 6 },
    showers: [{ x: -1398, z: 588 }, { x: -1398, z: 722 }],
  };
}

/** R2's mirador: a timber deck beside the lip on the road's right (north-west) side, 14.5-24.5 m out. */
export function miradorFrame() {
  const lip = { x: -914, y: 43.8, z: -39.2 };
  const fx = -967.5 - -902.7, fz = -0.4 - -47.3, fl = Math.hypot(fx, fz);
  const f = { x: fx / fl, z: fz / fl };
  const r = { x: -f.z, z: f.x };
  return { lip, f, r, lat: [14.5, 24.5] as [number, number], along: [-12, 6] as [number, number] };
}

// ---------------------------------------------------------------------------------------------
// D6 Cuesta

function jardines(lod: Lod, kit: Kit) {
  const step = lod === 0 ? 10 : 50;
  const levels = [13, 19, 25, 31, 37];
  // the contour's x at height h (between the escarpment's foot and top)
  const contour = (h: number, z: number) => {
    let lo = bluffToeX(z), hi = bluffTopX(z);
    for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (H(m, z) < h) lo = m; else hi = m; }
    return (lo + hi) / 2;
  };
  const zs: number[] = [];
  for (let z = -90; z <= 210; z += step) zs.push(z);
  // five terrace walls along the contours, broken where the road crosses them
  for (const h of levels) {
    let run: [number, number][] = [];
    const flush = () => {
      if (run.length >= 2) {
        const th = 0.6, top = 2;
        const a: THREE.Vector3[] = [], b: THREE.Vector3[] = [], c: THREE.Vector3[] = [], d: THREE.Vector3[] = [];
        for (const [x, z] of run) {
          const g = H(x, z);
          a.push(V(x - th / 2, g - 0.6, z)); b.push(V(x - th / 2, g + top, z));
          c.push(V(x + th / 2, g - 0.6, z)); d.push(V(x + th / 2, g + top, z));
        }
        sheet(kit, a, b, GRANITE, V(-1, 0, 0));
        if (lod === 0) sheet(kit, c, d, GRANITE, V(1, 0, 0));
        sheet(kit, b.map((q) => q.clone().add(V(-0.15, 0.2, 0))), d.map((q) => q.clone().add(V(0.15, 0.2, 0))), COPING, UP);
      }
      run = [];
    };
    for (const z of zs) {
      const x = contour(h, z);
      if (paseoDist(x, z) < ROAD_KEEP) flush(); else run.push([x, z]);
    }
    flush();
  }
  // twelve stair flights zig-zagging between the terraces, at three places along the slope
  for (const z0 of [-70, 20, 180]) {
    for (let k = 0; k + 1 < levels.length; k++) {
      const z = z0 + (k % 2 ? 6 : -6);
      const xa = contour(levels[k], z) + 1, xb = contour(levels[k + 1], z) - 1;
      if (paseoDist(xa, z) < ROAD_KEEP || paseoDist(xb, z) < ROAD_KEEP || paseoDist((xa + xb) / 2, z) < ROAD_KEEP) continue;
      const n = lod === 0 ? 6 : 2, w = 3;
      const left: THREE.Vector3[] = [], right: THREE.Vector3[] = [], la: THREE.Vector3[] = [], ra: THREE.Vector3[] = [];
      for (let i = 0; i <= n; i++) {
        const x = xa + ((xb - xa) * i) / n, g = H(x, z) + 0.12;
        left.push(V(x, g, z - w / 2)); right.push(V(x, g, z + w / 2));
        la.push(V(x, g + 0.9, z - w / 2)); ra.push(V(x, g + 0.9, z + w / 2));
      }
      sheet(kit, left, right, STAIRS, UP);
      if (lod === 0) {
        sheet(kit, left, la, BALUSTRADE, 'both');
        sheet(kit, right, ra, BALUSTRADE, 'both');
      }
    }
  }
  // three basins on the terraces (their jets are the effects')
  for (const [k, z] of [[0, -20], [2, 120], [3, 40]] as [number, number][]) {
    const x = (contour(levels[k], z) + contour(levels[k + 1], z)) / 2;
    if (paseoDist(x, z) < ROAD_KEEP + 4) continue;
    const g = H(x, z), seg = lod === 0 ? 20 : 8;
    kit.lathe([[0.01, -0.3], [3.4, -0.3], [3.4, 0.55], [3.0, 0.6], [3.0, 0.25], [0.01, 0.25]], seg, GRANITE, [x, g, z]);
    kit.cylinder(3.0, 3.0, 0.01, seg, { ...WET, tint: '#4f8f90' }, [x, g + 0.4, z]);
    if (lod === 0) kit.lathe([[0.5, 0], [0.3, 0.6], [0.55, 1.1], [0.01, 1.2]], 8, GRANITE, [x, g + 0.4, z]);
  }
  // two pergolas of stone posts and timber beams
  for (const [k, z] of [[1, 40], [3, 150]] as [number, number][]) {
    const x = (contour(levels[k], z) + contour(levels[k + 1], z)) / 2;
    if (paseoDist(x, z) < ROAD_KEEP + 8) continue;
    const g = H(x, z), len = 16, bays = lod === 0 ? 4 : 1;
    for (let i = 0; i <= bays; i++) {
      const zz = z - len / 2 + (len * i) / bays;
      for (const dx of [-1.6, 1.6]) kit.box(0.45, 3.2 + g - H(x + dx, zz), 0.45, GRANITE, [x + dx, H(x + dx, zz) - 0.3, zz]);
      if (lod === 0) kit.box(4.2, 0.25, 0.3, BEAM, [x, g + 2.9, zz]);
    }
    for (const dx of [-1.6, 1.6]) kit.box(0.3, 0.3, len + 1, BEAM, [x + dx, g + 2.9 + (lod === 0 ? 0.25 : 0), z]);
  }
}

function mirador(lod: Lod, kit: Kit) {
  const M = miradorFrame();
  const P = (lat: number, along: number) => ({ x: M.lip.x + M.r.x * lat + M.f.x * along, z: M.lip.z + M.r.z * lat + M.f.z * along });
  const yaw = Math.atan2(M.f.x, M.f.z);
  const [l0, l1] = M.lat, [a0, a1] = M.along;
  const c = P((l0 + l1) / 2, (a0 + a1) / 2);
  const deckY = M.lip.y + 0.2;
  kit.box(l1 - l0, 0.35, a1 - a0, TIMBER, [c.x, deckY - 0.35, c.z, yaw]);
  if (lod === 2) return;
  // timber posts down to the falling ground
  for (const lat of [l0 + 0.4, (l0 + l1) / 2, l1 - 0.4]) for (const al of [a0 + 0.4, (a0 + a1) / 2, a1 - 0.4]) {
    const q = P(lat, al), g = H(q.x, q.z);
    if (g < deckY - 0.4) kit.box(0.35, deckY - 0.35 - g + 0.3, 0.35, BEAM, [q.x, g - 0.3, q.z, yaw]);
  }
  // railings on the three outer edges (the road side opens to the guardrail)
  const rail = (la: number, aa: number, lb: number, ab: number) => {
    const p = P(la, aa), q = P(lb, ab);
    sheet(kit, [V(p.x, deckY, p.z), V(q.x, deckY, q.z)], [V(p.x, deckY + 1.1, p.z), V(q.x, deckY + 1.1, q.z)], RAILING, 'both');
    beam(kit, V(p.x, deckY + 1.1, p.z), V(q.x, deckY + 1.1, q.z), 0.05, 4, IRON);
  };
  rail(l1, a0, l1, a1);
  rail(l0 + 0.2, a0, l1, a0);
  rail(l0 + 0.2, a1, l1, a1);
  // two lamp posts and the bronze orientation table, on the deck's north side
  for (const al of [a0 + 1, a1 - 1]) {
    const q = P(l1 - 1, al);
    kit.cylinder(0.08, 0.12, 4.2, 6, IRON, [q.x, deckY, q.z]);
    kit.box(0.45, 0.6, 0.45, IRON, [q.x, deckY + 4.2, q.z, yaw]);
    kit.box(0.5, 0.5, 0.5, LANTERN, [q.x, deckY + 4.25, q.z, yaw]);
  }
  const t = P((l0 + l1) / 2 + 2, (a0 + a1) / 2);
  kit.cylinder(0.45, 0.55, 0.9, 10, GRANITE, [t.x, deckY, t.z]);
  kit.cylinder(0.75, 0.75, 0.12, 16, BRONZE, [t.x, deckY + 0.9, t.z]);
}

function ocaso(lod: Lod, kit: Kit) {
  const { x, z, y } = LM.ocaso;
  const lo = lod === 0;
  const base = y - 1.5, half = 70, wing = 30, podium = 8, body = 32;
  // the hollow square: four wings round an 80 m court; rusticated podium, cream giant order, cornice
  const wings: [number, number, number, number][] = [
    [x, z - half + wing / 2, 2 * half, wing], [x, z + half - wing / 2, 2 * half, wing],
    [x - half + wing / 2, z, wing, 2 * half - 2 * wing], [x + half - wing / 2, z, wing, 2 * half - 2 * wing],
  ];
  for (const [cx, cz, w, d] of wings) {
    kit.box(w, y + podium - base, d, GRANITE_RUST, [cx, base, cz]);
    kit.box(w - 0.6, body - podium, d - 0.6, lo ? CREAM : CREAM_PLAIN, [cx, y + podium, cz]);
    if (lo) kit.box(w + 0.6, 1.2, d + 0.6, CORNICE, [cx, y + body - 1.2, cz]);
    kit.box(w - 1, 0.4, d - 1, ZINC, [cx, y + body, cz]);
  }
  if (lo) {
    const b = y + body, o = half - 0.3;
    for (const [ax, az, bx, bz] of [[-o, -o, o, -o], [o, -o, o, o], [o, o, -o, o], [-o, o, -o, -o]]) {
      sheet(kit, [V(x + ax, b, z + az), V(x + bx, b, z + bz)], [V(x + ax, b + 1.1, z + az), V(x + bx, b + 1.1, z + bz)], BALUSTRADE, 'both');
    }
    // sixty figures on the balustrade
    for (let i = 0; i < 60; i++) {
      const side = i % 4, along = -half + 2 + ((Math.floor(i / 4) + 0.5) / 15) * (2 * half - 4);
      const [sx, sz] = side === 0 ? [along, -half + 0.3] : side === 1 ? [half - 0.3, along] : side === 2 ? [-along, half - 0.3] : [-half + 0.3, -along];
      kit.cylinder(0.25, 0.35, 1.7, 5, CREAM_PLAIN, [x + sx, b + 1.1, z + sz]);
    }
  }
  // corner pavilions to 40 m with slate hipped roofs
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const cx = x + sx * (half - 13), cz = z + sz * (half - 13);
    kit.box(26.4, 40 - body + 0.2, 26.4, lo ? CREAM : CREAM_PLAIN, [cx, y + body - 0.2, cz]);
    kit.cylinder(1.5, 18.9, 6, 4, SLATE, mat(cx, y + 40, cz, Math.PI / 4));
  }
  // the west front (over the beach and the sunset): a central pavilion, its pediment, a slate cupola to 48 m
  const wx = x - half;
  kit.box(6, body + 2 - podium, 40, lo ? CREAM : CREAM_PLAIN, [wx - 1, y + podium, z]);
  gable(kit, 40, 6, 5, CREAM_PLAIN, mat(wx - 1, y + body + 2, z, Math.PI / 2));
  const seg = lo ? 16 : 8;
  kit.cylinder(7, 7, 4, seg, CREAM_PLAIN, [wx + 12, y + body, z]);
  kit.lathe([[7.4, 0], [7, 0.6], [6.4, 3], [4.6, 6], [2.2, 7.8], [0.8, 8.6], [0.01, 9]], seg, SLATE_PLAIN, [wx + 12, y + body + 4, z]);
  if (lo) {
    kit.cylinder(0.7, 0.9, 2.4, 8, CREAM_PLAIN, [wx + 12, y + body + 12.6, z]);
    kit.box(4, 0.3, 30, CREAM_PLAIN, [wx - 5, y + 12, z]); // the balcony
  }
}

function basilica(lod: Lod, kit: Kit) {
  const { x, z, y } = LM.basilica;
  const lo = lod === 0;
  const seg = lo ? 24 : 8;
  const front = z - 55; // the front faces north, to the palace
  const y0 = y + 1;
  kit.box(74, y0 - (y - 1.2), 114, GRANITE, [x, y - 1.2, z]);
  // the Latin cross: the nave along z and the transept along x, 26 m to the cornice, tiled roofs
  kit.box(24, 26, 110, lo ? CREAM : CREAM_PLAIN, [x, y0, z]);
  kit.box(70, 26, 24, lo ? CREAM : CREAM_PLAIN, [x, y0, z]);
  if (lo) {
    kit.box(25, 1.2, 111, CORNICE, [x, y0 + 25, z]);
    kit.box(71, 1.2, 25, CORNICE, [x, y0 + 25, z]);
  }
  gable(kit, 24.6, 110.6, 7, TILES, mat(x, y0 + 26, z));
  gable(kit, 24.6, 70.6, 7, TILES, mat(x, y0 + 26, z, Math.PI / 2));
  // the apse at the south end
  kit.cylinder(12, 12, 26, seg / 2, lo ? CREAM : CREAM_PLAIN, [x, y0, z + 55]);
  kit.lathe([[12.3, 0], [10, 3], [6, 5.5], [0.01, 6.5]], seg / 2, TILES, [x, y0 + 26, z + 55]);
  // the front: pediment, portico, portal, the rose window
  gable(kit, 24, 1.5, 7, CREAM_PLAIN, mat(x, y0 + 26, front - 0.2));
  if (lo) {
    kit.box(7, 11, 0.6, DOORS, [x, y0, front - 0.3]);
    kit.box(9, 1, 1.2, CORNICE, [x, y0 + 11, front - 0.5]);
    for (const dx of [-8, -5, 5, 8]) kit.cylinder(0.8, 0.9, 20, 10, CREAM_PLAIN, [x + dx, y0, front - 1.6]);
    kit.box(22, 1.4, 3, CORNICE, [x, y0 + 20, front - 1.6]);
  }
  kit.cylinder(4.2, 4.2, 0.4, lo ? 24 : 8, ROSE, new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(x, y0 + 15, front - 0.1));
  // the crossing: a square base, the drum with windows, the slate ogee dome with gilded ribs,
  // the lantern and the finial cross to 72 m above the ground
  kit.box(26, 4, 26, CREAM_PLAIN, [x, y0 + 26, z]);
  const drum0 = y + 30;
  kit.cylinder(12, 12, 14, seg, lo ? { cls: MAT.STONE, cell: CELL_A.STOREY_CREAM_MIRADOR, tile: [6.3, 14] } : CREAM_PLAIN, [x, drum0, z]);
  if (lo) kit.cylinder(12.8, 12.8, 1, seg, CREAM_PLAIN, [x, drum0 + 13, z]);
  const dome: [number, number][] = [[13, 0], [12.8, 3], [12, 6.5], [10.2, 10], [7.5, 13], [5, 15], [3.4, 16.6], [3.0, 18]];
  kit.lathe(lo ? dome : [dome[0], dome[2], dome[4], dome[6], dome[7]], seg, SLATE_PLAIN, [x, drum0 + 14, z]);
  if (lo) for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    kit.tube(dome.map(([r, yy]) => V(x + Math.cos(a) * (r + 0.12), drum0 + 14 + yy, z + Math.sin(a) * (r + 0.12))), 0.18, 10, 3, GILT);
  }
  kit.cylinder(3, 3, 5, lo ? 12 : 6, CREAM_PLAIN, [x, y + 62, z]);
  kit.lathe([[3.4, 0], [2.6, 1.2], [1.2, 2.4], [0.3, 3]], lo ? 12 : 6, SLATE_PLAIN, [x, y + 67, z]);
  kit.cylinder(0.3, 0.6, 0.6, 6, GILT, [x, y + 69.4, z]);
  kit.box(0.25, 2.2, 0.25, GILT, [x, y + 69.8, z]);
  kit.box(1.2, 0.25, 0.25, GILT, [x, y + 71.2, z]);
  // two front towers, 9 x 9 to 40 m, each ending in a chapitel: slate pyramid, bulb, needle to 55
  for (const sx of [-1, 1]) {
    const tx = x + sx * 16.5, tz = front + 4.5;
    kit.box(9, 40 - (y0 - y), 9, lo ? CREAM : CREAM_PLAIN, [tx, y0, tz]);
    if (lo) kit.box(9.8, 1, 9.8, CORNICE, [tx, y + 39, tz]);
    kit.cylinder(1.3, 6.3, 5, 4, SLATE_PLAIN, mat(tx, y + 40, tz, Math.PI / 4));
    kit.lathe([[1.3, 0], [2.4, 1], [2.2, 2.4], [0.9, 3.6], [0.5, 4]], lo ? 10 : 6, SLATE_PLAIN, [tx, y + 45, tz]);
    kit.cylinder(0.05, 0.45, 6, lo ? 6 : 4, SLATE_PLAIN, [tx, y + 49, tz]);
    if (lo) kit.lathe([[0.35, 0.2], [0.01, 0.6]], 6, GILT, [tx, y + 54.6, tz]);
  }
  // tall windows down the nave, warm at night
  if (lo) for (const sx of [-1, 1]) for (let i = 0; i < 6; i++) {
    const wz = front + 8 + i * 7 + (i >= 3 ? 26 : 0);
    kit.quad(2.2, 6, WARM_WINDOW, [x + sx * 12.06, y0 + 12, wz, (sx * Math.PI) / 2]);
  }
}

// ---------------------------------------------------------------------------------------------
// D7 Río

function canalWalls(lod: Lod, kit: Kit) {
  const segLen = lod === 0 ? 100 : 400;
  const zs: number[] = [];
  for (let z = -PROMENADE.zMax; z <= PROMENADE.zMax; z += segLen) zs.push(z);
  const top = MADRID.parkY + 0.05; // flush with the promenade
  for (const side of [1, -1] as const) {
    const xf = side === 1 ? PROMENADE.wallE : PROMENADE.wallW;
    const into = V(-side, 0, 0); // the face looks into the canal
    const xc = xf - side * 0.25, xb = xf + side * 1.9;
    // the face (from below the bed, so the tile's stain sits at the waterline), the coping's lip and top
    sheet(kit, zs.map((z) => V(xf, -8.2, z)), zs.map((z) => V(xf, top - 0.3, z)), CANAL, into);
    sheet(kit, zs.map((z) => V(xc, top - 0.3, z)), zs.map((z) => V(xc, top, z)), COPING, into);
    sheet(kit, zs.map((z) => V(xc, top, z)), zs.map((z) => V(xb, top, z)), COPING, UP);
    if (lod !== 0) continue;
    // the iron railing on both walls, except the east wall along the promenade's open edge and under the bridges
    const runs: [number, number][] = side === 1
      ? [[-PROMENADE.zMax, RAIL_END_N], [PROMENADE.open[1], PROMENADE.zMax]]
      : [[-PROMENADE.zMax, PROMENADE.zMax]];
    const xr = xf + side * 0.35;
    // cut the runs where the two bridges pass over the wall
    const gaps: [number, number][] = [[PUENTE.z - 8, PUENTE.z + 8], [LM.pasarela.z - 4, LM.pasarela.z + 4]];
    let pieces = runs;
    for (const [g0, g1] of gaps) {
      pieces = pieces.flatMap(([a, b]): [number, number][] => (g1 <= a || g0 >= b ? [[a, b]] : [[a, g0], [g1, b]].filter(([p, q]) => q - p > 1) as [number, number][]));
    }
    for (const [a, b] of pieces) {
      const rz: number[] = [];
      for (let z = a; z < b - 1; z += 100) rz.push(z);
      rz.push(b);
      sheet(kit, rz.map((z) => V(xr, top, z)), rz.map((z) => V(xr, top + 1.1, z)), RAILING, 'both');
      beam(kit, V(xr, top + 1.1, a), V(xr, top + 1.1, b), 0.04, 3, IRON);
    }
    // steps down to the water every 400 m, and drain outfalls between them
    for (let z = -4000; z <= 4000; z += 400) {
      const zz = z + side * 20;
      if (Math.abs(zz - PUENTE.z) < 30 || Math.abs(zz - LM.pasarela.z) < 20) continue;
      const xi = xf - side * 1.6;
      sheet(kit, [V(xf, top, zz), V(xf, 0.3, zz + 12)], [V(xi, top, zz), V(xi, 0.3, zz + 12)], STAIRS, UP);
      kit.fan([V(xi, top, zz), V(xi, 0.3, zz + 12), V(xi, -3.5, zz + 12), V(xi, -3.5, zz)], GRANITE);
      kit.box(1.6, 3.8, 2, GRANITE, [(xf + xi) / 2, -3.5, zz + 13]);
    }
    for (let z = -4100; z <= 4100; z += 200) kit.quad(1.1, 0.9, DARK, [xf - side * 0.02, 1.2, z, (-side * Math.PI) / 2]);
  }
  // the LED rail flush in the east coping along the promenade's open edge
  if (lod === 0) {
    const xs = PROMENADE.wallE + 0.12;
    for (let z = PROMENADE.open[0]; z < PROMENADE.open[1]; z += 50) {
      const z1 = Math.min(PROMENADE.open[1], z + 50);
      sheet(kit, [V(xs, top + 0.012, z), V(xs, top + 0.012, z1)], [V(xs + 0.08, top + 0.012, z), V(xs + 0.08, top + 0.012, z1)], LED_WHITE, UP);
    }
  }
}

function puente(lod: Lod, kit: Kit) {
  const arches = puenteArches();
  const segs = lod === 0 ? 16 : 6;
  const rise = PROMENADE.landArch.rise, spring = PUENTE_SPRING, deck = PUENTE.deckY;
  const z0 = PUENTE.z - PUENTE.deckW / 2;
  /** a pier's foot: the canal's bed, or 1.5 m into the bank */
  const foot = (x: number) => { const g = H(x, PUENTE.z); return g < 0 ? MADRID.riverBed - 0.1 : Math.min(spring - 2, g - 1.5); };
  const archPts = (xa: number, xb: number, n: number) => {
    const xs: number[] = [];
    for (let i = 0; i <= n; i++) xs.push(xa + ((xb - xa) * i) / n);
    // over the run-off, vertices exactly at the road's and the corridor's edges (the arch's chords stay above them)
    const c = PROMENADE.landArch.x;
    for (const e of [-9.6, -7, 7, 9.6]) if (c + e < xa - 0.01 && c + e > xb + 0.01) xs.push(c + e);
    xs.sort((p, q) => q - p);
    return xs.map((x): [number, number] => [x, archUnderside(xa, xb, x, rise) ?? spring]);
  };
  // one elevation, extruded the deck's 12 m: the deck line west to east, then arches and piers back west
  const pts: THREE.Vector2[] = [new THREE.Vector2(PUENTE.x1, deck), new THREE.Vector2(PUENTE.x0, deck)];
  const push = (x: number, y: number) => {
    const l = pts[pts.length - 1];
    if (Math.abs(l.x - x) > 1e-6 || Math.abs(l.y - y) > 1e-6) pts.push(new THREE.Vector2(x, y));
  };
  arches.forEach(([xa, xb], i) => {
    for (const [x, yy] of archPts(xa, xb, segs)) push(x, yy);
    if (i + 1 < arches.length) {
      const f = foot((xb + arches[i + 1][0]) / 2);
      push(xb, f); push(arches[i + 1][0], f);
    }
  });
  if (pts[pts.length - 1].distanceTo(pts[0]) < 1e-6) pts.pop();
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: PUENTE.deckW, bevelEnabled: false, curveSegments: 1 }).translate(0, 0, z0);
  kit.add('city', g, GRANITE.cls, GRANITE.cell, undefined, GRANITE);
  g.dispose();
  // the deck's setts and both parapets with their coping
  const cx = (PUENTE.x0 + PUENTE.x1) / 2, len = PUENTE.x0 - PUENTE.x1;
  kit.box(len, 0.06, PUENTE.deckW - 1, PAVING, [cx, deck, PUENTE.z]);
  for (const sz of [-1, 1]) {
    const pz = PUENTE.z + sz * (PUENTE.deckW / 2 - 0.25);
    kit.box(len, 1.0, 0.5, GRANITE, [cx, deck, pz]);
    kit.box(len + 0.4, 0.14, 0.7, COPING, [cx, deck + 1.0, pz]);
  }
  if (lod === 2) return;
  // voussoir rings on both faces
  for (const [xa, xb] of arches) {
    const c = (xa + xb) / 2, half = (xa - xb) / 2, R = (half * half + rise * rise) / (2 * rise), cy = spring + rise - R;
    const inner = archPts(xa, xb, 10);
    for (const sz of [-1, 1]) {
      const zf = sz < 0 ? z0 - 0.06 : z0 + PUENTE.deckW + 0.06;
      const a = inner.map(([x, yy]) => V(x, yy, zf));
      const b = inner.map(([x, yy]) => { const dx = x - c, dy = yy - cy, l = Math.hypot(dx, dy); return V(x + (dx / l) * 0.9, yy + (dy / l) * 0.9, zf); });
      sheet(kit, a, b, GRANITE_RUST, V(0, 0, sz));
    }
  }
  // cutwaters on every pier's north and south faces
  for (const p of puentePiers()) {
    const f = foot(p.x), top = spring + 2;
    for (const sz of [-1, 1]) {
      const zf = sz < 0 ? z0 : z0 + PUENTE.deckW;
      kit.prism([[p.x - p.w / 2, zf], [p.x + p.w / 2, zf], [p.x, zf + sz * 2.4]], f, top - f, GRANITE);
    }
  }
  // the nine moons: a white globe lamp on an iron post over each arch's crown, on both parapets
  for (const [xa, xb] of arches) {
    const x = (xa + xb) / 2;
    for (const sz of [-1, 1]) {
      const pz = PUENTE.z + sz * (PUENTE.deckW / 2 - 0.25);
      kit.cylinder(0.07, 0.12, 2.4, 6, IRON, [x, deck + 1.14, pz]);
      const s = new THREE.SphereGeometry(0.6, 8, 5);
      kit.add('glow', s, GLOBE_LAMP.cls, GLOBE_LAMP.cell, mat(x, deck + 1.14 + 2.9, pz), GLOBE_LAMP);
      s.dispose();
    }
  }
}

function pasarela(lod: Lod, kit: Kit) {
  const [E, W] = PASARELA_ENDS;
  const { z, y } = LM.pasarela;
  const xa = E.x - E.hx, xb = W.x + W.hx;
  const n = lod === 0 ? 16 : 6, hw = 2;
  /** the deck at step i: x, y (rising 1.5 m at mid-span) and t */
  const at = (i: number) => { const t = i / n; return { x: xa + (xb - xa) * t, y: y + 1.5 * (1 - (2 * t - 1) ** 2), t }; };
  const tl: THREE.Vector3[] = [], tr: THREE.Vector3[] = [], bl: THREE.Vector3[] = [], br: THREE.Vector3[] = [];
  for (let i = 0; i <= n; i++) {
    const p = at(i);
    tl.push(V(p.x, p.y, z - hw)); tr.push(V(p.x, p.y, z + hw));
    bl.push(V(p.x, p.y - 0.7, z - hw * 0.8)); br.push(V(p.x, p.y - 0.7, z + hw * 0.8));
  }
  sheet(kit, tl, tr, TIMBER, UP);
  sheet(kit, bl, br, WHITE_STEEL, V(0, -1, 0));
  sheet(kit, tl, bl, WHITE_STEEL, V(0, 0, -1));
  sheet(kit, tr, br, WHITE_STEEL, V(0, 0, 1));
  // the abutments on the banks, each with a short flight down to the bank
  for (const e of PASARELA_ENDS) {
    const g = H(e.x, e.z);
    kit.box(2 * e.hx, y - g + 0.6, 2 * e.hz, GRANITE, [e.x, g - 0.6, e.z]);
    const s0 = e.z + e.hz, s1 = s0 + 6;
    sheet(kit, [V(e.x - 1.2, y, s0), V(e.x - 1.2, g + 0.05, s1)], [V(e.x + 1.2, y, s0), V(e.x + 1.2, g + 0.05, s1)], STAIRS, UP);
    if (lod === 0) {
      kit.fan([V(e.x - 1.2, y, s0), V(e.x - 1.2, g - 0.3, s0), V(e.x - 1.2, g + 0.05, s1)], GRANITE);
      kit.fan([V(e.x + 1.2, y, s0), V(e.x + 1.2, g + 0.05, s1), V(e.x + 1.2, g - 0.3, s0)], GRANITE);
    }
  }
  if (lod === 2) return;
  // the white ribbon: each side's handrail band twists half a turn along the span, a light along its edge
  for (const sz of [-1, 1]) {
    const a: THREE.Vector3[] = [], b: THREE.Vector3[] = [], l0: THREE.Vector3[] = [], l1: THREE.Vector3[] = [];
    for (let i = 0; i <= n; i++) {
      const p = at(i), th = Math.PI * p.t;
      const cy = p.y + 0.75, cz = z + sz * (hw - 0.1);
      const dy = Math.cos(th) * 0.55, dz = Math.sin(th) * 0.55 * sz;
      a.push(V(p.x, cy - dy, cz - dz)); b.push(V(p.x, cy + dy, cz + dz));
      l0.push(V(p.x, cy + dy * 1.04, cz + dz * 1.04)); l1.push(V(p.x, cy + dy * 1.04 + 0.08, cz + dz * 1.04));
    }
    sheet(kit, a, b, WHITE_STEEL, 'both');
    sheet(kit, l0, l1, RIBBON_LINE, 'both');
  }
}

function playa(lod: Lod, kit: Kit) {
  const L = beachLayout();
  const C = PROMENADE.curtain;
  // the jet pads: granite flush in the sand, a wet film round each, bronze nozzle rings
  for (const p of L.pads) {
    const g = Math.max(H(p.x - p.w / 2, p.z - p.d / 2), H(p.x + p.w / 2, p.z + p.d / 2), H(p.x, p.z));
    kit.box(p.w + 6, 0.35, p.d + 6, WET, [p.x, g - 0.3, p.z]);
    kit.box(p.w, 0.42, p.d, PAD, [p.x, g - 0.3, p.z]);
    if (lod === 0) for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) {
      kit.cylinder(0.2, 0.2, 0.05, 8, BRONZE, [p.x - 6 + i * 2, g + 0.12, p.z - 3 + j * 2], true);
    }
  }
  // the curtain's 40 nozzles on a granite strip beside the promenade
  const cg = Math.max(H(C.x, C.z0), H(C.x, (C.z0 + C.z1) / 2), H(C.x, C.z1));
  const step = (C.z1 - C.z0) / C.n;
  kit.box(1.2, 0.4, C.z1 - C.z0 + 2, PAD, [C.x, cg - 0.3, (C.z0 + C.z1) / 2 - step / 2]);
  if (lod === 0) for (let i = 0; i < C.n; i++) kit.cylinder(0.2, 0.2, 0.05, 8, BRONZE, [C.x, cg + 0.1, C.z0 + i * step], true);
  // the kiosk: timber, a zinc roof, a neon sun (no words)
  const K = L.kiosk, kg = H(K.x, K.z);
  kit.box(K.w, 3, K.d, TIMBER, [K.x, kg - 0.2, K.z]);
  kit.box(K.w + 2.4, 0.25, K.d + 1.2, ZINC, [K.x - 0.6, kg + 2.9, K.z]);
  if (lod === 2) return;
  kit.box(0.6, 1.1, K.d - 1, BEAM, [K.x - K.w / 2 - 0.3, kg, K.z]);
  kit.quad(1.8, 1.8, KIOSK_SIGN, [K.x - K.w / 2 - 0.02, kg + 3.2, K.z, -Math.PI / 2]);
  // parasols in three plain colourways (no brands), and the loungers
  for (const p of L.parasols) {
    const g = H(p.x, p.z);
    kit.cylinder(0.035, 0.035, 2.4, 3, { ...BEAM, tint: '#d8d2c4' }, [p.x, g, p.z], true);
    const [c0, c1] = PARASOL_COLOURS[p.k];
    for (let s = 0; s < 6; s++) {
      kit.lathe([[PARASOL_R, 0], [0.01, 0.45]], 1, { cls: MAT.STUCCO, cell: CELL_A.FLAT_SPECKLE, tint: s % 2 ? c1 : c0, ao: 0 },
        mat(p.x, g + 2.0, p.z, (s * Math.PI) / 3), Math.PI / 3);
    }
  }
  for (const l of L.loungers) {
    const g = H(l.x, l.z);
    // a folded sheet: foot, seat, raised back (cream frame, teal cushion)
    const m = mat(l.x, g, l.z, l.yaw);
    const row = (x: number) => [V(x, 0.3, 0.95), V(x, 0.35, -0.35), V(x, 0.8, -0.95)].map((q) => q.applyMatrix4(m));
    sheet(kit, row(-0.35), row(0.35), { cls: MAT.TIMBER, cell: CELL_A.FLAT_SPECKLE, tint: (Math.round(l.x * 7 + l.z) & 1) ? '#22c3b4' : '#f4f1ea' }, 'both');
  }
  for (const s of L.showers) {
    const g = H(s.x, s.z);
    kit.box(1.4, 0.15, 1.4, PAD, [s.x, g - 0.05, s.z]);
    kit.cylinder(0.06, 0.06, 2.6, 6, WHITE_STEEL, [s.x, g, s.z], true);
    kit.cylinder(0.22, 0.05, 0.1, 8, WHITE_STEEL, [s.x, g + 2.5, s.z]);
  }
}

function teleferico(lod: Lod, kit: Kit) {
  const S = telefericoSupports();
  const [fx, fz] = TELEFERICO.from, [tx, tz] = TELEFERICO.to;
  const L = Math.hypot(tx - fx, tz - fz);
  const d = { x: (tx - fx) / L, z: (tz - fz) / L };
  const r = { x: -d.z, z: d.x };
  const yaw = Math.atan2(d.x, d.z); // local +z along the line, east to west
  const off = 2.2; // the two lines either side of the axis
  for (const s of S) {
    if (s.kind === 'station') {
      // a modernist box with a glazed front; an open canopy over the bull-wheel
      const face = s === S[0] ? 1 : -1; // the front looks along the line
      const at = (along: number, yy: number) => mat(s.x + d.x * along * face, yy, s.z + d.z * along * face, yaw);
      kit.box(12, 9, 10, CONCRETE, at(-3, s.ground - 1.5));
      kit.box(12, 0.6, 15.6, { cls: MAT.STONE, cell: CELL_A.FLAT_SPECKLE, tint: '#e7e4dc' }, at(0, s.ground + 8.4));
      if (lod === 0) {
        kit.quad(10, 6, GLASS, mat(s.x + d.x * 2.02 * face, s.ground + 1, s.z + d.z * 2.02 * face, yaw + (face < 0 ? Math.PI : 0)));
        for (const sx of [-5.6, 5.6]) kit.box(0.5, 8.6, 0.5, CONCRETE, mat(s.x + d.x * 7.3 * face + r.x * sx, s.ground - 0.2, s.z + d.z * 7.3 * face + r.z * sx, yaw));
        const wx = s.x + d.x * 5 * face, wz = s.z + d.z * 5 * face;
        kit.torus(off, 0.18, 4, 20, STEEL_GREY, mat(wx, s.top, wz, yaw).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)));
        kit.cylinder(0.4, 0.4, s.top - s.ground + 1.4, 6, STEEL_GREY, [wx, s.ground, wz]);
      }
    } else {
      // a tapered square lattice tower: four legs and cross-bars, a cross-arm carrying the sheaves
      const h = s.h, b = 3.0, t = 1.0;
      const corner = (sx: number, sz: number, f: number) => {
        const w = b + (t - b) * f;
        return V(s.x + ((r.x * sx + d.x * sz) * w) / 2, s.ground + h * f, s.z + ((r.z * sx + d.z * sz) * w) / 2);
      };
      const cs: [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      if (lod === 0) {
        for (const [sx, sz] of cs) beam(kit, corner(sx, sz, 0).add(V(0, -1, 0)), corner(sx, sz, 1), 0.16, 4, STEEL_GREY);
        const levels = Math.round(h / 7);
        for (let k = 1; k <= levels; k++) {
          const f0 = (k - 1) / levels, f1 = k / levels;
          for (let e = 0; e < 4; e++) {
            const [ax, az] = cs[e], [bx, bz] = cs[(e + 1) % 4];
            beam(kit, corner(ax, az, f1), corner(bx, bz, f1), 0.08, 3, STEEL_GREY);
            if (e % 2 === k % 2) beam(kit, corner(ax, az, f0), corner(bx, bz, f1), 0.06, 3, STEEL_GREY);
          }
        }
        for (const sx of [-off, off]) kit.box(0.3, 0.5, 2.4, STEEL_GREY, mat(s.x + r.x * sx, s.top - 0.4, s.z + r.z * sx, yaw));
      } else {
        kit.cylinder(t * 0.7, b * 0.7, h + 1, 4, STEEL_GREY, mat(s.x, s.ground - 1, s.z, yaw + Math.PI / 4));
      }
      kit.box(2 * off + 1.6, 0.6, 0.6, STEEL_GREY, mat(s.x, s.top - 0.9, s.z, yaw + Math.PI / 2));
    }
  }
  if (lod === 2) return;
  // the cables: two lines, each a vertical and a flat strip, sagging between the supports
  for (const sx of [-off, off]) {
    const pts: THREE.Vector3[] = [];
    for (let k = 0; k + 1 < S.length; k++) {
      const a = S[k], b = S[k + 1];
      const sag = 0.015 * Math.hypot(b.x - a.x, b.z - a.z), n = 10;
      for (let i = k === 0 ? 0 : 1; i <= n; i++) {
        const f = i / n;
        pts.push(V(a.x + (b.x - a.x) * f + r.x * sx, a.top + (b.top - a.top) * f - 4 * sag * f * (1 - f), a.z + (b.z - a.z) * f + r.z * sx));
      }
    }
    const w = 0.05;
    sheet(kit, pts.map((p) => p.clone().add(V(0, -w, 0))), pts.map((p) => p.clone().add(V(0, w, 0))), STEEL_GREY, 'both');
    sheet(kit, pts.map((p) => p.clone().add(V(-r.x * w, 0, -r.z * w))), pts.map((p) => p.clone().add(V(r.x * w, 0, r.z * w))), STEEL_GREY, 'both');
  }
}

// ---------------------------------------------------------------------------------------------

/** D6 Cuesta and D7 Río. */
export function rio(): DistrictDef[] {
  return [
    {
      id: 'D6',
      build(lod, kit) {
        jardines(lod, kit);
        mirador(lod, kit);
        ocaso(lod, kit);
        basilica(lod, kit);
      },
      bands: [
        { x: LM.basilica.x, z: LM.basilica.z, r: 30, y0: LM.basilica.y, y1: LM.basilica.y + 72 },
        { x: LM.ocaso.x, z: LM.ocaso.z, r: 70, y0: LM.ocaso.y, y1: LM.ocaso.y + 40 },
      ],
    },
    {
      id: 'D7',
      build(lod, kit) {
        canalWalls(lod, kit);
        puente(lod, kit);
        pasarela(lod, kit);
        playa(lod, kit);
        teleferico(lod, kit);
      },
      // the Puente blocks the TV cameras: each arch, the land arch only above its crown
      bands: puenteArches().map(([xa, xb], i) => ({
        x: (xa + xb) / 2, z: PUENTE.z, r: (xa - xb) / 2,
        y0: i === 5 ? PUENTE_SPRING + PROMENADE.landArch.rise : PUENTE_SPRING, y1: PUENTE.deckY + 1.1,
      })),
    },
  ];
}
