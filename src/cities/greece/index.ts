// Greece: Helionisos ("Sun Island"), an invented island in the Aegean: a drowned volcano whose
// harbour town, Kato Poli, stands under its own Akropolis, with the white village of Asprochori on
// the caldera's rim and a ruined Temple of Helios on the western cape. Every route, event and
// building name is our own; the ancient monuments are shown in our own stylised way.

import type { CityDef } from '../types';
import { ROUTES, ROUTE_ORDER } from './routes';
import { EVENTS, CHAMPIONSHIPS, FIRST_EVENT } from './events';
import { RADIO } from './radio';
import { SKY } from './sky';
import { kit } from './kit';
import { audio } from './audio';
import { GREECE_LAND } from './land';

export const greece: CityDef = {
  id: 'greece',
  name: 'Greece',
  place: 'Helionisos',
  tagline: 'Race the sun round a drowned volcano',
  land: GREECE_LAND,
  routes: ROUTES,
  routeOrder: ROUTE_ORDER,
  events: EVENTS,
  championships: CHAMPIONSHIPS,
  firstEvent: FIRST_EVENT,
  radio: RADIO,
  sky: { keys: SKY, fogScale: 1 },
  water: { colour: '#0b4f7d', wind: 0.42, calm: 0.16 },
  kit,
  audio,
  // the title shot (CITY.md R6): at the grid the road runs west, so the camera stands on the road's left
  // (south) and looks north past the car, lifted to frame the Rock and the Parthenon above the theatre
  title: { side: -1, lookUp: 1.6 },
  credits: [['Helionisos', 'Island, routes, temples, villages and sea generated in code; monuments after ancient Greek public-domain architecture']],
};
