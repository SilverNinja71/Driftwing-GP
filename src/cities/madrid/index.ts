// Madrid: a warm stone city on a plateau above a walled river canal, with four copper-and-glass
// towers in the north, the Sierra behind them, and La Caldera, an original copper stadium sunk
// into the Gran Paseo that the wing gate flies straight through. Every name is invented.

import type { CityDef } from '../types';
import { ROUTES, ROUTE_ORDER } from './routes';
import { EVENTS, CHAMPIONSHIPS, FIRST_EVENT } from './events';
import { RADIO } from './radio';
import { kit } from './kit';
import { land } from './land';
import { SKY } from './sky';
import { audio } from './audio';

export const madrid: CityDef = {
  id: 'madrid',
  name: 'Madrid',
  place: 'Madrid',
  tagline: 'Fly the cauldron and race the sun down to the river',
  land,
  routes: ROUTES,
  routeOrder: ROUTE_ORDER,
  events: EVENTS,
  championships: CHAMPIONSHIPS,
  firstEvent: FIRST_EVENT,
  radio: RADIO,
  sky: SKY,
  water: { colour: '#24443c', wind: 0.22, calm: 0.08 },
  kit,
  audio,
  // the title frames the car from the road's right, aiming a little higher at the towers behind
  title: { side: 1, lookUp: 1.4 },
  credits: [['Madrid', 'Terrain, roads, towers, stadium and river generated from the route data']],
};
