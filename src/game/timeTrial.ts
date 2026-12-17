// Time trials: one for every route that has an event. Just you, the starter car with its default
// setup (whatever you own or drive in the career) and the clock, against your own best run as a
// ghost. Medals come from fixed targets. Package B owns this file.
//
// The events go into EVENT_BY_ID only (not EVENTS or the championships), so the career never lists
// them, and their records and ghosts sit beside the career's under their own ids.

import { EVENTS, EVENT_BY_ID } from './events';
import { STARTER_CAR } from './gameplay';
import { TT_TARGETS } from './ttTargets';
import type { EventDef } from './race';
import { ROUTES } from '../world/routes';
import { Track } from '../world/track';
import { CAR_BY_ID } from '../car/carDefs';
import { defaultCarSetup, type CarSetup } from '../core/save';

/** Bronze, Silver, Gold and Zenith as shares of the reference time (the test pilot's, or the
 *  speed profile's when a route has none yet). */
export const TT_FACTORS = [1.25, 1.125, 1.04, 0.97] as const;

const SUFFIX = '-tt';
const registered = new Map<string, EventDef>();
const fallback = new Map<string, [number, number, number, number]>();

export function ttId(routeId: string) {
  return `${routeId}${SUFFIX}`;
}

/** The route a time trial runs on, or '' for any other event. */
export function ttRoute(id: string) {
  return registered.get(id)?.route ?? '';
}

export function isTimeTrial(id: string) {
  return registered.has(id);
}

/** The car every time trial uses: the starter, default paint, no tuning. */
export function ttSetup(): CarSetup {
  return defaultCarSetup(CAR_BY_ID[STARTER_CAR].paint);
}

/** Round to half a second, as the career's targets are. */
const half = (ms: number) => Math.round(ms / 500) * 500;

/** A reference time from the road alone: the speed profile driven at 98 %. */
export function profileMs(track: Track, laps: number) {
  const from = track.closed ? 0 : track.startIndex, to = track.closed ? track.n : track.finishIndex;
  let s = 0;
  for (let i = from; i < to; i++) s += track.ds / Math.max(8, track.speed[i]);
  return 1000 * s * laps * 1.02;
}

export function targetsFrom(refMs: number): [number, number, number, number] {
  return TT_FACTORS.map((k) => half(refMs * k)) as [number, number, number, number];
}

/** A route's medal targets: the generated ones, else worked out from its road once (building the
 *  track takes a while, so not until a time trial's medal is first needed: never at start-up).
 *  `track` is that route's, already built. */
export function ttTargets(routeId: string, track?: Track): [number, number, number, number] {
  const known = TT_TARGETS[routeId];
  if (known) return known;
  let t = fallback.get(routeId);
  if (!t) {
    const tr = track ?? new Track(ROUTES[routeId]());
    t = targetsFrom(profileMs(tr, tr.closed ? 2 : 1));
    fallback.set(routeId, t);
  }
  return t;
}

/** A route's time trial, built on its first event (not a sunset run, if it has another). */
export function ttEvent(routeId: string): EventDef | null {
  const own = EVENTS.filter((e) => e.route === routeId);
  const base = own.find((e) => e.type !== 'sunset') ?? own[0];
  const make = ROUTES[routeId];
  if (!base || !make) return null;
  const route = make();
  const ev: EventDef = {
    ...base,
    id: ttId(routeId),
    name: `${route.name} Time Trial`,
    type: 'timeattack',
    laps: route.closed ? 2 : 1,
    classes: [CAR_BY_ID[STARTER_CAR].cls],
    rivals: [],
    reward: 0,
    blurb: 'Just you, the starter car and the clock. Your best run drives with you as a ghost.',
    deadline: undefined,
    pace: undefined,
  };
  // the targets are worked out the first time they're read
  Object.defineProperty(ev, 'targets', { get: () => ttTargets(routeId), enumerable: true, configurable: true });
  return ev;
}

/** Add every route's time trial to EVENT_BY_ID (once). Call before the save loads, so records and
 *  ghosts under these ids are known. */
export function registerTimeTrials() {
  for (const routeId of Object.keys(ROUTES)) {
    const id = ttId(routeId);
    if (registered.has(id)) continue;
    const ev = ttEvent(routeId);
    if (!ev) continue;
    registered.set(id, ev);
    EVENT_BY_ID[id] = ev;
  }
}

/** The time trials, in route order. */
export function timeTrials(): EventDef[] {
  return [...registered.values()];
}
