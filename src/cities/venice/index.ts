// Venice: an original Venice of quays, canals and humped stone bridges, with the lagoon all round
// and the Alps low on the northern horizon. Two routes end with the Volo della Dogana, a wing gate
// from the Zattere across the Punta's tip onto the Molo. Every built thing has an invented name.

import type { CityDef } from '../types';
import { ROUTES, ROUTE_ORDER } from './routes';
import { EVENTS, CHAMPIONSHIPS, FIRST_EVENT } from './events';
import { RADIO } from './radio';
import { kit } from './kit';
import { land } from './land';
import { SKY } from './sky';
import { AUDIO } from './audio';
import { TITLE_SHOT } from './raceday';

export const venice: CityDef = {
  id: 'venice',
  name: 'Venice',
  place: 'Venice',
  tagline: 'Hump the bridges, fly the Bacino, beat the sunset home',
  land,
  routes: ROUTES,
  routeOrder: ROUTE_ORDER,
  events: EVENTS,
  championships: CHAMPIONSHIPS,
  firstEvent: FIRST_EVENT,
  radio: RADIO,
  sky: SKY,
  title: TITLE_SHOT,
  water: { colour: '#3f6f6a', wind: 0.42, calm: 0.1 },
  kit,
  audio: AUDIO,
  credits: [['Venice', 'Lagoon, canals, bridges and palazzi generated from the route data']],
};
