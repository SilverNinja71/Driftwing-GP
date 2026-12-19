// The Tokyo Cup: three signature events in order — Sunset, Night, and Daytime.

import type { EventDef } from '../../game/race';
import type { WeatherKey } from '../../render/tod';
import type { Championship } from '../types';

const clear = (cloud = 0.22): WeatherKey[] => [{ t: 0, wet: 0, rain: 0, cloud, fog: 0 }];

/** Neon Rain: steady night rain that keeps the Tokyo asphalt wet and reflective. */
const NEON_RAIN: WeatherKey[] = [
  { t: 0, wet: 0.78, rain: 0.4, cloud: 0.45, fog: 0.03 },
  { t: 0.5, wet: 0.75, rain: 0.45, cloud: 0.5, fog: 0.04 },
  { t: 1, wet: 0.65, rain: 0.25, cloud: 0.4, fog: 0.03 },
];

const ALL = ['A', 'B', 'C', 'D'];
const GOLDEN_YAW = -0.35;

export const EVENTS: EventDef[] = [
  {
    id: 'tokyo-sunset',
    name: 'Tokyo Sunset',
    type: 'sprint',
    route: 'tokyo-sunset-gates',
    laps: 1,
    sweep: { from: 17.6, to: 18.85, weather: clear(0.22), sunYaw: GOLDEN_YAW, baseCloud: 0.25 },
    classes: ALL,
    rivals: ['mags', 'nyx', 'dario', 'celeste', 'rook'],
    pace: 0.98,
    targets: [0, 0, 0, 71500],
    blurb: 'Golden sunset over Tokyo. Launch down Neon Lantern Street, drift the Bamboo Esses, and soar through the flight gates into the amber dusk.',
  },
  {
    id: 'tokyo-night',
    name: 'Tokyo Neon Night',
    type: 'circuit',
    route: 'tokyo-neon-circuit',
    laps: 2,
    sweep: { from: 20.6, to: 22.0, weather: NEON_RAIN, sunYaw: GOLDEN_YAW, baseCloud: 0.4 },
    classes: ALL,
    rivals: ['nyx', 'mags', 'celeste', 'dario', 'rook'],
    pace: 1.0,
    targets: [0, 0, 0, 148000],
    blurb: 'Two midnight laps through rain-soaked Tokyo neon and across the dark lake causeway under glowing lanterns.',
  },
  {
    id: 'tokyo-daytime',
    name: 'Tokyo Daylight',
    type: 'sprint',
    route: 'tokyo-daylight-run',
    laps: 1,
    sweep: { from: 11.4, to: 13.0, weather: clear(0.2), sunYaw: 0, baseCloud: 0.2 },
    classes: ALL,
    rivals: ['dario', 'celeste', 'rook', 'pia', 'mags'],
    pace: 1.01,
    targets: [0, 0, 0, 70500],
    blurb: 'Broad daylight from start to finish. Crystal-clear sightlines through Tokyo, the shrine climb, and the high-speed causeway sprint.',
  },
];

/** First event of the Tokyo Cup (and the tour opener). */
export const FIRST_EVENT = 'tokyo-sunset';

export const CHAMPIONSHIPS: Championship[] = [
  {
    id: 'tokyo-cup',
    name: 'Tokyo Cup',
    classes: ALL,
    unlock: 0,
    events: EVENTS.map((e) => e.id),
    blurb: 'Three signature races through Tokyo: golden sunset sprint, rain-lit midnight circuit, and a flat-out daytime finale.',
  },
];
