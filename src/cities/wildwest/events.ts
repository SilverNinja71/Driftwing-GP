// The Sundown Cup (CITY.md §7.1, GAMEPLAY 1.4): five events round Goldspur, from a hazy dawn in
// Rattlesnake Gully to four laps under the lamps. Each event sweeps the sky from its start hour to
// its end hour as the race goes on; in the Sundown Run the sun sits inside Sundown Arch at the leap
// and drops into the Sundown Gap at the line. Medal targets come from timing the AI driver
// (GATES=1 npx tsx scripts/time-events.ts, 8 December): the races' Zenith is 0.98 x the pilot's
// time; Beat the Sundown keeps bronze at the 3:00 deadline (the sun's clock runs on targets[0]) with
// gold and Zenith at 1.04 and 0.97 x the pilot's 163.6 s; the drift targets stay GAMEPLAY 1.1's
// placeholders until a drift pilot's runs set them.

import type { EventDef } from '../../game/race';
import type { WeatherKey } from '../../render/tod';
import type { Championship } from '../types';

const clear = (cloud = 0.15): WeatherKey[] => [{ t: 0, wet: 0, rain: 0, cloud, fog: 0 }];
/** Haze in the gully and over the flats at dawn, burning off as the sun clears the butte. */
export const DAWN_HAZE: WeatherKey[] = [
  { t: 0, wet: 0, rain: 0, cloud: 0.2, fog: 0.45 },
  { t: 0.5, wet: 0, rain: 0, cloud: 0.2, fog: 0.2 },
  { t: 1, wet: 0, rain: 0, cloud: 0.15, fog: 0.05 },
];

const ALL = ['A', 'B', 'C', 'D'];

/** Evening events: the sun dead ahead on the Rail Run, out of the tunnel and inside Sundown Arch. */
export const EVENING_YAW = 0.0816;
/** First Light: solved from the gully lip, so the sun stands on Lone Chimney Butte at 6.525 h
 *  (LAYOUT Appendix L). */
export const DAWN_YAW = -0.0905;

export const EVENTS: EventDef[] = [
  {
    id: 'wildwest-sundown-run', name: 'Sundown Run', type: 'sprint', route: 'wildwest-sundown', laps: 1,
    sweep: { from: 18.55, to: 19.15, weather: clear(0.1), sunYaw: EVENING_YAW, baseCloud: 0.2 },
    classes: ALL, rivals: ['mags', 'nyx', 'dario', 'celeste', 'rook'], pace: 0.92,
    targets: [0, 0, 0, 98500], reward: 3000,
    blurb: 'Race the evening mail train out of Goldspur, through the Last Chance Mine and off the rim of Sundown Gorge. The sun sets on the dry lake: be there first.',
  },
  {
    id: 'wildwest-first-light', name: 'First Light', type: 'circuit', route: 'wildwest-goldspur', laps: 3,
    sweep: { from: 5.6, to: 6.67, weather: DAWN_HAZE, sunYaw: DAWN_YAW, baseCloud: 0.25 },
    classes: ALL, rivals: ['celeste', 'mags', 'pia', 'dario', 'nyx'], pace: 0.95,
    targets: [0, 0, 0, 161500], reward: 3500,
    blurb: 'Three laps of Goldspur at dawn, with the haze still in the gully. Fly it on the last lap and watch the sun come up over Lone Chimney Butte.',
  },
  {
    id: 'wildwest-prospectors-drift', name: 'Prospector\'s Drift', type: 'drift', route: 'wildwest-sundown', laps: 1,
    sweep: { from: 16.6, to: 17.4, weather: clear(0.15), sunYaw: EVENING_YAW, baseCloud: 0.15 },
    classes: ALL, rivals: [],
    targets: [5000, 10000, 16500, 26500], reward: 4000,
    blurb: 'No rivals and no clock. Chain slides up the wash and through Prospector\'s Bends, then land the leap clean to keep the chain going.',
  },
  {
    id: 'wildwest-beat-the-sundown', name: 'Beat the Sundown', type: 'sunset', route: 'wildwest-goldspur', laps: 3,
    sweep: { from: 18.6, to: 18.97, weather: clear(0.15), sunYaw: EVENING_YAW, baseCloud: 0.2 },
    classes: ALL, rivals: [],
    targets: [180000, 175000, 170000, 158500], reward: 6000,
    deadline: 18.97,
    blurb: 'Three laps before the sun touches the hills west of town. It won\'t wait for you.',
  },
  {
    id: 'wildwest-lantern-night', name: 'Lantern Night', type: 'circuit', route: 'wildwest-goldspur', laps: 4,
    sweep: { from: 20.8, to: 21.6, weather: clear(0.1), sunYaw: EVENING_YAW, baseCloud: 0.1 },
    classes: ALL, rivals: ['nyx', 'rook', 'mags', 'celeste', 'pia'], pace: 1,
    targets: [0, 0, 0, 214000], reward: 12000,
    blurb: 'Four laps of Goldspur by lamplight. The forge is lit, the church bell rings, and the gully gate\'s lanterns show you the way.',
  },
];

/** The event the Drive button starts on a first visit to this city. */
export const FIRST_EVENT = 'wildwest-sundown-run';

export const CHAMPIONSHIPS: Championship[] = [
  {
    id: 'wildwest-cup', name: 'Sundown Cup', classes: ALL, unlock: 0,
    events: EVENTS.map((e) => e.id),
    blurb: 'Five events round Goldspur, from a hazy dawn in the gully to four laps under the lamps.',
    bonus: 15000,
  },
];
