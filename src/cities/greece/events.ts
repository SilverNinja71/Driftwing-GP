// The Helionisos Cup (CITY.md 11.1): five events through one clear Aegean day, from a sunrise on
// the Skala to a sunset over the Temple of Helios. Medal targets re-timed with scripts/time-events.ts (GATES=1) on 8 December (see
// P8 with scripts/time-events.ts). Pure TS (no three.js).

import type { EventDef } from '../../game/race';
import type { Championship } from '../types';
import { AEGEAN_SUNRISE, AEGEAN_HAZE, clear } from './sky';

const ALL = ['A', 'B', 'C', 'D'];

/** Parthenon Sunset: the hour and sun yaw that set the sun behind the Parthenon (62, 75.3, 76) seen from the Dig
 *  Ramp's lip (296.1, 32.2, 270.3) (gp/solve-sun.ts). A test checks they still agree, within 0.3°. */
export const PARTHENON_SUNSET = { hour: 18.489, yaw: 0.841 };

export const EVENTS: EventDef[] = [
  {
    id: 'greece-skala-dawn', name: 'Skala at Dawn', type: 'sprint', route: 'greece-helios', laps: 1,
    sweep: { from: 5.9, to: 7.1, weather: AEGEAN_SUNRISE, sunYaw: 0.25, baseCloud: 0.25 },
    classes: ALL, rivals: ['nyx', 'dario', 'celeste', 'pia', 'mags'], pace: 0.9,
    targets: [0, 0, 0, 78500], reward: 4000,
    blurb: 'Dawn on Helionisos, the town lamps still lit. Fly the Quay Steps, climb the Skala straight into the rising sun, and race the morning to the temple on the cape.',
  },
  {
    id: 'greece-akropolis-ring', name: 'Akropolis Ring', type: 'circuit', route: 'greece-akropolis', laps: 2,
    sweep: { from: 10.0, to: 10.9, weather: AEGEAN_HAZE, sunYaw: 0, baseCloud: 0.1 },
    classes: ALL, rivals: ['mags', 'nyx', 'dario', 'celeste', 'rook'], pace: 0.93,
    targets: [0, 0, 0, 115500], reward: 5000,
    blurb: 'Two laps round the Akropolis in the morning sun: through the old gateway, past the Parthenon, and off the Lion Leap over the town.',
  },
  {
    id: 'greece-noon-drift', name: 'White Noon Drift', type: 'drift', route: 'greece-akropolis', laps: 2,
    sweep: { from: 12.0, to: 12.4, weather: AEGEAN_HAZE, sunYaw: 0, baseCloud: 0.1 },
    classes: ALL, rivals: [],
    targets: [6500, 13000, 21000, 34000], reward: 4500,
    blurb: 'No rivals, no clock: noon on the Akropolis, four drift zones a lap and nothing to hide behind.',
  },
  {
    id: 'greece-parthenon-sunset', name: 'Parthenon Sunset', type: 'sunset', route: 'greece-akropolis', laps: 2,
    sweep: { from: 17.7, to: PARTHENON_SUNSET.hour, weather: clear(0.15), sunYaw: PARTHENON_SUNSET.yaw, baseCloud: 0.15 },
    classes: ALL, rivals: [],
    targets: [146500, 131500, 122000, 113500], reward: 7000,
    deadline: PARTHENON_SUNSET.hour,
    blurb: 'Two laps before the sun drops behind the Parthenon. Fly the Dig Ramp on the last lap and see how close you cut it.',
  },
  {
    id: 'greece-helios-run', name: 'Helios Run', type: 'sprint', route: 'greece-helios', laps: 1,
    sweep: { from: 18.68, to: 19.08, weather: clear(0.15), sunYaw: -0.156, baseCloud: 0.15 },
    classes: ALL, rivals: ['celeste', 'mags', 'nyx', 'dario', 'rook'], pace: 1,
    targets: [0, 0, 0, 78500], reward: 12000,
    blurb: 'The whole island at sunset: the theatre, the quay, the Skala, the white village, and one leap across Icarus Cove to the Temple of Helios.',
  },
];

export const CHAMPIONSHIPS: Championship[] = [
  {
    id: 'greece-cup', name: 'Helionisos Cup', classes: ALL, unlock: 0,
    events: EVENTS.map((e) => e.id),
    blurb: 'Five races round Helionisos, from a gold sunrise over the Aegean to a red sunset over the Temple of Helios.',
    bonus: 15000,
  },
];

export const FIRST_EVENT = 'greece-skala-dawn';
