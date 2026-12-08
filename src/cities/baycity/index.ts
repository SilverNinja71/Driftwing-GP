// The bay city: San Francisco, Lantern Hill & the Strait. A hilly city on a bay, pastel Victorian
// rows stepping up very steep streets, a waterfront of piers and drawbridges, and a red suspension
// bridge over the strait (an original design, never named) with the marine layer rolling in under
// its deck. Every route, event, district and landmark name is invented.

import type { CityDef } from '../types';
import { ROUTES, ROUTE_ORDER } from './routes';
import { EVENTS, CHAMPIONSHIPS, FIRST_EVENT } from './events';
import { RADIO } from './radio';
import { kit } from './kit';
import { land } from './land';
import { SKY, BACKDROP } from './sky';
import { audio } from './audio';

export const baycity: CityDef = {
  id: 'baycity',
  name: 'San Francisco',
  place: 'Lantern Hill & the Strait',
  tagline: 'Above the fog. Down the hills.',
  land,
  routes: ROUTES,
  routeOrder: ROUTE_ORDER,
  events: EVENTS,
  championships: CHAMPIONSHIPS,
  firstEvent: FIRST_EVENT,
  radio: RADIO,
  sky: SKY,
  water: { colour: '#1f4b57', wind: 0.5, calm: 0.2 },
  backdrop: BACKDROP,
  kit,
  audio,
  credits: [['Lantern Hill & the Strait', 'Terrain, roads, bridge, houses, fog and waterfront generated from the route data']],
};
