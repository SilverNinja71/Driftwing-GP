// The dawn haze over the caldera water is Tier 2 (CITY.md 10.3): in Tier 1 this is an empty extra.

import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { emptyExtra } from './site';

export function mist(_track: Track, _ctx: ExtrasContext): CityExtra {
  return emptyExtra('greece-mist');
}
