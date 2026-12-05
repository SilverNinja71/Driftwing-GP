// The Solmara season: eighteen events over one long day on the coast and up on Halvard Pass,
// from first light to midnight. Every event sweeps the sky from its start hour to its end hour
// as the race goes on ("Chasing the Sun"), and some bring the weather in with them.
//
// A prologue, then three championships: the Coast Cup and the Grand Prix have six events, the
// Solmara Series five. Races (sprints and circuits) score
// championship points against the rivals; drift, time-attack and sunset events are solo
// runs for medals. Medal targets come from timing the AI driver (scripts/time-events.ts).

import type { EventDef, EventType } from './race';
import type { WeatherKey } from '../render/tod';

export interface Championship {
  id: string;
  name: string;
  blurb: string;
  /** car classes allowed in its events */
  classes: string[];
  /** medals needed across all events to enter */
  unlock: number;
  events: string[];
}

const clear = (cloud = 0.25): WeatherKey[] => [{ t: 0, wet: 0, rain: 0, cloud, fog: 0 }];
const MIST: WeatherKey[] = [
  { t: 0, wet: 0.2, rain: 0, cloud: 0.35, fog: 0.75 },
  { t: 0.6, wet: 0.1, rain: 0, cloud: 0.3, fog: 0.3 },
  { t: 1, wet: 0, rain: 0, cloud: 0.25, fog: 0.08 },
];
/** Low cloud on the pass that lifts as the sun climbs: the col comes out of it near the top. */
const LIFT: WeatherKey[] = [
  { t: 0, wet: 0, rain: 0, cloud: 0.55, fog: 0.25 },
  { t: 0.7, wet: 0, rain: 0, cloud: 0.3, fog: 0.06 },
  { t: 1, wet: 0, rain: 0, cloud: 0.2, fog: 0.02 },
];
const SQUALL: WeatherKey[] = [
  { t: 0, wet: 0, rain: 0, cloud: 0.55, fog: 0 },
  { t: 0.25, wet: 0.45, rain: 0.85, cloud: 0.95, fog: 0.15 },
  { t: 0.7, wet: 0.7, rain: 0.45, cloud: 0.85, fog: 0.1 },
  { t: 1, wet: 0.45, rain: 0, cloud: 0.5, fog: 0.04 },
];
const STORM: WeatherKey[] = [
  { t: 0, wet: 0.3, rain: 0.35, cloud: 0.85, fog: 0.1 },
  { t: 0.45, wet: 0.85, rain: 1, cloud: 1, fog: 0.3 },
  { t: 1, wet: 0.7, rain: 0.25, cloud: 0.7, fog: 0.12 },
];
/** A storm that rolls in over the forest and clears again: the sun comes back to a wet road. */
const PINE_STORM: WeatherKey[] = [
  { t: 0, wet: 0, rain: 0, cloud: 0.45, fog: 0.02 },
  { t: 0.22, wet: 0.25, rain: 0.6, cloud: 0.9, fog: 0.12 },
  { t: 0.45, wet: 0.8, rain: 1, cloud: 1, fog: 0.28 },
  { t: 0.72, wet: 0.7, rain: 0.15, cloud: 0.65, fog: 0.12 },
  { t: 1, wet: 0.5, rain: 0, cloud: 0.25, fog: 0.04 },
];
/** The finale: a clear evening, a shower after dark, a starry midnight. */
const FINALE: WeatherKey[] = [
  { t: 0, wet: 0, rain: 0, cloud: 0.3, fog: 0 },
  { t: 0.45, wet: 0.05, rain: 0, cloud: 0.6, fog: 0.05 },
  { t: 0.62, wet: 0.55, rain: 0.75, cloud: 0.9, fog: 0.12 },
  { t: 0.85, wet: 0.45, rain: 0.05, cloud: 0.45, fog: 0.05 },
  { t: 1, wet: 0.3, rain: 0, cloud: 0.15, fog: 0 },
];

const ALL = ['A', 'B', 'C', 'D'];
const COAST = ['C', 'D'];
const SERIES = ['B', 'C', 'D'];

/** Rivals' pace by championship: the prologue and the Coast Cup go easier on newcomers. */
const PACE: Record<string, number> = { A: 1, B: 0.97, C: 0.94 };
const ev = (d: Omit<EventDef, 'classes'>, classes: string[]): EventDef => ({
  pace: classes === ALL && d.id === 'golden-corniche' ? 0.9 : classes === COAST ? PACE.C : classes === SERIES ? PACE.B : PACE.A,
  ...d,
  classes,
});

export const EVENTS: EventDef[] = [
  // ---------- prologue: the showcase the Drive button starts ----------
  ev({
    id: 'golden-corniche', name: 'Golden Hour Corniche', type: 'sprint', route: 'corniche', laps: 1,
    sweep: { from: 17.6, to: 20.3, sunYaw: -2.39, baseCloud: 0.3 }, // sets ahead, over the sea
    rivals: ['mags', 'nyx', 'dario', 'celeste', 'rook'],
    targets: [0, 0, 0, 96000], reward: 3000,
    blurb: 'Race the sunset along the cliff road. Drift to charge your wing, then glide across the coves.',
  }, ALL),

  // ---------- Coast Cup: C and D class ----------
  ev({
    id: 'dawn-patrol', name: 'Dawn Patrol', type: 'circuit', route: 'porto', laps: 3,
    sweep: { from: 5.3, to: 6.9, weather: MIST, sunYaw: 0.6, baseCloud: 0.3 },
    rivals: ['dario', 'pia', 'rook', 'celeste'],
    targets: [0, 0, 0, 121500], reward: 2500,
    blurb: 'Three laps of the harbour while the fishing boats head out. The quay is damp, and the mist burns off as the sun comes up.',
  }, COAST),
  ev({
    id: 'lemon-grove-drift', name: 'Lemon Grove Drift', type: 'drift', route: 'corniche', laps: 1,
    sweep: { from: 9.6, to: 10.6, weather: clear(0.2), sunYaw: -2.39, baseCloud: 0.2 },
    rivals: [],
    targets: [4000, 8000, 14000, 22000], reward: 2000,
    blurb: 'No rivals and no clock: just you and the cliff road. Chain drifts for points; a clean landing after a glide keeps the chain going.',
  }, COAST),
  ev({
    id: 'halvard-hillclimb', name: 'Halvard Hillclimb', type: 'timeattack', route: 'halvard', laps: 1,
    sweep: { from: 11.4, to: 12.2, weather: LIFT, baseCloud: 0.4 },
    rivals: [],
    targets: [125000, 112500, 104000, 97000], reward: 2000,
    blurb: 'One run from the pines to the col, 170 metres up, against the clock and your own ghost. The low cloud lifts as you climb.',
  }, COAST),
  ev({
    id: 'harbour-wall', name: 'Harbour Wall', type: 'circuit', route: 'porto', laps: 4,
    sweep: { from: 13.4, to: 14.4, weather: clear(0.35), sunYaw: 0.6, baseCloud: 0.35 },
    rivals: ['dario', 'celeste', 'pia', 'rook', 'nyx'],
    targets: [0, 0, 0, 158500], reward: 3000,
    blurb: 'Four tight laps of Porto Lume at lunchtime, with the café tables close enough to touch.',
  }, COAST),
  ev({
    id: 'greywater-storm', name: 'Greywater Storm', type: 'sprint', route: 'greywater', laps: 1,
    sweep: { from: 14.8, to: 16.4, weather: PINE_STORM, sunYaw: 0.4, baseCloud: 0.45 },
    rivals: ['celeste', 'dario', 'pia', 'rook', 'nyx'],
    targets: [0, 0, 0, 115500], reward: 3500,
    blurb: 'Up through the pines and round the Greywater gorge as a storm rolls over the hills. Hang on: it clears before the coast.',
  }, COAST),
  ev({
    id: 'coast-cup-final', name: 'Coast Cup Final', type: 'circuit', route: 'gull', laps: 3,
    sweep: { from: 16.4, to: 18.6, weather: clear(0.3), baseCloud: 0.3 },
    rivals: ['celeste', 'dario', 'rook', 'pia', 'nyx'],
    targets: [0, 0, 0, 205500], reward: 4500,
    blurb: 'Three laps of the headland as the afternoon turns gold. Win it and the Solmara Series wants you.',
  }, COAST),

  // ---------- Solmara Series: B class and below ----------
  ev({
    id: 'quayside-hot-lap', name: 'Quayside Hot Lap', type: 'timeattack', route: 'porto', laps: 2,
    sweep: { from: 11.0, to: 11.5, weather: clear(0.3), sunYaw: 0.6, baseCloud: 0.3 },
    rivals: [],
    targets: [97500, 88000, 81000, 75500], reward: 4000,
    blurb: 'Two laps of the harbour, flat out. Every metre of the quay counts.',
  }, SERIES),
  ev({
    id: 'harbour-squall', name: 'Harbour Squall', type: 'circuit', route: 'porto', laps: 4,
    sweep: { from: 14.6, to: 15.8, weather: SQUALL, sunYaw: 0.6, baseCloud: 0.5 },
    rivals: ['nyx', 'dario', 'celeste', 'rook', 'pia'],
    targets: [0, 0, 0, 168500], reward: 5000,
    blurb: 'A summer squall rolls in off the sea halfway through. Grip goes, spray comes up and the quay turns to glass.',
  }, SERIES),
  ev({
    id: 'tarnside-drift', name: 'Tarnside Drift', type: 'drift', route: 'halvard', laps: 1,
    sweep: { from: 16.0, to: 16.8, weather: clear(0.35), sunYaw: 0.4, baseCloud: 0.35 },
    rivals: [],
    // Cape Wind Drift's [5000, 10000, 17000, 27000] scaled by the drift pilot's shearwater median
    // here, with the zone (31,148 over 49 runs), over its median on Gull Point (40,148). That median
    // is near where silver and gold round differently (31,115 and 31,292); a first keyboard run in a
    // C car, still to come, should land between silver and gold
    targets: [4000, 8000, 13000, 21000], reward: 4500,
    blurb: 'Every slide on the Flats and the Rim counts double. Link the four bends, hold the long left above Tarnside with the afternoon sun over the ridge, then fly the Gap and land it clean.',
  }, SERIES),
  ev({
    id: 'race-the-sunset', name: 'Race the Sunset', type: 'sunset', route: 'corniche', laps: 1,
    sweep: { from: 19.7, to: 20.75, weather: clear(0.25), sunYaw: -2.39, baseCloud: 0.25 },
    rivals: [],
    targets: [136500, 123500, 113500, 106000], reward: 5000,
    deadline: 20.75,
    blurb: 'Reach the end of the Corniche before the sun drops into the sea. The sky won\'t wait for you.',
  }, SERIES),
  ev({
    id: 'moonlit-corniche', name: 'Moonlit Corniche', type: 'sprint', route: 'corniche', laps: 1,
    sweep: { from: 21.6, to: 22.7, weather: clear(0.15), sunYaw: -2.39, baseCloud: 0.15 },
    rivals: ['nyx', 'mags', 'celeste', 'dario', 'rook'],
    targets: [0, 0, 0, 108000], reward: 6500,
    blurb: 'Nyx\'s favourite: the cliff road by moonlight, with nothing but headlights between you and the sea.',
  }, SERIES),

  // ---------- Driftwing Grand Prix: any class ----------
  ev({
    id: 'halvard-first-light', name: 'First Light over Halvard', type: 'sprint', route: 'halvard', laps: 1,
    sweep: { from: 5.0, to: 6.85, weather: MIST, sunYaw: -1.09, baseCloud: 0.3 },
    rivals: ['mags', 'celeste', 'nyx', 'dario', 'rook'],
    targets: [0, 0, 0, 90500], reward: 9000,
    blurb: 'Start in the dark under the pines and climb out of the mist. The sun comes over the ridge as you round the chapel; the col hairpins decide it.',
  }, ALL),
  ev({
    id: 'storm-cape', name: 'Storm over the Cape', type: 'circuit', route: 'gull', laps: 3,
    sweep: { from: 13.6, to: 15.4, weather: STORM, baseCloud: 0.8 },
    rivals: ['mags', 'nyx', 'celeste', 'dario', 'rook'],
    targets: [0, 0, 0, 202000], reward: 8000,
    blurb: 'A proper storm over Gull Point: rain, standing water and a lighthouse you can barely see.',
  }, ALL),
  ev({
    id: 'golden-pines', name: 'Golden Pines', type: 'sprint', route: 'greywater', laps: 1,
    sweep: { from: 18.3, to: 19.5, weather: clear(0.2), sunYaw: -0.6, baseCloud: 0.2 },
    rivals: ['nyx', 'mags', 'celeste', 'rook', 'dario'],
    targets: [0, 0, 0, 92000], reward: 9000,
    blurb: 'Low sun through the trunks and long shadows across the road, from the valley to the switchbacks above the sea.',
  }, ALL),
  ev({
    id: 'last-light', name: 'Last Light at Gull Point', type: 'sunset', route: 'gull', laps: 2,
    sweep: { from: 19.2, to: 20.4, weather: clear(0.3), baseCloud: 0.3 },
    rivals: [],
    targets: [154500, 139000, 128500, 120000], reward: 8000,
    deadline: 20.4,
    blurb: 'Two laps before the lighthouse lamp comes on. Miss the sunset and it\'s over.',
  }, ALL),
  ev({
    id: 'lanterns', name: 'Lanterns of Porto Lume', type: 'circuit', route: 'porto', laps: 5,
    sweep: { from: 20.3, to: 21.8, weather: clear(0.2), sunYaw: 0.6, baseCloud: 0.2 },
    rivals: ['nyx', 'mags', 'dario', 'celeste', 'pia'],
    targets: [0, 0, 0, 182500], reward: 9000,
    blurb: 'Five laps of the harbour after dark, under the string lights, with the whole town watching.',
  }, ALL),
  ev({
    id: 'driftwing-gp', name: 'The Driftwing Grand Prix', type: 'circuit', route: 'gull', laps: 4,
    sweep: { from: 17.4, to: 23.8, weather: FINALE, baseCloud: 0.3 },
    rivals: ['mags', 'nyx', 'celeste', 'dario', 'rook'],
    targets: [0, 0, 0, 251000], reward: 25000,
    blurb: 'Four laps from golden hour to midnight, through an evening shower: the whole day in one race.',
  }, ALL),
];

export const EVENT_BY_ID: Record<string, EventDef> = Object.fromEntries(EVENTS.map((e) => [e.id, e]));

/** The event the Drive button starts on a first visit. */
export const FIRST_EVENT = 'golden-corniche';

export const CHAMPIONSHIPS: Championship[] = [
  {
    id: 'prologue', name: 'Prologue', classes: ALL, unlock: 0, events: ['golden-corniche'],
    blurb: 'One evening on the Corniche to show you what a Driftwing can do.',
  },
  {
    id: 'coast-cup', name: 'Coast Cup', classes: COAST, unlock: 0,
    events: ['dawn-patrol', 'lemon-grove-drift', 'halvard-hillclimb', 'harbour-wall', 'greywater-storm', 'coast-cup-final'],
    blurb: 'Small cars, tight roads, big slides. C and D class.',
  },
  {
    id: 'solmara-series', name: 'Solmara Series', classes: SERIES, unlock: 4,
    events: ['quayside-hot-lap', 'harbour-squall', 'tarnside-drift', 'race-the-sunset', 'moonlit-corniche'],
    blurb: 'Weather, darkness and a race against the sun. B class and below.',
  },
  {
    id: 'grand-prix', name: 'Driftwing Grand Prix', classes: ALL, unlock: 9,
    events: ['halvard-first-light', 'storm-cape', 'golden-pines', 'last-light', 'lanterns', 'driftwing-gp'],
    blurb: 'The best drivers on the coast in the fastest cars, from a mountain sunrise to midnight.',
  },
];

export const CHAMPIONSHIP_OF: Record<string, Championship> = Object.fromEntries(
  CHAMPIONSHIPS.flatMap((c) => c.events.map((e) => [e, c])),
);

/** Races score championship points; the others are solo runs for medals. */
export function isRace(type: EventType) {
  return type === 'sprint' || type === 'circuit';
}

export const TYPE_LABEL: Record<EventType, string> = {
  sprint: 'Sprint', circuit: 'Circuit', drift: 'Drift', timeattack: 'Time attack', sunset: 'Race the sunset',
};
