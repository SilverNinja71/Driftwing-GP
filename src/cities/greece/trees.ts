// Helionisos' scenery: six kinds (CITY.md 9.1) and where they grow (ATMOSPHERE 3.2's pick with
// CITY.md's seven changes). Olives in the valley, cypresses in the towns, Aleppo pines in the
// scrub's densest patches, maquis shrubs, limestone and volcanic rocks, and agaves on the rim.
// Pure TS (no three.js); art/trees.ts draws them. P6 owns and tunes this file.

import type { SceneryKit } from '../types';
import { Simplex } from '../../core/rng';
import { smoothstep } from '../../core/math';
import { distAny } from './roadGrid';
import { inSiteMask } from './places';

export const SCENERY_KINDS = ['olive', 'cypress', 'pine', 'shrub', 'rock', 'agave'];

/** Footprint radius at scale 1 (canopy, not trunk). */
export const KIND_RADIUS: Record<string, number> = {
  olive: 2.9, cypress: 0.95, pine: 5.2, shrub: 1.3, rock: 1.6, agave: 1.3,
};

/** TV-camera blockers: [radius, y0, y1] at scale 1. */
export const KIND_BANDS: Record<string, [number, number, number][]> = {
  olive: [[0.4, 0, 2], [2.6, 2, 5.5]],
  cypress: [[0.9, 0, 11]],
  pine: [[0.4, 0, 6], [4.2, 6, 10]],
  shrub: [[1.2, 0, 1.3]],
  rock: [[1.4, 0, 1.1]],
  agave: [[1.0, 0, 1.3]],
};

const nGrove = new Simplex(9011), nScrub = new Simplex(7723), nRocky = new Simplex(5531);
const TREE_KINDS = new Set(['olive', 'cypress', 'pine']);

/** What grows here (ATMOSPHERE 3.2 with CITY.md 9.1's changes): the kind only, or null. */
export function pick(biome: string, x: number, z: number, h: number, slope: number, rnd: number): string | null {
  if (inSiteMask(x, z)) return null;
  const roadDist = distAny(x, z);
  const grove = nGrove.noise(x * 0.0065, z * 0.0065) * 0.5 + 0.5;
  const scrub = nScrub.noise(x * 0.021, z * 0.021) * 0.5 + 0.5;
  const rocky = smoothstep(0.12, 0.35, slope) + (nRocky.noise(x * 0.03, z * 0.03) > 0.45 ? 0.35 : 0);
  let o = 0, c = 0, p = 0, b = 0, r = 0, a = 0, none = 1;
  switch (biome) {
    case 'olive': o = 0.3 + 0.95 * smoothstep(0.35, 0.65, grove); b = 0.22 + 0.2 * scrub; r = 0.05 + 0.3 * rocky; none = 0.9; break;
    case 'scrub': b = 0.8 + 0.4 * scrub; r = 0.15 + 0.5 * rocky; p = 0.55 * smoothstep(0.66, 0.85, grove); none = 1.0; break;
    case 'plateau': b = 0.45 + 0.3 * scrub; r = 0.2 + 0.4 * rocky; a = 0.1; none = 1.6; break;
    case 'caldera': b = 0.25; r = 0.2 + 0.3 * rocky; a = 0.2; none = 2.4; break;
    case 'rock': b = 0.25 + 0.2 * scrub; r = 0.35 + 0.4 * rocky; none = 2.2; break;
    case 'town': c = 0.22; b = 0.3; none = 3.2; break;
    case 'village': b = 0.35; a = 0.12; none = 4.0; break;
    case 'beach': r = 0.06; none = 3; break;
    default: return null;
  }
  // change 3: fewer shrubs, rocks and agaves; change 4: rocks only on rock, caldera and scrub
  b *= 0.7; r *= 0.7; a *= 0.5;
  if (biome !== 'rock' && biome !== 'caldera' && biome !== 'scrub') r = 0;
  if (slope > 0.45) { o = c = p = 0; b *= 0.3; a *= 0.5; }
  if (h < 2.4) { o = c = p = b = a = 0; r *= 0.6; none += 1; }
  if (roadDist < 12) { o *= 0.5; p *= 0.5; }
  let u = rnd * (o + c + p + b + r + a + none);
  const kind = (u -= o) < 0 ? 'olive' : (u -= c) < 0 ? 'cypress' : (u -= p) < 0 ? 'pine'
    : (u -= b) < 0 ? 'shrub' : (u -= r) < 0 ? 'rock' : (u -= a) < 0 ? 'agave' : null;
  // change 2: the far band keeps trees only
  if (!kind || (roadDist >= 150 && !TREE_KINDS.has(kind))) return null;
  return kind;
}

export const scenery: SceneryKit = {
  kinds: SCENERY_KINDS,
  radius: KIND_RADIUS,
  shadowless: ['shrub', 'agave'],
  bands: KIND_BANDS,
  pick,
  scale(kind, v) {
    return kind === 'shrub' ? 0.65 + v * 0.8 : kind === 'rock' ? 0.45 + v * 1.4 : kind === 'agave' ? 0.7 + v * 0.6
      : kind === 'cypress' ? (0.78 + v * 0.5) * (0.9 + v * 0.45) : 0.78 + v * 0.5;
  },
  // change 7: on a slope a flat base set at its centre's height hangs off the downhill side, so rocks,
  // shrubs and agaves settle into the face by its steepness
  drop(kind, scale, slope) {
    if (kind === 'rock') return (0.3 + 0.9 * slope) * scale;
    if (kind === 'shrub') return 0.2 + 0.65 * slope * scale;
    if (kind === 'agave') return 0.1 + 0.6 * slope * scale;
    return 0.3 + 1.5 * slope;
  },
};
