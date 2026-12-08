// Every constant two or more Everest packages share (CITY.md 2.1): where the landmarks stand, the
// gates, ramps, rings and crowd groups, the cave's spans and carve zones, the Sky Gate arch, the
// balcony, the Rift Bridge, the tarn, the cloud deck, the lodges and base camp. Pure data (no
// three.js). Positions are metres, +x east, +z south (north is -z); headings are compass degrees
// (0 north, 90 east); `rot` is a yaw in radians, as FixedProp.rot. Heights (`y`) are given only where
// the design fixes them; everything else takes its height from the built ground or road.

import type { CarveZoneDef } from '../../world/track';

/** Top of the sea of cloud (m): the cloud deck at this height replaces the sea on every horizon. */
export const CLOUD_Y = 60;

/** The turquoise tarn below the glacier's snout: its bowl (an ellipse) and its water level. */
export const TARN = { x: -200, z: -1000, rx: 120, rz: 170, water: 112 } as const;

/** Which side of the road a landmark stands on, seen by a driver on the route that passes it. */
export type Side = 'right' | 'left' | 'across' | 'zone' | 'cave';

export interface Landmark {
  x: number; z: number;
  /** footprint radius (m), or the rectangle's width and depth when it has one */
  r: number;
  w?: number; d?: number;
  /** height (m) */
  h: number;
  /** yaw (rad), as FixedProp.rot */
  rot: number;
  side: Side;
  /** a sacred site: on the driver's right, never hit, never under a glide band (CITY.md 8.3) */
  sacred?: boolean;
}

const L = (x: number, z: number, r: number, h: number, side: Side, rot = 0, more: Partial<Landmark> = {}): Landmark =>
  ({ x, z, r, h, rot, side, ...more });

/** Every landmark's centre, footprint, height, yaw and side (LANDMARKS 13 with CITY.md 8.2's changes
 *  3, 4, 6 and 7). Lines (the wall, the colonnade, the mani wall) give their middle and length. */
export const LM = {
  gompa: L(64, 36, 34, 24, 'right', Math.PI / 2, { w: 52, d: 44, sacred: true }),
  compoundWall: L(20, 36, 2, 2.2, 'right', 0, { w: 0.8, d: 88 }),
  colonnade: L(18, 30, 2, 3.8, 'right', Math.PI / 2, { w: 3, d: 68, sacred: true }),
  village: L(-62, 30, 40, 9, 'left'),
  kaniGate: L(-26, -40, 5, 11.1, 'left', 0, { w: 7.6, d: 5.7 }),
  darchorCompound: L(50, 36, 1.5, 12, 'right', 0, { sacred: true }),
  startGantry: L(0, 24, 11, 8.5, 'across'),
  whiteChorten: L(27, -96, 7, 19, 'right', 0, { w: 14, d: 14, sacred: true }),
  maniWall: L(19.5, -277, 1.5, 2.1, 'right', Math.PI / 2, { w: 1.6, d: 250, sacred: true }),
  chortenCorner: L(32.5, -485.7, 4.5, 8.9, 'right', 0, { sacred: true }),
  chortenCornerPole: L(60, -470, 1, 12, 'right', 0, { sacred: true }),
  yakPasture: L(150, -655, 45, 4, 'zone'),
  corral: L(250, -700, 12, 2, 'right'),
  pujaMast: L(232, -1075, 4, 14, 'right', 0, { sacred: true }),
  campRailEast: L(218, -1120, 15, 1.2, 'right', 0, { w: 1, d: 30 }),
  campRailWest: L(177, -1100, 15, 1.2, 'left', 0, { w: 1, d: 30 }),
  circuitStandEast: L(222, -958, 6, 4, 'right'),
  circuitStandWest: L(173, -962, 6, 4, 'left'),
  helipad: L(295, -1215, 12, 0.4, 'right'),
  snout: L(-55, -1410, 195, 22, 'left'),
  snoutChorten: L(215, -1374, 4, 8, 'right', 0, { sacred: true }),
  pinnacles: L(85, -1580, 55, 15, 'left'),
  crevassePlatform: L(196, -1697, 6, 2, 'right', 0, { w: 10, d: 6 }),
  ladderBridge: L(-98, -1829, 6, 3, 'zone'),
  icefall: L(-40, -2230, 160, 20, 'zone'),
  hairpinChorten1: L(380, -2095, 4, 8, 'right', 0, { sacred: true }),
  hairpinChorten2: L(380, -2326, 4, 8, 'right', 0, { sacred: true }),
  portal: L(219.9, -2484.3, 13, 12.1, 'across', 0, { w: 25.8, d: 4 }),
  cathedral: L(171.0, -2688.1, 47, 47, 'cave'),
  skyGateArch: L(170.7, -2877.6, 20, 29.5, 'across', 0.1745, { w: 34, d: 6 }),
  balcony: L(193.9, -2902.1, 3.5, 6, 'right', 0, { w: 6, d: 3.5 }),
  riftBridge: L(217, -2976, 3, 4, 'right', 0, { w: 4, d: 58 }),
  riftHeadChorten: L(315.3, -2958.2, 4, 8, 'right', 0, { sacred: true }),
  finishGantry: L(127.6, -3282.4, 11, 8.5, 'across'),
  colPlatformWest: L(100, -3290, 7, 2, 'left', 0, { w: 14, d: 6 }),
  colPlatformEast: L(156, -3276, 7, 2, 'right', 0, { w: 14, d: 6 }),
  darchorCol: L(166, -3300, 1.5, 16, 'right', 0, { sacred: true }),
  tarnStand: L(-40, -1045, 4.5, 3, 'left', 0, { w: 8, d: 4 }),
  tarnCairns: L(-205, -820, 3, 6, 'right'),
  maniSweepWalls: L(-0.3, -570.7, 81, 2, 'right', 0, { sacred: true }),
} satisfies Record<string, Landmark>;

export type LandmarkId = keyof typeof LM;

/** The three wing gates as the routes define them, with the spans and apexes CITY.md 5.1 measured
 *  on the built tracks. */
export const GATES = [
  { id: 'crevasse', name: 'the Crevasse Gate', route: 'everest-windhorse', index: 0,
    launch: [165.6, -1726.9] as [number, number], land: [165.6, -1914.9] as [number, number],
    span: 188, apex: 6.6, lipY: 160.9, targetY: 161.6, heading: 2 },
  { id: 'sky', name: 'the Sky Gate', route: 'everest-windhorse', index: 1,
    launch: [173.3, -2874.3] as [number, number], land: [139.0, -3069.2] as [number, number],
    span: 199, apex: 8.5, lipY: 292.3, targetY: 289.4, heading: 351 },
  { id: 'tarn', name: 'the Tarn Gate', route: 'everest-basecamp', index: 0,
    launch: [-60.3, -1030.8] as [number, number], land: [-60.3, -852.8] as [number, number],
    span: 180, apex: 7.1, lipY: 122.7, targetY: 115.2, heading: 178, minSpeed: 22 },
] as const;

/** The three kickers (CITY.md 5.3): route, lip s, style and the lip as measured. */
export const RAMPS = [
  { id: 'moraine', name: 'the Moraine Kicker', route: 'everest-windhorse', index: 0, s: 1316, style: 'planks',
    lip: { x: 197.5, y: 131.0, z: -1152.9 }, heading: 0, legal: [1116, 1364] as [number, number] },
  { id: 'serac', name: 'the Serac Kicker', route: 'everest-windhorse', index: 1, s: 1484, style: 'earth',
    lip: { x: 190.3, y: 138.4, z: -1320.2 }, heading: 345, legal: [1460, 1506] as [number, number] },
  { id: 'snout', name: 'the Snout Kicker', route: 'everest-basecamp', index: 0, s: 596, style: 'earth',
    lip: { x: 71.6, y: 130.7, z: -1209.9 }, heading: 224, legal: [588, 628] as [number, number] },
] as const;

/** Where each route's rings should resolve (CITY.md 5.3); the Moraine and Snout centres are
 *  approximate (the tests take them from the built track). */
export const RINGS_EXPECTED = [
  { id: 'moraine', route: 'everest-windhorse', site: { ramp: 0, t: 0.5 }, x: 197.5, y: 141.6, z: -1187.9, heading: 0, approx: true },
  { id: 'crevasse', route: 'everest-windhorse', site: { gate: 0, t: 0.5 }, x: 162.9, y: 167.9, z: -1821.6, heading: 2, approx: false },
  { id: 'sky', route: 'everest-windhorse', site: { gate: 1, t: 0.5 }, x: 153.4, y: 299.2, z: -2971.2, heading: 351, approx: false },
  { id: 'snout', route: 'everest-basecamp', site: { ramp: 0, t: 0.5 }, x: 47.8, y: 138.8, z: -1190.0, heading: 230, approx: true },
  { id: 'tarn', route: 'everest-basecamp', site: { gate: 0, t: 0.5 }, x: -63.1, y: 126.0, z: -941.8, heading: 178, approx: false },
] as const;

/** The crowds the city adds beyond the automatic ones (CITY.md 5.3): base camp's rails by the road,
 *  and two groups on stands P5 builds. `figures` is how many the stand holds. */
export const CROWD_GROUPS = [
  { id: 'camp-rails', routes: ['everest-windhorse', 'everest-basecamp'], x: 197.5, z: -1112, figures: 40 },
  { id: 'snout', routes: ['everest-basecamp'], x: 99.4, y: 132.5, z: -1216.1, figures: 30 },
  { id: 'serac', routes: ['everest-windhorse', 'everest-basecamp'], x: 220.1, y: 137.6, z: -1289.4, figures: 20 },
] as const;

/** The cave on the sprint, in road metres (s on the built track): the portal, the rock bore, the
 *  Blue Cathedral, the exit passage and the mouth under the Sky Gate arch (CITY.md 6.4). */
export const TUNNEL = {
  route: 'everest-windhorse',
  portal: 3254,
  mouth: 3660,
  /** the box that holds the trench with or without carve zones (routes.ts inTunnelFootprint) */
  footprint: { from: 3240, to: 3670, reach: 130 },
  sections: [
    { name: 'bore', from: 3254, to: 3324 },
    { name: 'cathedral', from: 3324, to: 3610 },
    { name: 'exit', from: 3610, to: 3660 },
  ],
} as const;

/** A stretch where the terrain carve is shaped by the route (E5, RouteDef.carveZones): its flat
 *  half-width is at least `floor` and its cuts rise to the land over `cutFade` metres. */
export type CarveZone = CarveZoneDef;

/** The cave's floor and walls and the Sky Ledge's rock wall (CITY.md 6.2). */
export const CARVE_ZONES: CarveZone[] = [
  { from: 3254, to: 3324, floor: 11.5, cutFade: 2, side: 'both' },   // the rock bore
  { from: 3324, to: 3610, floor: 48, cutFade: 2, side: 'both' },     // the Blue Cathedral
  { from: 3610, to: 3660, floor: 18, cutFade: 2, side: 'both' },     // the exit passage
  { from: 3664, to: 3846, cutFade: 4, side: 'right' },               // the Sky Ledge's rock wall
];

/** The Sky Gate arch at the cave's mouth (CITY.md 6.8): a 34 x 25 m pointed opening with a 4.5 m
 *  rim, 6 m deep, facing 350; for check-world a check-only arch prop. */
export const ARCH = {
  x: 170.7, z: -2877.6, y: 291.7, rot: 0.1745, facing: 350,
  halfWidth: 17, height: 25, rim: 4.5, depth: 6, crown: 29.5,
  check: { half: 20, clear: 16, post: 3 },
} as const;

/** The Sky Gate balcony: a timber deck 6 x 3.5 m cut into the ice cliff, 6 m above the road. */
export const BALCONY = { x: 193.9, z: -2902.1, w: 6, d: 3.5, up: 6 } as const;

/** The Rift Bridge across the Sky Rift (x 217, rim to rim) and the two flag lines beside it. */
export const RIFT_BRIDGE = {
  x: 217, z0: -2947, z1: -3005, span: 58, sag: 4.1, deckWidth: 1.2,
  flagLines: [205, 230],
} as const;

/** The tea-house village's 14 lodges by the start: (x, z, yaw offset), from lm/start.ts. */
export const LODGE_SPOTS: [number, number, number][] = [
  [-38, 10, 0.1], [-52, 26, -0.2], [-40, 44, 0.15], [-66, 8, 0.3], [-72, 40, -0.1], [-58, 58, 0.2], [-86, 22, 0.05],
  [-90, 52, -0.25], [-48, -6, 0.2], [-78, -10, 0], [-100, 0, 0.3], [-62, 76, -0.1], [-30, 64, 0.2], [-96, 74, 0.1],
];

/** Base camp, right of the base-camp straight: its tents, platforms and barrels stay inside. */
export const CAMP_RECT = { x0: 215, x1: 330, z0: -1150, z1: -820 } as const;
