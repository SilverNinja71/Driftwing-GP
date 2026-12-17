// The bay city's atmosphere (CITY.md 10.2-10.4): the marine layer (the fog deck on every preset and
// the sheets on Medium and up), the East Bay hills on the horizon, and the squall's rain. Built for
// both routes: the strait's fog and the far hills show from the waterfront as well as from the deck.
// Three draws at most (the deck with its sheets and the wisps, band, rain); with the sea lions
// four (the birds ride in the crowd's draw, crowd.ts).

import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { fogExtras } from './fog';
import { horizonExtras } from './horizon';
import { rainExtras } from './rain';
import { lifeExtras } from './life';

export function atmosphereExtras(track: Track, ctx: ExtrasContext): CityExtra[] {
  return [...fogExtras(track, ctx), ...horizonExtras(track, ctx), ...rainExtras(track, ctx), ...lifeExtras(track, ctx)];
}
