// Everest's Land: the ground every builder stands things on. Heights are terrain.ts's ground without
// the far massif; there is no sea (the cloud deck at CLOUD_Y hides the edge of the world); the
// tarn is the one standing water. Pure TS (no three.js).

import type { Land, WaterBody } from '../types';
import { Simplex } from '../../core/rng';
import { biomeAt, groundHeight } from './terrain';
import { paintGround } from './paint';
import { TARN } from './places';
import { CREVASSE, SKY_RIFT, STAIRS } from './shape';

const nz = new Simplex(1953);

/** The tarn below the glacier's snout (CITY.md 4.4): the bowl and its bay toward the Tarn Gate. */
export const TARN_WATER: WaterBody = {
  id: 'everest-tarn', kind: 'tarn', level: TARN.water,
  ellipses: [{ x: -200, z: -1000, rx: 120, rz: 170 }, { x: -95, z: -950, rx: 108, rz: 32 }],
  colour: '#2fa3b0', calm: 0.06,
};

export function waterAt(x: number, z: number): number | null {
  for (const e of TARN_WATER.ellipses!) if (Math.hypot((x - e.x) / e.rx, (z - e.z) / e.rz) < 1) return TARN_WATER.level;
  return null;
}

/** Tree cover: a little scrub on the pastures, nothing else grows trees. */
export function trees(x: number, z: number) {
  return biomeAt(x, z) === 'pasture' ? 0.15 : 0;
}

/** Shared smooth noise, -1..1. */
export function noise(x: number, z: number, f = 0.01) {
  return nz.noise(x * f, z * f);
}

type Box = [x0: number, z0: number, x1: number, z1: number];
const pad = (b: Box, m: number): Box => [b[0] - m, b[1] - m, b[2] + m, b[3] + m];
function boxOf(pts: [number, number][]): Box {
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const [x, z] of pts) { x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z); }
  return [x0, z0, x1, z1];
}
/** Sheer ground that needs the fine terrain mesh: the crevasse, the Sky Rift, the cave's trench and
 *  the Sky Ledge's wall (sprint s 3240-4060, round the spur's north edge), and the Stairs' rib. */
const FINE: Box[] = [
  pad(boxOf([CREVASSE.from, CREVASSE.to]), 40),
  pad(boxOf([SKY_RIFT.from, SKY_RIFT.to]), 60),
  [60, -3100, 345, -2460],
  pad(boxOf(STAIRS.pts.map((p) => [p[0], p[1]] as [number, number])), 30),
];

export function fine(x0: number, z0: number, x1: number, z1: number) {
  for (const b of FINE) if (x1 > b[0] && x0 < b[2] && z1 > b[1] && z0 < b[3]) return true;
  return false;
}

/** groundHeight with a four-entry memo: the scatter layout asks height and biome for the same point
 *  back to back, so this halves its cost. Same values, no allocations. */
const MX = new Float64Array(4).fill(NaN), MZ = new Float64Array(4).fill(NaN), MH = new Float64Array(4);
let mNext = 0;
export function memoHeight(x: number, z: number): number {
  for (let i = 0; i < 4; i++) if (MX[i] === x && MZ[i] === z) return MH[i];
  const h = groundHeight(x, z);
  MX[mNext] = x; MZ[mNext] = z; MH[mNext] = h; mNext = (mNext + 1) & 3;
  return h;
}

export const EVEREST_LAND: Land = {
  height: memoHeight,
  biome: (x, z) => biomeAt(x, z, memoHeight(x, z)),
  trees,
  noise,
  seaLevel: null,
  waters: [TARN_WATER],
  waterAt,
  fine,
  ground: (x, z, h, ny, roadDist, _theme, out) => paintGround(x, z, h, ny, roadDist, out),
};
