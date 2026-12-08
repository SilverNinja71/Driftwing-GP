// The Everest routes as RouteDefs (the game's format). Points come from the turtle plan; heights
// follow the valley floor up to the Stairs, then the designed profile (everestProfile.ts).
import type { RouteDef, RoutePoint } from './track';
import { sprintTurtle, circuitTurtle } from './plan';
import { sprintY, STAIRS_FROM, RUNOFF_LEGS } from './everestProfile';
import { floorY } from './everestTerrain';

const r1 = (v: number) => Math.round(v * 10) / 10;

export function windhorseAscent(): RouteDef {
  const { t, crevasse, sky } = sprintTurtle();
  const points: RoutePoint[] = t.pts.map((p) => ({
    x: r1(p.x), z: r1(p.z), y: r1(p.s < STAIRS_FROM ? floorY(p.x, p.z) : sprintY(p.s)),
  }));
  return {
    id: 'windhorse', name: 'Windhorse Ascent', area: 'Chomolungma, High Himalaya', theme: 'mountain',
    closed: false, points, width: 14, barrier: 'stone',
    wingGates: [
      { launch: [r1(crevasse.launch[0]), r1(crevasse.launch[1])], land: [r1(crevasse.land[0]), r1(crevasse.land[1])] },
      { launch: [r1(sky.launch[0]), r1(sky.launch[1])], land: [r1(sky.land[0]), r1(sky.land[1])] },
    ],
    checkpointSpacing: 330, minY: 6, bridgeAbove: 9,
    // metres along the road (s from the turtle; the Track's own s differs by under 1 %)
    barrierZones: [
      { from: 1016, to: 1430, kind: 'wood' },      // base camp: timber crowd rails and expedition banners
      { from: 3254, to: 3656, kind: 'concrete' },  // the rock bore and the Blue Cathedral (proposed 'ice')
      { from: 3656, to: 4042, kind: 'none' },      // the Sky Ledge: rock wall on the right, the rift on the left
      { from: 4042, to: 4232, kind: 'none' },      // the Roof Col arete: drops on both sides
    ],
    driftZones: [
      { from: 652, to: 936, name: 'The Yak Bends' },
      { from: 2480, to: 3060, name: 'The Stairs' },
      { from: 3324, to: 3610, name: 'The Cathedral S' },
    ],
    runoff: { stopAt: 180, bridgeAbove: 14, legs: RUNOFF_LEGS }, // along the arete; the terrain's spine follows it
  };
}

export function baseCampCircuit(): RouteDef {
  const { t, tarn } = circuitTurtle();
  const pts = t.pts.slice(0, -1); // the lap's last point is the first one again
  const points: RoutePoint[] = pts.map((p) => ({ x: r1(p.x), z: r1(p.z), y: r1(floorY(p.x, p.z)) }));
  return {
    id: 'basecamp', name: 'Base Camp Circuit', area: 'Chomolungma, High Himalaya', theme: 'mountain',
    closed: true, points, width: 14, barrier: 'stone',
    wingGates: [{ launch: [r1(tarn.launch[0]), r1(tarn.launch[1])], land: [r1(tarn.land[0]), r1(tarn.land[1])] }],
    checkpointSpacing: 300, minY: 6,
    barrierZones: [
      { from: 0, to: 330, kind: 'wood' },           // base camp (the line, the kicker)
      { from: 1170, to: 1300, kind: 'none' },       // the tarn shore after the gate: open to the water on the right
      { from: 1880, to: 2117, kind: 'wood' },       // base camp, back to the line
    ],
    driftZones: [
      { from: 342, to: 520, name: 'The Snout Hairpin' },
      { from: 1457, to: 1931, name: 'Mani Sweep and the Yak Bends' },
    ],
  };
}

export const EVEREST_ROUTES: Record<string, () => RouteDef> = { windhorse: windhorseAscent, basecamp: baseCampCircuit };
