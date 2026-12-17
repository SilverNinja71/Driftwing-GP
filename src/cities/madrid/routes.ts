// Madrid's two routes (CITY.md 5). Paseo Dorado is the sprint: from the towers south under Las
// Gemelas' sky-bridge (R1), over the rail bridge, round the Glorieta del Globo, through La Caldera
// (the wing gate), under the Plaza de la Columna, past the Diosa, west down the Avenida de las
// Luces, down the Cuesta off the mirador (R2) and along the river to the beach. Anillo de La
// Caldera is the circuit: clockwise round the towers and the stadium. Control points are frozen:
// every number in CITY.md 5.5 was measured on them.

import type { BarrierZoneDef, RouteDef, RoutePoint } from '../../world/track';
import { land } from './land';
import { HORA_DORADA_SWEEP } from './sky';

type P = [number, number, number?];
const pts = (a: P[]): RoutePoint[] => a.map(([x, z, y]) => (y === undefined ? { x, z } : { x, z, y }));

// The Ronda de La Caldera, sampled every 6 m (16 Dec 2026). The road up to the gate's lip and from its landing
// on is the frozen route's; between them the loop was re-drawn round the stadium with the same length (so
// every metre mark downstream holds), the same lip and landing (so CALDERA_LINE holds) and the same
// 19.6 m clearance from the façade, but without the old corners' 14 m kinks: its tightest radius is ~24 m.
const RONDA_PASEO: P[] = [
  [0.18, -1129.42], [0.12, -1123.42], [0.04, -1117.42], [-0.06, -1111.43], [-0.16, -1105.43], [-0.27, -1099.43],
  [-0.38, -1093.43], [-0.48, -1087.43], [-0.57, -1081.43], [-0.64, -1075.43], [-0.69, -1069.43], [-0.7, -1063.43],
  [-0.67, -1057.43], [-0.59, -1051.43], [-0.41, -1045.43], [-0.09, -1039.44], [0.39, -1033.46], [1.02, -1027.5],
  [1.84, -1021.55], [2.98, -1015.67], [4.68, -1009.92], [7.3, -1004.54], [11.09, -999.91], [15.88, -996.32],
  [21.34, -993.86], [27.13, -992.29], [33.03, -991.23], [38.96, -990.29], [44.85, -989.18], [50.67, -987.7],
  [56.33, -985.73], [61.78, -983.22], [66.94, -980.17], [71.76, -976.6], [76.2, -972.57], [80.26, -968.16],
  [83.94, -963.42], [87.25, -958.42], [90.22, -953.21], [92.86, -947.82], [95.2, -942.3], [97.25, -936.66],
  [99.02, -930.92], [100.51, -925.11], [101.72, -919.24], [102.65, -913.31], [103.29, -907.35], [103.66, -901.36],
  [103.75, -895.36], [103.59, -889.36], [103.19, -883.38], [102.57, -877.41], [101.74, -871.47], [100.69, -865.56],
  [99.42, -859.69], [97.91, -853.89], [96.12, -848.16], [94.01, -842.55], [91.54, -837.08], [88.64, -831.83],
  [85.27, -826.87], [81.4, -822.29], [77.02, -818.19], [72.16, -814.69], [66.87, -811.88], [61.24, -809.81],
  [55.39, -808.5], [49.43, -807.87], [43.43, -807.76], [37.43, -807.9], [31.43, -807.92], [25.47, -807.33],
  [19.75, -805.58], [14.6, -802.53], [10.35, -798.32], [7.24, -793.21], [5.2, -787.57], [3.69, -781.77],
  [2.43, -775.9], [1.34, -770.0], [0.35, -764.08], [-0.5, -758.15], [-0.85, -752.16], [-0.68, -746.17],
];

/** The circuit's Ronda: the same loop, sampled on its own road (its exit turns west sooner). */
const RONDA_ANILLO: P[] = [
  [0.19, -1130.0], [0.13, -1124.0], [0.05, -1118.0], [-0.05, -1112.0], [-0.15, -1106.0], [-0.26, -1100.0],
  [-0.37, -1094.0], [-0.47, -1088.0], [-0.56, -1082.0], [-0.63, -1076.0], [-0.68, -1070.0], [-0.7, -1064.0],
  [-0.68, -1057.99], [-0.6, -1051.99], [-0.43, -1046.0], [-0.13, -1040.0], [0.34, -1034.02], [0.95, -1028.05],
  [1.75, -1022.11], [2.86, -1016.21], [4.49, -1010.45], [6.98, -1004.98], [10.58, -1000.2], [15.23, -996.42],
  [20.66, -993.87], [26.52, -992.59], [32.52, -992.33], [38.53, -992.53], [44.54, -992.72], [50.54, -992.54],
  [56.5, -991.77], [62.32, -990.27], [67.87, -988.0], [73.06, -984.97], [77.79, -981.27], [82.02, -977.01],
  [85.74, -972.29], [88.98, -967.23], [91.76, -961.9], [94.14, -956.38], [96.18, -950.73], [97.92, -944.97],
  [99.4, -939.15], [100.65, -933.27], [101.69, -927.35], [102.52, -921.4], [103.14, -915.42], [103.53, -909.42],
  [103.69, -903.41], [103.58, -897.4], [103.19, -891.4], [102.53, -885.43], [101.59, -879.49], [100.37, -873.61],
  [98.88, -867.78], [97.12, -862.03], [95.09, -856.38], [92.76, -850.84], [90.12, -845.44], [87.15, -840.22],
  [83.81, -835.22], [80.08, -830.5], [75.95, -826.14], [71.42, -822.2], [66.49, -818.75], [61.23, -815.86],
  [55.68, -813.55], [49.94, -811.79], [44.06, -810.52], [38.13, -809.57], [32.18, -808.69], [26.29, -807.52],
  [20.58, -805.65], [15.36, -802.7], [11.0, -798.6], [7.74, -793.56], [5.65, -787.94], [4.14, -782.13],
  [2.87, -776.26], [1.71, -770.38],
];

export const PASEO: P[] = [
  [0, -1850], [0, -1800], [0, -1750],
  [0, -1700], [0, -1640], [0, -1580], [0, -1520, 58.4], [0, -1428, 57.5], [0, -1385], [-6, -1342],
  [-28, -1310], [-40, -1270], [-28, -1230], [-6, -1198], [0, -1150], ...RONDA_PASEO, [0, -730], [0, -670], [0, -610],
  [0, -550], [0, -490], [0, -430], [0, -370], [0, -290], [0, -210], [0, -135], [0, -70], [0, 0], [-3.7, 18.4], [-14.1, 33.9], [-29.6, 44.3],
  [-48, 48], [-130, 48], [-220, 47], [-300, 46], [-350, 50], [-400, 60], [-450, 58], [-495, 40], [-545, 14], [-600, -14], [-660, -44],
  [-725, -72], [-790, -96], [-804.3, -99.4], [-818.9, -99.2], [-833.1, -95.4], [-846, -88.3], [-902.7, -47.3], [-967.5, -0.4, 40.9],
  [-1032.3, 46.5], [-1101.2, 96.3, 30.2], [-1170.1, 146.2, 23.4], [-1238.9, 196, 16.6], [-1307.8, 245.8, 9.6], [-1402, 313.9, 7.2],
  [-1415, 325.9], [-1424.8, 340.5], [-1431, 357.1], [-1433, 374.7], [-1433, 444.7], [-1433, 524.7], [-1433, 604.7], [-1433, 684.7],
  [-1433, 764.7], [-1433, 844.7],
];

export const ANILLO: P[] = [
  [-280, -1000], [-280, -1090], [-280, -1180], [-280, -1270], [-280, -1350], [-280, -1428, 58.1], [-280, -1520, 58.8], [-280, -1580],
  [-280, -1620], [-276, -1635], [-265, -1646], [-250, -1650], [-190, -1650], [-150, -1650], [-80, -1650], [-30, -1650],
  [-15, -1646], [-4, -1635], [0, -1620], [0, -1560], [0, -1520, 58.4], [0, -1428, 57.5], [0, -1385], [-6, -1342],
  [-28, -1310], [-40, -1270], [-28, -1230], [-6, -1198], [0, -1150], ...RONDA_ANILLO,
  [0, -755], [-4, -740], [-15, -729], [-30, -725], [-110, -725], [-190, -725], [-250, -725], [-265, -729],
  [-276, -740], [-280, -755], [-280, -830], [-280, -920],
];

const common = {
  city: 'madrid', land, width: 14, shoulder: 2.6, barrier: 'concrete' as const, minY: 2,
  /** La Caldera: the kicker in the right lane before the Ronda, the landing past the south portal */
  wingGates: [{
    launch: [0, -1010] as [number, number], land: [0, -788] as [number, number], minApex: 12,
    // rivals leave the kicker's lane 150 m before its foot (D5: the old clearLane, now under rivals)
    rivals: { clearLane: 150 },
  }],
};

/** E2, the promenade's open canal edge (the road's right, +1, is the canal): the zone that replaces
 *  the walled `{ from: 3710, to: 4122, kind: 'stone' }` once open edges, falls, water and the AI's
 *  edge manners land (W3-W6). Until then the promenade stays walled on both sides. */
export const CANAL_EDGE_OPEN: BarrierZoneDef[] = [
  { from: 3710, to: 4122, kind: 'stone', side: -1 },
  { from: 3710, to: 4122, kind: 'none', side: 1, open: true },
];

export function paseoDorado(): RouteDef {
  return {
    ...common,
    id: 'madrid-paseo', name: 'Paseo Dorado', area: 'Gran Paseo', theme: 'paseo', closed: false,
    points: pts(PASEO), checkpointSpacing: 360,
    barrierZones: [
      { from: 330, to: 420, kind: 'stone' }, // the x 0 rail bridge
      { from: 490, to: 690, kind: 'stone' }, // the Glorieta
      { from: 2000, to: 2115, kind: 'stone' }, // the Diosa
      { from: 2840, to: 2940, kind: 'stone' }, // the Plaza de los Jinetes
      { from: 2940, to: 3570, kind: 'guardrail' }, // the Cuesta
      { from: 3570, to: 3710, kind: 'stone' }, // the River Bend
      { from: 3710, to: 4122, kind: 'stone' }, // the promenade: walled until W3-W6 (then CANAL_EDGE_OPEN)
    ],
    lampZones: [
      { from: 0, to: 1270, spacing: 30, side: 0 },
      { from: 1600, to: 2115, spacing: 30, side: 0 },
      { from: 2115, to: 3570, spacing: 25, side: 0 },
      { from: 3570, to: 4452, spacing: 20, side: -1 },
    ],
    setPieces: [
      { s: 234, kind: 'low', at: [-40, 49, -1470] },
      { s: 750, kind: 'crane', at: [60, 140, -1090] },
      { s: 858, kind: 'glide', at: [-60, 105, -900] },
      { s: 1390, kind: 'tunnel' },
    ],
    // the x 0 rail bridge: the city's granite parapets, no road pillars
    dressedSpans: [{ from: 366, to: 396, dress: 'rail' }],
    driftZones: [
      { from: 490, to: 690, name: 'Glorieta del Globo' },
      { from: 865, to: 1210, name: 'Ronda de La Caldera' },
      { from: 2000, to: 2115, name: 'Plaza de la Diosa' },
    ],
    runoff: { stopAt: 250, barrier: 'stone', legs: [{ len: 120, curv: 0 }, { len: 120, curv: 0 }, { len: 90, curv: -0.8 }] },
    closure: { style: 'gate', extras: ['blocks'] },
    ramps: [
      // R1 Salto del Ferrocarril: race m 234, under the Gemelas' sky-bridge, landing short of the rail bridge
      { s: 270, kind: 'kicker', flight: 80, style: 'stone' },
      // R2 Balcón de la Cuesta: off the timber mirador into the sunset
      { s: 2980, kind: 'kicker', flight: 90, style: 'planks' },
    ],
    // Ring A under the sky-bridge; Ring B in the middle of La Caldera
    rings: [{ s: 322 }, { gate: 0, t: 0.5 }],
    crowds: [{ s: 1028, side: 1, size: 1 }, { s: 1212, side: 1, size: 0.8 }, { s: 2030, side: 1, size: 0.6 }, { s: 2850, side: -1, size: 0.6 }],
  };
}

export function anilloCaldera(): RouteDef {
  return {
    ...common,
    id: 'madrid-anillo', name: 'Anillo de La Caldera', area: 'La Caldera', theme: 'anillo', closed: true,
    points: pts(ANILLO), checkpointSpacing: 300,
    // the lip's anchor 1 m south of the sprint's: at z -1010 two of the circuit's samples were within 4 cm of it
    // (a near-tie the re-drawn Ronda flipped); at -1009 the same lip sample wins by 35 cm
    wingGates: [{ ...common.wingGates[0], launch: [0, -1009] as [number, number], land: [0, -787] as [number, number] }],
    barrierZones: [
      { from: 430, to: 510, kind: 'stone' }, // the x -280 rail bridge
      { from: 1010, to: 1110, kind: 'stone' }, // the Gran Paseo's rail bridge
      { from: 1195, to: 1390, kind: 'stone' }, // the Glorieta
    ],
    lampZones: [
      { from: 0, to: 700, spacing: 30, side: 0 },
      { from: 700, to: 950, spacing: 24, side: 0 },
      { from: 950, to: 2494, spacing: 30, side: 0 },
    ],
    setPieces: [
      { s: 1000, kind: 'low' },
      { s: 1490, kind: 'crane' },
      { s: 1564, kind: 'glide' },
    ],
    // the time trial's sky: the Hora Dorada look
    ttSweep: HORA_DORADA_SWEEP,
    // the x -280 and x 0 rail bridges
    dressedSpans: [{ from: 456, to: 484, dress: 'rail' }, { from: 1070, to: 1100, dress: 'rail' }],
    driftZones: [
      { from: 1195, to: 1390, name: 'Glorieta del Globo' },
      { from: 1565, to: 1910, name: 'Ronda de La Caldera' },
      { from: 1945, to: 2265, name: 'Las Esquinas del Coso' },
    ],
    // R1 off the Gran Paseo's rail bridge approach, over the cutting
    ramps: [{ s: 1040, kind: 'kicker', flight: 80, style: 'stone' }],
    rings: [{ s: 1085 }, { gate: 0, t: 0.5 }],
    crowds: [{ s: 1732, side: 1, size: 1 }, { s: 1916, side: 1, size: 0.8 }],
  };
}

export const ROUTES: Record<string, () => RouteDef> = { 'madrid-paseo': paseoDorado, 'madrid-anillo': anilloCaldera };
export const ROUTE_ORDER = ['madrid-paseo', 'madrid-anillo'];
