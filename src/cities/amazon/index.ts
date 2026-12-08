// Amazon: Sumaúma Falls. An invented rainforest place on a wide brown river: a floodplain of
// creeks, a lagoon and a flooded forest, an escarpment, and a plateau from which a waterfall drops
// into a round gorge under a giant kapok, the Mother Tree. Every route, event, bridge and ruin has
// an invented name; nothing real is copied.

import type { CityDef } from '../types';
import { ROUTES, ROUTE_ORDER } from './routes';
import { EVENTS, CHAMPIONSHIPS, FIRST_EVENT } from './events';
import { RADIO } from './radio';
import { kit } from './kit';
import { land } from './land';
import { SKY } from './sky';
import { audio } from './audio';

export const amazon: CityDef = {
  id: 'amazon',
  name: 'Amazon',
  place: 'Sumaúma Falls',
  tagline: 'Climb out of the rainforest and leap the falls',
  // the title hero: past the car's right flank, aimed high, up the creek to the falls (CITY.md 5.3, E8)
  title: { side: 1, lookUp: 1.3 },
  land,
  routes: ROUTES,
  routeOrder: ROUTE_ORDER,
  events: EVENTS,
  championships: CHAMPIONSHIPS,
  firstEvent: FIRST_EVENT,
  radio: RADIO,
  sky: SKY,
  // the silty main river: brown, a light breeze, calm in the still mornings and nights
  water: { colour: '#6b4a2a', wind: 0.25, calm: 0.15 },
  kit,
  audio,
  credits: [['Sumaúma Falls', 'Rainforest, river, falls, ruins and creatures generated from the route data']],
};
