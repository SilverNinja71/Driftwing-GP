// New York's kit: the engine scenery (trees.ts), the check props (checks.ts) and the barrier
// colours. Street furniture is merged into the city's own tiles, not placed through the prop path.

import type { CityKit } from '../types';
import { SCENERY } from './trees';
import { CHECK_SIZES, checkProps } from './checks';

export { SCENERY };

export const kit: CityKit = {
  scenery: SCENERY,
  props: { sizes: CHECK_SIZES, wants: () => [], fixed: checkProps, brands: [] },
  barriers: {
    concrete: { colour: '#8c8984', cap: '#a7a39b' },
    guardrail: { colour: '#7c848a' },
    stone: { colour: '#6e6a63', cap: '#8a857c' },
  },
};
