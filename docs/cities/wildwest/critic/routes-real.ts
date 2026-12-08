// Critic: the Wild West routes exactly as CITY.md §6.2–6.3 and §12.1 define them, built with the REAL
// engine on the development branch (/home/user/driftwing-gp, read-only).
import type { RouteDef } from '/home/user/driftwing-gp/src/world/track';
import type { Land } from '/home/user/driftwing-gp/src/cities/types';
import { sundownRun, goldspurLoop } from './wwRoutes';
import { naturalHeight } from './wwTerrain';

export const land: Land = {
  height: naturalHeight,
  biome: () => 'desert',
  trees: () => 0,
  noise: () => 0,
  seaLevel: null,
  waters: [],
  waterAt: () => null,
  fine: () => false,
  ground: (_x, _z, _h, _ny, _rd, _t, out) => { out.r = 0.5; out.g = 0.4; out.b = 0.3; out.veg = 0; out.rock = 0; out.tone = 0; },
};

export function sundown(placements = true): RouteDef {
  const base = sundownRun();
  const def: RouteDef = {
    ...base,
    id: 'wildwest-sundown', city: 'wildwest', land, theme: 'mesas',
    name: 'Sundown Run', area: 'Goldspur to the Sundown Flats', closed: false,
    width: 13, barrier: 'wood',
    barrierZones: [
      { from: 0, to: 205, kind: 'none' }, { from: 780, to: 1050, kind: 'none' }, { from: 1050, to: 1640, kind: 'stone' },
      { from: 2062, to: 2210, kind: 'none' }, { from: 2210, to: 2312, kind: 'wood' }, { from: 2312, to: 2700, kind: 'none' },
      { from: 3700, to: 4006, kind: 'none' },
    ],
    wingGates: [{ launch: [-1554, -560], land: [-1785, -560] }],
    checkpointSpacing: 330, minY: 100, bridgeAbove: 9, startWing: 0.4,
    driftZones: [{ from: 1114, to: 1634, name: "Prospector's Bends" }],
    runoff: { stopAt: 480, barrier: 'none', legs: [{ len: 140, curv: 0, grade: 0 }, { len: 200, curv: -0.5, grade: 0 }, { len: 160, curv: -1, grade: 0 }, { len: 120, curv: -0.3, grade: 0 }] },
    closure: { style: 'trestle', extras: ['heap'] },
  };
  delete (def as unknown as Record<string, unknown>).tunnels;
  if (placements) Object.assign(def, {
    ramps: [{ s: 316, kind: 'kicker', style: 'planks' }, { s: 922, kind: 'kicker', style: 'stone' }, { s: 2960, kind: 'kicker', style: 'planks' }],
    rings: [{ ramp: 0, t: 0.5, lat: -3 }, { ramp: 1, t: 0.5 }, { gate: 0, t: 0.413 }, { ramp: 2, t: 0.5 }],
    crowds: [{ x: 90, z: -205, size: 1 }, { x: -1175, z: -600, size: 0.8 }, { x: -1540, z: -532, size: 1.5 }, { x: -1805, z: -590, size: 1.5 }],
  });
  return def;
}

export function goldspur(placements = true): RouteDef {
  const base = goldspurLoop();
  const def: RouteDef = {
    ...base,
    id: 'wildwest-goldspur', city: 'wildwest', land, theme: 'goldspur',
    name: 'Goldspur Loop', area: 'Goldspur town', closed: true, width: 13, barrier: 'wood',
    barrierZones: [{ from: 0, to: 140, kind: 'none' }, { from: 830, to: 1250, kind: 'stone' }, { from: 1460, to: 1636, kind: 'none' }],
    wingGates: [{ launch: [-262, 216], land: [-102, 216] }],
    checkpointSpacing: 280, minY: 100,
    driftZones: [{ from: 1247, to: 1457, name: 'Boot Hill Bends' }],
  };
  delete (def as unknown as Record<string, unknown>).tunnels;
  if (placements) Object.assign(def, {
    ramps: [{ s: 280, kind: 'kicker', style: 'planks' }, { s: 610, kind: 'kicker', style: 'planks' }],
    rings: [{ ramp: 0, t: 0.5, lat: -3 }, { ramp: 1, t: 0.5 }, { gate: 0, t: 0.45 }],
    crowds: [{ x: 90, z: -205, size: 1 }, { x: -318, z: -60, size: 1 }, { x: -282, z: 244, size: 1.5 }, { x: -96, z: 238, size: 1 }, { x: 12, z: 206, size: 1 }],
  });
  return def;
}
