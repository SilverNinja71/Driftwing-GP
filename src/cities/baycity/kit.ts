// The bay city's kit: what grows where (trees.ts), the check-only landmarks and crowd stands
// (checks.ts), the lamp posts and palms (lamps.ts, furniture.ts), and the barriers' colours. Pure TS (no three.js).

import type { CityKit } from '../types';
import { scenery } from './trees';
import { checkProps, CHECK_SIZES } from './checks';
import { lampPosts } from './lamps';
import { palms, FURNITURE_SIZES } from './furniture';

export const kit: CityKit = {
  scenery,
  props: {
    sizes: { ...CHECK_SIZES, ...FURNITURE_SIZES },
    wants: () => [],
    fixed: (t) => [...checkProps(t), ...lampPosts(t), ...palms(t)],
  },
  barriers: {
    concrete: { colour: '#c9c4ba', cap: '#b5402c' },
    stone: { colour: '#8c8f93' },
    wood: { colour: '#8a7660' },
    guardrail: { colour: '#9aa3a8' },
  },
};
