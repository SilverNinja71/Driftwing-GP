// The bay city's scenery kit: Monterey cypress on the headland and in the parks, blue gums on the
// bluff, low coastal scrub, and the hydrangea beds of the garden block. `roadNear` gives the pick
// the road distance the engine doesn't pass it. Pure TS (no three.js).

import type { SceneryKit } from '../types';
import { noScatter, roadNear } from './places';

/** The city's art off (VITE_BAY_ART_OFF=1): the base build that measures the city's own share. */
export const ART_OFF = (import.meta as { env?: Record<string, string> }).env?.VITE_BAY_ART_OFF === '1';

export const SCENERY_KINDS = ['cypress', 'eucalyptus', 'scrub', 'bloom'];

const folds = (x: number, z: number) => Math.sin(x * 0.011 + Math.sin(z * 0.007) * 2.1) * Math.cos(z * 0.013 - x * 0.004);
/** The hydrangea beds' block (GRID_HOLES[0]). */
export const inBeds = (x: number, z: number) => x > 236 && x < 364 && z > -192 && z < -72;
type Rule = [kind: string, nearM2: number, farM2: number, when?: (x: number, z: number, road: number) => boolean];
/** m² per item within 150 m of a road, and beyond (Infinity: none). */
const FILL: Record<string, Rule[]> = {
  headland: [['scrub', 300, Infinity, (_x, _z, road) => road < 60], ['cypress', 1400, 3500, (x, z) => folds(x, z) > 0.25]],
  bluff: [['eucalyptus', 450, 900]],
  beach: [['scrub', 500, Infinity]],
  park: [['bloom', 90, Infinity, (x, z) => inBeds(x, z)], ['cypress', 700, 2000, (x, z) => !inBeds(x, z)]],
};

export function pick(biome: string, x: number, z: number, h: number, _slope: number, r: number): string | null {
  if (ART_OFF || h < 1 || noScatter(x, z)) return null;
  const road = roadNear(x, z), area = road < 150 ? 42.25 : 196; // the engine's cells: 6.5 m near, 14 m far
  let lo = 0;
  for (const [kind, near, far, when] of FILL[biome] ?? []) {
    if (when && !when(x, z, road)) continue;
    const p = area / (road < 150 ? near : far);
    if (r >= lo && r < lo + p) return kind;
    lo += p;
  }
  return null;
}

export const scenery: SceneryKit = {
  kinds: SCENERY_KINDS,
  radius: { cypress: 3.3, eucalyptus: 3.0, scrub: 1.5, bloom: 1.2 },
  shadowless: ['scrub', 'bloom'],
  bands: {
    cypress: [[0.5, 0, 3], [3.2, 3, 10]],
    eucalyptus: [[0.4, 0, 13], [2.6, 13, 33]],
    scrub: [],
    bloom: [],
  },
  pick,
  scale(kind, v, far) {
    if (kind === 'cypress') return 0.8 + 0.5 * v;
    if (kind === 'eucalyptus') return 0.9 + 0.35 * v;
    if (kind === 'scrub') return (0.7 + 0.8 * v) * (far ? 1.3 : 1);
    return 0.8 + 0.4 * v;
  },
  drop(kind, scale, slope) {
    return kind === 'scrub' || kind === 'bloom' ? 0.05 + 0.6 * slope * scale : 0.1 + 0.46 * slope * scale;
  },
  minItems: 150,
};
