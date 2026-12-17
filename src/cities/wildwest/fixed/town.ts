// Goldspur's fixed props, lights and zone lamps (CITY.md §8.1-8.5, LANDMARKS 3). Package P3.
// Pure TS (no three.js): art/town.ts reads the same layout (STREET, BEHIND, BUNTING, mainLamps,
// CHURCH_LAMPS ...) so the zones and the footprints never drift apart.
//
// - Every structure the town zones draw is declared as footprint-only FixedProps ('ww-<piece>')
//   wherever it stands >= 4.5 m off this route's corridor; footprints that would crowd this route's
//   road (placeProps would drop them silently) are left out here, so every declared one survives.
// - The bunting spans Main Street, which has no barrier: only its poles are declared, and
//   buntingSpans() gives each string's underside for spanCheck() (selftest/town.ts).
// - lamps(): Main Street (s 0-205, 22 m, both sides, on the porch-post line) and Church Corner
//   (loop s 1,300-1,450, 30 m, left), the same on both routes, since both build every town zone.

import type { Track } from '../../../world/track';
import type { FixedProp } from '../../types';
import type { Light } from '../lights';
import { PLACE, type Spot } from '../places';
import { corridorGap, DECLARE_GAP, footprintCircle, footprintRect } from './util';

// ---------------------------------------------------------------- the street (LANDMARKS 3.2)

export type FrontShape = 'flat' | 'step' | 'shoulder' | 'parapet' | 'gable';
export type Porch = 'awning' | 'balcony' | 'gallery' | 'none';
export type Door = 'double' | 'batwing' | 'single' | 'barn' | 'open';

/** One false-front building. Cells are atlas cell ids (art/atlas.ts). */
export interface StreetBuilding {
  id: string;
  /** -1 west row (front faces +x), +1 east row (front faces -x) */
  side: -1 | 1;
  /** frontage centre along Main Street */
  z: number;
  /** frontage (along z) and depth (along x) */
  w: number; d: number;
  floors: number[];
  /** false front's top (m above the floor) */
  front: number;
  shape: FrontShape;
  porch: Porch;
  bays: number;
  wall: string; trim: string; roof: string;
  door: Door;
  /** the sign's pictogram cell (F23*), 'bands' for a plain board with two bands, 'pole' for the
   *  barber's striped pole, 'none' */
  sign: string;
  /** share of windows lit at night (CITY.md §8.5) */
  lit: number;
}

/** Front walls stand on x = +-FRONT_X, just behind the boardwalks (LANDMARKS 3.2). */
export const FRONT_X = 17.2;
/** The boardwalks' street edge and their height. */
export const WALK_X = 14.1;
export const WALK_H = 0.6;
/** Porch posts, 0.3 m inside the boardwalk's edge (LANDMARKS 3.3). */
export const POST_X = 14.4;

export const STREET: StreetBuilding[] = [
  { id: 'saloon', side: -1, z: 42, w: 28, d: 21, floors: [4.6, 3.8], front: 11, shape: 'shoulder', porch: 'balcony', bays: 7, wall: 'F3', trim: 'F13a', roof: 'F18', door: 'batwing', sign: 'F23d', lit: 0.7 },
  { id: 'assay', side: -1, z: 8, w: 16, d: 15, floors: [4.4], front: 7.5, shape: 'flat', porch: 'awning', bays: 3, wall: 'F11', trim: 'R1', roof: 'F21', door: 'single', sign: 'F23c', lit: 0.4 },
  { id: 'mercantile', side: -1, z: -28, w: 24, d: 22, floors: [4.6, 3.4], front: 10, shape: 'flat', porch: 'awning', bays: 6, wall: 'F5', trim: 'F13a', roof: 'F19', door: 'double', sign: 'F23g', lit: 0.4 },
  { id: 'livery', side: -1, z: -66, w: 22, d: 24, floors: [5.6], front: 0, shape: 'gable', porch: 'none', bays: 3, wall: 'F4', trim: 'F13a', roof: 'F19', door: 'barn', sign: 'F23a', lit: 0.4 },
  { id: 'blacksmith', side: -1, z: -96, w: 14, d: 15, floors: [4.6], front: 7.5, shape: 'flat', porch: 'awning', bays: 3, wall: 'F12', trim: 'F13d', roof: 'F20', door: 'open', sign: 'F23b', lit: 0.4 },
  { id: 'hotel', side: 1, z: 42, w: 30, d: 23, floors: [4.4, 3.6, 3.6], front: 14, shape: 'step', porch: 'gallery', bays: 9, wall: 'F1', trim: 'F13b', roof: 'F18', door: 'double', sign: 'F23e', lit: 0.7 },
  { id: 'bank', side: 1, z: 8, w: 18, d: 18, floors: [4.4, 3.6], front: 9, shape: 'parapet', porch: 'none', bays: 4, wall: 'F9', trim: 'F10', roof: 'F21', door: 'double', sign: 'F23f', lit: 0.4 },
  { id: 'sheriff', side: 1, z: -22, w: 16, d: 15, floors: [4.4], front: 7.5, shape: 'step', porch: 'awning', bays: 3, wall: 'F10', trim: 'F13d', roof: 'F21', door: 'single', sign: 'bands', lit: 0.4 },
  { id: 'barber', side: 1, z: -52, w: 16, d: 15, floors: [4.4], front: 7.5, shape: 'shoulder', porch: 'awning', bays: 3, wall: 'F7', trim: 'F13c', roof: 'F19', door: 'single', sign: 'pole', lit: 0.4 },
  { id: 'telegraph', side: 1, z: -86, w: 14, d: 15, floors: [4.4], front: 7.5, shape: 'flat', porch: 'awning', bays: 3, wall: 'F6', trim: 'F13d', roof: 'F19', door: 'single', sign: 'bands', lit: 0.4 },
];

/** The street behind the grid (LANDMARKS P11): a gable-front feed barn on the west, a flat
 *  false-front stage office on the east (the house is HOUSE). */
export const BEHIND: StreetBuilding[] = [
  { id: 'feedBarn', side: -1, z: 67, w: 14, d: 12, floors: [4.8], front: 0, shape: 'gable', porch: 'none', bays: 1, wall: 'F4', trim: 'F13a', roof: 'F19', door: 'barn', sign: 'none', lit: 0.4 },
  { id: 'stageOffice', side: 1, z: 66, w: 12, d: 10, floors: [4.2], front: 7, shape: 'flat', porch: 'awning', bays: 3, wall: 'F12', trim: 'F13c', roof: 'F21', door: 'single', sign: 'bands', lit: 0.4 },
];
/** The house behind the grid: walls x -26.5..-16.5, z 82..98, a porch out to its posts at x -14.8. */
export const HOUSE = { x0: -26.5, x1: -16.5, z0: 82, z1: 98, wall: 4.2, porchX: -14.8 };

/** Boardwalk rectangles [x0, x1, z0, z1] (LANDMARKS 3.3 and P11), 0.6 m high. */
export const BOARDWALKS: [number, number, number, number][] = [
  [-17.1, -14.1, -104, 56], [14.1, 17.1, -104, 56],
  [-17.1, -14.7, 56, 80], [-17.1, -14.1, 80, 110], // west, behind the grid: narrow, then full width
  [14.1, 17.1, 56, 72], // east, behind the grid: stops at z 72
];

// ---------------------------------------------------------------- bunting (LANDMARKS 3.3, §8.4)

/** Bunting: poles at x +-17 (r 0.15, 9 m), strings tied at 8.4 m sagging to 7.2 m, pennant tips
 *  at 6.75 m or more. Main Street runs along x = 0, so the road metre is s = 76 - z. */
export const BUNTING = { poleX: 17, poleR: 0.15, poleH: 9, tie: 8.4, sagTo: 7.2, tip: 0.45, pennants: 30, z: [16, -9, -34, -59, -84] };
/** Low draws the strings at s 60, 110 and 160 only (every second). */
export const BUNTING_LOW = [16, -34, -84];

/** Each string as a span for spanCheck(): centred on the street, turned across it (rot 0: its
 *  local +x runs along world +x), `under` the pennants' lowest tips above the poles' base. */
export function buntingSpans(): { x: number; z: number; rot: number; half: number; under: number }[] {
  return BUNTING.z.map((z) => ({ x: 0, z, rot: 0, half: BUNTING.poleX, under: BUNTING.sagTo - BUNTING.tip }));
}

// ---------------------------------------------------------------- lamps (§8.1)

/** Main Street's lamps: s 0-198 every 22 m, both sides, on the porch-post line at |x| 14.3; the
 *  two ends stand a little further out where the loop and Depot Corner widen the corridor.
 *  `rot` turns the lamp's arm toward the street (armDir). */
export function mainLamps(): Spot[] {
  const out: Spot[] = [];
  for (let s = 0; s <= 198; s += 22) {
    const x = s === 0 ? 15.3 : s === 22 ? 14.5 : s === 198 ? 14.8 : 14.3;
    for (const side of [-1, 1]) out.push({ x: side * x, z: 76 - s, rot: Math.atan2(-side, 0), h: 4.2 });
  }
  return out;
}

/** Church Corner's six lamps, 5.2 m off the loop's corridor on its left (loop s 1,300-1,450),
 *  measured from the loop's own track (checked in selftest/town.ts). */
export const CHURCH_LAMPS: [number, number][] = [[-51.4, 219.7], [-24.7, 231.6], [-0.8, 236.9], [25.2, 235.5], [39.6, 225.7], [45.0, 205.4]];
/** The road's direction from each Church Corner lamp (its arm reaches toward it). */
const CHURCH_ROAD: [number, number][] = [[-57.7, 232.7], [-30.6, 245.7], [-1.5, 252.0], [28.4, 251.2], [52.8, 234.9], [60.4, 206.4]];
export function churchLamps(): Spot[] {
  return CHURCH_LAMPS.map(([x, z], k) => ({ x, z, rot: Math.atan2(CHURCH_ROAD[k][0] - x, CHURCH_ROAD[k][1] - z), h: 4.2 }));
}
/** The direction (unit x, z) a lamp's arm reaches: toward the road. */
export const armDir = (l: Spot): [number, number] => [Math.sin(l.rot ?? 0), Math.cos(l.rot ?? 0)];

/** Hitch rails (posts at |x| 14.25, 3 m along z) and the horses tied to them: side-on, centres at
 *  |x| 13.6, never in front of a door, clear of the loop's bend behind the grid. 14 horses. */
export const HITCHES: { side: -1 | 1; z: number; horses: number[] }[] = [
  { side: -1, z: 31, horses: [29.5, 32.5] }, { side: 1, z: 34, horses: [32.5, 35.5] }, { side: 1, z: 50, horses: [48.5, 51.5] },
  { side: -1, z: -36, horses: [-37.5, -34.5] }, { side: -1, z: 38, horses: [38] }, { side: -1, z: -73, horses: [-73] },
  { side: -1, z: -92, horses: [-92] }, { side: 1, z: 2, horses: [2] }, { side: 1, z: -26, horses: [-26] }, { side: 1, z: -56, horses: [-56] },
];
export const HORSE_X = 13.6;

// ---------------------------------------------------------------- Town-North, West, Church

/** The depot (LANDMARKS P2): body 30 x 8 at (92, -222.5), its track side facing north (-z). */
export const DEPOT = { x: 92, z: -222.5, L: 30, D: 8, H: 4.4 };
/** The siding north of the main line, x 110-190 at z -241, with a buffer stop at x 190. */
export const SIDING = { x0: 110, x1: 190, z: -241 };
/** The stockyards' pens: x -314..-226, z -106..10, in three columns and three rows with alleys. */
export const PENS = { x0: -314, x1: -226, z0: -106, z1: 10 };
/** The pens' columns (x) and rows (z): 4-5 m alleys between them; each pen's gate gap is on its z0 side. */
export const PEN_COLS: [number, number][] = [[PENS.x0, -286], [-282, -256], [-252, PENS.x1]];
export const PEN_ROWS: [number, number][] = [[PENS.z0, -70], [-65, -28], [-23, PENS.z1]];
/** The pens' water troughs (2.2 x 0.7 m, turned 0.2) and the hay rack (4 x 1.2 m at (-269, -90)). */
export const PEN_TROUGHS: [number, number][] = [[-299, -88], [-269, -50], [-239, -5], [-299, -10]];
export const HAY_RACK: [number, number] = [-269, -90];

// ---------------------------------------------------------------- the cattle (Tier 1b; LANDMARKS 3.9)

/** Cattle by preset (Low, Medium, High, Ultra): §9.7. */
export const CATTLE_COUNT = [20, 40, 40, 60] as const;
/** A steer's centre keeps this far inside its pen's fence (the body with horns reaches about 1.4 m
 *  from its centre), this far from a trough's or the hay rack's centre, and this far from the next steer. */
export const CATTLE_MARGIN = 2.0;
export const CATTLE_CLEAR = 3.0;
export const CATTLE_SPACING = 2.8;
/** The hides (LANDMARKS 3.9): red-brown, white with patches, dun. */
export const HIDES = ['#7b4a2e', '#d9cbb2', '#a8854f'] as const;

export interface Steer { x: number; z: number; yaw: number; scale: number; hide: number; phase: number }

let herd: Steer[] | null = null;
/** Every steer for Ultra (60), in a fixed order: a preset takes the first CATTLE_COUNT of them, so
 *  Low's 20 are Medium's first 20. Each stands inside a pen, clear of the fences, troughs and rack. */
export function cattle(): Steer[] {
  if (herd) return herd;
  const out: Steer[] = [];
  // pens filled unevenly (a herd, not a grid): weights by pen, row-major from the north-west
  const pens: [[number, number], [number, number]][] = [];
  for (const r of PEN_ROWS) for (const c of PEN_COLS) pens.push([c, r]);
  const weight = [3, 1, 2, 2, 3, 0, 1, 2, 3];
  const total = weight.reduce((a, b) => a + b, 0);
  const blocked: [number, number][] = [...PEN_TROUGHS, HAY_RACK];
  for (let k = 0; out.length < CATTLE_COUNT[3] && k < 5000; k++) {
    let w = hash(k * 1.7 + 0.3, 5.1) * total, p = 0;
    while (w >= weight[p]) w -= weight[p++];
    const [[x0, x1], [z0, z1]] = pens[p];
    const x = x0 + CATTLE_MARGIN + hash(k, 13.3) * (x1 - x0 - 2 * CATTLE_MARGIN);
    const z = z0 + CATTLE_MARGIN + hash(17.9, k) * (z1 - z0 - 2 * CATTLE_MARGIN);
    if (blocked.some(([bx, bz]) => Math.hypot(bx - x, bz - z) < CATTLE_CLEAR)) continue;
    if (out.some((s) => Math.hypot(s.x - x, s.z - z) < CATTLE_SPACING)) continue;
    const h = hash(x, z);
    out.push({ x, z, yaw: hash(z, x) * Math.PI * 2, scale: 0.9 + hash(k, 2.2) * 0.18, hide: h < 0.45 ? 0 : h < 0.75 ? 1 : 2, phase: hash(k + 0.5, 7.7) });
  }
  return (herd = out);
}

// ---------------------------------------------------------------- production extras (High, Ultra; §9.7)

/** The rear stairs: outside the back wall of every two-storey street building, climbing along the
 *  frontage to a landing and a door at the first floor. In the building's frame (front at x 0, back
 *  at x -d, frontage along z), the stairs stand at x -d-out..-d, z foot..top. */
export const STAIR = { out: 1.3, landing: 1.8, step: 0.27, riser: 0.24, edge: 0.6 };
export const STAIR_BUILDINGS = STREET.filter((b) => b.floors.length >= 2);
export function stairLayout(b: StreetBuilding) {
  const rise = b.floors[0] + WALK_H, n = Math.round(rise / STAIR.riser);
  const top = b.w / 2 - STAIR.edge, land = top - STAIR.landing, foot = land - n * STAIR.step;
  return { rise, n, top, land, foot };
}
/** The stairs' world rectangle [cx, cz, hx, hz] (the building's frame is turned by pi on the east row). */
export function stairRect(b: StreetBuilding): [number, number, number, number] {
  const { top, foot } = stairLayout(b);
  const cx = b.side * (FRONT_X + b.d + STAIR.out / 2), lz = (top + foot) / 2;
  return [cx, b.z + (b.side < 0 ? lz : -lz), STAIR.out / 2, (top - foot) / 2];
}
/** Wash lines in the back yards [x0, z0, x1, z1]: T-posts 2.4 m, the line at 2.2 m, laundry under it. */
export const LAUNDRY: [number, number, number, number][] = [[-31, 84.5, -31, 95.5], [-43, 34, -43, 48], [46, 32, 46, 46], [-44, -36, -44, -24]];
/** Extra boardwalk props (High, Ultra): [kind, x, z, turn]. On the decks, |x| 15.6-16.95, clear of
 *  the doors, lamps, benches, troughs and the Tier 1 props. */
export type WalkProp = 'chair' | 'rocker' | 'can' | 'sack' | 'wheel' | 'spittoon' | 'trunk' | 'saddle' | 'barrel' | 'crate' | 'broom';
export const WALK_PROPS: [WalkProp, number, number, number][] = [
  // west row: saloon, assay, mercantile, livery, blacksmith
  ['rocker', -16.2, 53, 0.3], ['spittoon', -15.6, 39.4, 0], ['barrel', -16.5, 30.6, 0], ['chair', -16.3, 35.2, -0.2],
  ['sack', -16.4, 2.2, 0.1], ['sack', -16.5, 2.9, -0.3], ['crate', -16.4, 13.5, 0.2], ['broom', -16.9, 5.0, 0],
  ['sack', -16.4, -33.0, 0.2], ['sack', -16.3, -33.7, -0.1], ['sack', -16.5, -33.4, 0.4], ['can', -16.4, -38.2, 0], ['can', -16.0, -38.6, 0],
  ['wheel', -16.95, -17.3, 0], ['broom', -16.9, -21.8, 0],
  ['saddle', -16.2, -58.0, 0], ['barrel', -16.4, -62.0, 0],
  ['wheel', -16.95, -93.2, 0], ['can', -16.0, -101.9, 0],
  // east row: hotel, bank, sheriff, barber, telegraph
  ['chair', 16.3, 31.0, Math.PI + 0.2], ['chair', 16.3, 44.6, Math.PI - 0.3], ['trunk', 16.4, 34.6, 0.05], ['trunk', 16.3, 35.5, -0.1],
  ['barrel', 16.5, 15.2, 0], ['spittoon', 15.7, 1.0, 0],
  ['chair', 16.3, -17.6, Math.PI + 0.4], ['rocker', 16.2, -27.8, Math.PI - 0.2],
  ['chair', 16.3, -57.5, Math.PI], ['broom', 16.9, -44.6, Math.PI],
  ['crate', 16.4, -81.6, -0.2], ['sack', 16.4, -82.6, 0.3], ['chair', 16.3, -90.5, Math.PI + 0.2],
];
export const BOOT_HILL = { x: -40, z: 192, r: 22 };
/** The church yard's picket fence (round the church and its tower), the gate on the north. */
export const CHURCH_YARD = { x0: 2, x1: 22, z0: 189, z1: 220 };
/** The corral east of the street behind the grid (P11): >= 4 m off the loop's corridor. */
export const EAST_CORRAL: [number, number][] = [[24, 75], [44, 75], [44, 90], [32, 96]];

const hash = (x: number, z: number) => {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
export { hash as townHash };

// ---------------------------------------------------------------- footprints

const kindOf = (id: string) => 'ww-' + id.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());

/** Every footprint the town would declare, before the corridor filter. */
export function candidates(): FixedProp[] {
  const out: FixedProp[] = [];
  const P = (id: string) => PLACE[id];
  for (const b of [...STREET, ...BEHIND]) {
    const cx = b.side * (FRONT_X + b.d / 2);
    const h = b.shape === 'gable' ? b.floors[0] + 4.2 : Math.max(b.front, b.floors.reduce((a, c) => a + c, 0));
    out.push(...footprintRect(kindOf(b.id), cx, b.z, b.d / 2, b.w / 2, 0, h + WALK_H));
  }
  // the rear stairs (High and Ultra draw them; declared on every preset, footprints being preset-free)
  for (const b of STAIR_BUILDINGS) {
    const [cx, cz, hx, hz] = stairRect(b);
    out.push(...footprintRect('ww-stairs', cx, cz, hx, hz, 0, b.floors[0] + WALK_H + 1));
  }
  out.push(...footprintRect('ww-house', (HOUSE.x0 + HOUSE.x1) / 2, (HOUSE.z0 + HOUSE.z1) / 2, (HOUSE.x1 - HOUSE.x0) / 2, (HOUSE.z1 - HOUSE.z0) / 2, 0, 6));
  for (const [x0, x1, z0, z1] of BOARDWALKS) {
    out.push(...footprintRect(x0 < 0 ? 'ww-boardwalk-w' : 'ww-boardwalk-e', (x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, 0, 4));
  }
  for (const id of ['backlotW', 'backlotE']) {
    const p = P(id);
    out.push(...footprintRect(kindOf(id), p.x, p.z, p.hx!, p.hz!, 0, p.h!));
  }
  for (const l of [...mainLamps(), ...churchLamps()]) out.push(footprintCircle('ww-lamp', l.x, l.z, 0.2, 4.2));
  for (const z of BUNTING.z) for (const s of [-1, 1]) out.push(footprintCircle('ww-bunting-pole', s * BUNTING.poleX, z, BUNTING.poleR, BUNTING.poleH));
  // Town-North
  out.push(footprintCircle('ww-water-tower', P('waterTower').x, P('waterTower').z, 5, 20.5));
  out.push(...footprintRect('ww-depot', DEPOT.x, DEPOT.z, DEPOT.L / 2, DEPOT.D / 2, 0, 9));
  out.push(...footprintRect('ww-platform', P('platform').x, P('platform').z, P('platform').hx!, P('platform').hz!, 0, 0.9));
  // West
  out.push(footprintCircle('ww-windmill', P('windmill').x, P('windmill').z, 4, 14));
  out.push(footprintCircle('ww-tank', P('windmill').x + 4.5, P('windmill').z, 3, 1));
  out.push(...footprintRect('ww-stockyards', (PENS.x0 + PENS.x1) / 2, (PENS.z0 + PENS.z1) / 2, (PENS.x1 - PENS.x0) / 2, (PENS.z1 - PENS.z0) / 2, 0, 3));
  // Church
  out.push(...footprintRect('ww-church', P('church').x, P('church').z, P('church').hx!, P('church').hz!, 0, 9));
  out.push(footprintCircle('ww-church-tower', P('churchTower').x, P('churchTower').z, 2.5, 19));
  out.push(footprintCircle('ww-boot-hill', BOOT_HILL.x, BOOT_HILL.z, BOOT_HILL.r, 6));
  return out;
}

/** The footprints of everything the town zones draw, kinds 'ww-<piece>'. Only those standing at
 *  least DECLARE_GAP (+ 5 cm) off this route's corridor are declared: placeProps drops the rest. */
export function fixed(track: Track): FixedProp[] {
  return candidates().filter((f) => corridorGap(track, f.x, f.z, f.radius ?? 0) >= DECLARE_GAP + 0.05);
}

/** Where the town has lamps (§8.1's spots), for the zones and lights(). y is unset: each stands on
 *  the ground. */
export function lamps(_track: Track): Spot[] {
  return [...mainLamps(), ...churchLamps()];
}

/** The lamp's glass is 3.9 m up, on an arm 0.45 m out (§8.1). */
export const LAMP_GLASS_Y = 3.9;
export const LAMP_ARM = 0.45;
/** The church's 8 lancets (LANDMARKS 3.8): nave along z, 10 m wide, windows 2.3 m up. */
export const LANCETS: [number, number][] = [];
for (const sx of [-1, 1]) for (let k = 0; k < 4; k++) LANCETS.push([PLACE.church.x + sx * 5.1, PLACE.church.z - 6 + k * 4.5]);
/** The forge mouth, inside the blacksmith's open door (above the boardwalk's floor). */
export const FORGE = { x: -18.8, z: -96, y: 1.2 };
/** The depot's platform lanterns (under the canopy, track side) and its signal (the mast's top). */
export const DEPOT_LANTERNS: [number, number][] = [[DEPOT.x - 11, DEPOT.z - 6.4], [DEPOT.x, DEPOT.z - 6.4], [DEPOT.x + 11, DEPOT.z - 6.4]];
export const SEMAPHORE = { x: DEPOT.x - 2, z: DEPOT.z - DEPOT.D / 2 - 1.8, y: 8.0 };

/** Every light the halos draw in the town. */
export function lights(track: Track): Light[] {
  const g = (x: number, z: number) => track.terrainHeight(x, z);
  const out: Light[] = [];
  for (const l of lamps(track)) {
    const [dx, dz] = armDir(l);
    out.push({ kind: 'post', x: l.x + dx * LAMP_ARM, y: g(l.x, l.z) + LAMP_GLASS_Y, z: l.z + dz * LAMP_ARM, phase: hash(l.x, l.z) });
  }
  for (const [x, z] of LANCETS) out.push({ kind: 'candle', x, y: g(x, z) + 2.4, z, phase: hash(x, z) });
  out.push({ kind: 'forge', x: FORGE.x, y: g(FORGE.x, FORGE.z) + WALK_H + FORGE.y, z: FORGE.z, phase: 0.3 });
  for (const [x, z] of DEPOT_LANTERNS) out.push({ kind: 'lantern', x, y: g(x, z) + 3.6, z, phase: hash(x, z) });
  out.push({ kind: 'semaphore', x: SEMAPHORE.x, y: g(SEMAPHORE.x, SEMAPHORE.z) + SEMAPHORE.y, z: SEMAPHORE.z });
  return out;
}
