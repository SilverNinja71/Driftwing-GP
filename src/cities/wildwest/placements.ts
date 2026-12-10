// Ramps, rings and crowds per route (CITY.md §12.1, GAMEPLAY 2.1 with R2 'earth', D36), spread
// into each RouteDef by routes.ts. Typed with the engine's own RampSite, RingSite and CrowdSite
// (src/world/placements.ts, types only). tests/contract.test.ts runs the engine's validateRamps and
// validateRings on both routes. Every kicker is full width with the contract's defaults (D7).
// Pure TS (no three.js).

import type { RouteDef } from '../../world/track';
import type { CrowdSite, RampSite, RingSite } from '../../world/placements';

export type RoutePlacements = Pick<RouteDef, 'ramps' | 'rings' | 'crowds'>;
interface Sites { ramps: RampSite[]; rings: RingSite[]; crowds: CrowdSite[] }

const SUNDOWN: Sites = {
  ramps: [
    { s: 316, kind: 'kicker', style: 'planks' }, // R0 Tie-Pile Jump (race m 280): a stack of fresh ties
    { s: 922, kind: 'kicker', style: 'stone' }, // R1 Slickrock Ramp: a sandstone ledge across Long Wash
    { s: 2960, kind: 'kicker', style: 'earth' }, // R2 Culvert Jump: graded dirt over the culvert's fill (D36)
  ],
  rings: [
    { ramp: 0, t: 0.5, lat: -3 }, // the Tie-Pile Ring, 3 m left so the low sun sits in it
    { ramp: 1, t: 0.5 }, // the Slickrock Ring
    { gate: 0, t: 0.413 }, // the Sundown Ring, in Sundown Arch's opening
    { ramp: 2, t: 0.5 }, // the Culvert Ring
  ],
  crowds: [
    { x: 90, z: -205, size: 1 }, // the depot forecourt and platform
    { x: -1175, z: -600, size: 0.8 }, // the mine yard
    { x: -1540, z: -532, size: 1.5 }, // the east rim, beside the leap's lip
    { x: -1805, z: -590, size: 1.5 }, // the west rim, at the landing
  ],
};

const GOLDSPUR: Sites = {
  ramps: [
    { s: 280, kind: 'kicker', style: 'planks' }, // R0 Tie-Pile Jump: the sprint's lip, on the shared road
    { s: 610, kind: 'kicker', style: 'planks' }, // R3 Cattle Chute: a timber loading chute
  ],
  rings: [
    { ramp: 0, t: 0.5, lat: -3 }, // the Tie-Pile Ring
    { ramp: 1, t: 0.5 }, // the Chute Ring
    { gate: 0, t: 0.45 }, // the Gully Ring
  ],
  crowds: [
    { x: 90, z: -205, size: 1 }, // the depot
    { x: -318, z: -60, size: 1 }, // the stockyards, at R3
    { x: -282, z: 244, size: 1.5 }, // the gully crowd, beside the lip
    { x: -96, z: 238, size: 1 }, // the far rim, past the landing
    { x: 12, z: 206, size: 1 }, // Church Corner: sound only (D23); the figures stand outside the fence
  ],
};

export const PLACEMENTS: Record<string, RoutePlacements> = {
  'wildwest-sundown': SUNDOWN,
  'wildwest-goldspur': GOLDSPUR,
};

/** Each ramp's lip (GAMEPLAY 2.2, CITY.md §12.1), for the tests: route id -> [x, y, z] per ramp. */
export const LIPS: Record<string, [number, number, number][]> = {
  'wildwest-sundown': [[-96.6, 120.0, -159.4], [-606.7, 115.3, -288.3], [-2248.6, 136.6, -605.1]],
  'wildwest-goldspur': [[-96.6, 120.0, -159.4], [-342.1, 118.8, -59.1]],
};

/** The flight zones the overhead rule protects (CITY.md §15.3), road metres. */
export const FLIGHT_ZONES: Record<string, [number, number][]> = {
  'wildwest-sundown': [[301, 421], [907, 1027], [2945, 3065]],
  'wildwest-goldspur': [[265, 385], [595, 715]],
};
