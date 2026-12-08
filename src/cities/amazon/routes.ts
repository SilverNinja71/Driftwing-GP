// Sumaúma Falls' two routes (CITY.md section 5). The Canopy Run is the sprint: up Falls Creek from
// the river grid, through Buttress Alley's roots and the Hollow, over Caiman Crossing, round the
// Turnstile Tree, up the Canopy Stair onto the plateau, across the gorge in front of the falls (the
// Leap), down Onça Causeway and along the beach. The Várzea Loop is the circuit: the start and the
// roots, down Caiman Creek and back on a boardwalk through the flooded forest, gliding Lily Lagoon.
// The points are the frozen, profiled ones in points.ts.

import type { RouteDef } from '../../world/track';
import { land } from './land';
import { CANOPY_POINTS, VARZEA_POINTS } from './points';
import { BRINK_OPEN, PLANNED, ROUTE_EXTRAS } from './places';

export function canopyRun(): RouteDef {
  return {
    id: 'amazon-canopy', city: 'amazon', land, name: 'Sumaúma Canopy Run', area: 'Sumaúma Falls', theme: 'canopy',
    closed: false, points: CANOPY_POINTS, width: 12.5, barrier: 'wood', bridgeAbove: 3.5, minY: 1.5,
    // the Leap. E8: the camera turns toward the falls. minSpeed 22 (79 km/h): the lip sits just before
    // an r 25 bend, so a pilot who brakes early for it lost the gate in 7 % of charged runs at the
    // default 24; at 22 it lost 1.3 % (DECISIONS.md ## P8)
    wingGates: [{ launch: [56, -425], land: [254, -425], minSpeed: 22, look: PLANNED['amazon-canopy'].look ?? undefined }],
    barrierZones: [
      { from: 765, to: 840, kind: 'none' }, // Caiman Crossing
      { from: 1150, to: 1585, kind: 'none' }, // the Canopy Stair
      { from: 2064, to: 2124, kind: BRINK_OPEN ? 'none' : 'wood' }, // Brink Bridge (E4)
      { from: 2236, to: 2612, kind: 'stone' }, // ruin walls, past the jaguars
      { from: 2612, to: 3058, kind: 'none' }, // Onça Causeway
    ], // 'none' zones hide their rail but keep the engine's wall until open edges (E1, E2) land
    driftZones: [
      { from: 262, to: 612, name: 'Buttress Alley' }, // ends where the Hollow Jump's kicker starts
      { from: 1040, to: 1140, name: 'Turnstile Tree' },
      { from: 3120, to: 3440, name: 'The Lianas' },
    ],
    checkpointSpacing: 370,
    runoff: { stopAt: 380, legs: [{ len: 120, curv: 0, grade: 0 }, { len: 160, curv: -1.2, grade: 0 }, { len: 180, curv: 0, grade: 0.01 }] },
    closure: { style: 'trestle', extras: ['logs'] },
    ramps: [
      { s: 626, kind: 'kicker', len: 14, h: 1.2, style: 'earth' }, // the Hollow Jump (race m 590)
      { s: 886, kind: 'kicker', len: 14, h: 1.2, style: 'earth' }, // the Turnstile Launch
      { s: 2680, kind: 'kicker', len: 20, h: 1.6, w: 7, style: 'stone' }, // the Causeway Step
    ],
    rings: [
      { ramp: 0, t: 0.6 }, // the Hollow Ring
      { ramp: 1, t: 0.5 }, // the Turnstile Ring
      { gate: 0, t: 0.475, lat: -5 }, // the Falls Ring
      { ramp: 2, t: 0.55 }, // the Causeway Ring
    ],
    crowds: [{ x: 230, z: -398, size: 1.2 }, { s: 2575, side: 1, size: 0.6 }],
    // E3b's pillar gaps: ignored by the engine until the field exists
    ...ROUTE_EXTRAS.canopy,
  };
}

export function varzeaLoop(): RouteDef {
  return {
    id: 'amazon-varzea', city: 'amazon', land, name: 'Várzea Loop', area: 'Sumaúma Falls', theme: 'varzea',
    closed: true, points: VARZEA_POINTS, width: 12.5, barrier: 'wood', bridgeAbove: 2, minY: 1.5,
    wingGates: [{ launch: [-344.2627944162882, 543], land: [-115.73720558371173, 543] }], // Lily Lagoon
    // the boardwalk through the flooded forest: open on its straights, railed round the lagoon
    barrierZones: [{ from: 1195, to: 1318, kind: 'none' }, { from: 1543, to: 1592, kind: 'none' }],
    driftZones: [{ from: 170, to: 520, name: 'Buttress Alley' }, { from: 1050, to: 1160, name: 'Caiman Corner' }],
    ramps: [{ s: 740, kind: 'kicker', len: 17, h: 1.2, w: 6, style: 'earth' }], // the Root Hop
    rings: [{ ramp: 0, t: 0.5 }, { gate: 0, t: 0.48, lat: 4, r: 4 }], // the Root Ring, the Lily Ring
    crowds: [{ x: -235, z: 518, size: 1 }], // the lagoon platform
  };
}

export const ROUTES: Record<string, () => RouteDef> = { 'amazon-canopy': canopyRun, 'amazon-varzea': varzeaLoop };
export const ROUTE_ORDER = ['amazon-canopy', 'amazon-varzea'];
