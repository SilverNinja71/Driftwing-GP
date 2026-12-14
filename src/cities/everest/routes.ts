// Everest's two routes (CITY.md 5). Windhorse Ascent is the sprint: out of Windhorse Gompa, up the
// Pilgrims' Straight, through base camp and the Double Kicker, across the glacier and the Crevasse
// Gate, up the Stairs, through the rock bore and the Blue Cathedral, out of the mountain through the
// Sky Gate and along the arete to the Roof Col. Base Camp Circuit is the lap round the base-camp
// basin: the Snout Kicker, the Tarn Gate, the Mani Sweep and the Yak Bends. The points are generated
// from the turtle plan (plan.ts); heights follow the valley floor up to the Stairs, then the
// re-profiled climb (profile.ts). Pure TS.

import type { BarrierZoneDef, FallRule, RouteDef, RoutePoint } from '../../world/track';
import { sprintTurtle, circuitTurtle } from './plan';
import { sprintY, STAIRS_FROM, RUNOFF_LEGS } from './profile';
import { floorY } from './terrain';
import { EVEREST_LAND } from './land';
import { PLAN } from './shape';
import { CARVE_ZONES, TUNNEL } from './places';
import { CATHEDRAL_NOON } from './events';

export { STAIRS_FROM, SPRINT_PROFILE, sprintY } from './profile';

const r1 = (v: number) => Math.round(v * 10) / 10;

/** The sprint's points: the turtle's control points, on the valley floor before the Stairs. */
export function sprintPoints(): RoutePoint[] {
  return sprintTurtle().t.pts.map((p) => ({
    x: r1(p.x), z: r1(p.z), y: r1(p.s < STAIRS_FROM ? floorY(p.x, p.z) : sprintY(p.s)),
  }));
}

/** The circuit's points (the lap's last point is the first one again, so it is dropped). */
export function circuitPoints(): RoutePoint[] {
  return circuitTurtle().t.pts.slice(0, -1).map((p) => ({ x: r1(p.x), z: r1(p.z), y: r1(floorY(p.x, p.z)) }));
}

const AREA = 'Chomolungma, High Himalaya';

/** The open edges (CITY.md 5.4, GAMEPLAY 3; the lead's W3-W6). Off until the gameplay merge reads
 *  `side` and `open`: today's Track takes a zone's kind for both sides and never opens a wall, so
 *  until then the Sky Ledge and the arete keep their stone walls and the tarn shore its 'none'. */
export const OPEN_EDGES = false;
const SPRINT_EDGES: BarrierZoneDef[] = OPEN_EDGES ? [
  { from: 3760, to: 4042, kind: 'none', open: true, side: -1 },   // the Sky Ledge: the rift on the left
  { from: 4042, to: 4232, kind: 'none', open: true },             // the arete: drops on both sides
] : [];
const TARN_SHORE: BarrierZoneDef = OPEN_EDGES
  ? { from: 1170, to: 1300, kind: 'none', open: true, side: 1 }  // the tarn shore, on the right
  : { from: 1170, to: 1300, kind: 'none' };                       // drawn bare; the physical wall stays

/** Falls (the lead's F2 rule): 12 m under the road for 0.75 s, then a white fade (snow blindness). */
const FALL: FallRule = { depth: 12, hold: 0.75, fade: '#ffffff' };

const windhorse = (): RouteDef => ({
  id: 'everest-windhorse', name: 'Windhorse Ascent', area: AREA,
  city: 'everest', land: EVEREST_LAND, theme: 'mountain', closed: false,
  points: sprintPoints(), width: 14, barrier: 'stone',
  wingGates: [
    // rivals line up from 25 m and stream through 15 m apart (GAMEPLAY C2): the gates decide the sprint
    { launch: [165.6, -1726.9], land: [165.6, -1914.9], rivals: { nearest: 25, stream: true, queue: 15 } },   // the Crevasse Gate
    { launch: [173.3, -2874.3], land: [139.0, -3069.2], rivals: { nearest: 25, stream: true, queue: 15 } },   // the Sky Gate
  ],
  checkpointSpacing: 350, minY: 6, bridgeAbove: 9,
  barrierZones: [
    ...SPRINT_EDGES,
    { from: 1016, to: 1430, kind: 'wood' },      // base camp's timber rails
    { from: 3254, to: 3656, kind: 'concrete' },  // the bore and the cathedral: drawn as ice kerbs (5.4)
  ],
  driftZones: [
    { from: 652, to: 936, name: 'The Yak Bends' },
    { from: 2480, to: 3060, name: 'The Stairs' },
    { from: 3324, to: 3610, name: 'The Cathedral S' },
  ],
  runoff: { legs: RUNOFF_LEGS, stopAt: 180, bridgeAbove: 14 },
  closure: { style: 'gate', extras: ['heap', 'blocks'] },
  carveZones: CARVE_ZONES,                         // the cave's trench and the Sky Ledge's wall (E5)
  ramps: [
    { s: 1316, kind: 'kicker', style: 'planks' },   // the Moraine Kicker
    { s: 1484, kind: 'kicker', style: 'earth' },    // the Serac Kicker: with the Moraine, the Double Kicker
  ],
  rings: [{ ramp: 0, t: 0.5 }, { gate: 0, t: 0.5 }, { gate: 1, t: 0.5 }],   // Moraine, Crevasse, Sky
  crowds: [{ s: 1124, side: 0, size: 0.8 }, { x: 220.1, z: -1289.4, size: 0.6 }],
  fall: FALL,
  ttSweep: { from: 12.0, to: 12.6, weather: CATHEDRAL_NOON, sunYaw: 0, baseCloud: 0.1 },   // the noon Blue Cathedral (F1)
  setPieces: [   // GAMEPLAY 5.2
    { s: 1290, kind: 'crane' },    // the Double Kicker from over base camp
    { s: 1886, kind: 'low' },      // from the crevasse floor, the car crossing the slot of sky
    { s: 3620, kind: 'tunnel' },   // the exit passage, looking out through the arch
    { s: 3656, kind: 'glide' },    // out of the glowing arch, across the rift
  ],
  lampZones: [   // ATMOSPHERE 9
    { from: 0, to: 200, spacing: 18, side: 0 },       // the village and the gompa
    { from: 1016, to: 1316, spacing: 24, side: 1 },   // the camp's lantern posts
    { from: 4180, to: 4300, spacing: 16, side: 0 },   // the finish
  ],
});

const basecamp = (): RouteDef => ({
  id: 'everest-basecamp', name: 'Base Camp Circuit', area: AREA,
  city: 'everest', land: EVEREST_LAND, theme: 'mountain', closed: true,
  points: circuitPoints(), width: 14, barrier: 'stone',
  wingGates: [{ launch: [-60.3, -1030.8], land: [-60.3, -852.8], minSpeed: 22, judge: 45 }],   // the Tarn Gate (judged from 45 m: C4)
  checkpointSpacing: 360, minY: 6,
  barrierZones: [
    { from: 0, to: 330, kind: 'wood' },
    TARN_SHORE,
    { from: 1880, to: 2117, kind: 'wood' },
  ],
  driftZones: [
    { from: 342, to: 520, name: 'The Snout Hairpin' },
    { from: 1457, to: 1931, name: 'Tarn Sweep and the Yak Bends' },
  ],
  ramps: [{ s: 596, kind: 'kicker', style: 'earth' }],    // the Snout Kicker
  rings: [{ ramp: 0, t: 0.5 }, { gate: 0, t: 0.5 }],      // Snout, Tarn
  crowds: [{ s: 150, side: 0, size: 1 }, { x: 99.4, z: -1216.1, size: 0.8 }, { x: 220.1, z: -1289.4, size: 0.6 }],
  fall: FALL,
  setPieces: [   // GAMEPLAY 5.2
    { s: 330, kind: 'low' },       // the Snout Hairpin's apex, the ice cliff behind
    { s: 560, kind: 'crane' },     // the pack in the air off the Snout Kicker
    { s: 820, kind: 'glide' },     // from the bay's water, the car passing overhead
  ],
  lampZones: [   // ATMOSPHERE 9: the camp side of the start straight
    { from: 1950, to: 2117, spacing: 24, side: 1 },
    { from: 0, to: 200, spacing: 24, side: 1 },
  ],
});

export const ROUTES: Record<string, () => RouteDef> = { 'everest-windhorse': windhorse, 'everest-basecamp': basecamp };
export const ROUTE_ORDER = ['everest-basecamp', 'everest-windhorse'];

/** The sprint's centreline through the cave, every 5 m of the plan (x, z). */
const CAVE_LINE: [number, number][] = PLAN.sprint.t.dense
  .filter((p) => p.s >= TUNNEL.footprint.from && p.s <= TUNNEL.footprint.to && Math.round(p.s) % 5 === 0)
  .map((p) => [p.x, p.z]);
const CAVE_BOX = (() => {
  const m = TUNNEL.footprint.reach;
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const [x, z] of CAVE_LINE) { x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x); z1 = Math.max(z1, z); }
  return { x0: x0 - m, z0: z0 - m, x1: x1 + m, z1: z1 + m };
})();

/** Within 130 m of the sprint's centreline between s 3240 and 3670: the box that holds the cave's
 *  trench with or without carve zones (used by the cave, the massif's hiding and the ground paint). */
export function inTunnelFootprint(x: number, z: number): boolean {
  const b = CAVE_BOX;
  if (x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1) return false;
  const r2 = TUNNEL.footprint.reach ** 2;
  for (let i = 0; i < CAVE_LINE.length; i++) {
    const p = CAVE_LINE[i];
    if ((x - p[0]) ** 2 + (z - p[1]) ** 2 <= r2) return true;
  }
  return false;
}
