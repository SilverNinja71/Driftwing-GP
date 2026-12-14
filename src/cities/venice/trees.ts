// Venice's scenery: the broadleaf `tree` (CITY.md §10.1, ATMOSPHERE §3.1–3.2), low clipped `shrub`s and
// pale Istrian `rock`s (blocks of stone), and the fixed cypress groups (§10.2, ATMOSPHERE §3.3). Pure TS
// (no three.js). P6's file.
//
// Venice is stone and water, so its green is rare: the gardens, the villa's park, the mainland's
// groves, the Lido and the islets, and the edges of Campo San Polo. Nothing grows in the fabric, on
// the quays or on the water, so nothing ever stands inside a palazzo. Campo dei Remi's four planes
// and the Giardini del Molo's rows are exact props (furniture.ts), so the trees keep out of both.
//
// The shrubs and stones are a departure from §10.1's single kind (the lead's call, 8 December): the
// engine's shared scenery tests ask every route for over 1000 scattered items and for rocks and
// shrubs near the road. They fill the gardens under the trees, stand as clipped bushes and stone
// blocks along the open squares' edges (never their middles), and dot the mainland and the islands.

import type { Track } from '../../world/track';
import type { SceneryKit } from '../types';
import type { ClearItem } from './checks';
import { nearWater } from './land';
import { LM, OPEN_ZONES, VOLO_LINES, inLm, voloDist, type Zone } from './places';

/** Footprint radius of the tree at scale 1 (its canopy). */
export const TREE_RADIUS = 3.2;

const SAN_POLO = OPEN_ZONES.find((o) => o.name === 'Campo San Polo') as Zone;
const REMI = OPEN_ZONES.find((o) => o.name === 'Campo dei Remi') as Zone;

const inZone = (o: Zone, x: number, z: number) => x >= o.x0 && x <= o.x1 && z >= o.z0 && z <= o.z1;
const edgeDist = (o: Zone, x: number, z: number) => Math.min(x - o.x0, o.x1 - x, z - o.z0, o.z1 - z);

/** The mainland's plane groves (the same field as the land's tree density). */
export const inGrove = (x: number, z: number) => Math.sin(x * 0.011 + 1.3) * Math.sin(z * 0.013 - 0.4) > 0.45;

/** Footprint radius of a shrub and of a stone block at scale 1. */
export const SHRUB_RADIUS = 0.9, ROCK_RADIUS = 0.6;
/** The open squares' edge band where shrubs and stone blocks stand (m from the zone's edge). */
export const CAMPO_EDGE = 6;

/** Keep the scatter well clear of every Volo line (CLEAR's 12.6 m plus the largest crown). */
const VOLO_KEEP = 12.6 + TREE_RADIUS * 1.45 + 0.5;

/** Weighted pick: tree below `t`, shrub below `s`, stone below `k`, else nothing. */
const by = (r: number, t: number, s: number, k: number) => (r < t ? 'tree' : r < s ? 'shrub' : r < k ? 'rock' : null);

/** What grows here (ATMOSPHERE §3.2 for the trees): `r` is the placer's 0..1 pick, so each biome's
 *  share is its density. Only `campo`, `garden`, `park`, `mainland`, `lido` and `islet` grow anything. */
export function pickTree(biome: string, x: number, z: number, _h: number, _slope: number, r: number): string | null {
  if (biome === 'fabric' || biome === 'quay' || biome === 'canal' || biome === 'lagoon') return null;
  if (VOLO_LINES.some((l) => voloDist(l, x, z) < VOLO_KEEP)) return null;
  // nothing on the brink of a quay wall or a shore, where a flat base would hang over the water
  if (nearWater(x, z, 5)) return null;
  switch (biome) {
    case 'garden':
      // the Giardini del Molo's rows are exact props: only shrubs between them
      if (inLm(LM.GR, x, z, 2)) return z > LM.GR.z + 12 ? null : by(r, 0, 0.9, 0.95); // not under the pergola
      return by(r, 0.6, 0.97, 1);
    case 'park': return by(r, 0.18, 0.4, 0.42);
    case 'mainland': return by(r, inGrove(x, z) ? 0.3 : 0.03, 0.2, 0.23);
    case 'lido': case 'islet': return by(r, 0.45, 0.7, 0.76);
    case 'campo': {
      const o = OPEN_ZONES.find((zz) => inZone(zz, x, z));
      if (!o) return null;
      const edge = edgeDist(o, x, z);
      // Campo San Polo's trees at its edges; Campo dei Remi's planes are exact props
      if (o === SAN_POLO && edge < 5 && r < 0.5) return 'tree';
      // the paved squares and quays stay bare (the Piazza, the Piazzetta, the Riva, the Zattere, the
      // Punta); only the two neighbourhood campi have a few planters and stone blocks at their edges
      if (o !== SAN_POLO && o !== REMI) return null;
      if (edge >= CAMPO_EDGE) return null;
      return by(r, 0, o === REMI ? 0.3 : 0.4, o === REMI ? 0.35 : 0.45);
    }
    default: return null;
  }
}

/** The species, from the placer's 0..1 variation: plane (60 %), lime or horse chestnut (28 %),
 *  fig or mulberry (12 %). */
export function species(v: number): 'plane' | 'lime' | 'fig' {
  return v < 0.6 ? 'plane' : v < 0.88 ? 'lime' : 'fig';
}

/** A tree's scale by species (ATMOSPHERE §3.1): plane 1.0–1.3, lime 0.85–1.1, fig 0.6–0.75. */
export function treeScale(v: number): number {
  const s = species(v);
  if (s === 'plane') return 1.0 + (v / 0.6) * 0.3;
  if (s === 'lime') return 0.85 + ((v - 0.6) / 0.28) * 0.25;
  return 0.6 + ((v - 0.88) / 0.12) * 0.15;
}

export const SCENERY: SceneryKit = {
  // a city of stone squares and canals: the circuit places about 490 at full density, the sprint 2,200
  minItems: 400,
  kinds: ['tree', 'shrub', 'rock'],
  radius: { tree: TREE_RADIUS, shrub: SHRUB_RADIUS, rock: ROCK_RADIUS },
  shadowless: ['shrub', 'rock'],
  // the trunk, then the crown; a bush; a block (art/nature/trees.ts's shapes at scale 1)
  bands: { tree: [[0.4, 0, 3], [3.0, 2.6, 10]], shrub: [[0.85, 0, 1.25]], rock: [[0.55, 0, 0.55]] },
  pick: pickTree,
  scale(kind, v, far) {
    if (kind === 'shrub') return 0.8 + v * 0.35;
    if (kind === 'rock') return 0.75 + v * 0.5;
    return treeScale(v) * (far ? 1.1 : 1);
  },
  // a flat base set at its centre's height: shrubs and blocks settle a little into any slope
  drop: (kind, scale, slope) => (kind === 'tree' ? 0.2 : kind === 'shrub' ? 0.1 + 0.6 * slope * scale : (0.06 + 0.6 * slope) * scale),
};

// ---- the cypresses (ATMOSPHERE §3.3) ----

/** A fixed cypress group: centre, spread, count, the tallest tree's height (m), its detail (0 near,
 *  1 seen from afar) and every tree's spot [x, z, height]. */
export interface CypressGroup {
  name: string; x: number; z: number; r: number; count: number; h: number; lod: 0 | 1;
  spots: [number, number, number][];
}

/** A cypress's crown radius per metre of height (an 11 m tree is about 2.6 m across the waist). */
export const CYPRESS_RADIUS_PER_M = 0.12;

/** Deterministic 0..1 from two numbers. */
function h01(a: number, b: number) {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function avenue(): [number, number, number][] {
  // two rows at x -2606 and -2594, every 9 m from the villa's north front (z -586) to z -685
  const out: [number, number, number][] = [];
  for (const x of [-2606, -2594]) for (let k = 0; k < 12; k++) out.push([x, -586 - 9 * k, 10.5 + h01(x, k) * 1.5]);
  return out;
}

function ring(cx: number, cz: number, r: number, n: number, h: number, seed: number): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + seed;
    out.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r, h * (0.82 + h01(seed * 10, k) * 0.18)]);
  }
  return out;
}

/** A loose clump within `r` of a centre: a sunflower spiral, so no two trees overlap. */
function clump(cx: number, cz: number, r: number, n: number, h: number, seed: number): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (let k = 0; k < n; k++) {
    const d = r * Math.sqrt((k + 0.5) / n), a = k * 2.39996 + seed;
    out.push([cx + Math.cos(a) * d, cz + Math.sin(a) * d, h * (0.78 + h01(seed * 7, k) * 0.22)]);
  }
  return out;
}

function group(name: string, x: number, z: number, r: number, lod: 0 | 1, spots: [number, number, number][]): CypressGroup {
  return { name, x, z, r, count: spots.length, h: Math.max(...spots.map((s) => s[2])), lod, spots };
}

/** The four groups: Villa Brentella's avenue 24, Isola del Faro 14, the Giudecca 10, San Giorgio 6. */
export const CYPRESSES: CypressGroup[] = [
  group('Villa Brentella avenue', -2600, -635.5, 50, 0, avenue()),
  group('Isola del Faro', -2050, -770, 30, 0, [
    ...ring(-2050, -770, 28, 12, 10, 0.3),
    // two by the lighthouse, on the islet's east point
    [-2018, -779, 9.5], [-2018, -761, 9],
  ]),
  group('the Giudecca gardens', -460, 491, 150, 1, [
    ...clump(-600, 495, 7, 5, 8.5, 1), ...clump(-320, 488, 7, 5, 8.5, 2),
  ]),
  group('San Giorgio cloister', 230, 465, 12, 1, clump(230, 465, 10, 6, 8, 3)),
];

/** Every cypress, for the clearance rules. */
export function cypressItems(): ClearItem[] {
  return CYPRESSES.flatMap((g) => g.spots.map(([x, z, h], k) => ({
    name: `cypress (${g.name} ${k})`, x, z, r: h * CYPRESS_RADIUS_PER_M, h,
  })));
}

/** Everything trees.ts places, for the clearance rules: the cypresses (the scatter keeps its own
 *  clearance in the engine's placer). */
export function clearItems(_track: Track): ClearItem[] {
  return cypressItems();
}
