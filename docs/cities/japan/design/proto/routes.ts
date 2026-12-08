// Prototype Japan routes (scratch only).
import type { RouteDef, RoutePoint, WingGateDef } from './track';
import { BOWL, INLET } from './land';

/** Road round one side of a hollow (a garden bowl, an inlet) that leaves and rejoins a straight
 *  axis through its centre (cx, cz) heading (ux, uz); `side` +1 goes round on the right of travel.
 *  Also the wing gate that glides straight along the axis across the hollow, and points on the
 *  axis before and after (a rotated inletDetour). */
export function axisDetour(cx: number, cz: number, ux: number, uz: number, radAlong: number, radAcross: number, side: 1 | -1, steps: number) {
  const rx = -uz * side, rz = ux * side; // to the detour's side
  const at = (a: number): RoutePoint => {
    const along = -radAlong * Math.cos(a), across = radAcross * Math.sin(a);
    return { x: cx + ux * along + rx * across, z: cz + uz * along + rz * across };
  };
  const pts: RoutePoint[] = [];
  for (let i = 0; i <= steps; i++) pts.push(at((Math.PI * i) / steps));
  const s = pts[0], e = pts[pts.length - 1];
  const gate: WingGateDef = { launch: [s.x - ux * 14, s.z - uz * 14], land: [e.x + ux * 24, e.z + uz * 24] };
  const before = (d: number, y?: number): RoutePoint => ({ x: s.x - ux * d, z: s.z - uz * d, y });
  const after = (d: number, y?: number): RoutePoint => ({ x: e.x + ux * d, z: e.z + uz * d, y });
  return { pts, gate, before, after };
}

// The shrine axis: from the great gate north across the precinct and the Koi Garden, down to
// the lake and over the Mirror Causeway, straight at the summit.
const AXIS_X = -40;
/** Lantern Street, Hanamura, north to south (both routes drive it; the circuit northwards). */
const STREET: RoutePoint[] = [
  { x: -530, z: -335 }, { x: -530, z: -255 }, { x: -530, z: -175 }, { x: -530, z: -95 }, { x: -528, z: -15 }, { x: -522, z: 55 },
];
/** The Mirror Causeway, south to north (the circuit drives it southwards). */
const CAUSEWAY_PTS: RoutePoint[] = [
  { x: AXIS_X, z: -255 }, { x: AXIS_X, z: -365 }, { x: AXIS_X, z: -475 }, { x: AXIS_X, z: -585 }, { x: AXIS_X, z: -695 }, { x: AXIS_X, z: -805 },
];

export function thousandGates(): RouteDef {
  const garden = axisDetour(BOWL.x, BOWL.z, 0, -1, 80, 128, 1, 10);
  const points: RoutePoint[] = [
    // Lantern Street, Hanamura: south, away from the lake (the title looks back at the volcano)
    ...STREET,
    // Cedar Esses (drift zone): along the shrine hill's west foot
    { x: -505, z: 120 }, { x: -470, z: 185 }, { x: -462, z: 255 }, { x: -488, z: 325 }, { x: -480, z: 400 }, { x: -450, z: 465 }, { x: -446, z: 535 },
    { x: -425, z: 592 },
    // the Thousand Gates: a long climbing curve from east to north up the hill's south face
    { x: -380, z: 625 }, { x: -310, z: 640 }, { x: -235, z: 632 }, { x: -160, z: 602 }, { x: -102, z: 552 }, { x: -64, z: 484 }, { x: -46, z: 414 },
    { x: AXIS_X, z: 362 },
    // the great gate, then the precinct (pagoda left, hall right) to the terrace edge
    { x: AXIS_X, z: 300 }, garden.before(85), garden.before(40),
    ...garden.pts,
    garden.after(45), garden.after(105),
    // the plunge to the lake, then the Mirror Causeway north to the summit
    { x: AXIS_X, z: -180 }, ...CAUSEWAY_PTS, { x: AXIS_X, z: -905 }, { x: AXIS_X + 2, z: -960 },
  ];
  return {
    id: 'japan-gates', name: 'Thousand Gates', area: 'Akari Shrine and Lake Kagami', theme: 'forest', closed: false,
    points, width: 12.5, barrier: 'wood', wingGates: [garden.gate], checkpointSpacing: 300, minY: 2.5, bridgeAbove: 9,
    driftZones: [{ from: 380, to: 1020, name: 'Cedar Esses' }],
    runoff: { legs: [{ len: 240, curv: 0 }], stopAt: 150 },
  };
}

export function mirrorLake(): RouteDef {
  // Heron Inlet on the west shore: the road goes round its landward side, the glide crosses its mouth
  const inlet = axisDetour(-528, INLET.z, 0, -1, 78, 112, -1, 8);
  const rev = (a: RoutePoint[]) => [...a].reverse();
  const points: RoutePoint[] = [
    // Lantern Street north (the volcano at the end of the street)
    ...rev(STREET),
    // the lakeside plaza, then the west shore north
    { x: -538, z: -410 }, inlet.before(70), inlet.before(25),
    ...inlet.pts,
    inlet.after(30), inlet.after(85),
    // the north shore east, past the inns and boathouses
    { x: -488, z: -860 }, { x: -420, z: -905 }, { x: -320, z: -925 }, { x: -210, z: -928 }, { x: -120, z: -915 }, { x: -62, z: -885 },
    // the Mirror Causeway south (the pagoda ahead on the shrine hill)
    ...rev(CAUSEWAY_PTS),
    // the back road west along the shrine hill's foot, under the Koi Garden
    { x: -62, z: -200 }, { x: -130, z: -165 }, { x: -225, z: -140 }, { x: -320, z: -105 }, { x: -410, z: -55 }, { x: -475, z: 0 },
    { x: -508, z: 45 },
  ];
  return {
    id: 'japan-lake', name: 'Mirror Lake', area: 'Hanamura and Lake Kagami', theme: 'forest', closed: true,
    points, width: 13, barrier: 'wood', wingGates: [inlet.gate], checkpointSpacing: 280, minY: 2.5, bridgeAbove: 9,
  };
}

export const ROUTES: Record<string, () => RouteDef> = { 'japan-gates': thousandGates, 'japan-lake': mirrorLake };
