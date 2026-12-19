// Tokyo Cup city entry: shares the Japan Lake Kagami / Tokyo world with its own 3-event cup
// (Sunset, Night, Daytime) placed first in the World Tour.

import type { CityDef } from '../types';
import { ROUTES, ROUTE_ORDER } from './routes';
import { EVENTS, CHAMPIONSHIPS, FIRST_EVENT } from './events';
import { RADIO } from './radio';
import { japan } from '../japan';

export const tokyo: CityDef = {
  id: 'tokyo',
  name: 'Tokyo',
  place: 'Tokyo',
  tagline: 'Sunset, midnight neon, and broad daylight across Tokyo',
  land: japan.land,
  routes: ROUTES,
  routeOrder: ROUTE_ORDER,
  events: EVENTS,
  championships: CHAMPIONSHIPS,
  firstEvent: FIRST_EVENT,
  radio: RADIO,
  sky: japan.sky,
  water: japan.water,
  backdrop: japan.backdrop,
  kit: japan.kit,
  audio: japan.audio,
  credits: [['Tokyo', 'Tokyo Cup featuring Sunset, Night, and Daytime runs']],
};
