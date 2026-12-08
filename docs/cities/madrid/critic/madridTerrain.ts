// Madrid: the city's ground as height functions. Local frame: +x east, +z south (north is -z),
// y up, metres. The Manzanares runs north-south on the west side in a straight stone canal; its
// water is at y = 0 and nothing else in the city is below 0 (render it as one straight ribbon).
// Pure TS (no three.js), like region.ts.

import { Simplex } from './src/core/rng';
import { clamp, lerp, smoothstep } from './src/core/math';

const noise = new Simplex(19780604);
const noise2 = new Simplex(1561);

export const MADRID = {
  /** water level of the Manzanares (also the sea plane's level: nothing else is below it) */
  riverY: 0,
  /** half width of the river between its stone embankment walls */
  riverHalfW: 24,
  /** river bed under the water */
  riverBed: -3.5,
  /** the river park terraces (Madrid Río): promenade, beach, lawns */
  parkY: 7,
  /** the old-city plateau at the Goddess fountain (0, 0) */
  cityY: 44,
  /** horizontal width of the escarpment from the plateau's edge down to the park */
  bluffW: 250,
  /** the river's east wall (x): the Manzanares runs dead straight in its stone canal, so the
   *  promenade (x = -1433) keeps a 3.4 m strip of granite between its shoulder and the drop */
  riverEastWall: -1446,
  /** the stadium, La Caldera: centre, facade half-axes (E-W, N-S), pitch depth below the plaza */
  stadium: { x: 0, z: -900, ax: 84, az: 76, pitchDepth: 14 },
  /** the railway cutting the Gran Paseo crosses on a short bridge: centre line z, half width, depth */
  rail: { z: -1470, halfW: 13, depth: 9 },
  /** the underpass under the Plaza de la Columna: along the Gran Paseo (x = 0), z range of its
   *  floor, its depth, half width of the slot between its retaining walls */
  underpass: { z0: -600, z1: -500, ramp: 100, depth: 8, halfW: 12.5 },
};

/** z of the Cuesta, the valley that runs down from the Plaza de España to the river: there the
 *  old city's edge retreats east and the escarpment is twice as wide (and half as steep) */
export const CUESTA_Z = -60;

/** x of the escarpment's foot (where the river park begins) at z. */
export function bluffToeX(z: number) {
  return -1330 + 18 * Math.sin(z * 0.0021 + 1.1);
}
/** x of the top edge of the escarpment (the old city's western edge) at z. */
export function bluffTopX(z: number) {
  return bluffToeX(z) + MADRID.bluffW + 165 * Math.exp(-(((z - CUESTA_Z) / 200) ** 2));
}
/** x of the river's centre line (straight: the canal). */
export function riverX(_z: number) {
  return MADRID.riverEastWall - MADRID.riverHalfW;
}

/** The old city's plateau, before the escarpment, the stadium and the cuttings. */
export function cityPlateau(x: number, z: number) {
  // 44 m at the fountain, rising 0.9 % to the north (the tower district stands ~15 m higher),
  // falling 0.4 % to the south, a slow swell across it, and low hills far to the east
  let h = MADRID.cityY + 0.009 * Math.max(0, -z) - 0.004 * Math.max(0, z);
  h += 1.6 * noise.fbm(x * 0.0011, z * 0.0011, 2);
  h += 55 * smoothstep(1400, 3600, x) * (0.55 + 0.45 * noise.ridge(x * 0.0007, z * 0.0007, 3));
  // the meseta to the south falls gently away; low hills on the far southern horizon
  h += -10 * smoothstep(900, 2600, z) + 70 * smoothstep(2600, 4800, z) * noise.ridge(x * 0.0006 + 3, z * 0.0006, 3);
  // the Sierra: a snow-capped range to the north and north-west, 3-5 km out
  const north = -z - 2600 + 0.35 * x; // further north (and further west) = higher
  h += 520 * smoothstep(0, 2200, north) * (0.55 + 0.45 * noise.ridge(x * 0.00045 + 7, z * 0.00045, 4));
  return h;
}

/** Natural height of Madrid's ground (before the road is carved into it). */
export function madridHeight(x: number, z: number): number {
  const M = MADRID;
  const top = bluffTopX(z), toe = bluffToeX(z), wallE = M.riverEastWall, rc = wallE - M.riverHalfW, wallW = rc - M.riverHalfW;
  let h: number;
  if (x >= top) {
    h = cityPlateau(x, z);
  } else if (x >= toe) {
    // the escarpment: an even slope with rounded top and foot (terraced gardens); about 15 % across
    // it (17 % at its steepest), 9-10 % in the Cuesta's valley
    const t = (x - toe) / (top - toe);
    const s = lerp(t, t * t * (3 - 2 * t), 0.35);
    h = lerp(M.parkY, cityPlateau(top, z), s) + 1.5 * noise2.fbm(x * 0.02, z * 0.02, 2) * Math.sin(Math.PI * t);
  } else if (x >= wallE + 1.5) {
    // the east park terrace: lawns with low mounds, flat along the promenade
    h = M.parkY + 0.6 * Math.max(0, noise2.fbm(x * 0.012, z * 0.012, 2)) * smoothstep(wallE + 8, wallE + 40, x) * smoothstep(toe - 6, toe - 40, x);
  } else if (x > wallW - 1.5) {
    // the river between vertical stone walls (the wall kit hides the 1.5 m slope cells)
    const d = Math.min(x - (wallW - 1.5), wallE + 1.5 - x);
    h = lerp(M.parkY, M.riverBed, smoothstep(0, 1.5, d));
  } else {
    // west bank: a 110 m terrace, then the wooded Casa de Campo hills rising to 90-130 m
    const dw = wallW - 1.5 - x;
    const hills = 95 * smoothstep(110, 1400, dw) * (0.7 + 0.3 * noise.ridge(x * 0.0012, z * 0.0012, 3));
    h = M.parkY + hills + 4 * noise.fbm(x * 0.004, z * 0.004, 2) * smoothstep(110, 300, dw);
    // the Sierra beyond, to the north-west
    const north = -z - 2600 + 0.35 * x;
    h += 520 * smoothstep(0, 2200, north) * (0.55 + 0.45 * noise.ridge(x * 0.00045 + 7, z * 0.00045, 4));
  }
  // La Caldera: the pitch sits 14 m below the plaza; the stands kit covers the bowl's sides
  const S = M.stadium;
  const e = Math.hypot((x - S.x) / S.ax, (z - S.z) / S.az);
  if (e < 1.05) h = lerp(h - S.pitchDepth, h, smoothstep(0.72, 1.0, e));
  // the railway cutting (east-west, across the whole city; retaining walls hide its steep sides)
  const R = M.rail;
  const dzr = Math.abs(z - R.z);
  if (dzr < R.halfW + 2 && x > toe) h -= R.depth * (1 - smoothstep(R.halfW, R.halfW + 2, dzr)) * smoothstep(toe, toe + 60, x);
  // the underpass slot under the Plaza de la Columna (the road is lowered by its own heights;
  // this keeps the ground between the road's edge and the retaining walls at the road's level)
  const U = M.underpass;
  if (Math.abs(x) < U.halfW + 2) {
    const along = z < U.z0 ? smoothstep(U.z0 - U.ramp, U.z0, z) : z > U.z1 ? 1 - smoothstep(U.z1, U.z1 + U.ramp, z) : 1;
    h -= U.depth * along * (1 - smoothstep(U.halfW, U.halfW + 2, Math.abs(x)));
  }
  return h;
}
