// The Sumaúma Cup: five events at Sumaúma Falls. Golden Canopy leaps the gorge beside the falls at
// golden hour, Buttress Ballet slides the roots in the morning steam, Cloudburst outruns a storm
// that breaks on the Canopy Stair, Sun in the Crown beats the sunset into the Mother Tree's crown,
// and Firefly Night races five laps into the dark. The targets are re-timed on the merged build with
// `GATES=1 npx tsx scripts/time-events.ts` (a race's par is 0.98 x the pilot's time; Sun in the
// Crown keeps its 140 s sunset and scales the rest from the pilot's 111.8 s). No event sets `pace`: in the career
// the contract's pace owns it, and outside it `pace` would multiply that twice.

import type { EventDef } from '../../game/race';
import type { Championship } from '../types';
import { CLOUDBURST, FIREFLY_NIGHT, HUMID_HAZE, MORNING_STEAM, clear } from './sky';

const ALL = ['A', 'B', 'C', 'D'];

/** Sun in the Crown: the hour and sun yaw that put the setting sun on the Mother Tree's crown top
 *  (places.ts MOTHER.top: 430, 151, −415) seen from the circuit's line (92, 3.0, 470) with the eye
 *  2.2 m up (tod.ts sunToward(430 − 92, 151 − 5.2, −415 − 470)). A test checks they still agree. */
export const CROWN = { hour: 18.4371, yaw: 2.0971 };

export const EVENTS: EventDef[] = [
  {
    id: 'amazon-golden-canopy', name: 'Golden Canopy', type: 'sprint', route: 'amazon-canopy', laps: 1,
    sweep: { from: 17.0, to: 20.0, weather: HUMID_HAZE, sunYaw: -1.0, baseCloud: 0.35 },
    classes: ALL, rivals: ['mags', 'nyx', 'dario', 'celeste', 'rook'],
    targets: [0, 0, 0, 110000], reward: 4000,
    blurb: 'Golden hour at Sumaúma Falls. Slide through the buttress roots to fill your boost, climb the Canopy Stair, and leap the gorge beside the falls. Finish on the beach as the torches light.',
  },
  {
    id: 'amazon-buttress-ballet', name: 'Buttress Ballet', type: 'drift', route: 'amazon-canopy', laps: 1,
    sweep: { from: 8.0, to: 9.2, weather: MORNING_STEAM, sunYaw: 0, baseCloud: 0.3 },
    classes: ALL, rivals: [],
    targets: [2000, 4000, 6000, 10000], reward: 4500,
    blurb: 'No rivals, just the roots and the morning steam. Every slide in Buttress Alley, round the Turnstile Tree and under the Lianas counts double. Between them, the bridges have no rails.',
  },
  {
    id: 'amazon-cloudburst', name: 'Cloudburst', type: 'sprint', route: 'amazon-canopy', laps: 1,
    sweep: { from: 14.6, to: 16.2, weather: CLOUDBURST, sunYaw: 0.4, baseCloud: 0.6 },
    classes: ALL, rivals: ['nyx', 'dario', 'celeste', 'rook', 'pia'],
    targets: [0, 0, 0, 120500], reward: 6000,
    blurb: 'An afternoon storm is coming over the escarpment. It breaks on the Canopy Stair, so mind the open edges, then clears as you leap the falls.',
  },
  {
    id: 'amazon-sun-in-the-crown', name: 'Sun in the Crown', type: 'sunset', route: 'amazon-varzea', laps: 2,
    sweep: { from: CROWN.hour - 0.75, to: CROWN.hour, weather: clear(0.2), sunYaw: CROWN.yaw, baseCloud: 0.2 },
    classes: ALL, rivals: [],
    targets: [140000, 130000, 119500, 112000], reward: 7000,
    deadline: CROWN.hour,
    blurb: 'Two laps of the flooded forest. See the giant tree on the plateau, right of the start straight? Cross the line before the sun sinks into its crown.',
  },
  {
    id: 'amazon-firefly-night', name: 'Firefly Night', type: 'circuit', route: 'amazon-varzea', laps: 5,
    sweep: { from: 18.6, to: 21.4, weather: FIREFLY_NIGHT, sunYaw: 0, baseCloud: 0.25 },
    classes: ALL, rivals: ['nyx', 'mags', 'celeste', 'dario', 'pia'],
    targets: [0, 0, 0, 274000], reward: 12000,
    blurb: 'Five laps from sunset into the night. Lanterns on the boardwalk, fireflies over the water, and eyes shining in the reeds.',
  },
];

/** The city's first event (the game's own first race stays Japan's). */
export const FIRST_EVENT = 'amazon-golden-canopy';

export const CHAMPIONSHIPS: Championship[] = [
  {
    id: 'amazon-cup', name: 'Sumaúma Cup', classes: ALL,
    unlock: 0, // set by the tour owner
    events: EVENTS.map((e) => e.id),
    bonus: 15000,
    blurb: 'Five events at Sumaúma Falls: leap the gorge beside the falls, slide the buttress roots, outrun a storm and the sunset, then race into a night of fireflies.',
  },
];
