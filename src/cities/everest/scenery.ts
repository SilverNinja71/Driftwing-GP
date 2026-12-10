// Everest's scenery: the six kinds that grow or lie beside the roads, and where each goes (CITY.md 9,
// ATMOSPHERE 3.1-3.2; `pick` ported from docs/cities/everest/atmo/scatter.ts).
//
// Kind names: the shared float test holds kinds named `rock` and `shrub` to the drawn ground, so
// ATMOSPHERE's `boulder` is `rock` and the dwarf juniper is `shrub` (DECISIONS.md, P6). The others keep
// their names: `rhodo`, `tussock`, `serac`, `snowrock`. Pure TS.

import type { SceneryKit } from '../types';
import { hash2 } from '../../core/rng';
import { inTunnelFootprint } from './routes';
import { groundHeight } from './terrain';
import { CAMP_RECT } from './places';

/** The dev switch for measuring Everest's share of a frame (CITY.md 12.1): with
 *  VITE_EVEREST_BARE=1 at build time nothing is scattered. Inert in every normal build and in Node. */
const BARE = (import.meta as any).env?.VITE_EVEREST_BARE === '1';

/** ATMOSPHERE's name for each of Everest's kinds. */
export const KIND_SOURCE = { rock: 'boulder', shrub: 'juniper', rhodo: 'rhodo', tussock: 'tussock', serac: 'serac', snowrock: 'snowrock' } as const;
export type EverestKind = keyof typeof KIND_SOURCE;

/** The order the prototype's weights are drawn in (it decides which kind a pick lands on). */
const ORDER: EverestKind[] = ['shrub', 'rhodo', 'tussock', 'rock', 'serac', 'snowrock'];

/** Below this nothing grows: the cloud deck (y 60) hides it. */
export const SCATTER_MIN_Y = 62;
/** The pasture's far half (CITY.md 12.3): the pasture runs from z +200 to -560, and north of this line
 *  (the scenery's 160 m cell line nearest its middle) it grows no rhodo and no juniper. */
export const PASTURE_CUT_Z = -160;
/** P7's budget cuts (CITY.md 12.3, DECISIONS P7), on in the game. ATMOSPHERE 3.3's count table predates
 *  them, so P6's count test turns them off while it compares. */
export const CUTS = { pasture: true, farSnow: true, snowLine: true, moraineGrass: true, iceOnly: true };
/** Where boulders become snowrocks (P7's cut; ATMOSPHERE blends them across y 260-330). */
export const SNOW_LINE = 295;
/** The engine's far band starts here (sceneryLayout.ts BANDS). */
export const FAR_BAND = 150;

const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** A smooth value noise for patches, -1..1 (as the prototype). */
function vn(x: number, z: number, f: number) {
  const X = x * f, Z = z * f, ix = Math.floor(X), iz = Math.floor(Z), fx = X - ix, fz = Z - iz;
  const s = (t: number) => t * t * (3 - 2 * t), h = (a: number, b: number) => hash2(a, b) * 2 - 1;
  const a = h(ix, iz), b = h(ix + 1, iz), c = h(ix, iz + 1), d = h(ix + 1, iz + 1);
  return a + (b - a) * s(fx) + (c - a) * s(fz) + (a - b - c + d) * s(fx) * s(fz);
}

/** Steep ground, plus rocky noise patches. */
const rocky = (x: number, z: number, slope: number) => ss(0.25, 0.6, slope) + (vn(x - 211, z + 97, 0.03) > 0.45 ? 0.35 : 0);

/** Inside base camp's tent rectangle. */
export const inCamp = (x: number, z: number) => x >= CAMP_RECT.x0 && x <= CAMP_RECT.x1 && z >= CAMP_RECT.z0 && z <= CAMP_RECT.z1;

// one weights record, reused (pick allocates nothing)
const w: Record<EverestKind, number> = { shrub: 0, rhodo: 0, tussock: 0, rock: 0, serac: 0, snowrock: 0 };

/** What grows here (ATMOSPHERE 3.2's weights and rules, CITY.md 9.2). `roadDist` is E16's seventh
 *  argument; without it the far band keeps the near weights. */
export function pickKind(biome: string, x: number, z: number, h: number, slope: number, r: number, roadDist?: number): EverestKind | null {
  if (BARE) return null;
  if (h < SCATTER_MIN_Y) return null;
  // the cave's floor, under the lid (the cheap box test first; groundHeight only inside it)
  if (inTunnelFootprint(x, z) && h < groundHeight(x, z) - 0.3) return null;
  const high = ss(260, 330, h); // above about y 300 boulders wear snow: snowrock replaces boulder
  const far = roadDist !== undefined && roadDist >= FAR_BAND;
  w.shrub = w.rhodo = w.tussock = w.rock = w.serac = w.snowrock = 0;
  let none = 1;
  // the patch, clump and rocky noises, each computed only for the biomes that read it
  switch (biome) {
    case 'pasture': {
      const patch = vn(x, z, 0.012) * 0.5 + 0.5, clump = vn(x + 517, z - 233, 0.02) * 0.5 + 0.5;
      w.tussock = 0.7; w.shrub = 0.3 * ss(0.35, 0.7, patch) + 0.05; w.rhodo = 0.6 * ss(0.7, 0.88, clump); w.rock = 0.08 + rocky(x, z, slope) * 0.25; none = 1.2;
      // CITY.md 12.3's first two cuts (P7, the windhorse grid's share): in the pasture's far half no rhodo,
      // and the juniper's weight goes to the tussock, so those scenery cells draw two kinds fewer
      if (CUTS.pasture && z < PASTURE_CUT_Z) { w.tussock += w.shrub; w.shrub = 0; w.rhodo = 0; }
      break;
    }
    // P7 (Yak Bends Drift's frame): the moraine grows stones only, no tussock (one kind fewer per cell)
    case 'moraine': w.rock = 0.2 + rocky(x, z, slope) * 0.3; w.tussock = !CUTS.moraineGrass && z > -1150 ? 0.14 * (vn(x, z, 0.012) * 0.5 + 0.5) : 0; none = 1.6; break;
    case 'tarn': w.tussock = 0.4; w.rock = 0.2; none = 1.0; break;
    // P7 (Starlight's frame): the glacier and the ice cap hold ice blocks only; the snowrock's weight goes
    // to the serac (one kind fewer per cell)
    case 'glacier': w.serac = 0.15 + 0.3 * ss(0.6, 0.85, vn(x, z, 0.012) * 0.5 + 0.5); w.snowrock = 0.1; if (CUTS.iceOnly) { w.serac += 0.1; w.snowrock = 0; } none = 1.6; break;
    case 'icefall': w.serac = 1.2; none = 0.6; break;
    case 'crevasse': w.serac = 0.45; none = 1.0; break;
    case 'icecap': w.serac = 0.15; w.snowrock = 0.12; if (CUTS.iceOnly) { w.serac = 0.27; w.snowrock = 0; } none = 1.6; break;
    case 'snow': w.snowrock = 0.22 + rocky(x, z, slope) * 0.25; none = 1.6; break;
    case 'rock': w.rock = 0.2 + rocky(x, z, slope) * 0.25; none = 1.6; break;
    case 'rift': w.snowrock = 0.25; w.serac = 0.08; none = 1.4; break;
  }
  if (high > 0) {
    // P7 (Starlight's frame): boulders turn to snowrocks at one snow line (y 295) instead of across the
    // whole 260-330 band, so fewer cells hold both kinds; the small kinds still fade across the band
    const stone = CUTS.snowLine ? (h >= SNOW_LINE ? 1 : 0) : high;
    w.snowrock += w.rock * stone; w.rock *= 1 - stone; w.tussock *= 1 - high; w.shrub *= 1 - high; w.rhodo *= 1 - high;
  }
  if (slope > 0.8) { w.shrub = w.rhodo = w.tussock = 0; w.serac *= 0.4; }
  if (far) {
    w.shrub = w.rhodo = w.tussock = 0; w.rock *= 0.6; w.snowrock *= 0.6; none += 0.4;
    // P7 (the High grid's share, DECISIONS): the far band's stones are all snow-capped, so each far cell
    // draws one stone kind instead of two
    // and (Yak Bends and Starlight's frames) the far ice blocks too: one kind in every far cell
    if (CUTS.farSnow) { w.snowrock += w.rock + w.serac; w.rock = 0; w.serac = 0; }
  }
  // base camp's tent rectangle: boulders only, at a third of the weight
  if (inCamp(x, z)) { w.shrub = w.rhodo = w.tussock = w.serac = w.snowrock = 0; w.rock /= 3; }
  let total = none;
  for (const k of ORDER) total += w[k];
  let u = r * total;
  for (const k of ORDER) if ((u -= w[k]) < 0) return k;
  return null;
}

/** Scale ranges (ATMOSPHERE 3.1): near band low and high, far band low and high. */
const SCALE: Record<EverestKind, [number, number, number, number]> = {
  shrub: [0.7, 1.5, 0.7, 1.5],
  rhodo: [0.6, 1.3, 0.6, 1.3],
  tussock: [0.6, 1.4, 0.6, 1.4],
  rock: [0.45, 1.85, 1.2, 2.6],
  serac: [0.8, 2.6, 0.8, 4.0], // far: blocks 2.4-12 m tall
  snowrock: [0.6, 2.2, 1.2, 3.0],
};

export const SCENERY: SceneryKit = {
  kinds: ['rock', 'shrub', 'rhodo', 'tussock', 'serac', 'snowrock'],
  radius: { rock: 1.6, shrub: 1.4, rhodo: 1.0, tussock: 0.5, serac: 1.6, snowrock: 2.0 },
  shadowless: ['shrub', 'rhodo', 'tussock'],
  bands: {
    rock: [[1.3, 0, 1.4]],
    serac: [[1.2, 0, 3.2]],
    snowrock: [[1.6, 0, 1.2]],
  },
  pick: pickKind,
  scale(kind, v, far) {
    const s = SCALE[kind as EverestKind];
    return far ? s[2] + (s[3] - s[2]) * v : s[0] + (s[1] - s[0]) * v;
  },
  drop(kind, scale, slope) {
    if (kind === 'rock' || kind === 'serac' || kind === 'snowrock') return (0.3 + 0.75 * slope) * scale;
    return 0.2 + 0.6 * slope * scale;
  },
};
