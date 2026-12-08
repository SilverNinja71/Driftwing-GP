// Helionisos' two routes (CITY.md 5): the Helios Run sprint from the theatre to the Temple of Helios,
// and the Akropolis Ring circuit. Control points are frozen (CITY.md 5.1). Pure TS (no three.js).

import type { RouteDef, LampZone, SetPiece } from '../../world/track';
import type { RampSite, RingSite, CrowdSite } from '../../world/placements';
import { GREECE_LAND } from './land';
// PLACEMENTS (section 5.3) and PLANNED (section 5.2) live further down this file; the route builders are
// functions, so they read them after the module has loaded.

/** The two danger stretches' open edge (CITY.md 5.4; lead's W3-W6). Off until the gameplay merge's
 *  open edges, falls and respawns land: while off, the left edge is a walled stone parapet. */
export const OPEN_EDGES = false;
/** One danger stretch's left (sea-side) edge: open and unrailed behind the flag, else a stone parapet. */
const edge = (from: number, to: number, fallCamera?: number) => ({
  from, to, side: -1 as const, kind: OPEN_EDGES ? ('none' as const) : ('stone' as const), open: OPEN_EDGES,
  ...(fallCamera === undefined ? {} : { fallCamera }),
});

const P = (x: number, z: number, y?: number) => (y === undefined ? { x, z } : { x, z, y });

/** Helios Run: Kato Poli's theatre to the Temple of Helios on the western cape (point to point). */
export const heliosRun = (): RouteDef => ({
  id: 'greece-helios', name: 'Helios Run', area: 'Helionisos: caldera rim', city: 'greece',
  land: GREECE_LAND, theme: 'cliff', closed: false,
  points: [
    P(70, 268), P(40, 268), P(-40, 266), P(-115, 262), P(-185, 252), P(-245, 225), P(-284, 178), P(-300, 115),
    P(-304, 50), P(-312, -12), P(-338, -70, 6.0), P(-385, -118, 4.6), P(-440, -155, 9.2), P(-495, -185, 10.8),
    P(-554, -207, 12.0), P(-613, -252, 18.5), P(-672, -296, 25.1), P(-731, -341, 31.6), P(-742.6, -351, 33.1),
    P(-743.8, -366.2, 34.5), P(-733.9, -377.8, 35.7), P(-718.6, -379, 37.1), P(-645, -380, 43.7),
    P(-571, -381, 50.2), P(-497, -382, 56.8), P(-481.8, -383.2, 58.2), P(-471.8, -394.8, 59.6),
    P(-473, -410, 60.8), P(-484.6, -420, 62.3), P(-544, -465, 68.8), P(-603, -509, 75.4), P(-662, -553, 81.9),
    P(-705, -578, 85.6), P(-765, -585), P(-835, -555), P(-900, -497), P(-955, -437), P(-1005, -387),
    P(-1060, -356), P(-1140, -343), P(-1200, -333), P(-1250, -331), P(-1310, -338), P(-1380, -346), P(-1450, -343),
    P(-1500, -340, 97.6), P(-1525, -340), P(-1545, -340, 94.3), P(-1560, -352), P(-1566, -380), P(-1568, -410),
    P(-1580, -440), P(-1610, -458), P(-1650, -463), P(-1690, -458), P(-1720, -440), P(-1732, -410), P(-1734, -380),
    P(-1740, -352), P(-1755, -341), P(-1785, -338), P(-1840, -336), P(-1900, -335), P(-1950, -336, 68.6),
    P(-1994, -337, 64.6),
  ],
  width: 13, barrier: 'stone',
  wingGates: [{ launch: [-1540, -340], land: [-1765, -340] }], // the Icarus Leap
  checkpointSpacing: 320, minY: 3,
  barrierZones: [
    edge(700, 880, 0.6),                    // the old port's sea wall (section 5.4); a short fall camera at the quay
    { from: 1700, to: 2100, kind: 'wood' }, // Mill Ridge
    edge(2272, 2296),                       // the Balcony, before the church
    edge(2326, 2412),                       // the Balcony, after it (stone parapet always kept 2296-2326, LANDMARKS P8)
  ],
  lampZones: PLANNED['greece-helios'].lampZones,
  setPieces: PLANNED['greece-helios'].setPieces,
  driftZones: [
    { from: 290, to: 370, name: 'Agora corner' },
    { from: 1100, to: 1500, name: 'The Skala' },
    { from: 2680, to: 3040, name: 'Round the cove' },
  ],
  runoff: {
    stopAt: 190, barrier: 'stone',
    legs: [{ len: 30, curv: 2, grade: -0.03 }, { len: 70, curv: 8, grade: -0.05 }, { len: 90, curv: 9, grade: -0.06 }, { len: 70, curv: 4, grade: -0.04 }],
  },
  closure: { style: 'gate', extras: ['blocks'] },
  ...PLACEMENTS['greece-helios'],
});

/** Akropolis Ring: Kato Poli, the Rock, the Lion Arches and the Lykeion (clockwise circuit). */
export const akropolisRing = (): RouteDef => ({
  id: 'greece-akropolis', name: 'Akropolis Ring', area: 'Helionisos: Kato Poli', city: 'greece',
  land: GREECE_LAND, theme: 'city', closed: true,
  points: [
    P(40, 268), P(-40, 266), P(-115, 262), P(-180, 248), P(-222, 214, 13.2), P(-240, 150, 19.4), P(-246, 80, 25.6),
    P(-244, 25), P(-236, -8), P(-212, -38), P(-172, -48), P(-125, -42), P(-85, -32), P(-20, -24), P(50, -22),
    P(120, -22), P(172, -22), P(190, -22), P(206, -30, 55.5), P(216, -55, 53.0), P(230, -85, 50.1),
    P(258, -108, 46.8), P(300, -118, 42.9), P(340, -110, 39.1), P(368, -88, 35.9), P(380, -58), P(384, -32),
    P(396, -15), P(420, -10), P(460, -6), P(548, 16), P(604, 64), P(626, 140), P(608, 214), P(556, 258),
    P(484, 273), P(390, 271), P(250, 270), P(120, 269),
  ],
  width: 13, barrier: 'stone',
  wingGates: [{ launch: [188, -22], land: [414, -11] }], // the Lion Leap
  checkpointSpacing: 280, minY: 3,
  barrierZones: [{ from: 560, to: 700, kind: 'stone' }],
  lampZones: PLANNED['greece-akropolis'].lampZones,
  setPieces: PLANNED['greece-akropolis'].setPieces,
  driftZones: [
    { from: 220, to: 330, name: 'Agora corner' },
    { from: 560, to: 700, name: 'Propylaia bends' },
    { from: 960, to: 1110, name: 'Lion Arches' },
    { from: 1420, to: 1760, name: 'Lykeion sweep' },
  ],
  ...PLACEMENTS['greece-akropolis'],
});

export const ROUTES: Record<string, () => RouteDef> = { 'greece-helios': heliosRun, 'greece-akropolis': akropolisRing };
export const ROUTE_ORDER = ['greece-helios', 'greece-akropolis'];

export const PLANNED: Record<string, {
  setPieces: SetPiece[];                                                            // R3 (RouteDef.setPieces)
  lampZones: LampZone[];                                                            // R5 (RouteDef.lampZones; read by lamps.ts now)
  sideBarriers: { from: number; to: number; left: string; right: string }[];        // R1
  dressedSpans: { from: number; to: number }[];                                     // R4
}> = {
  'greece-helios': {
    setPieces: [
      { s: 470, kind: 'low' }, { s: 1154, kind: 'crane' }, { s: 2222, kind: 'tunnel' },
      // the Icarus sequence (CITY.md 6.2): the far rim, the car leaping straight at the camera; then the slot floor
      // on the water, looking up through the ring
      { s: 2664, kind: 'glide', at: [-1790, 75, -318], look: [-1540, 96, -333] },
      { s: 2858, kind: 'glide', at: [-1650, 2.5, -260], look: [-1652.3, 93.5, -336.2] },
      // the finish: trackside on the temple platform, panning with the car past the crowd
      { s: 3236, kind: 'low', at: [-1975, 69.2, -285] },
    ],
    lampZones: [{ from: 36, to: 880, side: 0, spacing: 26 }, { from: 880, to: 1690, side: 0, spacing: 32 }, { from: 2100, to: 2412, side: 1, spacing: 20 }],
    sideBarriers: [{ from: 700, to: 880, left: 'none', right: 'stone' }, { from: 2272, to: 2296, left: 'none', right: 'stone' }, { from: 2326, to: 2412, left: 'none', right: 'stone' }],
    dressedSpans: [],
  },
  'greece-akropolis': {
    setPieces: [{ s: 672, kind: 'tunnel' }, { s: 946, kind: 'glide' }, { s: 1030, kind: 'low' }, { s: 1982, kind: 'crane' }],
    lampZones: [{ from: 0, to: 560, side: 0, spacing: 26 }, { from: 560, to: 930, side: 1, spacing: 22 }, { from: 946, to: 1300, side: 0, spacing: 24 }, { from: 1780, to: 2239, side: 0, spacing: 26 }],
    sideBarriers: [],
    dressedSpans: [{ from: 974, to: 1152 }],
  },
};

export const PLACEMENTS: Record<string, { ramps: RampSite[]; rings: RingSite[]; crowds: CrowdSite[] }> = {
  'greece-helios': {
    ramps: [
      { s: 470, kind: 'kicker', len: 14, h: 1.4, style: 'stone' },  // the Quay Steps (race m 434)
      { s: 2410, kind: 'kicker', len: 16, h: 1.6, style: 'stone' }, // the Stair Jump (Asprochori)
    ],
    rings: [{ ramp: 0, t: 0.5 }, { gate: 0, t: 0.5 }], // the Quay ring; the Icarus ring
    crowds: [
      { s: 52, side: 1, size: 3 }, { s: 30, side: -1, size: 1 }, { s: 330, side: -1, size: 0.8 },
      { s: 1150, side: -1, size: 0.7 }, { s: 1800, side: -1, size: 0.6 }, { s: 2311, side: -1, size: 1 },
      { s: 2668, side: 1, size: 1.2 }, { s: 3070, side: -1, size: 1 }, { s: 3246, side: -1, size: 1.5 },
    ],
  },
  'greece-akropolis': {
    ramps: [{ s: 1982, kind: 'kicker', len: 14, h: 1.3, style: 'planks' }], // the Dig Ramp
    rings: [{ ramp: 0, t: 0.5 }, { gate: 0, t: 0.55 }],                       // the Agora ring; the Lion ring
    crowds: [
      { s: 22, side: 1, size: 3 }, { s: 0, side: -1, size: 1 }, { s: 672, side: 1, size: 0.8 },
      { s: 930, side: 1, size: 1 }, { s: 1290, side: 1, size: 1 }, { s: 2000, side: -1, size: 0.8 },
    ],
  },
};
