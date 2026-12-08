// Madrid's two routes (CITY.md 5). Paseo Dorado is the sprint: from the towers south under Las
// Gemelas' sky-bridge (R1), over the rail bridge, round the Glorieta del Globo, through La Caldera
// (the wing gate), under the Plaza de la Columna, past the Diosa, west down the Avenida de las
// Luces, down the Cuesta off the mirador (R2) and along the river to the beach. Anillo de La
// Caldera is the circuit: clockwise round the towers and the stadium. Control points are frozen:
// every number in CITY.md 5.5 was measured on them.

import type { RouteDef, RoutePoint } from '../../world/track';
import { land } from './land';

type P = [number, number, number?];
const pts = (a: P[]): RoutePoint[] => a.map(([x, z, y]) => (y === undefined ? { x, z } : { x, z, y }));

export const PASEO: P[] = [
  [0, -1850], [0, -1800], [0, -1750],
  [0, -1700], [0, -1640], [0, -1580], [0, -1520, 58.4], [0, -1428, 57.5], [0, -1385], [-6, -1342],
  [-28, -1310], [-40, -1270], [-28, -1230], [-6, -1198], [0, -1150], [0, -1038], [12, -998], [42.5, -990.5], [78.5, -969.3],
  [102.6, -937.5], [111, -900], [102.6, -862.5], [78.5, -830.7], [42.5, -809.5], [12, -802], [0, -762], [0, -730], [0, -670], [0, -610],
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
  [-28, -1310], [-40, -1270], [-28, -1230], [-6, -1198], [0, -1150], [0, -1038], [12, -998], [42.5, -990.5],
  [78.5, -969.3], [102.6, -937.5], [111, -900], [102.6, -862.5], [78.5, -830.7], [42.5, -809.5], [12, -802], [0, -762],
  [0, -755], [-4, -740], [-15, -729], [-30, -725], [-110, -725], [-190, -725], [-250, -725], [-265, -729],
  [-276, -740], [-280, -755], [-280, -830], [-280, -920],
];

const common = {
  city: 'madrid', land, width: 14, shoulder: 2.6, barrier: 'concrete' as const, minY: 2,
  /** La Caldera: the kicker in the right lane before the Ronda, the landing past the south portal */
  wingGates: [{ launch: [0, -1010] as [number, number], land: [0, -788] as [number, number], minApex: 12 }],
};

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
      { from: 3710, to: 4122, kind: 'stone' }, // the promenade (E2 would open its canal edge)
    ],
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
    barrierZones: [
      { from: 430, to: 510, kind: 'stone' }, // the x -280 rail bridge
      { from: 1010, to: 1110, kind: 'stone' }, // the Gran Paseo's rail bridge
      { from: 1195, to: 1390, kind: 'stone' }, // the Glorieta
    ],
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
