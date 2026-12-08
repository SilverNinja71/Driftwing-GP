// Wild West: Sundown Mesas (CITY.md §7.5). An invented desert country round the invented town of
// Goldspur: red-rock mesas, a mining railway, Last Chance Mine and Sundown Gorge, where the road
// leaps the river under a natural arch at sunset. Every name is made up: no real town, railroad,
// mine or landmark is named or copied.

import type { CityDef } from '../types';
import { ROUTES, ROUTE_ORDER } from './routes';
import { EVENTS, CHAMPIONSHIPS, FIRST_EVENT } from './events';
import { RADIO } from './radio';
import { SKY, WATER, AUDIO } from './sky';
import { kit } from './kit';
import { land } from './land';

export const wildwest: CityDef = {
  id: 'wildwest',
  name: 'Wild West',
  place: 'Sundown Mesas',
  tagline: 'Race the mail train into the sunset',
  land,
  routes: ROUTES,
  routeOrder: ROUTE_ORDER,
  events: EVENTS,
  championships: CHAMPIONSHIPS,
  firstEvent: FIRST_EVENT,
  radio: RADIO,
  sky: SKY,
  water: WATER,
  // no backdrop: the horizon ring is a city extra (D10)
  kit,
  audio: AUDIO,
  credits: [['Sundown Mesas', 'Terrain, roads, Goldspur, the mine and the railway generated from the route data']],
  // PE: E1 adds terrain: { rockMix: 0.9, bare: '#e8d3ac' } here (and sets ROCK_MIX = 0.9 in land.ts)
};
