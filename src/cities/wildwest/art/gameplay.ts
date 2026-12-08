// The gameplay art's extra pieces (CITY.md §4, §9-12). Package P8 owns this file; this is P1's
// stub with the §4 contract signature.

import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';

export function extras(_track: Track, _ctx: ExtrasContext): CityExtra[] {
  return [];
}
