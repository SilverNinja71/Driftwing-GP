// The gameplay area's fixed props, lights and zone lamps (CITY.md §8.1-8.5). Package P8 owns this
// file; this is P1's stub with the §4 contract signatures. Pure TS (no three.js).

import type { Track } from '../../../world/track';
import type { FixedProp } from '../../types';
import type { Light } from '../lights';
import type { Spot } from '../places';

/** The footprints of everything the area's zones draw (kinds 'ww-<piece>'), arches over the road. */
export function fixed(_track: Track): FixedProp[] {
  return [];
}

/** Every light the halos draw in this area. */
export function lights(_track: Track): Light[] {
  return [];
}

/** Where the area has lamps (§8.1's spots), for the zone and lights(). */
export function lamps(_track: Track): Spot[] {
  return [];
}
