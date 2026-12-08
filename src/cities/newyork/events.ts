// The Rainlight Cup: five events in New York through one wet day, opening with the dusk showcase.
// Medal targets come from timing the AI driver (scripts/time-events.ts with GATES=1 PILOT_DRIFT=0.6;
// see docs/cities/newyork/DECISIONS.md, 'Targets').

import type { EventDef } from '../../game/race';
import type { WeatherKey } from '../../render/tod';
import type { Championship } from '../types';

// rain 0.4 and fog 0.5 so the career cards read "Showers" and "Mist"
export const RAINLIGHT: WeatherKey[] = [
  { t: 0, wet: 0.7, rain: 0.4, cloud: 0.8, fog: 0.12 },
  { t: 1, wet: 0.7, rain: 0.35, cloud: 0.75, fog: 0.1 },
];
export const RAIN_EASING: WeatherKey[] = [
  { t: 0, wet: 0.75, rain: 0.4, cloud: 0.8, fog: 0.12 },
  { t: 0.6, wet: 0.7, rain: 0.15, cloud: 0.6, fog: 0.08 },
  { t: 1, wet: 0.6, rain: 0, cloud: 0.4, fog: 0.05 },
];
export const CLEARING: WeatherKey[] = [
  { t: 0, wet: 0.55, rain: 0.1, cloud: 0.55, fog: 0.08 },
  { t: 0.5, wet: 0.45, rain: 0, cloud: 0.3, fog: 0.05 },
  { t: 1, wet: 0.4, rain: 0, cloud: 0.2, fog: 0.04 },
];
export const MORNING_MIST: WeatherKey[] = [
  { t: 0, wet: 0.5, rain: 0, cloud: 0.35, fog: 0.5 },
  { t: 0.6, wet: 0.45, rain: 0, cloud: 0.3, fog: 0.22 },
  { t: 1, wet: 0.4, rain: 0, cloud: 0.25, fog: 0.12 },
];

const ALL = ['A', 'B', 'C', 'D'];

export const EVENTS: EventDef[] = [
  {
    id: 'newyork-rainlight-run', name: 'Rainlight Run', type: 'sprint', route: 'newyork-rainlight', laps: 1,
    sweep: { from: 19.3, to: 20.1, weather: RAINLIGHT, sunYaw: 0, baseCloud: 0.5 },
    classes: ALL, rivals: ['nyx', 'celeste', 'mags', 'dario', 'pia'], pace: 0.97,
    targets: [0, 0, 0, 108000], reward: 3000,
    blurb: 'Dusk rain in Brooklyn. Fly the canyon plate, glide the Ferry Slip, cross the Granite Bridge and leap the El into Lumen Square.',
  },
  {
    id: 'newyork-steam-sunrise', name: 'Steam at Sunrise', type: 'circuit', route: 'newyork-lumen', laps: 2,
    sweep: { from: 6.0, to: 6.9, weather: MORNING_MIST, sunYaw: -0.05, baseCloud: 0.3 },
    classes: ALL, rivals: ['mags', 'celeste', 'rook', 'dario', 'pia'], pace: 0.98,
    targets: [0, 0, 0, 167000], reward: 3500,
    blurb: 'Two laps as the city wakes after the rain. Steam on Pier Street, and the sun comes up right down it on lap two.',
  },
  {
    id: 'newyork-arch-sunset', name: 'Arch Sunset', type: 'sunset', route: 'newyork-rainlight', laps: 1,
    sweep: { from: 18.3, to: 19.0, weather: CLEARING, sunYaw: 0.07, baseCloud: 0.15 },
    classes: ALL, rivals: [],
    targets: [114000, 106500, 101000, 97000], reward: 4500,
    deadline: 19.0,
    blurb: 'The sun is setting into the bridge\'s west arch. Take both gates and beat it to Lumen Square.',
  },
  {
    id: 'newyork-iron-steam', name: 'Iron & Steam', type: 'drift', route: 'newyork-lumen', laps: 2,
    sweep: { from: 20.3, to: 21.0, weather: RAINLIGHT, sunYaw: 0, baseCloud: 0.5 },
    classes: ALL, rivals: [],
    targets: [8000, 12000, 16000, 20000], reward: 6000,
    blurb: 'A night drift session under the El, with the rain back. Four corners a lap, and Cannon Street pays more than the Leap.',
  },
  {
    id: 'newyork-lumen-nights', name: 'Lumen Nights', type: 'circuit', route: 'newyork-lumen', laps: 3,
    sweep: { from: 21.0, to: 22.4, weather: RAIN_EASING, sunYaw: 0, baseCloud: 0.4 },
    classes: ALL, rivals: ['nyx', 'mags', 'celeste', 'dario', 'rook'], pace: 1,
    targets: [0, 0, 0, 267500], reward: 12000,
    blurb: 'Three laps of Lumen Loop as the rain eases into a clear night. The Leap comes round every lap.',
  },
];

export const FIRST_EVENT = 'newyork-rainlight-run';

export const CHAMPIONSHIPS: Championship[] = [
  {
    id: 'newyork-cup', name: 'Rainlight Cup', classes: ALL, unlock: 0,
    events: EVENTS.map((e) => e.id),
    blurb: 'Five races through New York\'s wet streets, from a rainy dusk on the Brooklyn wharves to a neon night in Lumen Square.',
    bonus: 15000,
  },
];
