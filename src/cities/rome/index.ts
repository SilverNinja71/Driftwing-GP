// Rome: the Eternal City at golden hour. The Fori avenue with the great arena at its end, the white
// monument over Piazza Venezia, a tunnel under the Capitoline, the Tiber between high stone quays,
// the Circus as a chariot straight and the aqueduct's arches at San Gregorio. Real places keep
// their names; every route, event and title is invented, and no monument is named in the game.

import type { CityDef } from '../types';
import { ROUTES, ROUTE_ORDER } from './routes';
import { EVENTS, CHAMPIONSHIPS, FIRST_EVENT } from './events';
import { RADIO } from './radio';
import { kit } from './kit';
import { land } from './land';
import { audio } from './audio';
import { BACKDROP, ROME_TINTS, WATER } from './sky';
import { N } from './names';

export const rome: CityDef = {
  id: 'rome',
  name: N.city,
  place: N.place,
  tagline: N.tagline,
  land,
  routes: ROUTES,
  routeOrder: ROUTE_ORDER,
  events: EVENTS,
  championships: CHAMPIONSHIPS,
  firstEvent: FIRST_EVENT,
  radio: RADIO,
  sky: { keys: ROME_TINTS, fogScale: 0.85 },
  water: WATER,
  backdrop: BACKDROP,
  kit,
  audio,
  credits: N.credits,
};
