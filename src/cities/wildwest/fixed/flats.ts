// The Grade, the Flats and the finish: fixed props, lamps and lights (CITY.md §8.1-8.5, §9.3;
// package P5). Pure TS (no three.js). art/gorge.ts builds the zones from the same spots.
//
// Tier 1: the Grade's red boulders, the Lake Road's two-wire fence (undeclared: posts 0.12 m), the
// water stop's tank, the finish's five lamps on plain poles (wagon poles come with Tier 1b), the
// finish box's rope lines (undeclared, >= 4 m off), and the closure's hay bales and old freight
// wagon. Tier 1b (not built): the section house, the wagons and horses, the wagon camp.

import type { Track } from '../../../world/track';
import type { FixedProp } from '../../types';
import type { Light } from '../lights';
import type { Spot } from '../places';
import { RAILWAY } from '../terrain';
import { footprintCircle, sampleAt } from './util';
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
  const X = -3240;
  for (let k = 0; k + 1 < RAILWAY.length; k++) {
    const a = RAILWAY[k], b = RAILWAY[k + 1];
    if ((X - a.x) * (X - b.x) > 0) continue;
    const t = (X - a.x) / (b.x - a.x);
    const rz = a.z + (b.z - a.z) * t, ry = a.y + (b.y - a.y) * t;
    const L = Math.hypot(b.x - a.x, b.z - a.z);
    let nx = -(b.z - a.z) / L, nz = (b.x - a.x) / L;
    if (nz < 0) { nx = -nx; nz = -nz; } // away from the road (the road lies north, -z)
    return { x: X + nx * 8, z: rz + nz * 8, rail: { x: X, z: rz, y: ry }, turn: Math.atan2(nx, nz) };
  }
  throw new Error('wildwest: no railway at the water stop');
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

export function lamps(track: Track): Spot[] {
  if (track.def.id !== SPRINT) return [];
  const out: Spot[] = [];
  for (let s = FINISH_LAMPS.from; s <= FINISH_LAMPS.to; s += FINISH_LAMPS.every) {
    const p = besideRoad(track, s, FINISH_LAMPS.side, FINISH_LAMPS.off);
    out.push({ x: p.x, z: p.z, y: track.terrainHeight(p.x, p.z), rot: p.heading });
  }
  return out;
}

export function lights(track: Track): Light[] {
  return lamps(track).map((p, k) => ({ kind: 'post' as const, x: p.x, y: (p.y ?? 0) + LAMP.glass, z: p.z, phase: hash1(40 + k) }));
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
  return out;
}
