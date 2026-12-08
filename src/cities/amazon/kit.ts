// Sumaúma Falls' kit: what grows where (trees.ts, P6), the check-only landmark entries (checks.ts),
// the river's props (riverside.ts, P5) and the barriers' colours. Pure TS (no three.js): the
// placer, scripts/check-world.ts and the tests read it; art.ts draws it.

import type { CityKit } from '../types';
import { scenery } from './trees';
import { CHECK_SIZES, checkProps } from './checks';
import { RIVER_SIZES, riverFixed, riverWants } from './riverside';

export const kit: CityKit = {
  scenery,
  props: {
    sizes: { ...CHECK_SIZES, ...RIVER_SIZES },
    wants: (t) => riverWants(t),
    fixed: (t) => [...checkProps(t), ...riverFixed(t)],
  },
  barriers: { wood: { colour: '#6a5038', cap: '#5a4430' }, stone: { colour: '#8f8577', cap: '#55703a' } },
};
