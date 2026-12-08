// Lake Kagami's two routes. Thousand Gates is the sprint: Lantern Street, the Bamboo Esses, the
// climb through the torii tunnel, the great gate with Mount Takane dead ahead, the glide over the
// Koi Garden, the plunge to the lake and the Mirror Causeway. Mirror Lake is the circuit: the
// street, Heron Inlet, the north shore, the causeway south and the back road under the shrine.

import type { RouteDef, RoutePoint } from '../../world/track';
import { axisDetour } from '../../world/routeKit';
import { AXIS_X, BOWL, CHANNEL, INLET, land } from './land';

/** The hump bridge's crest over the boat channel (m): a bump with a brief float at speed. */
export const HUMP_CREST = 4.2;

/** Lantern Street, Hanamura, north to south (both routes drive it; the circuit northwards). */
const STREET: RoutePoint[] = [
  { x: -530, z: -335 }, { x: -530, z: -255 }, { x: -530, z: -175 }, { x: -530, z: -95 }, { x: -528, z: -15 }, { x: -522, z: 55 },
];
const mid = (CHANNEL.z0 + CHANNEL.z1) / 2;
/** The Mirror Causeway, south to north, with the hump bridge over the boat channel. */
const CAUSEWAY_PTS: RoutePoint[] = [
  { x: AXIS_X, z: -255 }, { x: AXIS_X, z: -365 }, { x: AXIS_X, z: -475 },
  { x: AXIS_X, z: mid + 38, y: 2.5 }, { x: AXIS_X, z: mid, y: HUMP_CREST }, { x: AXIS_X, z: mid - 38, y: 2.5 },
  { x: AXIS_X, z: -695 }, { x: AXIS_X, z: -805 },
];
const rev = (a: RoutePoint[]) => [...a].reverse().map((p) => ({ ...p }));

export function thousandGates(): RouteDef {
  const garden = axisDetour(BOWL.x, BOWL.z, 0, -1, 80, 128, 1, 10);
  // the torii tunnel climbs evenly from 21 m to the great gate at 27.3 m
  const tunnel: [number, number][] = [[-380, 625], [-310, 640], [-235, 632], [-160, 602], [-102, 552], [-64, 484], [-46, 414], [AXIS_X, 362]];
  const points: RoutePoint[] = [
    // Lantern Street, Hanamura: south, away from the lake (the title looks back at the volcano)
    ...STREET,
    // the Bamboo Esses (drift zone): along the shrine hill's west foot
    { x: -505, z: 120 }, { x: -470, z: 185 }, { x: -462, z: 255 }, { x: -488, z: 325 }, { x: -480, z: 400 }, { x: -450, z: 465 }, { x: -446, z: 535 },
    { x: -425, z: 592 },
    // the Thousand Gates: a long climbing curve from east to north up the hill's south face
    ...tunnel.map(([x, z], k) => ({ x, z, y: 21 + (6.3 * k) / (tunnel.length - 1) })),
    // the great gate, then the precinct (pagoda left, hall right) to the terrace edge
    { x: AXIS_X, z: 300 }, garden.before(85), garden.before(40),
    ...garden.pts,
    garden.after(45), garden.after(105),
    // the plunge to the lake, then the Mirror Causeway north to the summit
    { x: AXIS_X, z: -180 }, ...CAUSEWAY_PTS, { x: AXIS_X, z: -905 }, { x: AXIS_X + 2, z: -960 },
  ];
  return {
    id: 'japan-gates', name: 'Thousand Gates', area: 'Akari Shrine', city: 'japan', land, theme: 'shrine', closed: false,
    points, width: 12.5, barrier: 'wood', wingGates: [garden.gate], checkpointSpacing: 300, minY: 2.5, bridgeAbove: 9,
    barrierZones: [{ from: 1512, to: 1700, kind: 'stone' }, { from: 2318, to: 2990, kind: 'stone' }],
    driftZones: [{ from: 450, to: 960, name: 'Bamboo Esses' }],
    // the first race's early flight: festival planks on Lantern Street (race m 220, the lip at
    // y 11 m), with a ring on the flight and two on the Koi Garden glide (GAMEPLAY.md 11.6). The
    // hump bridge is a bump, not a crest, at HUMP_CREST 4.2: no ramp there.
    ramps: [{ s: 256, kind: 'kicker', style: 'planks' }],
    rings: [{ ramp: 0, t: 0.5 }, { gate: 0, t: 0.4 }, { gate: 0, t: 0.6 }],
    // spectators at the great gate and along the causeway's hump bridge (start, finish, the gate
    // and the kicker have their own)
    crowds: [{ s: 1584, size: 1.5 }, { s: 2638, size: 1 }],
    // past the line the shore road climbs gently north towards the mountain: room for a car
    // crossing at full speed off the causeway to stop smoothly
    runoff: { stopAt: 500, legs: [{ len: 220, curv: 0, grade: 0.02 }, { len: 230, curv: -0.4, grade: 0.03 }, { len: 200, curv: -0.9, grade: 0.02 }] },
    closure: { style: 'gate', extras: ['blocks'] },
  };
}

export function mirrorLake(): RouteDef {
  // Heron Inlet on the west shore: the road goes round its landward side, the glide crosses its mouth
  const inlet = axisDetour(-528, INLET.z, 0, -1, 78, 112, -1, 8);
  const street = rev(STREET); // north
  const points: RoutePoint[] = [
    // Lantern Street north from mid-street (the start: the volcano at the end of the street)
    ...street.slice(1),
    // the lakeside plaza, then the west shore north
    { x: -538, z: -410 }, inlet.before(70), inlet.before(25),
    ...inlet.pts,
    inlet.after(30), inlet.after(85),
    // the north shore east, past the inns and boathouses
    { x: -488, z: -860 }, { x: -420, z: -905 }, { x: -320, z: -925 }, { x: -210, z: -928 }, { x: -120, z: -915 }, { x: -62, z: -885 },
    // the Mirror Causeway south (the pagoda ahead on the shrine hill)
    ...rev(CAUSEWAY_PTS),
    // the back road west along the shrine hill's foot, under the Koi Garden
    { x: -62, z: -200 }, { x: -130, z: -165 }, { x: -225, z: -140 }, { x: -320, z: -105 }, { x: -365, z: -40 }, { x: -403, z: -8 },
    // a long right-hander (a 35 m arc) round the street's south end into the finish straight
    { x: -441, z: 25 }, { x: -471, z: 51 }, { x: -489, z: 60 }, { x: -509, z: 57 }, { x: -523, z: 44 }, { x: -529, z: 25 },
  ];
  return {
    id: 'japan-lake', name: 'Mirror Lake', area: 'Hanamura', city: 'japan', land, theme: 'lake', closed: true,
    points, width: 13, barrier: 'wood', wingGates: [inlet.gate], checkpointSpacing: 280, minY: 2.5, bridgeAbove: 9,
    barrierZones: [{ from: 1540, to: 2110, kind: 'stone' }],
    // a ring over Heron Inlet's mouth; spectators at the north shore inns and on the hump bridge
    rings: [{ gate: 0, t: 0.5 }],
    crowds: [{ s: 1250, size: 1.2 }, { s: 1767, size: 1 }],
  };
}

export const ROUTES: Record<string, () => RouteDef> = { 'japan-gates': thousandGates, 'japan-lake': mirrorLake };
export const ROUTE_ORDER = ['japan-gates', 'japan-lake'];
