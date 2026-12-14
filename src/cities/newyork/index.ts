// New York: Brooklyn's brick wharves and Manhattan's canyons on a rainy evening. The Granite
// Bridge, the Aurelian and Vela Tower, the green-girder El and Lumen Square, a square of neon and
// screens framed by the two towers of the Lumen Gate. Every building, bridge, route and event has an
// invented name; only the real geography (New York, Brooklyn, Manhattan, the river) is named.

import type { CityDef } from '../types';
import { ROUTES, ROUTE_ORDER } from './routes';
import { EVENTS, CHAMPIONSHIPS, FIRST_EVENT } from './events';
import { RADIO } from './radio';
import { kit } from './kit';
import { land } from './land';
import { SKY, WATER } from './sky';

export const newyork: CityDef = {
  id: 'newyork',
  name: 'New York',
  place: 'Lumen Square',
  tagline: 'Wet streets, neon, and a leap over the El',
  land,
  routes: ROUTES,
  routeOrder: ROUTE_ORDER,
  events: EVENTS,
  championships: CHAMPIONSHIPS,
  firstEvent: FIRST_EVENT,
  radio: RADIO,
  sky: SKY,
  water: WATER,
  kit,
  audio: {
    places: ['wharf', 'avenue'],
    place: (r) => (r.theme === 'wharf' ? 'wharf' : 'avenue'),
    beds: (r) => (r.theme === 'wharf' ? { water: 0.3, trees: 0.08 } : { water: 0.15, trees: 0.06 }),
  },
  credits: [['New York', 'Streets, bridges, towers, trees and weather drawn in code from the route data']],
};
