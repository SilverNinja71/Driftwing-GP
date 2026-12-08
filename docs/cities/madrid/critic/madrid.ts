// Critic's harness: Madrid's land and both routes exactly as CITY.md section 5 freezes them,
// on the framework's Track (copied from feat/japan) with the gameplay contract's placements.
import type { Land } from './src/cities/types';
import type { RouteDef } from './src/world/track';
import { madridHeight } from './madridTerrain';

export const land: Land = {
  height: madridHeight,
  biome: () => 'avenue',
  trees: () => 0,
  noise: () => 0,
  seaLevel: 0,
  waters: [],
  waterAt: () => null,
  fine: () => false,
  ground: (_x, _z, _h, _ny, _rd, _t, out) => { out.r = out.g = out.b = 0.5; out.veg = 0; out.rock = 0; out.tone = 0; },
};

const pts = (a: [number, number, number?][]) => a.map(([x, z, y]) => (y === undefined ? { x, z } : { x, z, y }));

export const PASEO: [number, number, number?][] = [
  [0,-1700],[0,-1640],[0,-1580],[0,-1520,58.4],[0,-1428,57.5],[0,-1385],[-6,-1342],[-28,-1310],
  [-40,-1270],[-28,-1230],[-6,-1198],[0,-1150],[0,-1038],[12,-998],[42.5,-990.5],[78.5,-969.3],
  [102.6,-937.5],[111,-900],[102.6,-862.5],[78.5,-830.7],[42.5,-809.5],[12,-802],[0,-762],[0,-730],
  [0,-670],[0,-610],[0,-550],[0,-490],[0,-430],[0,-370],[0,-290],[0,-210],
  [0,-135],[0,-70],[0,0],[-3.7,18.4],[-14.1,33.9],[-29.6,44.3],[-48,48],[-130,48],
  [-220,47],[-300,46],[-350,50],[-400,60],[-450,58],[-495,40],[-545,14],[-600,-14],
  [-660,-44],[-725,-72],[-790,-96],[-804.3,-99.4],[-818.9,-99.2],[-833.1,-95.4],[-846,-88.3],[-902.7,-47.3],
  [-967.5,-0.4,40.9],[-1032.3,46.5],[-1101.2,96.3],[-1170.1,146.2],[-1238.9,196],[-1307.8,245.8],[-1402,313.9],[-1415,325.9],
  [-1424.8,340.5],[-1431,357.1],[-1433,374.7],[-1433,444.7],[-1433,524.7],[-1433,604.7],[-1433,684.7],[-1433,764.7],
  [-1433,844.7],
];
export const ANILLO: [number, number, number?][] = [
  [-280,-1000],[-280,-1090],[-280,-1180],[-280,-1270],[-280,-1350],[-280,-1428,58.1],[-280,-1520,58.8],[-280,-1580],
  [-280,-1620],[-276,-1635],[-265,-1646],[-250,-1650],[-190,-1650],[-150,-1650],[-80,-1650],[-30,-1650],
  [-15,-1646],[-4,-1635],[0,-1620],[0,-1560],[0,-1520,58.4],[0,-1428,57.5],[0,-1385],[-6,-1342],
  [-28,-1310],[-40,-1270],[-28,-1230],[-6,-1198],[0,-1150],[0,-1038],[12,-998],[42.5,-990.5],
  [78.5,-969.3],[102.6,-937.5],[111,-900],[102.6,-862.5],[78.5,-830.7],[42.5,-809.5],[12,-802],[0,-762],
  [0,-755],[-4,-740],[-15,-729],[-30,-725],[-110,-725],[-190,-725],[-250,-725],[-265,-729],
  [-276,-740],[-280,-755],[-280,-830],[-280,-920],
];

const common = { city: 'madrid', land, width: 14, shoulder: 2.6, barrier: 'concrete' as const, minY: 2,
  wingGates: [{ launch: [0, -1010] as [number, number], land: [0, -788] as [number, number] }] };

export function paseo(over: Partial<RouteDef> = {}, points = PASEO): RouteDef {
  return { ...common, id: 'madrid-paseo', name: 'Paseo Dorado', area: 'Gran Paseo', theme: 'paseo', closed: false,
    points: pts(points), checkpointSpacing: 360,
    barrierZones: [
      { from: 180, to: 270, kind: 'stone' }, { from: 340, to: 540, kind: 'stone' }, { from: 1850, to: 1965, kind: 'stone' },
      { from: 2690, to: 2790, kind: 'stone' }, { from: 2790, to: 3420, kind: 'guardrail' }, { from: 3420, to: 3560, kind: 'stone' },
      { from: 3560, to: 3972, kind: 'stone' },
    ],
    driftZones: [{ from: 340, to: 540, name: 'Glorieta del Globo' }, { from: 715, to: 1060, name: 'Ronda de La Caldera' },
      { from: 1850, to: 1965, name: 'Plaza de la Diosa' }],
    runoff: { stopAt: 250, barrier: 'stone', legs: [{ len: 120, curv: 0 }, { len: 120, curv: 0 }, { len: 90, curv: -0.8 }] },
    closure: { style: 'gate', extras: ['blocks'] },
    ramps: [
      { s: 186, kind: 'kicker', flight: 80, style: 'stone' },
      { s: 2830, kind: 'kicker', flight: 90, style: 'planks' },
      { s: 3690, kind: 'kicker', flight: 90, style: 'plate' },
    ],
    rings: [{ s: 231 }, { gate: 0, t: 0.5 }],
    crowds: [{ s: 878, side: 1, size: 1 }, { s: 1062, side: 1, size: 0.8 }, { s: 1880, side: 1, size: 0.6 }, { s: 2700, side: -1, size: 0.6 }],
    ...over } as RouteDef;
}

export function anillo(over: Partial<RouteDef> = {}, points = ANILLO): RouteDef {
  return { ...common, id: 'madrid-anillo', name: 'Anillo de La Caldera', area: 'La Caldera', theme: 'anillo', closed: true,
    points: pts(points), checkpointSpacing: 300,
    barrierZones: [{ from: 430, to: 510, kind: 'stone' }, { from: 1010, to: 1110, kind: 'stone' }, { from: 1195, to: 1390, kind: 'stone' }],
    driftZones: [{ from: 1195, to: 1390, name: 'Glorieta del Globo' }, { from: 1565, to: 1910, name: 'Ronda de La Caldera' },
      { from: 1945, to: 2265, name: 'Las Esquinas del Coso' }],
    ramps: [{ s: 1040, kind: 'kicker', flight: 80, style: 'stone' }],
    rings: [{ s: 1085 }, { gate: 0, t: 0.5 }],
    crowds: [{ s: 1732, side: 1, size: 1 }, { s: 1916, side: 1, size: 0.8 }],
    ...over } as RouteDef;
}
