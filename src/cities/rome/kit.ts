// Rome's kit: the scenery (trees.ts), the props check-world holds Rome to (checkProps.ts) and the
// barrier colours. Pure TS (no three.js).

import type { Track } from '../../world/track';
import type { CityKit } from '../types';
import { scenery } from './trees';
import { checkProps, palazzi, lampPosts, PALAZZO, LAMP } from './checkProps';
import { furnitureWants } from './furniture';
import { APPARATO, AQUEDUCT_ARCH, FABRICIO_UNDERPASS, LANDMARKS_AT, VEXILLUM } from './places';

const sizes: Record<string, { radius: number; height: number }> = {
  'rome-palazzo-a': { radius: PALAZZO.radius, height: PALAZZO.height },
  'rome-palazzo-b': { radius: PALAZZO.radius, height: PALAZZO.height },
  'rome-lamppost': { radius: LAMP.radius, height: LAMP.height },
  'rome-nasone': { radius: 0.4, height: 1.2 },
  'rome-bollard': { radius: 0.35, height: 0.8 },
  'rome-umbrella': { radius: 1.6, height: 3 },
  'rome-scooter': { radius: 1.0, height: 1.2 },
};
for (const lm of LANDMARKS_AT) sizes[lm.kind] = { radius: 12, height: lm.height };
for (const a of [APPARATO, AQUEDUCT_ARCH, FABRICIO_UNDERPASS, VEXILLUM]) sizes[a.kind] = { radius: a.radius, height: a.height };

export const kit: CityKit = {
  scenery,
  props: {
    sizes,
    wants: (t: Track) => furnitureWants(t),
    fixed: (t: Track) => [...checkProps(t), ...palazzi(t), ...lampPosts(t)],
  },
  barriers: {
    stone: { colour: '#E8DCC4', cap: '#D2C4A6' },
    wood: { colour: '#9A6B3F' },
    concrete: { colour: '#BDB6A8', cap: '#D8CCB0' },
  },
};
