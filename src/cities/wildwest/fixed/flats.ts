// The Grade, the Flats and the finish: fixed props, lamps and lights (CITY.md §8.1-8.5, §9.3;
// package P5). Pure TS (no three.js). art/gorge.ts builds the zones from the same spots.
//
// Tier 1: the Grade's red boulders, the Lake Road's two-wire fence (undeclared: posts 0.12 m), the
// water stop's tank, the finish's five lamps, the finish box's rope lines (undeclared, >= 4 m off),
// and the closure's hay bales and old freight wagon.
// Tier 1b: the finish's five lamps hang from poles lashed to five parked wagons (covered and open),
// with six horses tethered behind them, clear of the finish crowd's box; the section house and its
// cordwood beside the water stop; and the wagon camp on the Sundown Flats (LANDMARKS 7): eight covered
// wagons in a 16 m ring round a campfire, with six horses on a picket line. The campfire is a light.

import type { Track } from '../../../world/track';
import type { FixedProp } from '../../types';
import type { Light } from '../lights';
import type { Spot } from '../places';
import { RAILWAY } from '../terrain';
import { footprintCircle, footprintRect, sampleAt } from './util';
import { SPRINT } from './gorge';

/** A point `off` m beyond the corridor's edge at road metre s, on a side (+1 right, -1 left). */
export function besideRoad(track: Track, s: number, side: 1 | -1, off: number) {
  const i = sampleAt(track, s);
  const lat = (track.halfW[i] + track.shoulder + off) * side;
  return { x: track.x[i] + track.rx[i] * lat, z: track.z[i] + track.rz[i] * lat, i, heading: Math.atan2(track.tx[i], -track.tz[i]) };
}

/** A small deterministic hash in 0..1. */
export const hash1 = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

// ---------------------------------------------------------------- the Grade's boulders

/** Red sandstone boulders on the Grade (s, side, off the corridor, radius, height). They keep clear
 *  of R2's culvert and flight (s 2,900-3,070, P8) and of the Grade's hero saguaro (-2600, -625). */
const ROCKS: [number, 1 | -1, number, number, number][] = [
  [2730, -1, 8, 2.6, 2.2], [2790, 1, 11, 3.2, 3.4], [2846, 1, 7, 1.6, 1.1], [3100, -1, 9, 2.8, 2.6],
  [3156, 1, 6.5, 1.8, 1.4], [3228, -1, 12, 3.6, 3.8], [3300, 1, 8, 2.2, 1.8], [3376, -1, 7, 1.5, 1.0],
  [3450, 1, 10, 3.0, 3.0], [3522, -1, 8.5, 2.4, 2.0], [3596, 1, 7.5, 1.7, 1.3], [3652, -1, 11, 2.9, 2.5],
];

export interface Rock { x: number; z: number; r: number; h: number; turn: number; tone: number }

export function gradeRocks(track: Track): Rock[] {
  return ROCKS.map(([s, side, off, r, h], k) => {
    const p = besideRoad(track, s, side, off + r);
    return { x: p.x, z: p.z, r, h, turn: hash1(k) * Math.PI * 2, tone: k % 3 };
  });
}

// ---------------------------------------------------------------- the Lake Road's fence

/** A two-wire ranch fence on the right (north) of the Lake Road: posts every 6 m. */
export const FENCE = { from: 3704, to: 3962, every: 6, off: 9, side: 1 as const };

export function fencePosts(track: Track): { x: number; z: number }[] {
  const out: { x: number; z: number }[] = [];
  for (let s = FENCE.from; s <= FENCE.to; s += FENCE.every) out.push(besideRoad(track, s, FENCE.side, FENCE.off));
  return out;
}

// ---------------------------------------------------------------- the finish

/** The finish's lamps (§8.1): s 3,880-4,006, every 30 m, on the left, 5.2 m off the corridor. */
export const FINISH_LAMPS = { from: 3880, to: 4006, every: 30, side: -1 as const, off: 5.2 };
/** The lamp ("Brightwick No. 2"): a 4.2 m post with its glass at 3.9 m. */
export const LAMP = { post: 4.2, glass: 3.9 };

/** The finish box's rope lines, both sides (posts every 3 m, 1.1 m), undeclared. */
export const FINISH_ROPE = { from: 3946, to: 4004, off: 4.3 };

/** The water stop (LANDMARKS 4.4): the tank 8 m from the railway's centre, on the side away from the
 *  road, its spout stowed over the track. Returns the tank's centre and the turn that points the
 *  spout (local -z) at the line. */
export function waterStop() {
  const r = railAt(-3240);
  return { x: r.x + r.nx * 8, z: r.z + r.nz * 8, rail: { x: r.x, z: r.z, y: r.y }, turn: Math.atan2(r.nx, r.nz) };
}

/** The railway at x = X: its point, its unit direction (westward) and the unit normal away from the
 *  road (the road lies north, -z). */
export function railAt(X: number) {
  for (let k = 0; k + 1 < RAILWAY.length; k++) {
    const a = RAILWAY[k], b = RAILWAY[k + 1];
    if ((X - a.x) * (X - b.x) > 0) continue;
    const t = (X - a.x) / (b.x - a.x);
    const z = a.z + (b.z - a.z) * t, y = a.y + (b.y - a.y) * t;
    const L = Math.hypot(b.x - a.x, b.z - a.z);
    let ux = (b.x - a.x) / L, uz = (b.z - a.z) / L;
    if (ux > 0) { ux = -ux; uz = -uz; }
    let nx = -uz, nz = ux;
    if (nz < 0) { nx = -nx; nz = -nz; }
    return { x: X, z, y, ux, uz, nx, nz };
  }
  throw new Error(`wildwest: no railway at x ${X}`);
}

// ---------------------------------------------------------------- Tier 1b: the finish's wagons and horses

/** A placed piece: centre, the yaw that turns its local +x (mat4 / FixedProp.rot), and what it is. */
export interface Piece { x: number; z: number; rot: number }
export interface Wagon extends Piece { covered: boolean }
export interface Horse extends Piece { coat: number }

/** The yaw that turns local +x along the unit direction (dx, dz). */
export const yawTo = (dx: number, dz: number) => Math.atan2(-dz, dx);

/** The finish's wagons: one parked behind each lamp, parallel to the road and facing the way the cars
 *  run, its centre `off` m beyond the corridor and `back` m before the lamp, so the lamp's pole stands
 *  at the bed's road-side front corner (the wagon pole). Covered and open (buckboard) by turns. */
export const FINISH_WAGON = { off: 5.9, back: 2.15, half: [1.9, 0.9] as [number, number], height: 2.7 };
/** Horses tethered behind the wagons (the wagon's index, metres along from its centre), off 7.7 m. */
const FINISH_HORSES: [wagon: number, along: number][] = [[0, 0.4], [0, -2.4], [1, -0.6], [2, 0.6], [2, -2.2], [4, -0.8]];
export const FINISH_HORSE_OFF = 7.7;

export function finishWagons(track: Track): Wagon[] {
  return lampStations(track).map((s, k) => {
    const p = besideRoad(track, s - FINISH_WAGON.back, FINISH_LAMPS.side, FINISH_WAGON.off);
    const i = p.i;
    return { x: p.x, z: p.z, rot: yawTo(track.tx[i], track.tz[i]), covered: k % 2 === 0 };
  });
}

export function finishHorses(track: Track): Horse[] {
  const wagons = finishWagons(track);
  const out = FINISH_HORSE_OFF - FINISH_WAGON.off;
  return FINISH_HORSES.map(([w, along], k) => {
    // from the wagon's own frame: its local +x runs along the road, local -z away from it
    const wg = wagons[w], ux = Math.cos(wg.rot), uz = -Math.sin(wg.rot), vx = Math.sin(wg.rot), vz = Math.cos(wg.rot);
    // they face the way the wagons do, except one in three turned round
    const turn = k % 3 === 1 ? Math.PI : 0;
    return { x: wg.x + ux * along - vx * out, z: wg.z + uz * along - vz * out, rot: wg.rot + turn, coat: k % 4 };
  });
}

/** The section house (LANDMARKS 4.4: 6 × 4 m) and its cordwood, beside the line east of the water stop,
 *  on the tank's side, off the rail bed's slope: the house's long side along the line, 11.5 m from its centre. */
export const SECTION_HOUSE = { x: -3222, fromRail: 11.5, half: [3, 2] as [number, number], height: 4.6 };
export function sectionHouse() {
  const r = railAt(SECTION_HOUSE.x);
  const d = SECTION_HOUSE.fromRail;
  const house = { x: r.x + r.nx * d, z: r.z + r.nz * d, rot: yawTo(r.ux, r.uz) };
  // the cordwood stack: 2.4 m long along the line, west of the house, between it and the tank
  const wood = { x: house.x + r.ux * 5.2, z: house.z + r.uz * 5.2 - 0.6 * r.nz, rot: house.rot };
  return { house, wood, rail: r };
}

// ---------------------------------------------------------------- Tier 1b: the wagon camp

/** The wagon camp (LANDMARKS 7): eight covered wagons in a ring 16 m across round the campfire, their
 *  tongues laid out, never chained; six horses on a picket line on the road's side (south). */
export const CAMP = { x: -3000, z: -700, ring: 8, wagons: 8, picket: 13.5, fire: 0.7 };

export function campWagons(): Wagon[] {
  const out: Wagon[] = [];
  for (let k = 0; k < CAMP.wagons; k++) {
    const a = ((k + 0.5) / CAMP.wagons) * Math.PI * 2 + 0.12 * (hash1(70 + k) - 0.5);
    const x = CAMP.x + Math.cos(a) * CAMP.ring, z = CAMP.z + Math.sin(a) * CAMP.ring;
    // tangent, nose to tail round the ring
    out.push({ x, z, rot: yawTo(-Math.sin(a), Math.cos(a)) + 0.08 * (hash1(80 + k) - 0.5), covered: true });
  }
  return out;
}

export function campHorses(): Horse[] {
  // heads to the picket line (north), standing south of it
  return [0, 1, 2, 3, 4, 5].map((k) => ({ x: CAMP.x - 6 + k * 2.4, z: CAMP.z + CAMP.picket + 1.35, rot: yawTo(0, -1) + 0.15 * (hash1(90 + k) - 0.5), coat: (k * 3 + 1) % 4 }));
}

/** The campfire's light (§8.5): over the fire's middle. */
export function campfire(track: Track): Light {
  return { kind: 'campfire', x: CAMP.x, y: track.terrainHeight(CAMP.x, CAMP.z) + CAMP.fire, z: CAMP.z, phase: 2.1 };
}

/** Where the closure's extras stand: the old freight wagon right of the road end, the hay bales
 *  left (roadEnd.ts's closurePlan stands 10 m before the run-off's end). */
export function closureDress(track: Track) {
  const s = (track.n - 1 - Math.round(10 / track.ds)) * track.ds;
  const wagon = besideRoad(track, s + 2, 1, 7.4);
  const hay = [0, 1, 2, 3].map((k) => besideRoad(track, s - 6 + k * 1.7 + (k > 1 ? 2.5 : 0), -1, 5.6 + (k % 2) * 1.1));
  return { s, wagon, hay };
}

// ---------------------------------------------------------------- the contract

/** The road metres of the finish's lamps. */
function lampStations(_track: Track) {
  const out: number[] = [];
  for (let s = FINISH_LAMPS.from; s <= FINISH_LAMPS.to; s += FINISH_LAMPS.every) out.push(s);
  return out;
}

export function lamps(track: Track): Spot[] {
  if (track.def.id !== SPRINT) return [];
  return lampStations(track).map((s) => {
    const p = besideRoad(track, s, FINISH_LAMPS.side, FINISH_LAMPS.off);
    return { x: p.x, z: p.z, y: track.terrainHeight(p.x, p.z), rot: p.heading };
  });
}

export function lights(track: Track): Light[] {
  if (track.def.id !== SPRINT) return [];
  return [
    ...lamps(track).map((p, k) => ({ kind: 'post' as const, x: p.x, y: (p.y ?? 0) + LAMP.glass, z: p.z, phase: hash1(40 + k) })),
    campfire(track),
  ];
}

export function fixed(track: Track): FixedProp[] {
  if (track.def.id !== SPRINT) return [];
  const out: FixedProp[] = [];
  for (const r of gradeRocks(track)) out.push(footprintCircle('ww-talus', r.x, r.z, r.r, r.h));
  for (const l of lamps(track)) out.push(footprintCircle('ww-lamp', l.x, l.z, 0.2, LAMP.post));
  const w = waterStop();
  out.push(footprintCircle('ww-water-stop', w.x, w.z, 4.6, 14));
  const c = closureDress(track);
  out.push(footprintCircle('ww-wagon', c.wagon.x, c.wagon.z, 2.4, 3.2));
  for (const h of c.hay) out.push(footprintCircle('ww-dress', h.x, h.z, 0.7, 1));
  // Tier 1b: the finish's wagons and horses, the section house and its cordwood
  const [whx, whz] = FINISH_WAGON.half;
  for (const wg of finishWagons(track)) out.push(...footprintRect('ww-wagon', wg.x, wg.z, whx, whz, wg.rot, FINISH_WAGON.height));
  for (const h of finishHorses(track)) out.push(...footprintRect('ww-dress', h.x, h.z, 1.3, 0.45, h.rot, 2.1));
  const sh = sectionHouse();
  out.push(...footprintRect('ww-shed', sh.house.x, sh.house.z, SECTION_HOUSE.half[0], SECTION_HOUSE.half[1], sh.house.rot, SECTION_HOUSE.height));
  out.push(...footprintRect('ww-dress', sh.wood.x, sh.wood.z, 1.3, 0.6, sh.wood.rot, 1.3));
  // Tier 1b: the wagon camp: its wagons, the fire's ring (keeps the scenery out of the circle), the horses
  for (const wg of campWagons()) out.push(...footprintRect('ww-wagon', wg.x, wg.z, 1.9, 1.0, wg.rot, 2.7));
  out.push(footprintCircle('ww-dress', CAMP.x, CAMP.z, 5.5, 2));
  out.push(...footprintRect('ww-dress', CAMP.x + 0.4, CAMP.z + CAMP.picket + 1.2, 8, 1.3, 0, 2.1));
  return out;
}
