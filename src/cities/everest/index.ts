// Everest: Chomolungma, High Himalaya. The only white world in the tour and the only one above the
// clouds: a cloud deck at y 60 replaces the sea, the massif stands 6 km north of the start, and the
// sprint climbs out of the valley, through an ice cave and out of the mountain through the Sky Gate.
// Every name we built is invented: no real monastery, expedition, person or flag is named or copied.

import type { CityDef } from '../types';
import { EVEREST_LAND } from './land';
import { ROUTES, ROUTE_ORDER } from './routes';
import { EVENTS, CHAMPIONSHIPS, FIRST_EVENT } from './events';
import { RADIO } from './radio';
import { SKY_KEYS } from './sky';
import { kit } from './kit';
import { audio } from './audio';

export const everest: CityDef = {
  id: 'everest',
  name: 'Everest',
  place: 'Chomolungma',
  tagline: 'Race up the roof of the world and fly out of the mountain',
  land: EVEREST_LAND,
  routes: ROUTES,
  routeOrder: ROUTE_ORDER,
  events: EVENTS,
  championships: CHAMPIONSHIPS,
  firstEvent: FIRST_EVENT,
  radio: RADIO,
  // the Drive title shot on the basecamp: the road's left, aimed high, so the Lantern stands behind the car (GAMEPLAY 8)
  title: { route: 'everest-basecamp', side: -1, lookUp: 1.2 },
  sky: { keys: SKY_KEYS, fogScale: 1 },
  water: { colour: '#2fa3b0', wind: 0.25, calm: 0.05 },
  kit,
  audio,
  credits: [['Chomolungma', 'Terrain, roads, monastery, camp, glacier and ice cave generated from the route data']],
};
