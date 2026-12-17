// Venice's kit: its trees, its props (searched and fixed, the check-only landmarks among them) and
// its barrier colours. Pure TS (no three.js): the placer, scripts/check-world.ts and the tests read
// it; art.ts draws it. Composed from the layout modules each package owns.

import type { Track } from '../../world/track';
import type { CityKit, FixedProp, PropWant } from '../types';
import { SCENERY } from './trees';
import { CHECK_SIZES, landmarkChecks } from './checks';
import { fabricChecks } from './fabricLayout';
import { WATERFRONT_SIZES, waterfrontFixed, waterfrontWants } from './waterfrontLayout';
import { FURNITURE_SIZES, furnitureFixed, furnitureWants } from './furniture';
import { racedayFixed } from './raceday';

export const kit: CityKit = {
  scenery: SCENERY,
  props: {
    sizes: { ...CHECK_SIZES, ...FURNITURE_SIZES, ...WATERFRONT_SIZES },
    wants: (track: Track): PropWant[] => [...furnitureWants(track), ...waterfrontWants(track)],
    fixed: (track: Track): FixedProp[] => [
      ...landmarkChecks(track), ...fabricChecks(track), ...waterfrontFixed(track),
      ...furnitureFixed(track), ...racedayFixed(track),
    ],
    brands: [],
  },
  barriers: {
    // Istrian stone on the causeway, the quays and the bridges; timber on the Ponte di Legno's
    // detour; plain concrete at the mainland start
    stone: { colour: '#e7e0d0', cap: '#cfc6b2' },
    wood: { colour: '#6b4a2e' },
    concrete: { colour: '#b9b2a5' },
  },
};
