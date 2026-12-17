// The Strait Cup: five events round the bay over one long day, from a fog-bound dawn drift to a
// lamplit night circuit. Above the Fog crosses the strait at golden hour as the marine layer rolls in
// under the deck; Squall Line runs the same road through a Pacific squall; in Between the Towers the
// sun goes down between the bridge's two towers, seen from the circuit's line. Medal targets come
// from timing the AI driver (scripts/time-events.ts), re-timed on the merged build (TIMING.md).

import type { EventDef } from '../../game/race';
import type { Championship } from '../types';
import { clear, MARINE_LAYER, SQUALL, SUNSET_GAP } from './sky';

const ALL = ['A', 'B', 'C', 'D'];

const DAY: EventDef[] = [
  {
    id: 'baycity-above-the-fog', name: 'Above the Fog', type: 'sprint', route: 'baycity-fogline', laps: 1,
    sweep: { from: 17.8, to: 18.9, weather: clear(0.2), sunYaw: 0, baseCloud: 0.2 },
    classes: ALL, rivals: ['mags', 'nyx', 'dario', 'celeste', 'rook'], pace: 1,
    targets: [0, 0, 0, 68500], reward: 3000,
    blurb: 'Golden hour on the north headland. Jump the gully, slide Fogline Bend to fill your nitro, and cross the strait high above the fog. Then down Fort Hill and over the drawbridge to the waterfront.',
  },
  {
    id: 'baycity-marine-layer', name: 'Marine Layer', type: 'drift', route: 'baycity-lantern', laps: 2,
    sweep: { from: 6.0, to: 6.9, weather: MARINE_LAYER, sunYaw: -0.35, baseCloud: 0.35 },
    classes: ALL, rivals: [], targets: [8000, 11000, 14500, 15500], reward: 3500,
    blurb: 'Dawn, and the fog is still in. No rivals and no clock: every slide through Lagoon Sweep and down the three hairpins of Hydrangea Bends counts double. The fog lifts as you go.',
  },
  {
    id: 'baycity-squall', name: 'Squall Line', type: 'sprint', route: 'baycity-fogline', laps: 1,
    sweep: { from: 15.8, to: 16.6, weather: SQUALL, sunYaw: 0, baseCloud: 0.3 },
    classes: ALL, rivals: ['dario', 'celeste', 'rook', 'pia', 'nyx'], pace: 1,
    targets: [0, 0, 0, 70500], reward: 4500,
    blurb: 'A Pacific squall is coming through the strait. It hits on the deck, eases on the bluff and clears for the waterfront.',
  },
  {
    id: 'baycity-between-the-towers', name: 'Between the Towers', type: 'sunset', route: 'baycity-lantern', laps: 2,
    sweep: { from: 18.0, to: SUNSET_GAP.hour, weather: clear(0.15), sunYaw: SUNSET_GAP.yaw, baseCloud: 0.15 },
    classes: ALL, rivals: [], targets: [200000, 180000, 166000, 155000], reward: 6000,
    deadline: SUNSET_GAP.hour,
    blurb: 'Look out past the marina: the sun is going down between the two towers. Finish two laps before it reaches the bridge.',
  },
  {
    id: 'baycity-lamplighter', name: 'Lamplighter', type: 'circuit', route: 'baycity-lantern', laps: 3,
    sweep: { from: 19.1, to: 19.8, weather: clear(0.25), sunYaw: 0, baseCloud: 0.25 },
    classes: ALL, rivals: ['nyx', 'mags', 'celeste', 'dario', 'pia'], pace: 1,
    targets: [0, 0, 0, 233500], reward: 12000,
    blurb: 'Three laps as the city lights up. The sun sets dead ahead on the waterfront, the lamps come on lap by lap, and the Cable Drop throws you at the bay in the dark.',
  },
];

/** The cup's order. The first event must fly in its first 150-600 m: Fogline has no legal kicker or
 *  crest there (gate 1's landing and Fogline Bend leave no room), so the cup opens with Lamplighter
 *  (the promenade kicker, 200 m in) and closes with Above the Fog (the design's fallback, L2). */
export const CUP_ORDER = ['baycity-lamplighter', 'baycity-marine-layer', 'baycity-squall', 'baycity-between-the-towers', 'baycity-above-the-fog'];
export const FIRST_EVENT = CUP_ORDER[0];
/** The events in the cup's order (the order Drive and Next event walk). */
export const EVENTS: EventDef[] = CUP_ORDER.map((id) => DAY.find((e) => e.id === id)!);

export const CHAMPIONSHIPS: Championship[] = [{
  id: 'baycity-cup', name: 'Strait Cup', classes: ALL, unlock: 0, events: CUP_ORDER, bonus: 15000,
  blurb: 'Five races round the bay: a night under the lamps, the fog at dawn, a squall on the strait, a race with the sunset, and last of all the run above the fog.',
}];
