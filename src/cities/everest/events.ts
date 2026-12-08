// The Roof of the World Cup (CITY.md 11.1): five events on Chomolungma through one day, from a blue
// dawn at base camp to a night climb under the Milky Way. Every event sweeps the sky from its start
// hour to its end hour as the race goes on. Snow falls only where `wet` > 0 (Yak Bends Drift).
// Medal targets come from scripts/time-events.ts on the build as it is now (CITY.md 11.3); wing gates
// open only on a full wing meter until the gameplay merge, so they will be re-timed after it.

import type { EventDef } from '../../game/race';
import type { WeatherKey } from '../../render/tod';
import type { Championship } from '../types';

const clear = (cloud: number): WeatherKey[] => [{ t: 0, wet: 0, rain: 0, cloud, fog: 0 }];
/** Base Camp Dawn: valley mist that lifts as the light line slides down the walls. */
export const DAWN: WeatherKey[] = [
  { t: 0, wet: 0, rain: 0, cloud: 0.15, fog: 0.06 },
  { t: 0.6, wet: 0, rain: 0, cloud: 0.15, fog: 0.02 },
  { t: 1, wet: 0, rain: 0, cloud: 0.15, fog: 0 },
];
/** Yak Bends Drift: soft overcast and falling snow (the flakes are keyed on wet). Its peak fog of
 *  0.2 makes the career call it "Low cloud". */
export const YAK_SNOW: WeatherKey[] = [
  { t: 0, wet: 0.15, rain: 0, cloud: 0.65, fog: 0.12 },
  { t: 0.5, wet: 0.3, rain: 0, cloud: 0.75, fog: 0.2 },
  { t: 1, wet: 0.25, rain: 0, cloud: 0.6, fog: 0.1 },
];
/** Windhorse Ascent: a cobalt high-altitude afternoon. */
export const COBALT = clear(0.15);
/** Last Light on the Roof: the sun sets into the cloud sea. */
export const LAST_LIGHT = clear(0.2);
/** Starlight Ascent: a clear night under the Milky Way. */
export const STARLIGHT = clear(0.05);
/** The windhorse time trial's noon look, once routes can sweep their own: 12.0 -> 12.6, yaw 0,
 *  baseCloud 0.1. */
export const CATHEDRAL_NOON = clear(0.1);

const ALL = ['A', 'B', 'C', 'D'];

export const EVENTS: EventDef[] = [
  {
    id: 'everest-basecamp-dawn', name: 'Base Camp Dawn', type: 'circuit', route: 'everest-basecamp', laps: 2,
    sweep: { from: 5.9, to: 7.1, weather: DAWN, sunYaw: -0.35, baseCloud: 0.15 },
    classes: ALL, rivals: ['mags', 'celeste', 'dario', 'rook', 'pia'], pace: 0.95,
    targets: [0, 0, 0, 131500], reward: 3000,
    blurb: 'Two laps of base camp before the sun clears the wall. Drift the Snout Hairpin, fly the kicker, then glide the tarn while the summit turns pink.',
  },
  {
    id: 'everest-yak-drift', name: 'Yak Bends Drift', type: 'drift', route: 'everest-basecamp', laps: 2,
    sweep: { from: 14.8, to: 15.6, weather: YAK_SNOW, sunYaw: 0, baseCloud: 0.6 },
    classes: ALL, rivals: [],
    targets: [8000, 13500, 19000, 25500], reward: 3500,
    blurb: 'Snow on the Yak Bends. Two laps for points: drift the hairpin and the Mani Sweep, and decide whether the tarn is worth flying.',
  },
  {
    id: 'everest-ascent', name: 'Windhorse Ascent', type: 'sprint', route: 'everest-windhorse', laps: 1,
    sweep: { from: 15.4, to: 16.4, weather: COBALT, sunYaw: 0, baseCloud: 0.15 },
    classes: ALL, rivals: ['nyx', 'mags', 'celeste', 'dario', 'rook'], pace: 0.97,
    targets: [0, 0, 0, 127000], reward: 4500,
    blurb: 'Four kilometres up the mountain under a cobalt sky: the Double Kicker, the Crevasse, the Stairs and the ice cave, then out through the Sky Gate into open air.',
  },
  {
    id: 'everest-last-light', name: 'Last Light on the Roof', type: 'sunset', route: 'everest-windhorse', laps: 1,
    sweep: { from: 18.4, to: 19.1, weather: LAST_LIGHT, sunYaw: 0, baseCloud: 0.2 },
    classes: ALL, rivals: [],
    targets: [161000, 145000, 134000, 125000], reward: 6000,
    deadline: 19.1,
    blurb: 'The sun sets into the cloud sea at the top. Reach the Roof Col before it does, and fly both gates for Gold.',
  },
  {
    id: 'everest-starlight', name: 'Starlight Ascent', type: 'sprint', route: 'everest-windhorse', laps: 1,
    sweep: { from: 21.2, to: 22.0, weather: STARLIGHT, sunYaw: -1.53, baseCloud: 0.05 },
    classes: ALL, rivals: ['nyx', 'mags', 'dario', 'celeste', 'pia'], pace: 1,
    targets: [0, 0, 0, 117500], reward: 12000,
    blurb: 'The finale under the Milky Way: headlamps on the icefall, a glowing cave and the four fastest rivals on the tour.',
  },
];

/** Everest's first event: the Snout Kicker comes 596 m after the start. */
export const FIRST_EVENT = 'everest-basecamp-dawn';

export const CHAMPIONSHIPS: Championship[] = [{
  id: 'everest-cup', name: 'Roof of the World Cup', classes: ALL, unlock: 0, events: EVENTS.map((e) => e.id),
  blurb: 'Five races on the roof of the world, from a blue dawn at base camp to a night climb under the Milky Way.',
  bonus: 15000,
}];
