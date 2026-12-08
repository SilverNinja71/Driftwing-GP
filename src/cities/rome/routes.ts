// Rome's two routes (CITY.md 5): the Circuito dei Fori, a 3,156 m lap from the Fori avenue past
// the great arena, San Gregorio, the Circus, the Tiber's quay, the tunnel under the Capitoline and
// the Piazza Venezia hairpin; and the Corsa dei Trionfi, a sprint over the same road in the same
// direction (sprint s = circuit s - 1603), from the Circus round to San Gregorio. The control
// points are LAYOUT 2.2 and 2.3's frozen lists (y only where the height is pinned).

import type { RouteDef, RoutePoint } from '../../world/track';
import type { CrowdSite } from '../../world/placements';
import { land } from './land';
import { N } from './names';

// rome-anello: 94 control points
const ANELLO_POINTS: RoutePoint[] = [
  { x: 149.4, z: 110.4 }, { x: 221.9, z: 144.2 }, { x: 294.4, z: 178 }, { x: 366.9, z: 211.8 },
  { x: 439.4, z: 245.6 }, { x: 493.8, z: 271 }, { x: 524.6, z: 285.3 }, { x: 533.7, z: 289.5 },
  { x: 558.7, z: 293.5 }, { x: 582, z: 283.6 }, { x: 594.5, z: 273.5 }, { x: 616.8, z: 264.1 },
  { x: 640.8, z: 267.9 }, { x: 659.1, z: 283.8 }, { x: 666.2, z: 307 }, { x: 666.4, z: 323 },
  { x: 673.9, z: 347.2 }, { x: 693, z: 363.8 }, { x: 714.7, z: 374 }, { x: 729.2, z: 380.8 },
  { x: 749.3, z: 392.8 }, { x: 766.4, z: 408.8 }, { x: 779.9, z: 428 }, { x: 789, z: 449.5 },
  { x: 793.5, z: 472.5 }, { x: 793.1, z: 495.9 }, { x: 787.8, z: 518.7 }, { x: 777.9, z: 539.9 },
  { x: 763.8, z: 558.6 }, { x: 746.2, z: 574 }, { x: 725.7, z: 585.4 }, { x: 703.3, z: 592.2 },
  { x: 680, z: 594.2 }, { x: 656.7, z: 591.4 }, { x: 634.6, z: 583.8 }, { x: 611.8, z: 573.1 },
  { x: 589, z: 562.5 }, { x: 566.2, z: 551.9 }, { x: 543.5, z: 541.3 }, { x: 520.7, z: 530.7 },
  { x: 497.9, z: 520 }, { x: 471.8, z: 517.4 }, { x: 449.6, z: 531.5 }, { x: 441, z: 556.3 },
  { x: 440, z: 610 }, { x: 440, z: 660, y: 14.5 }, { x: 440, z: 720, y: 13.5 }, { x: 440, z: 775, y: 12.5 },
  { x: 440, z: 819.7, y: 11.5 }, { x: 435.7, z: 835.7, y: 11.5 }, { x: 424, z: 847.4, y: 11.5 }, { x: 408, z: 851.7, y: 11.5 },
  { x: 392, z: 847.4, y: 11.5 }, { x: 345.4, z: 822.4, y: 10.5 }, { x: 283.6, z: 789.4, y: 10.5 }, { x: 221.9, z: 756.5, y: 10.5 },
  { x: 160.1, z: 723.5, y: 10.5 }, { x: 98.4, z: 690.6, y: 10.5 }, { x: 36.6, z: 657.6, y: 10.5 }, { x: -7.5, z: 634.1, y: 11.2 },
  { x: -42, z: 628, y: 12.4 }, { x: -82, z: 628, y: 13.9 }, { x: -118, z: 630, y: 14.8 }, { x: -146, z: 622, y: 14.8 },
  { x: -163, z: 602, y: 13.8 }, { x: -169, z: 572, y: 11.2 }, { x: -169, z: 540, y: 8.3 }, { x: -169, z: 505, y: 5.2 },
  { x: -169, z: 470, y: 2.9 }, { x: -169, z: 440, y: 2.6 }, { x: -169, z: 410, y: 3.6 }, { x: -169, z: 380, y: 6 },
  { x: -169, z: 350, y: 8.6 }, { x: -168, z: 320, y: 11.2 }, { x: -164, z: 292, y: 13.4 }, { x: -150, z: 270, y: 14.7 },
  { x: -126, z: 258, y: 15 }, { x: -106, z: 240, y: 14.6 }, { x: -98, z: 210, y: 14.6 }, { x: -96, z: 178, y: 15 },
  { x: -96, z: 145, y: 15.5 }, { x: -95, z: 110, y: 15.5 }, { x: -84, z: 74, y: 15.5 }, { x: -60, z: 42, y: 15.5 },
  { x: -32, z: 0, y: 15.5 }, { x: -27.7, z: -16, y: 15.5 }, { x: -16, z: -27.7, y: 15.5 }, { x: 0, z: -32, y: 15.5 },
  { x: 16, z: -27.7, y: 15.5 }, { x: 27.7, z: -16, y: 15.5 }, { x: 32, z: 0, y: 15.5 }, { x: 34, z: 26, y: 15.5 },
  { x: 46, z: 50, y: 15.5 }, { x: 70, z: 72, y: 15.5 },
];

// rome-trionfi: 92 control points
const TRIONFI_POINTS: RoutePoint[] = [
  { x: 398.3, z: 850.6, y: 10.8 }, { x: 371.9, z: 836.5, y: 10.8 }, { x: 345.4, z: 822.4, y: 10.5 }, { x: 283.6, z: 789.4, y: 10.5 },
  { x: 221.9, z: 756.5, y: 10.5 }, { x: 160.1, z: 723.5, y: 10.5 }, { x: 98.4, z: 690.6, y: 10.5 }, { x: 36.6, z: 657.6, y: 10.5 },
  { x: -7.5, z: 634.1, y: 11.2 }, { x: -42, z: 628, y: 12.4 }, { x: -82, z: 628, y: 13.9 }, { x: -118, z: 630, y: 14.8 },
  { x: -146, z: 622, y: 14.8 }, { x: -163, z: 602, y: 13.8 }, { x: -169, z: 572, y: 11.2 }, { x: -169, z: 540, y: 8.3 },
  { x: -169, z: 505, y: 5.2 }, { x: -169, z: 470, y: 2.9 }, { x: -169, z: 440, y: 2.6 }, { x: -169, z: 410, y: 3.6 },
  { x: -169, z: 380, y: 6 }, { x: -169, z: 350, y: 8.6 }, { x: -168, z: 320, y: 11.2 }, { x: -164, z: 292, y: 13.4 },
  { x: -150, z: 270, y: 14.7 }, { x: -126, z: 258, y: 15 }, { x: -106, z: 240, y: 14.6 }, { x: -98, z: 210, y: 14.6 },
  { x: -96, z: 178, y: 15 }, { x: -96, z: 145, y: 15.5 }, { x: -95, z: 110, y: 15.5 }, { x: -84, z: 74, y: 15.5 },
  { x: -60, z: 42, y: 15.5 }, { x: -32, z: 0, y: 15.5 }, { x: -27.7, z: -16, y: 15.5 }, { x: -16, z: -27.7, y: 15.5 },
  { x: 0, z: -32, y: 15.5 }, { x: 16, z: -27.7, y: 15.5 }, { x: 27.7, z: -16, y: 15.5 }, { x: 32, z: 0, y: 15.5 },
  { x: 34, z: 26, y: 15.5 }, { x: 46, z: 50, y: 15.5 }, { x: 70, z: 72, y: 15.5 }, { x: 149.4, z: 110.4 },
  { x: 221.9, z: 144.2 }, { x: 294.4, z: 178 }, { x: 366.9, z: 211.8 }, { x: 439.4, z: 245.6 },
  { x: 493.8, z: 271 }, { x: 524.6, z: 285.3 }, { x: 533.7, z: 289.5 }, { x: 558.7, z: 293.5 },
  { x: 582, z: 283.6 }, { x: 594.5, z: 273.5 }, { x: 616.8, z: 264.1 }, { x: 640.8, z: 267.9 },
  { x: 659.1, z: 283.8 }, { x: 666.2, z: 307 }, { x: 666.4, z: 323 }, { x: 673.9, z: 347.2 },
  { x: 693, z: 363.8 }, { x: 714.7, z: 374 }, { x: 729.2, z: 380.8 }, { x: 749.3, z: 392.8 },
  { x: 766.4, z: 408.8 }, { x: 779.9, z: 428 }, { x: 789, z: 449.5 }, { x: 793.5, z: 472.5 },
  { x: 793.1, z: 495.9 }, { x: 787.8, z: 518.7 }, { x: 777.9, z: 539.9 }, { x: 763.8, z: 558.6 },
  { x: 746.2, z: 574 }, { x: 725.7, z: 585.4 }, { x: 703.3, z: 592.2 }, { x: 680, z: 594.2 },
  { x: 656.7, z: 591.4 }, { x: 634.6, z: 583.8 }, { x: 611.8, z: 573.1 }, { x: 589, z: 562.5 },
  { x: 566.2, z: 551.9 }, { x: 543.5, z: 541.3 }, { x: 520.7, z: 530.7 }, { x: 497.9, z: 520 },
  { x: 471.8, z: 517.4 }, { x: 449.6, z: 531.5 }, { x: 441, z: 556.3 }, { x: 440, z: 610 },
  { x: 440, z: 660, y: 14.5 }, { x: 440, z: 720, y: 13.5 }, { x: 440, z: 750, y: 12.9 }, { x: 440, z: 785, y: 12.3 },
];

/** The wing gate on the Fori avenue: L(474) to L(683.8), a 210 m glide along the arena's wall.
 *  minApex lifts it level with the arena's second storey (the computed apex is 6.3 m). */
const GATE = { launch: [524.4, 285.5] as [number, number], land: [714.6, 374.2] as [number, number], minApex: 10 };

/** The open quay (W3-W6): the river side of the quay left open, with no wall, so a car steered
 *  off it falls into the Tiber. Off until the engine reads open edges, falls and water; the
 *  stone stays until then. */
export const OPEN_QUAY = false;
const openQuay = (from: number, to: number): NonNullable<RouteDef['barrierZones']> =>
  OPEN_QUAY ? [{ from, to, kind: 'none', side: -1, open: true }] : [];

/** Where the crowds cheer (GAMEPLAY 4, with the gate's site moved to the re-laid group). */
export const ROME_CROWDS: CrowdSite[] = [
  { x: 599, z: 344.5, size: 2.5 }, // between the glide and the arena's wall: the signature moment's crowd
  { x: 622, z: 297, size: 1.5 }, // the Oppian hill inside the loop, under the pines
  { x: 468, z: 700, size: 1 }, // San Gregorio, Celian side (R1 and the sprint's finish)
  { x: 412, z: 735, size: 1 }, // San Gregorio, Palatine side
  { x: 212, z: 711, size: 2 }, // the Palatine slope above the Chariot Straight
  { x: 151, z: 826, size: 3 }, // the Aventine bank: the Circus's grandstand, the loudest place in Rome
  { x: -141, z: 505, size: 1 }, // the Lungotevere parapet above the quay (R3)
  { x: -262, z: 492, size: 1 }, // the island, across the water
  { x: 0, z: -60, size: 2 }, // Piazza Venezia, north of the hairpin, facing away from the monument's steps
];

export function anello(): RouteDef {
  return {
    id: 'rome-anello', name: N.routes.anello, area: N.area, city: 'rome', land,
    theme: 'fora', closed: true, width: 13, barrier: 'stone', minY: 2.5, bridgeAbove: 14, checkpointSpacing: 320,
    barrierZones: [
      { from: 1625, to: 2020, kind: 'wood' }, // the Circus Maximus: a low timber rail on the grass
      { from: 2585, to: 2765, kind: 'concrete' }, // the tunnel's tube walls
      ...openQuay(2300, 2440), // the open quay (W3-W6): stone until the engine opens it
    ],
    lampZones: [
      { from: 0, to: 1250, spacing: 30, side: 0, stagger: true }, // the Fori, the arena and San Gregorio
      { from: 2233, to: 2585, spacing: 25, side: 1, colour: '#ffd08a' }, // the quay: lamps on the embankment
      { from: 2585, to: 2765, spacing: 12, side: 0, colour: '#ffae52' }, // the tunnel
      { from: 2850, to: 3156, spacing: 30, side: 0 }, // Piazza Venezia and the run to the line
    ],
    setPieces: [{ s: 414, kind: 'glide' }, { s: 1763, kind: 'crane' }, { s: 2350, kind: 'low' }, { s: 2752, kind: 'tunnel' }],
    driftZones: [
      { from: 690, to: 1070, name: N.drift.arena },
      { from: 1525, to: 1630, name: N.drift.capena },
      { from: 2850, to: 3000, name: N.drift.venezia },
    ],
    wingGates: [GATE],
    ramps: [
      { s: 180, kind: 'kicker', flight: 75, style: 'stone' }, // R0: the first race's early kicker on the Fori
      { s: 1323, kind: 'kicker', flight: 90, style: 'planks' }, // R1: through the aqueduct's road arch
      { s: 2263, kind: 'kicker', flight: 90, style: 'planks' }, // R3: off the Lungotevere, down to the quay
    ],
    rings: [{ gate: 0, t: 0.5 }, { ramp: 1, t: 0.667 }], // A on the gate, B in the aqueduct's arch
    crowds: ROME_CROWDS,
    points: ANELLO_POINTS,
  };
}

export function trionfi(): RouteDef {
  return {
    id: 'rome-trionfi', name: N.routes.trionfi, area: N.area, city: 'rome', land,
    theme: 'circus', closed: false, width: 13, barrier: 'stone', minY: 2.5, bridgeAbove: 14,
    checkpointSpacing: 380, // not 300: 336 would fall inside R2's flight
    barrierZones: [
      { from: 0, to: 417, kind: 'wood' }, // the Chariot Straight
      { from: 982, to: 1162, kind: 'concrete' }, // the tunnel
      ...openQuay(697, 837), // the open quay (W3-W6): stone until the engine opens it
    ],
    lampZones: [
      { from: 630, to: 982, spacing: 25, side: 1 }, // the quay
      { from: 982, to: 1162, spacing: 12, side: 0 }, // the tunnel
      { from: 1247, to: 2803, spacing: 30, side: 0 }, // Piazza Venezia, the Fori and the arena
    ],
    setPieces: [{ s: 1968, kind: 'glide' }, { s: 286, kind: 'crane' }, { s: 747, kind: 'low' }, { s: 1149, kind: 'tunnel' }],
    driftZones: [
      { from: 1247, to: 1397, name: N.drift.venezia },
      { from: 2243, to: 2623, name: N.drift.arena },
    ],
    wingGates: [GATE],
    ramps: [
      { s: 286, kind: 'kicker', flight: 75, style: 'stone' }, // R2: race m 250 on the Chariot Straight
      { s: 660, kind: 'kicker', flight: 90, style: 'planks' }, // R3: the circuit's lip at 2263
    ],
    rings: [{ gate: 0, t: 0.5 }, { ramp: 0, t: 0.5 }], // A, and C on R2's flight
    crowds: ROME_CROWDS,
    runoff: { stopAt: 170, barrier: 'stone', legs: [
      { len: 60, curv: 0, grade: 0.02 }, { len: 80, curv: -4, grade: 0.03 },
      { len: 70, curv: -4, grade: 0 }, { len: 40, curv: 0, grade: 0 },
    ] },
    closure: { style: 'trestle', extras: ['blocks'] },
    points: TRIONFI_POINTS,
  };
}

export const ROUTES: Record<string, () => RouteDef> = { 'rome-anello': anello, 'rome-trionfi': trionfi };
export const ROUTE_ORDER = ['rome-anello', 'rome-trionfi'];
