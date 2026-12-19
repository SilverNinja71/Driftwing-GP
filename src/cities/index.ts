// Every city of the world tour, in tour order, and everything merged from them: routes, events,
// championships and radio lines. Pure data (no three.js): Node scripts and tests load it.
// Adding a city is one line here and one in art.ts.

import type { CityDef, Championship, RadioLine } from './types';
import type { RouteDef } from '../world/track';
import type { EventDef } from '../game/race';
import { tokyo } from './tokyo';
import { japan } from './japan';
import { amazon } from './amazon';
import { rome } from './rome';
import { everest } from './everest';
import { newyork } from './newyork';
import { baycity } from './baycity';
import { wildwest } from './wildwest';
import { madrid } from './madrid';
import { greece } from './greece';
import { venice } from './venice';

export const CITIES: CityDef[] = [tokyo, amazon, japan, rome, everest, newyork, baycity, wildwest, madrid, greece, venice];

export const CITY_BY_ID: Record<string, CityDef> = Object.fromEntries(CITIES.map((c) => [c.id, c]));

export const ROUTES: Record<string, () => RouteDef> = Object.assign({}, ...CITIES.map((c) => c.routes));
export const ROUTE_ORDER: string[] = CITIES.flatMap((c) => c.routeOrder);
/** Every event the code has, hidden ones too (EventDef.hidden): for lookups by id. */
export const ALL_EVENTS: EventDef[] = CITIES.flatMap((c) => c.events);
/** The tour: every event that is not hidden, in order. */
export const EVENTS: EventDef[] = ALL_EVENTS.filter((e) => !e.hidden);
export const EVENT_BY_ID: Record<string, EventDef> = Object.fromEntries(ALL_EVENTS.map((e) => [e.id, e]));
const HIDDEN = new Set(ALL_EVENTS.filter((e) => e.hidden).map((e) => e.id));
/** The cups, each with its hidden events left out. */
export const CHAMPIONSHIPS: Championship[] = CITIES.flatMap((c) => c.championships)
  .map((c) => ({ ...c, events: c.events.filter((id) => !HIDDEN.has(id)) }));
export const CITY_RADIO: Record<string, RadioLine[]> = Object.assign({}, ...CITIES.map((c) => c.radio));

/** The event the Drive button starts on a first visit: the first city's. */
export const FIRST_EVENT = CITIES[0].firstEvent;

const CITY_OF_ROUTE: Record<string, CityDef> = Object.fromEntries(
  CITIES.flatMap((c) => Object.keys(c.routes).map((r) => [r, c])),
);
const CITY_OF_EVENT: Record<string, CityDef> = Object.fromEntries(
  CITIES.flatMap((c) => c.events.map((e) => [e.id, c])),
);

/** The city a city, route or event id belongs to. */
export function cityOf(id: string): CityDef {
  const c = CITY_BY_ID[id] ?? CITY_OF_ROUTE[id] ?? CITY_OF_EVENT[id];
  if (!c) throw new Error(`No city for ${id}`);
  return c;
}
