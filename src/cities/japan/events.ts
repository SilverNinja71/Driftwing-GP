// The Kagami Cup: five events at Lake Kagami over one long day, from a misty dawn on the lake to a
// lantern-lit night. Every event sweeps the sky from its start hour to its end hour as the race
// goes on ("Chasing the Sun"); Plum Rain clears from the north as the leader reaches the lake, and
// in Diamond Takane the sun sets straight into the volcano's crater. Medal targets come from
// timing the AI driver (scripts/time-events.ts).

import type { EventDef } from '../../game/race';
import type { WeatherKey } from '../../render/tod';
import type { Championship } from '../types';

const clear = (cloud = 0.25): WeatherKey[] => [{ t: 0, wet: 0, rain: 0, cloud, fog: 0 }];
/** Mist on the lake at dawn that lifts as the sun comes up. */
const LAKE_MIST: WeatherKey[] = [
  { t: 0, wet: 0.15, rain: 0, cloud: 0.3, fog: 0.85 },
  { t: 0.55, wet: 0.1, rain: 0, cloud: 0.25, fog: 0.35 },
  { t: 1, wet: 0, rain: 0, cloud: 0.2, fog: 0.06 },
];
/** Rain on the shrine hill that stops over the Koi Garden: the cloud breaks as the leader flies it
 *  (t 0.57 at the lip, 0.70 at the north rim) and the mountain is clear over the lake. */
const PLUM_RAIN: WeatherKey[] = [
  { t: 0, wet: 0.6, rain: 0.8, cloud: 1, fog: 0.25 },
  { t: 0.5, wet: 0.75, rain: 0.6, cloud: 0.95, fog: 0.2 },
  { t: 0.68, wet: 0.7, rain: 0.1, cloud: 0.6, fog: 0.08 },
  { t: 0.8, wet: 0.55, rain: 0, cloud: 0.35, fog: 0.04 },
  { t: 1, wet: 0.4, rain: 0, cloud: 0.25, fog: 0.02 },
];
/** A clear dusk, a shower over the lake on lap two, a starry night. */
const LANTERN_SHOWER: WeatherKey[] = [
  { t: 0, wet: 0, rain: 0, cloud: 0.3, fog: 0 },
  { t: 0.4, wet: 0.05, rain: 0, cloud: 0.7, fog: 0.05 },
  { t: 0.55, wet: 0.5, rain: 0.7, cloud: 0.9, fog: 0.12 },
  { t: 0.8, wet: 0.45, rain: 0.05, cloud: 0.45, fog: 0.05 },
  { t: 1, wet: 0.3, rain: 0, cloud: 0.15, fog: 0 },
];

/** Neon Rain: a soft rain from the start that keeps the street wet and shining all the way. */
const NEON_RAIN: WeatherKey[] = [
  { t: 0, wet: 0.75, rain: 0.35, cloud: 0.4, fog: 0.02 },
  { t: 0.5, wet: 0.72, rain: 0.4, cloud: 0.5, fog: 0.04 },
  { t: 1, wet: 0.6, rain: 0.2, cloud: 0.45, fog: 0.04 },
];

const ALL = ['A', 'B', 'C', 'D'];

/** Golden events: the sun sinks in the west-south-west, behind the car in the torii tunnel and on
 *  the left of the causeway, side-lighting the volcano's west face. */
const GOLDEN_YAW = -0.35;

/** Diamond Takane: the hour and sun yaw that put the setting sun exactly on Mount Takane's summit
 *  seen from the start line (tod.ts sunToward, solved from the lake circuit's start line at
 *  (-528, 13.4, -15) to the summit at (-40, 2200, -12800)). A test checks they still agree. */
export const DIAMOND = { hour: 18.3644, yaw: 1.7881 };

export const EVENTS: EventDef[] = [
  {
    // the showcase, and the first race anyone drives: blue hour in the rain on Neon Lantern Street,
    // the mountain still pink at the end of the plaza, into a lantern-lit night at the shrine
    id: 'japan-golden-gates', name: 'Neon Rain', type: 'sprint', route: 'japan-gates', laps: 1,
    // lavender blossom dusk from start to finish (never full night: the whole route stays readable)
    sweep: { from: 19.25, to: 19.9, weather: NEON_RAIN, sunYaw: GOLDEN_YAW, baseCloud: 0.35 },
    classes: ALL, rivals: ['mags', 'nyx', 'dario', 'celeste', 'rook'], pace: 0.96,
    // timed in the rain: scripts/time-events.ts (pilot 72.8 s)
    targets: [0, 0, 0, 71500],
    blurb: 'Blue hour in the rain. Launch down Neon Lantern Street, slide the Bamboo Esses, climb the Thousand Gates by lantern light and fly the Koi Garden toward Mount Takane.',
  },
  {
    id: 'japan-mirror-dawn', name: 'Mirror at Dawn', type: 'circuit', route: 'japan-lake', laps: 2,
    sweep: { from: 5.2, to: 6.9, weather: LAKE_MIST, sunYaw: 0, baseCloud: 0.25 },
    classes: ALL, rivals: ['nyx', 'dario', 'celeste', 'rook', 'pia'], pace: 0.93,
    targets: [0, 0, 0, 150000],
    blurb: 'Two laps of the lake as the mist lifts and the mountain turns pink. The water is so still it doubles everything.',
  },
  {
    id: 'japan-plum-rain', hidden: true, name: 'Plum Rain', type: 'sprint', route: 'japan-gates', laps: 1,
    sweep: { from: 12.6, to: 13.8, weather: PLUM_RAIN, sunYaw: 0, baseCloud: 0.4 },
    classes: ALL, rivals: ['dario', 'celeste', 'rook', 'pia', 'mags'], pace: 0.96,
    targets: [0, 0, 0, 78000],
    blurb: 'Rain on the shrine hill and cloud on the mountain. It\'s clearing from the north: hang on, and Takane will be waiting at the lake.',
  },
  {
    id: 'japan-diamond', hidden: true, name: 'Diamond Takane', type: 'sunset', route: 'japan-lake', laps: 2,
    sweep: { from: 17.75, to: DIAMOND.hour, weather: clear(0.15), sunYaw: DIAMOND.yaw, baseCloud: 0.15 },
    classes: ALL, rivals: [],
    targets: [187500, 169000, 156000, 145500],
    deadline: DIAMOND.hour,
    // the card shows the sun coming down onto the crater (the lake card's volcano summit is at
    // 0.62 of the width and 0.2 of the height)
    cardSun: { x: 0.62, y: 0.15 },
    blurb: 'Tonight the sun sets straight into Takane\'s crater. Finish two laps before it touches the summit.',
  },
  {
    id: 'japan-lanterns', name: 'Thousand Lanterns', type: 'circuit', route: 'japan-lake', laps: 3,
    sweep: { from: 19.4, to: 22.4, weather: LANTERN_SHOWER, sunYaw: GOLDEN_YAW, baseCloud: 0.3 },
    classes: ALL, rivals: ['mags', 'nyx', 'celeste', 'dario', 'rook'], pace: 1,
    targets: [0, 0, 0, 217000],
    blurb: 'Three laps from dusk into a lantern-lit night, with a shower over the lake on lap two.',
  },
];

/** The event the Drive button starts on a first visit. */
export const FIRST_EVENT = 'japan-golden-gates';

export const CHAMPIONSHIPS: Championship[] = [
  {
    id: 'japan-cup', name: 'Kagami Cup', classes: ALL, unlock: 0,
    events: EVENTS.map((e) => e.id),
    blurb: 'Five races round Lake Kagami, from a misty dawn on the water to a night under the lanterns.',
  },
];
