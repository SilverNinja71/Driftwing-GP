// New York: the land. Local frame: +x east (Brooklyn), +z south (the harbour), y up, metres. The
// river, the Ferry Slip, the canal and the harbour are the engine's water plane at y 0; both banks
// stand 5 m over it on bulkheads. Origin: mid-span of the Granite Bridge on the race centre line.
// Pure TS (no three.js). Ported from docs/cities/newyork/scripts/nycLand.ts.

import { Simplex } from '../../core/rng';
import { clamp, lerp, smoothstep } from '../../core/math';
import type { GroundSample, Land } from '../types';
import { paintGround } from './ground';

const n1 = new Simplex(1624);

export const WATER_Y = 0;
/** street level next to the water, both banks (m above the water) */
export const STREET_Y = 5;

/** Manhattan's shore, listed with the land on the RIGHT of the walking direction. */
export const MANHATTAN_SHORE: [number, number][] = [
  [-262, -5200], [-250, -3000], [-242, -1500], [-240, -800], [-240, 900], [-262, 1060],
  [-330, 1210], [-450, 1330], [-640, 1420], [-900, 1470], [-1200, 1470], [-1550, 1420],
  [-1900, 1300], [-2250, 1080], [-2550, 760], [-2760, 300], [-2860, -400], [-2900, -1500],
  [-2950, -3000], [-3050, -5200],
];

/** Brooklyn's shore (the Ferry Slip, the canal, the harbour), land on the LEFT. */
export const BROOKLYN_SHORE: [number, number][] = [
  [262, -5200], [250, -3000], [243, -1500], [240, -800],
  [240, -245], [340, -245], [340, -185], [240, -185],
  [240, 820], [300, 900], [420, 935], [540, 950],
  [540, 120], [580, 120], [580, 955],
  [900, 1000], [1300, 1060], [1800, 1180], [2400, 1260], [3200, 1240], [4200, 1150], [5600, 1100],
];

/** Signed distance from a shore polyline (positive on the land side). Segments whose bounding box
 *  is farther than the best distance so far are skipped (exact). */
function shoreDistance(pl: [number, number][], landOnRight: boolean, x: number, z: number): number {
  let best = Infinity, sign = 1;
  for (let i = 1; i < pl.length; i++) {
    const ax = pl[i - 1][0], az = pl[i - 1][1], bx = pl[i][0], bz = pl[i][1];
    const ox = x < Math.min(ax, bx) ? Math.min(ax, bx) - x : x > Math.max(ax, bx) ? x - Math.max(ax, bx) : 0;
    const oz = z < Math.min(az, bz) ? Math.min(az, bz) - z : z > Math.max(az, bz) ? z - Math.max(az, bz) : 0;
    if (ox * ox + oz * oz >= best * best) continue;
    const dx = bx - ax, dz = bz - az;
    const l2 = dx * dx + dz * dz;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1);
    const px = ax + dx * t, pz = az + dz * t;
    const d = Math.hypot(x - px, z - pz);
    if (d < best) {
      best = d;
      const cross = (x - ax) * -dz + (z - az) * dx;
      sign = (cross > 0) === landOnRight ? 1 : -1;
    }
  }
  return best * sign;
}

export const manhattanLand = (x: number, z: number) => shoreDistance(MANHATTAN_SHORE, true, x, z);
export const brooklynLand = (x: number, z: number) => shoreDistance(BROOKLYN_SHORE, false, x, z);

/** The Heights: brownstones on a bluff 15 m over Dock Street. */
export function bluff(x: number, z: number) {
  const inX = smoothstep(285, 305, x) * (1 - smoothstep(520, 535, x));
  const inZ = smoothstep(345, 395, z) * (1 - smoothstep(905, 930, z));
  return 15 * inX * inZ;
}

/** The cliffs across the far (west) river. */
export function cliffs(x: number, z: number) {
  return 95 * smoothstep(-3500, -3900, x) * (0.85 + 0.15 * Math.sin(z * 0.0021));
}

/** The far side of the harbour: low wooded hills 4.3 km out. */
export function farShore(x: number, z: number) {
  return 70 * smoothstep(4200, 4900, z) * (0.6 + 0.25 * Math.sin(x * 0.0013) + 0.15 * Math.sin(x * 0.0041 + 1.3));
}

/** The sprint's new start (CITY.md 4): level wharf under the first 250 m of Ropewalk Street. */
export const START_WHARF = { x0: 560, x1: 840, z0: -520, z1: -440, y: 5.3 };

/** Natural height before any road is carved (m). */
let lastX = NaN, lastZ = NaN, lastH = 0;
export function nyNaturalHeight(x: number, z: number): number {
  // the terrain, the ground paint and the zone ask for the same point in turn: remember the last
  if (x === lastX && z === lastZ) return lastH;
  lastH = naturalHeight(x, z);
  lastX = x; lastZ = z;
  return lastH;
}

function naturalHeight(x: number, z: number): number {
  const dm = manhattanLand(x, z);
  const db = brooklynLand(x, z);
  const d = Math.max(dm, db);
  if (d < 0) {
    const bed = -9 - 5 * smoothstep(0, 120, -d);
    return Math.max(bed, cliffs(x, z) - 20, farShore(x, z) - 20);
  }
  if (d < 1.5) return lerp(-9, STREET_Y, d / 1.5);
  let h = STREET_Y;
  if (dm > 0) h += 1.5 * smoothstep(0, 760, dm) + 2.5 * smoothstep(760, 2600, dm);
  else h += 0.5 * smoothstep(0, 600, db) + 4.5 * smoothstep(600, 2600, db) + bluff(x, z);
  h += cliffs(x, z);
  // the start wharf is level (blended over 20 m at its edges)
  const w = START_WHARF;
  const k = smoothstep(w.x0 - 20, w.x0, x) * (1 - smoothstep(w.x1, w.x1 + 20, x)) * smoothstep(w.z0 - 20, w.z0, z) * (1 - smoothstep(w.z1, w.z1 + 20, z));
  return k > 0 ? lerp(h, w.y, k) : h;
}

export type NyZone = 'river' | 'wharf' | 'heights' | 'brooklyn' | 'civic' | 'lumen' | 'midtown' | 'downtown' | 'manhattan' | 'cliffs' | 'farshore';

/** What kind of city this is. */
export function nyZoneAt(x: number, z: number): NyZone {
  if (nyNaturalHeight(x, z) < 0.5) return 'river';
  if (x < -3300) return 'cliffs';
  if (z > 3000) return 'farshore';
  if (x > 0) {
    if (bluff(x, z) > 7) return 'heights';
    if (x < 1000 && z > -900 && z < 600) return 'wharf';
    return 'brooklyn';
  }
  if (x > -660 && z > -420 && z < 420) return 'civic';
  if (x > -1080 && x <= -660 && z > -70 && z < 70) return 'lumen';
  if (z < -1150) return 'midtown';
  if (z > 640) return 'downtown';
  return 'manhattan';
}

/** Tree cover: none in the built zones; the park, the Heights' gardens, the cliffs and the far shore. */
export function treeCover(x: number, z: number) {
  const zone = nyZoneAt(x, z);
  if (zone === 'cliffs' || zone === 'farshore') return 0.7;
  if (zone === 'heights') return 0.35;
  if (Math.abs(x + 415) < 20 && Math.abs(z - 65) < 15) return 0.8; // Lamplighter Park
  return 0;
}

export function nyNoise(x: number, z: number, f = 0.01) {
  return n1.noise(x * f, z * f);
}

export const land: Land = {
  height: nyNaturalHeight,
  biome: nyZoneAt,
  trees: treeCover,
  noise: nyNoise,
  seaLevel: 0,
  waters: [],
  waterAt: () => null,
  // the Heights' bluff and the far cliffs keep their sheer faces
  fine: (x0, z0, x1, z1) => (x1 > 280 && x0 < 540 && z1 > 340 && z0 < 935) || x0 < -3300,
  ground: (x: number, z: number, h: number, ny: number, roadDist: number, theme: string, out: GroundSample) =>
    paintGround(x, z, h, ny, roadDist, theme, out),
};
