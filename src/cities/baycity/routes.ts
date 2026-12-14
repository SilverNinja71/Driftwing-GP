// The bay city's two routes. Fogline Run is the sprint: off the headland through wing gate 1 over
// Headland Gully, Fogline Bend, the 1,040 m bridge through both portals, Anchorage Corner, wing gate
// 2 over the Hollow, down Fort Hill Steps' crests to the kicker on its last crossing, along the
// marina, over both drawbridges and to the waterfront finish. Lantern Hill Circuit is the lap: the
// promenade kicker, the drawbridges, Lagoon Sweep, the Old Reservoir gate, Painted Row, the crooked
// Hydrangea Bends and the 20 % Cable Drop.

import type { LampZone, RouteDef, SetPiece } from '../../world/track';
import type { Placements, RampSite } from '../../world/placements';
import { land } from './land';
import { clear } from './sky';
import { FOGLINE_POINTS, LANTERN_POINTS } from './points';

/** A plate kicker on a crossing's flat terrace (len 11, h 1.7). */
const PLATE = (s: number): RampSite => ({ s, kind: 'kicker', len: 11, h: 1.7, style: 'plate' });

/** The routes' ramps, rings and crowds (CITY.md 5.3). */
export const PLACEMENTS = {
  fogline: {
    ramps: [PLATE(2890)], // Fort Hill Steps' last crossing: race m 2,854
    rings: [{ gate: 0, t: 0.5 }, { gate: 1, t: 0.5 }, { ramp: 0, t: 0.5 }], // Gully, Hollow, Fort Hill
    crowds: [
      { s: 2040, side: 1 }, // Anchorage Corner, the outside of the drift
      { s: 2545, side: 1, size: 0.8 }, // the Hollow's landing bank
      { s: 2700, side: -1 }, // Fort Hill Steps' first crossing
      { s: 3180, side: -1, size: 0.8 }, // the marina seawall
    ],
  },
  lantern: {
    ramps: [PLATE(200), PLATE(2680)], // the promenade, westbound; the Cable Drop's first crossing
    rings: [{ gate: 0, t: 0.5 }, { ramp: 0, t: 0.5 }, { ramp: 1, t: 0.5 }], // Reservoir, Promenade, Drop
    crowds: [
      { s: 1160, side: 1, size: 1.2 }, // Lagoon Sweep's lawn
      { s: 1910, side: 1, size: 1.5 }, // Painted Row Park
      { s: 2200, side: 1, size: 1.5 }, // the lantern garden atop Hydrangea Bends
      { s: 2791, side: 0 }, // the Drop's second crossing
      { s: 2960, side: 1, size: 2 }, // the plaza by the turntable
      { x: -195, z: -33, size: 2 }, // the Old Reservoir's lawn by the gatehouse
    ],
  },
} satisfies Record<'fogline' | 'lantern', Placements>;

/** Replay set pieces (for the lead's `setPieces`, L7): road s and the kind of shot. */
export const SET_PIECES: Record<string, SetPiece[]> = {
  'baycity-fogline': [
    { s: 112, kind: 'glide', side: 1 }, { s: 1027, kind: 'tunnel' }, { s: 1377, kind: 'crane' },
    { s: 2212, kind: 'glide', side: 1 }, { s: 2890, kind: 'low' },
  ],
  'baycity-lantern': [
    { s: 200, kind: 'low' }, { s: 1484, kind: 'glide', side: 1 }, { s: 2290, kind: 'crane' }, { s: 2680, kind: 'tunnel' },
  ],
};
/** Gate 1's replay look (L7). */
export const GATE_LOOK: Record<string, { yaw: number; from: number; to: number }[]> = { 'baycity-fogline': [{ yaw: -0.26, from: 0.1, to: 0.6 }] };

export type LampPost = 'bridge' | 'hillcrest' | 'seawall' | 'globe';
/** Street lamps along the routes (L6; P4 builds posts and pools from it), staggered by half a spacing. */
export const LAMP_ZONES: Record<string, { from: number; to: number; spacing: number; colour: string; post: LampPost; postFrom?: { s: number; post: LampPost } }[]> = {
  'baycity-fogline': [
    { from: 882, to: 1872, spacing: 45, colour: '#ffa54a', post: 'bridge' },
    { from: 2559, to: 3056, spacing: 36, colour: '#ffc48a', post: 'hillcrest' },
    { from: 3056, to: 3440, spacing: 30, colour: '#ffc48a', post: 'seawall' },
    { from: 3640, to: 4056, spacing: 30, colour: '#ffc48a', post: 'seawall' },
  ],
  'baycity-lantern': [
    { from: 0, to: 310, spacing: 30, colour: '#ffc48a', post: 'seawall' },
    { from: 500, to: 1460, spacing: 36, colour: '#ffc48a', post: 'seawall', postFrom: { s: 805, post: 'hillcrest' } },
    { from: 1830, to: 2590, spacing: 25, colour: '#ffc48a', post: 'globe' },
    { from: 2590, to: 3205, spacing: 30, colour: '#ffc48a', post: 'hillcrest', postFrom: { s: 2918, post: 'seawall' } },
  ],
};

/** The road's lamp zones for the engine (both sides, the far side half a spacing along); the
 *  posts themselves stay the city's own (lamps.ts). */
const lampZones = (id: string): LampZone[] =>
  LAMP_ZONES[id].map((z) => ({ from: z.from, to: z.to, spacing: z.spacing, side: 0, stagger: true, colour: z.colour }));

export const fogline = (): RouteDef => ({
  id: 'baycity-fogline', name: 'Fogline Run', city: 'baycity', land,
  area: 'San Francisco: the headlands, the bridge, Fort Hill and the waterfront',
  theme: 'strait', closed: false, points: FOGLINE_POINTS,
  width: 12, shoulder: 2.6, barrier: 'concrete', checkpointSpacing: 330, minY: 4.5,
  maxGrade: 0.2, heightWindow: 9,
  // the AI slows 2 m/s for every corner under R 70 (the gully loops: E3 with cutGrade)
  downhillCut: 2, cutGrade: 1,
  dressedSpans: [
    { from: 857, to: 1897, dress: 'suspension-bridge' },
    { from: 3305, to: 3321, dress: 'canal-bridge' },
    { from: 3457, to: 3479, dress: 'slip-bascule' },
  ],
  // gate 1 is 76 race m after the line: today a gate needs a full wing, so the field starts with one
  // (drop it when the gameplay merge launches gates for free)
  startWing: 1,
  wingGates: [
    { launch: [-1191.5, -1940], land: [-1418.4, -1940], minSpeed: 18, minApex: 14, rivals: { gap: 3 } }, // Headland Gully (its look waits in GATE_LOOK: Amazon's test keeps WingGateDef.look for the Leap)
    { launch: [-1438.5, -500], land: [-1211.6, -500], minApex: 12 }, // the Hollow
  ],
  barrierZones: [
    { from: 0, to: 60, kind: 'none' }, // the viewpoint and the start crowd
    { from: 60, to: 554.7, kind: 'wood' }, // the headland road
    { from: 554.7, to: 857.4, kind: 'stone' }, // Fogline Bend and the north approach
    { from: 857.4, to: 1897.4, kind: 'guardrail' }, // the bridge
    { from: 1897.4, to: 2225.7, kind: 'stone' }, // the bluff
    { from: 2225.7, to: 2559.2, kind: 'wood' }, // round the Hollow
    { from: 2559.2, to: 3287.3, kind: 'stone' }, // Fort Hill Steps' retaining walls, the marina seawall
    { from: 3287.3, to: 3492.3, kind: 'guardrail' }, // the canal bridge and the drawbridge
    { from: 3492.3, to: 4157.3, kind: 'none' }, // the finish promenade and the run-off
  ],
  driftZones: [
    { from: 544.7, to: 744.7, name: 'Fogline Bend' },
    { from: 1937.4, to: 2137.4, name: 'Anchorage Corner' },
  ],
  runoff: { stopAt: 560, legs: [{ len: 640, curv: 0, grade: 0 }] }, // the Albatross field stops at +517 to +560
  closure: { style: 'trestle', extras: ['blocks'] },
  lampZones: lampZones('baycity-fogline'),
  setPieces: SET_PIECES['baycity-fogline'],
  ...PLACEMENTS.fogline,
});

export const lantern = (): RouteDef => ({
  id: 'baycity-lantern', name: 'Lantern Hill Circuit', city: 'baycity', land,
  area: 'San Francisco: the waterfront, the Heights and Lantern Hill',
  theme: 'hills', closed: true, points: LANTERN_POINTS,
  width: 11.5, shoulder: 2.6, barrier: 'concrete', checkpointSpacing: 310, minY: 4.5,
  maxGrade: 0.2, heightWindow: 9,
  downhillCut: 2, // the reservoir road and the Bends (the plaza corner, R ~79, is too open to be marked)
  dressedSpans: [
    { from: 329, to: 351, dress: 'slip-bascule' },
    { from: 487, to: 503, dress: 'canal-bridge' },
  ],
  wingGates: [{ launch: [-304, -80], land: [-77.2, -80] }], // the Old Reservoir
  barrierZones: [
    { from: 0, to: 300, kind: 'none' }, // the promenade and the start crowd
    { from: 300, to: 520, kind: 'guardrail' }, // the drawbridge and the canal bridge
    { from: 520, to: 805.6, kind: 'stone' }, // the marina seawall
    { from: 805.6, to: 1347.6, kind: 'wood' }, // Lagoon Rise and Sweep: the park's rail fence
    { from: 1347.6, to: 1791.1, kind: 'stone' }, // round the Old Reservoir
    { from: 1791.1, to: 2192.3, kind: 'none' }, // Ridge Street past Painted Row
    { from: 2192.3, to: 2590.4, kind: 'stone' }, // Hydrangea Bends' garden walls
    { from: 2590.4, to: 2918.2, kind: 'concrete' }, // the Cable Drop: striped race blocks
    { from: 2918.2, to: 3222.4, kind: 'none' }, // the plaza and the promenade
  ],
  driftZones: [
    { from: 970.6, to: 1347.6, name: 'Lagoon Sweep' },
    { from: 2192.3, to: 2600.4, name: 'Hydrangea Bends' },
  ],
  lampZones: lampZones('baycity-lantern'),
  setPieces: SET_PIECES['baycity-lantern'],
  ttSweep: { from: 12.4, to: 12.9, weather: clear(0.15) }, // the trial at noon
  ...PLACEMENTS.lantern,
});

export const ROUTES: Record<string, () => RouteDef> = { 'baycity-fogline': fogline, 'baycity-lantern': lantern };
export const ROUTE_ORDER = ['baycity-fogline', 'baycity-lantern'];
