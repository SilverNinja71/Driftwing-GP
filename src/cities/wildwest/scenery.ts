// Sundown Mesas' scenery kit (CITY.md §10). Package P6 owns this file; this is P1's stub: one
// kind, scrub, picked on desert ground at 5 % (D33), so both routes place more than minItems.

import type { SceneryKit } from '../types';

export const SCENERY_KINDS = ['scrub'];

export const scenery: SceneryKit = {
  kinds: SCENERY_KINDS,
  radius: { scrub: 0.9 },
  shadowless: ['scrub'],
  bands: { scrub: [] },
  pick: (biome, _x, _z, _h, _slope, r) => (biome === 'desert' && r < 0.05 ? 'scrub' : null),
  scale: (_kind, v) => 0.6 + 0.9 * v,
  drop: (_kind, scale) => 0.1 * scale,
  minItems: 300,
};
