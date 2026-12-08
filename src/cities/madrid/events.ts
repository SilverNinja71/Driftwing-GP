// The Copa del Ocaso: five events in Madrid from a dusty golden hour to a floodlit night in the
// cauldron (CITY.md 11.1). Every event sweeps the sky from its start hour to its end hour as the
// race goes on. Medal targets come from timing the AI driver on the final build with the gate and
// some drift, as a player can (GATES=1 PILOT_DRIFT=0.6 npx tsx scripts/time-events.ts); Calima's
// come from the career's drift calibration.

import type { EventDef } from '../../game/race';
import type { Championship } from '../types';
import { BALDEO, CALIMA, GOLDEN_DUST, GOLDEN_YAW, NIGHT_YAW, SUNSET_DUST, TORMENTA } from './sky';

const ALL = ['A', 'B', 'C', 'D'];

/** Último Sol: the run must end before the sun sets onto the Monte de las Encinas ridge. */
export const ULTIMO_SOL_DEADLINE = 18.9;
/** Último Sol's medal factors on the pilot's time P (CITY.md 11.1). */
export const ULTIMO_SOL_FACTORS = [1.25, 1.125, 1.04, 0.97] as const;
/** The pilot's time with gate and ramps (ms), from scripts/time-events.ts on the final build. */
const ULTIMO_P = 97500;

export const EVENTS: EventDef[] = [
  {
    id: 'madrid-hora-dorada', name: 'Hora Dorada', type: 'sprint', route: 'madrid-paseo', laps: 1,
    sweep: { from: 17.9, to: 18.7, weather: GOLDEN_DUST, sunYaw: GOLDEN_YAW, baseCloud: 0.25 },
    classes: ALL, rivals: ['mags', 'dario', 'nyx', 'rook', 'pia'],
    targets: [0, 0, 0, 95500], reward: 3000,
    blurb: 'Golden hour on the Gran Paseo. Fly under the twin towers, fly the stadium, then race the low sun down to the river beach.',
  },
  {
    id: 'madrid-calima', name: 'Calima', type: 'drift', route: 'madrid-anillo', laps: 2,
    sweep: { from: 16.6, to: 17.4, weather: CALIMA, sunYaw: GOLDEN_YAW, baseCloud: 0.15 },
    classes: ALL, rivals: [],
    targets: [5000, 10000, 17000, 27000], reward: 3500,
    blurb: 'Saharan dust and a copper sun. Two laps of the stadium circuit, three drift zones a lap: the Ronda pays best.',
  },
  {
    id: 'madrid-tormenta', name: 'Tormenta de Mayo', type: 'sprint', route: 'madrid-paseo', laps: 1,
    sweep: { from: 17.6, to: 18.3, weather: TORMENTA, sunYaw: GOLDEN_YAW, baseCloud: 0.35 },
    classes: ALL, rivals: ['celeste', 'pia', 'mags', 'nyx', 'dario'],
    targets: [0, 0, 0, 101500], reward: 4500,
    blurb: 'A May storm breaks over the stadium. Neon on the wet Avenida de las Luces, then the cloud parts over the river.',
  },
  {
    id: 'madrid-ultimo-sol', name: 'Último Sol', type: 'sunset', route: 'madrid-paseo', laps: 1,
    sweep: { from: 18.45, to: ULTIMO_SOL_DEADLINE, weather: SUNSET_DUST, sunYaw: GOLDEN_YAW, baseCloud: 0.35 },
    classes: ALL, rivals: [],
    targets: ULTIMO_SOL_FACTORS.map((f) => Math.round((f * ULTIMO_P) / 500) * 500) as [number, number, number, number], reward: 6000,
    deadline: ULTIMO_SOL_DEADLINE,
    blurb: 'The sun is setting onto the hills across the river. Reach the beach before it\'s gone.',
  },
  {
    id: 'madrid-noche-caldera', name: 'Noche de La Caldera', type: 'circuit', route: 'madrid-anillo', laps: 3,
    sweep: { from: 20.8, to: 21.8, weather: BALDEO, sunYaw: NIGHT_YAW, baseCloud: 0.2 },
    classes: ALL, rivals: ['nyx', 'mags', 'celeste', 'dario', 'rook'],
    targets: [0, 0, 0, 217000], reward: 12000,
    blurb: 'Three laps under the floodlights, through the cauldron every lap. The streets have just been hosed.',
  },
];

/** The event Madrid's own screens start on (the game's first event stays the first city's). */
export const FIRST_EVENT = 'madrid-hora-dorada';

export const CHAMPIONSHIPS: Championship[] = [
  {
    id: 'madrid-cup', name: 'Copa del Ocaso', classes: ALL, unlock: 0,
    events: EVENTS.map((e) => e.id),
    blurb: 'Five races in Madrid, from a dusty golden hour to a floodlit night in the cauldron.',
    bonus: 15000,
  },
];
