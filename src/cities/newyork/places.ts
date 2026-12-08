// New York: every coordinate the city's code shares, as named constants (CITY.md sections 4-10).
// Same frame as land.ts. Pure data.

import { clamp, lerp } from '../../core/math';

/** The Granite Bridge (the hero bridge) on the race centre line, z 0. */
export const GRANITE = {
  z: 0,
  towerX: [-215, 215] as const,
  anchorX: [-300, 400] as const,
  deckAtTower: 27, deckCrown: 30, deckAnchorW: 25, deckAnchorE: 24.5,
  towerTop: 90, archClearWidth: 26, archSpring: 39.5, archApex: 62,
  cableSaddle: 86, cableLow: 34, cablePlanes: [-11, 11] as const,
  towerFoot: { alongX: 18, acrossZ: 40 },
  anchorage: { alongX: 44, acrossZ: 44 },
};

/** Road height on the bridge and its approaches by x on the axis (z 0). */
export function graniteDeckY(x: number): number {
  const g = GRANITE;
  if (x >= g.towerX[0] && x <= g.towerX[1]) return g.deckCrown - (g.deckCrown - g.deckAtTower) * (x / g.towerX[1]) ** 2;
  if (x > g.towerX[1]) return lerp(g.deckAtTower, g.deckAnchorE, clamp((x - g.towerX[1]) / (g.anchorX[1] - g.towerX[1]), 0, 1));
  return lerp(g.deckAtTower, g.deckAnchorW, clamp((g.towerX[0] - x) / (g.towerX[0] - g.anchorX[0]), 0, 1));
}

/** The El (elevated railway) along Iron Avenue, x -640. */
export const EL = {
  x: -640, z0: -1700, z1: 1150,
  street: 5.5, underside: 10.7, rail: 11.8, girderTop: 12.9, railingTop: 14.1, trainRoof: 15.6,
  deckW: 10, colX: [-654, -626] as const, colStep: 15,
  /** the two tracks' centre lines */
  trackX: [-642.5, -637.5] as const,
  station: { x: -640, z: -240, w: 16, d: 60, top: 18 },
};

/** The Lumen Gate: two 150 m towers joined by a lit lintel truss over the Leap's line. */
export const LUMEN_GATE = { x: -690, z: 0, y: 5.5, towerZ: [-38, 38] as const, tower: 28, height: 150, lintel: { under: 129.5, top: 135.5 }, half: 38, clear: 124, post: 14 };

/** The two glide lines (lip and landing, plan and height). */
export const SLIP_LINE = { lip: [251.1, 6.1, -325.8] as const, land: [256.0, 5.5, -100.4] as const, apex: 6.3 };
export const LEAP_LINE = { lip: [-520.9, 21.8, 5.3] as const, land: [-746.0, 5.7, 0] as const, apex: 11.5, overEl: 24.7 };

/** The ferry in the slip: single-ended, bow east. */
export const FERRY = { x0: 270, x1: 336, z: -215, beam: 16, aft: { x: 277.5, z: -215, r: 8, h: 5 }, super: { x0: 284, x1: 334, z0: -223, z1: -207, h: 17 } };
/** The Terrace Building: the Leap crowd's roof. */
export const TERRACE = { x: -560, z: 48.5, w: 46, d: 26, h: 22, northFace: 35.5 };
/** The sheds on the Slip's quay (trimmed). */
export const SHEDS = { x0: 277, x1: 328, z0: -415, z1: -345, h: 18 };
/** The canal bascule: the leaf from the hinge to the tip, the hut, the warning lights. */
export const BASCULE = { hingeX: 550.6, tipX: 580.6, z: 200, lipY: 8.0, rise: 2.5, pier: [540, 550.6] as const, hut: { x: 526, z: 180, w: 12, d: 12, h: 12 }, lights: [536, 4, 200] as const, canal: { x0: 540, x1: 580 } };

/** Kickers: route, s, the lip (about). */
export const KICKERS = [
  { route: 'newyork-rainlight', name: 'canyon plate', s: 236, lip: [574, 5.5, -480] },
  { route: 'newyork-rainlight', name: 'bascule', s: 1680, lip: [580.6, 8.0, 200] },
  { route: 'newyork-lumen', name: 'tow plates', s: 490, lip: [-906, 7.4, 300] },
  { route: 'newyork-lumen', name: 'steam plates', s: 1176, lip: [-545.9, 7.0, 650] },
] as const;

/** Steam vents (ATMOSPHERE 7.4, #1 and #2 at the new start, #13 on the Steam Ring's line). */
export const STEAM_VENTS: { id: number; x: number; y: number; z: number; always?: boolean; stack?: boolean }[] = [
  { id: 1, x: 780.0, y: 5.6, z: -477.5 },
  { id: 2, x: 740.0, y: 5.6, z: -483.0 },
  { id: 3, x: 370.0, y: 5.1, z: -477.0 },
  { id: 4, x: 332.4, y: 5.0, z: 146.5 },
  { id: 5, x: 431.2, y: 5.0, z: 152.4 },
  { id: 6, x: 480.7, y: 5.3, z: 203.2 },
  { id: 7, x: -1003.0, y: 5.8, z: 152.0 },
  { id: 8, x: -785.9, y: 5.8, z: 297.0 },
  { id: 9, x: -642.5, y: 5.5, z: 416.0 },
  { id: 10, x: -637.5, y: 5.5, z: 546.0 },
  { id: 11, x: -826.0, y: 5.5, z: -4.0 },
  { id: 12, x: -910.0, y: 5.5, z: 4.0 },
  { id: 13, x: -521.9, y: 5.4, z: 650.0, always: true },
  { id: 14, x: -560.0, y: 5.4, z: 668.0, stack: true },
];

/** Visible crowd groups (CITY.md 8.4): centre, size (w along x, d along z), base y, count. */
export const CROWD_GROUPS: { id: string; x: number; z: number; w: number; d: number; y?: number; count: number; route?: string; onFerry?: boolean }[] = [
  { id: 'start', x: 770, z: -464, w: 40, d: 4, count: 90, route: 'newyork-rainlight' },
  { id: 'canyon-n', x: 556, z: -492, w: 30, d: 3, count: 15, route: 'newyork-rainlight' },
  { id: 'canyon-s', x: 556, z: -468, w: 30, d: 3, count: 15, route: 'newyork-rainlight' },
  { id: 'slip', x: 300, z: -320, w: 30, d: 12, count: 120 },
  { id: 'ferry', x: 305, z: -215, w: 30, d: 10, y: 11.4, count: 70, onFerry: true },
  { id: 'terrace', x: -560, z: 45.5, w: 40, d: 14, y: 22, count: 120 },
  { id: 'landing', x: -760, z: 35, w: 30, d: 8, count: 80 },
  { id: 'finish-n', x: -880, z: -17, w: 40, d: 6, count: 100 },
  { id: 'finish-s', x: -880, z: 17, w: 40, d: 6, count: 100 },
  { id: 'market', x: 508, z: 0, w: 60, d: 14, count: 20 },
  { id: 'theatres', x: -977, z: 150, w: 4, d: 30, count: 50 },
];

/** Weedy banks and planted strips beside the race roads (CITY.md 9): boxes along a route. */
export const BEDS: { route: string; from: number; to: number; side: -1 | 0 | 1; lat: [number, number] }[] = [
  { route: 'newyork-rainlight', from: 1606, to: 1630, side: 0, lat: [15, 40] },
  { route: 'newyork-rainlight', from: 1694, to: 1720, side: 0, lat: [15, 40] },
  { route: 'newyork-rainlight', from: 1980, to: 2120, side: -1, lat: [15, 34] },
  { route: 'newyork-lumen', from: 1760, to: 2040, side: 1, lat: [15, 40] },
  { route: 'newyork-lumen', from: 1200, to: 1420, side: 1, lat: [15, 34] },
];

/** Rain shelters: no drops inside (x0, x1, z0, z1, under y). */
export const SHELTERS: [number, number, number, number, number][] = [
  [-657, -623, -1700, 1150, 10.7],
  [215, 400, -12, 12, 24],
  [-520, -300, -12, 12, 20],
  [-648, -632, -270, -210, 18],
];

/** Lamplighter Park, inside the circuit's Big Left. */
export const PARK = { x: -415, z: 65, w: 40, d: 30 };

export interface Place { id: string; x: number; z: number; w: number; d: number; top: number; note: string }

/** The named footprints (LAYOUT 4.1, renamed; the harbour statue cut, the lighthouse instead). */
export const PLACES: Place[] = [
  { id: 'aurelian', x: -1500, z: -300, w: 70, d: 70, top: 380, note: 'Art Deco hero tower, four amber lantern rings' },
  { id: 'vela', x: -1100, z: 1000, w: 60, d: 60, top: 420, note: 'glass hero tower, sail crown' },
  { id: 'clockworks', x: -1035, z: 335, w: 24, d: 24, top: 72, note: 'cast-iron clock tower' },
  { id: 'courthouse', x: -440, z: 150, w: 60, d: 50, top: 38, note: 'granite colonnade' },
  { id: 'refinery', x: 296, z: -580, w: 52, d: 40, top: 46, note: 'sugar refinery with a pictogram roof sign' },
  { id: 'terminal', x: 348, z: -215, w: 12, d: 56, top: 22, note: 'ferry terminal with a clock turret (bars, no numerals)' },
  { id: 'sheds', x: 302.5, z: -380, w: 51, d: 70, top: 18, note: 'wharf sheds' },
  { id: 'terrace', x: -560, z: 48.5, w: 46, d: 26, top: 22, note: 'the Leap crowd roof' },
  { id: 'theatres-w', x: -1040, z: 150, w: 48, d: 220, top: 70, note: 'Lantern Avenue theatres (west)' },
  { id: 'theatres-e', x: -960, z: 160, w: 40, d: 200, top: 60, note: 'Lantern Avenue theatres (east)' },
  { id: 'screens-ne', x: -800, z: -100, w: 60, d: 40, top: 110, note: 'screen block' },
  { id: 'screens-n', x: -910, z: -100, w: 70, d: 50, top: 140, note: 'screen block' },
  { id: 'screens-nw', x: -1040, z: -95, w: 60, d: 40, top: 120, note: 'screen block' },
  { id: 'screens-se', x: -790, z: 100, w: 60, d: 40, top: 100, note: 'screen block' },
  { id: 'screens-s', x: -900, z: 100, w: 70, d: 50, top: 130, note: 'screen block' },
  { id: 'screens-sw', x: -1060, z: 95, w: 50, d: 40, top: 95, note: 'screen block' },
  { id: 'lumen-gate-n', x: -690, z: -38, w: 28, d: 28, top: 150, note: 'Lumen Gate tower' },
  { id: 'lumen-gate-s', x: -690, z: 38, w: 28, d: 28, top: 150, note: 'Lumen Gate tower' },
  { id: 'el-station', x: -640, z: -240, w: 16, d: 60, top: 18, note: 'Cannon Street El station' },
  { id: 'bascule-hut', x: 526, z: 180, w: 12, d: 12, top: 12, note: 'bascule operator hut' },
  { id: 'park', x: -415, z: 65, w: 40, d: 30, top: 12, note: 'Lamplighter Park' },
  { id: 'lighthouse', x: -900, z: 3200, w: 120, d: 120, top: 26, note: 'lighthouse on the star fort (far skyline)' },
];
