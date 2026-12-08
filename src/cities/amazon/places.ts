// Sumaúma Falls: every constant two or more of the Amazon's files share (CITY.md section 2.4).
// Pure data (no three.js). x is east, z south (towards the main river), y up; the main river, the
// creeks, the gorge pool and the lagoon lie at y 0. Frozen by P1's first commit: add, never move.

/** The terrain's parameters (terrain.ts; the prototype's numbers with CITY.md 4.1's changes). */
export const AMZ = {
  /** the main river, the creeks, the gorge pool and the lagoon */
  riverLevel: 0,
  /** horizontal depth of the escarpment face, rim to foot (m) */
  face: 95,
  /** the plateau's ground at the rim (m, before its noise) */
  plateau: 52,
  /** the plateau river's water (a ribbon, P7) */
  plateauWater: 47.5,
  /** the flooded forest's hummock tops (m): trees stand on them under seaLevel + 1.0 */
  hummock: 1.2,
  /** the flooded forest's and the lagoon's floors (m) */
  floodFloor: -0.7,
  lagoonFloor: -2.2,
  /** sandbars sit just above the water */
  sandbar: 0.55,
  /** the noise seeds */
  seedA: 5150,
  seedB: 9071,
  seedLand: 4401,
} as const;

/** A channel cut into the land: a centre polyline, its half width at each point, its bed height
 *  and how sheer its walls are (1 a gorge, 0 a soft creek bank). */
export interface Channel {
  name: string;
  pts: [number, number][];
  w: number[];
  bed: number;
  sheer: number;
}

/** Sumaúma Gorge: cut back into the plateau by the falls; its round head is the falls pool. */
export const GORGE_CHANNEL: Channel = {
  name: 'gorge',
  pts: [[150, -430], [155, -370], [160, -300], [165, -230], [170, -160], [172, -110]],
  w: [40, 44, 50, 56, 60, 62],
  bed: -3.5, sheer: 1,
};

/** Falls Creek: the gorge's outflow across the floodplain to the river (the start runs up its west bank). */
export const FALLS_CREEK: Channel = {
  name: 'falls-creek',
  pts: [[172, -110], [160, 0], [152, 100], [150, 200], [152, 300], [160, 410], [172, 520], [184, 640], [186, 760]],
  w: [56, 50, 47, 45, 44, 42, 42, 48, 60],
  bed: -3, sheer: 0,
};

/** Caiman Creek: down the Caiman Steps, then across the floodplain to the river. */
export const CAIMAN_CREEK: Channel = {
  name: 'caiman-creek',
  pts: [[-300, -130], [-312, -60], [-332, 10], [-372, 125], [-445, 275], [-535, 425], [-605, 590], [-625, 720]],
  w: [24, 22, 21, 20, 21, 22, 30, 44],
  bed: -2.5, sheer: 0,
};

/** The notch the Caiman Steps have cut down the escarpment (stepped dry rock; the water is a prop). */
export const CAIMAN_RAVINE: Channel = {
  name: 'caiman-ravine',
  pts: [[-296, -330], [-298, -260], [-299, -200], [-300, -130]],
  w: [9, 11, 14, 22],
  bed: 0, sheer: 1,
};

/** The plateau river that feeds the falls, in a shallow channel, its water at AMZ.plateauWater. */
export const PLATEAU_RIVER: Channel = {
  name: 'plateau-river',
  pts: [[160, -1900], [130, -1450], [110, -1080], [140, -800], [152, -600], [150, -470]],
  w: [20, 18, 17, 16, 16, 16],
  bed: 44, sheer: 0.4,
};

/** Sumaúma Falls: the curtain from x 130 to 170 at z −472, from the lip (47.5) to the pool (0). */
export const FALLS = {
  x0: 130, x1: 170, z: -472, top: 47.5, foot: 0,
  spray: { x: 150, y: 3, z: -460 },
  /** the five check discs along the lip (checks.ts) */
  lip: { xs: [130, 140, 150, 160, 170], z: -471, r: 1.5 },
};

/** The gorge's head pit (the falls pool) and the pool's sandbar. */
export const GORGE = { x: 150, z: -430, r: 40, sandbar: { x: 170, z: -413 } };

/** The Mother Tree: a 100 m emergent kapok on the plateau east of the falls (M3 moved it from
 *  (78, −508) so the grid sees it beside the start gantry, not behind its banner). */
export const MOTHER = {
  x: 430, y: 52.7, z: -415, yaw: -2.69,
  trunk: 6, buttress: 18, crown: { r: 38, y0: 109, y1: 153, maxR: 44 },
  top: { x: 430, y: 151, z: -415 },
  glade: 34,
};

/** The Turnstile Tree: the sprint's hairpin wraps round it. */
export const TURNSTILE = { x: -565, y: 5.1, z: -42, trunk: 7, buttress: 12, height: 45 };

/** The Sentinel: a 67 m kapok on the east rim, ahead of the Leap's glide (the Turnstile recipe
 *  scaled 1.15 across and 1.5 up). */
export const SENTINEL = { x: 300, y: 52.5, z: -470, yaw: 0.9, trunk: 8, buttress: 14, height: 67, crown: 30 };

/** The Hollow: a fallen giant's hollow butt over the road, along x. */
export const HOLLOW = { x: -259, y: 8, z: 115, x0: -277, x1: -241, inner: 15, outer: 17, top: 25 };

/** The Sun Terrace: a stepped ruin and its fig inside the corner after the Leap. */
export const SUN_TERRACE = { x: 290, y: 50.5, z: -345, yaw: 0.42, size: 40, height: 12, clearing: 70 };

/** The two seated jaguars behind the ruin wall. */
export const JAGUARS = [
  { x: 476.8, y: 49.5, z: -199.8, yaw: -1.31 },
  { x: 471.2, y: 45.3, z: -168.2, yaw: -2.18 },
] as const;

/** Brink Bridge's two anchor trees: 4.7 m beyond the corridor (P8 moved them 1.8 m out for the 4 m rule). */
export const BRINK_ANCHORS = [
  { x: 123.3, y: 52.5, z: -506.8, r: 2.8, height: 30 },
  { x: 170.5, y: 52.1, z: -471.9, r: 2.8, height: 30 },
] as const;

/** The Canopy Stair's platform trunks, 16 m off the centre line. */
export const PLATFORM_TRUNKS = [
  { x: -408.5, z: -114.1, r: 3 },
  { x: -371.9, z: -87.5, r: 3 },
  { x: -345.3, z: -124.2, r: 3 },
] as const;

/** Lily Lagoon: a bay on the bank, carpeted with giant lilies (the circuit glides across its mouth). */
export const LAGOON = { x: -235, y: -2.2, z: 575, rx: 62, rz: 46 };
/** The flooded forest round the lagoon: the river spills in among the trees, 0.7 m deep. */
export const FLOODED = { x: -270, z: 548, rx: 180, rz: 66 };
/** The river island off the finish. */
export const ISLAND = { x: 1200, z: 485, rx: 130, rz: 20 };

/** A sandbar just above the water (an ellipse turned by `rot`). */
export interface Sandbar { x: number; z: number; rx: number; rz: number; rot: number }
/** Sandbars where the caimans bask (the island is the last one). */
export const SANDBARS: Sandbar[] = [
  { x: 190, z: 590, rx: 60, rz: 14, rot: 0.5 }, // Falls Creek mouth, beside the grid
  { x: 154, z: 360, rx: 34, rz: 9, rot: 1.4 }, // Falls Creek, east of the start straight
  { x: -360, z: 108, rx: 22, rz: 7, rot: 1.2 }, // Caiman Crossing, under the plank bridge
  { x: -298, z: -112, rx: 16, rz: 6, rot: 0.1 }, // the Caiman Steps pool, under the Canopy Stair
  { x: 170, z: -413, rx: 18, rz: 6, rot: 0.4 }, // the falls pool, under the glide
  { x: -470, z: 310, rx: 26, rz: 7, rot: 1.1 }, // Caiman Creek, beside the circuit's Creek Road
  { x: ISLAND.x, z: ISLAND.z, rx: ISLAND.rx, rz: ISLAND.rz, rot: 0.05 }, // the river island
];
/** Caiman Crossing's sandbar and the area its caimans lie in. */
export const CAIMAN_CROSSING = { x: -360, y: 0.4, z: 108, caimans: { x0: -363, x1: -352, z0: 92, z1: 101 } };

/** The tabletop mountains on the northern horizon (P7's extra; not part of the land). */
export const TEPUIS = [
  { name: 'east', x: 520, z: -2900, top: 380, rx: 560, rz: 330, rot: 0.25 },
  { name: 'west', x: -1450, z: -2650, top: 260, rx: 320, rz: 220, rot: -0.4 },
] as const;

/** Clearings in the forest (understory and rock only). */
export const CLEARINGS = [
  { name: 'Sun Terrace', x: 284, z: -345, r: 70 },
  { name: 'Leap east rim', x: 232, z: -400, r: 25 },
  { name: 'Mother Tree glade', x: 430, z: -415, r: 34 },
] as const;

export type DistrictId = 'start' | 'creek' | 'stair' | 'plateau' | 'causeway' | 'finish' | 'lagoon';
/** The seven landmark districts (CITY.md 3.4): bounds in x and z. */
export const DISTRICTS: Record<DistrictId, { x0: number; x1: number; z0: number; z1: number }> = {
  start: { x0: 0, x1: 300, z0: 380, z1: 720 },
  creek: { x0: -650, x1: 0, z0: -150, z1: 450 },
  stair: { x0: -560, x1: -160, z0: -340, z1: -50 },
  plateau: { x0: -20, x1: 560, z0: -620, z1: -150 },
  causeway: { x0: 450, x1: 1300, z0: -250, z1: 360 },
  finish: { x0: 1000, x1: 1800, z0: 300, z1: 700 },
  lagoon: { x0: -460, x1: 0, z0: 450, z1: 650 },
};

/** A wing gate's real glide line, from Track's own glide (glideShape): the lip's start point and
 *  the landing target (world), the lateral offset of the start from the road's centre at the lip
 *  (+ right), the apex above the straight start-to-target line, and the road samples. */
export interface GateLine {
  route: string;
  gate: number;
  name: string;
  start: [number, number, number];
  target: [number, number, number];
  lat: number;
  apex: number;
  span: number;
  launchS: number;
  landS: number;
}

/** Each gate's real glide line (written by P1's scratch script from Track; the test re-checks them). */
export const GATE_LINES: GateLine[] = [
  // GATE_LINES_BEGIN
  { route: 'amazon-canopy', gate: 0, name: 'the Leap', start: [55.54, 52.88, -420.08], target: [253.28, 52.68, -424.99], lat: 4.9, apex: 7.78, span: 197.8, launchS: 1962, landS: 2234 },
  { route: 'amazon-varzea', gate: 0, name: 'Lily Lagoon', start: [-344.87, 2.95, 548.27], target: [-116.45, 2, 543.4], lat: 4.87, apex: 5, span: 228.48, launchS: 1301, landS: 1569.21 },
  // GATE_LINES_END
];

/** Where ramp flights can be (rampFlightZones), per route: road metres. */
export const FLIGHT_SPANS: Record<string, [number, number][]> = {
  'amazon-canopy': [[611, 731], [871, 991], [2665, 2785]],
  'amazon-varzea': [[725, 845]],
};

/** A root fin in Buttress Alley (or one of the Hollow's butt flanges): its middle on the ground,
 *  its yaw, its length and height (m). */
export interface RootFin {
  x: number; z: number;
  /** yaw (rad), as FixedProp.rot: the fin runs along its local x, (cos yaw, −sin yaw) in plan */
  yaw: number;
  len: number; h: number;
  /** one of the Hollow's butt flanges */
  flange?: boolean;
  /** the flange up the Hollow's outer shell: over the road, so it has no ground discs */
  onShell?: boolean;
}

/** Buttress Alley's root fins and the Hollow's five butt flanges (written by P1's scratch script
 *  from a seed; checked ≥ 4 m beyond the corridor of both routes). */
export const ROOT_FINS: RootFin[] = [
  // ROOT_FINS_BEGIN
  { x: 76.27, z: 307.85, yaw: 1.47, len: 14.5, h: 4.75 },
  { x: 75.67, z: 289.09, yaw: 1.74, len: 10.28, h: 5.61 },
  { x: 72.65, z: 275.91, yaw: 1.98, len: 9.22, h: 3.21 },
  { x: 66.14, z: 263.1, yaw: 2.27, len: 11.77, h: 4.75 },
  { x: 55.49, z: 253.08, yaw: 2.52, len: 12.2, h: 2.74 },
  { x: 43.1, z: 246.19, yaw: 2.66, len: 14.87, h: 3.95 },
  { x: 28.89, z: 238.19, yaw: 2.54, len: 10.4, h: 3.55 },
  { x: 11.23, z: 228.81, yaw: 2.56, len: 15.8, h: 3.7 },
  { x: -4.24, z: 219.55, yaw: 2.69, len: 8.61, h: 2.29 },
  { x: -20.44, z: 212.13, yaw: 2.78, len: 15.79, h: 5.64 },
  { x: -42.96, z: 196.62, yaw: 2.37, len: 8.62, h: 5.45 },
  { x: -54.47, z: 180.64, yaw: 2.16, len: 9.82, h: 5.8 },
  { x: -60.98, z: 170.75, yaw: 2.42, len: 13.04, h: 4.57 },
  { x: -68.04, z: 165.77, yaw: 2.67, len: 13.65, h: 3.31 },
  { x: -83.54, z: 161.44, yaw: 3.05, len: 13.97, h: 3.31 },
  { x: -101.49, z: 157.78, yaw: 2.85, len: 11.18, h: 3.99 },
  { x: -122.93, z: 153.99, yaw: 3.03, len: 11.85, h: 5.77 },
  { x: -140.96, z: 150.96, yaw: 2.96, len: 8.17, h: 3.89 },
  { x: -160.61, z: 140.01, yaw: 2.61, len: 14.15, h: 3.99 },
  { x: -172.94, z: 134.14, yaw: 2.9, len: 12.42, h: 5.39 },
  { x: -184.18, z: 131.69, yaw: 3.13, len: 13.79, h: 2.39 },
  { x: 107.55, z: 280.06, yaw: 1.57, len: 9.32, h: 5.16 },
  { x: 101.56, z: 257.83, yaw: 2.12, len: 8.73, h: 3.75 },
  { x: 89.4, z: 238.35, yaw: 2.26, len: 15.73, h: 3.37 },
  { x: 73.68, z: 225.42, yaw: 2.65, len: 11.24, h: 4.69 },
  { x: 54.28, z: 215.77, yaw: 2.7, len: 8.43, h: 5.33 },
  { x: 39.75, z: 209.25, yaw: 2.6, len: 10.99, h: 3.85 },
  { x: 25.78, z: 201.44, yaw: 2.61, len: 8.71, h: 4.87 },
  { x: 11.87, z: 193.51, yaw: 2.71, len: 15.12, h: 5.89 },
  { x: -5.72, z: 183.54, yaw: 2.78, len: 8.83, h: 4.27 },
  { x: -18.72, z: 173.85, yaw: 2.31, len: 12.45, h: 2.59 },
  { x: -27.61, z: 160.65, yaw: 2.06, len: 15.23, h: 3.68 },
  { x: -40.02, z: 142.59, yaw: 2.53, len: 15.48, h: 3.34 },
  { x: -64.98, z: 131.2, yaw: 2.96, len: 12.11, h: 5.05 },
  { x: -86.09, z: 127.97, yaw: 2.87, len: 9.74, h: 5.72 },
  { x: -101.89, z: 125.47, yaw: 2.92, len: 12.86, h: 2.34 },
  { x: -121.36, z: 120.95, yaw: 2.97, len: 10.32, h: 3.85 },
  { x: -135.36, z: 117.04, yaw: 2.52, len: 8.52, h: 5.37 },
  { x: -243, z: 92, yaw: 1.57, len: 10, h: 8, flange: true },
  { x: -247, z: 93, yaw: 1.57, len: 8, h: 8, flange: true },
  { x: -244, z: 137, yaw: -1.57, len: 8, h: 9, flange: true },
  { x: -248, z: 137.5, yaw: -1.57, len: 9, h: 9, flange: true },
  { x: -245, z: 115, yaw: 0, len: 9, h: 7, flange: true, onShell: true },
  // ROOT_FINS_END
];

/** Fields spread into the RouteDefs: the spans that hang free, as the base's `dressedSpans` (the road
 *  mesh stands no pillars inside them; the lead's choice over E3b's pillar gaps). */
export const ROUTE_EXTRAS = {
  canopy: {
    dressedSpans: [{ from: 1385, to: 1450, dress: 'rope-span' }, { from: 2076, to: 2112, dress: 'brink' }] as { from: number; to: number; dress: string }[],
  },
  varzea: {},
};

/** Open edges (E1 with the lead's E2): 'none' zones would build no wall. Off until both land. */
export const OPEN_EDGES = false;
/** Brink Bridge without rails (needs E4's AI edge manners). Off until it lands. */
export const BRINK_OPEN = false;

/** A dressed span's look (P4 builds it from these). */
export type SpanKind = 'rope-plank' | 'trestle' | 'tree-platforms' | 'rope-span' | 'stone-viaduct' | 'stone-deck' | 'boardwalk';
export type SetPieceKind = 'tunnel' | 'low' | 'crane' | 'glide';

/** The planned framework fields (E6, E7, E8): the city's art reads them; P8 moves each into the
 *  RouteDefs if the field exists by M3 (CITY.md 5.3). */
export const PLANNED = {
  'amazon-canopy': {
    setPieces: [
      { s: 692, kind: 'tunnel' }, { s: 801, kind: 'low' }, { s: 1416, kind: 'crane' }, { s: 1962, kind: 'glide', side: 1 },
    ] as { s: number; kind: SetPieceKind; side?: 1 | -1 }[],
    dressedSpans: [
      { from: 780, to: 822, kind: 'rope-plank' },
      { from: 1178, to: 1290, kind: 'trestle' },
      { from: 1290, to: 1385, kind: 'tree-platforms' },
      { from: 1385, to: 1450, kind: 'rope-span' },
      { from: 1450, to: 1560, kind: 'trestle' },
      { from: 2076, to: 2112, kind: 'rope-plank' },
      { from: 2732, to: 2944, kind: 'stone-viaduct' },
      { from: 2600, to: 3058, kind: 'stone-deck' },
    ] as { from: number; to: number; kind: SpanKind }[],
    arches: [
      { from: 674, to: 710, kind: 'hollow' },
      { from: 3120, to: 3440, kind: 'liana', spacing: 34 },
    ] as { from: number; to: number; kind: 'hollow' | 'liana'; spacing?: number }[],
    lampZones: [
      { from: 2600, to: 3058, spacing: 30, side: 0, colour: '#ff8a3a' }, // 32 fire bowls
      { from: 3640, to: 3870, spacing: 25, side: -1, colour: '#ff9a48' }, // 10 beach torches
    ] as { from: number; to: number; spacing: number; side: 1 | -1 | 0; colour: string }[],
    /** the Leap's gate camera hint (E8; P3 moves it into wingGates[0]): yaw + to the right */
    look: { yaw: -0.7, from: 0, to: 0.62 } as { yaw: number; from: number; to: number } | null,
    title: { hour: 17.0, side: 1, lookUp: 0.08 } as { hour: number; side: 1 | -1; lookUp: number } | null,
  },
  'amazon-varzea': {
    setPieces: [
      { s: 600, kind: 'tunnel' }, { s: 1110, kind: 'low' }, { s: 1301, kind: 'glide', side: 1 }, { s: 1590, kind: 'crane' },
    ] as { s: number; kind: SetPieceKind; side?: 1 | -1 }[],
    dressedSpans: [{ from: 1207, to: 1579, kind: 'boardwalk' }] as { from: number; to: number; kind: SpanKind }[],
    arches: [{ from: 584, to: 620, kind: 'hollow' }] as { from: number; to: number; kind: 'hollow' | 'liana'; spacing?: number }[],
    lampZones: [
      { from: 1195, to: 1592, spacing: 20, side: 0, colour: '#ffc070' }, // 40 boardwalk lanterns
    ] as { from: number; to: number; spacing: number; side: 1 | -1 | 0; colour: string }[],
    look: null as { yaw: number; from: number; to: number } | null,
    title: null as { hour: number; side: 1 | -1; lookUp: number } | null,
  },
};
