// Venice: the land. The region's natural ground (quays at 2.0 m, canal beds at -2.6, the lagoon
// floor at -3.4, the mainland at 3.0) wrapped as the framework's Land, with Venice's biomes and tree
// cover (CITY.md §3.2-3.3). The sea plane at 0 is the only water. Pure TS (no three.js).

import { Simplex } from '../../core/rng';
import type { Land } from '../types';
import { GIUDECCA, ISLETS, LIDO, MAINLAND, inCanal, inPoly, isWater, naturalHeight } from './region';
import { LM, OPEN_ZONES, SEA_LEVEL, inLm } from './places';
import { ground } from './ground';

const n1 = new Simplex(1172);

export type Biome =
  | 'fabric' | 'quay' | 'campo' | 'garden' | 'park' | 'mainland' | 'lido' | 'islet' | 'canal' | 'lagoon';

/** The villa's grounds round Villa Brentella, behind the sprint's grid (north of the road). */
export const VILLA_PARK = { x0: -2720, x1: -2470, z0: -620, z1: -470 };

/** The gardens (§3.3): the Giudecca's back strip, the Giardini di Castello, Sant'Elena and the
 *  Giardini del Molo. */
const GARDENS = [
  { x0: 700, x1: 950, z0: 20, z1: 125 },
  { x0: 950, x1: 1040, z0: -60, z1: 60 },
];
const inBox = (b: { x0: number; x1: number; z0: number; z1: number }, x: number, z: number) =>
  x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1;

/** How close the quay biome reaches to water (m). */
const QUAY_REACH = 6;
const NEAR_DIRS = Array.from({ length: 8 }, (_v, k) => [Math.cos((k * Math.PI) / 4), Math.sin((k * Math.PI) / 4)]);

/** Is there water within `d` metres of (x, z)? (eight directions, at d and d / 2) */
export function nearWater(x: number, z: number, d: number) {
  for (const [c, s] of NEAR_DIRS) if (isWater(x + c * d, z + s * d) || isWater(x + (c * d) / 2, z + (s * d) / 2)) return true;
  return false;
}

/** The biome, without the quay test (`fabric` stands for both): what the ground paint needs. */
export function baseBiome(x: number, z: number): Biome {
  const h = naturalHeight(x, z);
  if (h < 0) return inCanal(x, z) ? 'canal' : 'lagoon';
  if (inPoly(MAINLAND, x, z)) return inBox(VILLA_PARK, x, z) ? 'park' : 'mainland';
  if (inPoly(LIDO, x, z)) return 'lido';
  for (const [ix, iz, r] of ISLETS) if (Math.hypot(x - ix, z - iz) < r) return 'islet';
  if (inPoly(GIUDECCA, x, z)) return z > 468 ? 'garden' : 'fabric';
  if (inLm(LM.GR, x, z) || GARDENS.some((g) => inBox(g, x, z))) return 'garden';
  if (OPEN_ZONES.some((o) => inBox(o, x, z))) return 'campo';
  return 'fabric';
}

/** Venice's biome at (x, z) (CITY.md §3.3). */
export function biomeAt(x: number, z: number): Biome {
  const b = baseBiome(x, z);
  if (b === 'fabric' && nearWater(x, z, QUAY_REACH)) return 'quay';
  return b;
}

export function regionNoise(x: number, z: number, f = 0.01) {
  return n1.noise(x * f, z * f);
}

/** The mainland's groves of planes (ATMOSPHERE §3.2). */
export const inGrove = (x: number, z: number) => Math.sin(x * 0.011 + 1.3) * Math.sin(z * 0.013 - 0.4) > 0.45;

/** Tree cover 0..1 (ATMOSPHERE §3.2): none on the paving, the quays or the water. */
export function treeDensity(x: number, z: number): number {
  switch (baseBiome(x, z)) {
    case 'garden': return 0.6;
    case 'park': return 0.18;
    case 'mainland': return inGrove(x, z) ? 0.3 : 0.03;
    case 'lido': case 'islet': return 0.45;
    case 'campo': return 0.08;
    default: return 0;
  }
}

/** The water's surface over (x, z): the sea plane wherever the ground lies under it. */
export function waterAt(x: number, z: number): number | null {
  return isWater(x, z) ? SEA_LEVEL : null;
}

export const land: Land = {
  height: naturalHeight,
  biome: biomeAt,
  trees: treeDensity,
  noise: regionNoise,
  seaLevel: SEA_LEVEL,
  waters: [],
  waterAt,
  // never: a fine rule near every quay would triple the terrain (CITY.md §3.2); P5 draws the walls
  fine: () => false,
  ground,
};
