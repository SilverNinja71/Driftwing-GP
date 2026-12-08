// Helionisos routes (Greece). Same RouteDef shape as the game's routes.ts, plus the city framework's
// `city` field and the gameplay contract's ramps, rings and crowds. `marks` are extra map labels for
// render.py only. Coordinates in metres: +x east, +z south, y up, sea level 0.
import type { RouteDef, RoutePoint } from './track-gr';

// The gameplay contract's shapes (src/world/placements.ts in scratchpad/gameplay/contract.patch),
// copied so this file runs on its own. Defaults: RAMP = { len 16, height 1.5, flight 70, wingSpeed 22 },
// RING = { r 4.5, up 5 }. `at` = metres along the road from the route's first point.
export interface RampDef { at: number; len?: number; height?: number; lat?: number; width?: number; flight?: number; style?: 'plate' | 'planks' | 'stone' }
export interface RingDef { at?: number; gate?: number; t?: number; lat?: number; up?: number; r?: number }
export interface CrowdDef { at: number; side?: 1 | -1 | 0; size?: number }
type Def = RouteDef & {
  city?: string;
  marks?: { x: number; z: number; label: string }[];
  /** map labels for the ramps and rings, in order (render.py only) */
  names?: { ramps?: string[]; rings?: string[] };
  ramps?: RampDef[]; rings?: RingDef[]; crowds?: CrowdDef[];
  /** per-side barrier override (still a request to the lead): side 'left'/'right' of the direction of travel */
  sideBarriers?: { from: number; to: number; side: 'left' | 'right'; kind: 'none' | 'stone' | 'wood' | 'guardrail' }[];
};

const P = (x: number, z: number, y?: number): RoutePoint => (y === undefined ? { x, z } : { x, z, y });

/** The Theatre Straight: both routes start in front of the ancient theatre, heading west. */
const THEATRE_STRAIGHT = [P(110, 268), P(40, 268), P(-40, 266), P(-115, 262)];

/** Sprint: theatre -> waterfront -> olive valley -> the Skala zigzag -> Mill Ridge -> the caldera
 *  rim through Asprochori -> Icarus Cove (wing gate) -> finish at the Temple of Helios. */
export function helios(): Def {
  const points: RoutePoint[] = [
    P(70, 268), ...THEATRE_STRAIGHT.slice(1),
    // the Agora corner and the waterfront (Kato Poli's quay), heading north
    P(-185, 252), P(-245, 225), P(-284, 178), P(-300, 115), P(-304, 50), P(-312, -12),
    // round the beach at the head of the bay to the old port at the foot of the Skala
    P(-338, -70), P(-385, -118), P(-440, -155), P(-495, -185),
    // the Skala: three legs up the caldera wall, two hairpins on benches
    P(-554, -207), P(-613, -252), P(-672, -296), P(-731, -341), // leg A, west
    P(-742.6, -351), P(-743.8, -366.2), P(-733.9, -377.8), // hairpin 1 (right)
    P(-718.6, -379), P(-645, -380), P(-571, -381), P(-497, -382), // leg B, east
    P(-481.8, -383.2), P(-471.8, -394.8), P(-473, -410), // hairpin 2 (left)
    P(-484.6, -420), P(-544, -465), P(-603, -509), P(-662, -553), // leg C, west
    // Mill Ridge: over the plateau, south-west towards the rim
    P(-705, -578), P(-765, -585), P(-835, -555), P(-900, -497), P(-955, -437), P(-1005, -387),
    // the rim road through Asprochori, the caldera on the left
    P(-1060, -356), P(-1140, -343), P(-1200, -333), P(-1250, -331), P(-1310, -338), P(-1380, -346),
    P(-1450, -343), P(-1500, -340),
    // Icarus Cove: the road goes round its head; the wing gate flies straight across
    P(-1525, -340), P(-1545, -340), P(-1560, -352), P(-1566, -380), P(-1568, -410), P(-1580, -440),
    P(-1610, -458), P(-1650, -463), P(-1690, -458), P(-1720, -440), P(-1732, -410), P(-1734, -380),
    P(-1740, -352), P(-1755, -341), P(-1785, -338),
    // the cape: the finish beside the Temple of Helios
    P(-1840, -336), P(-1900, -335), P(-1950, -336), P(-1994, -337),
  ];
  return {
    id: 'greece-helios', city: 'greece', name: 'Helios Run', area: 'Helionisos: caldera rim', theme: 'cliff', closed: false,
    points, width: 13, barrier: 'stone', checkpointSpacing: 320, minY: 3,
    wingGates: [{ launch: [-1540, -340], land: [-1765, -340] }],
    // stone kerbs and whitewashed walls by default; farm fences over Mill Ridge; nothing at all on
    // the two danger stretches (the old port's quay edge and the Balcony of Asprochori)
    barrierZones: [
      { from: 700, to: 880, kind: 'none' }, { from: 1700, to: 2100, kind: 'wood' }, { from: 2272, to: 2412, kind: 'none' },
    ],
    sideBarriers: [
      { from: 700, to: 880, side: 'left', kind: 'none' }, { from: 700, to: 880, side: 'right', kind: 'stone' },
      { from: 2272, to: 2412, side: 'left', kind: 'none' }, { from: 2272, to: 2412, side: 'right', kind: 'stone' },
    ],
    driftZones: [
      { from: 290, to: 370, name: 'Agora corner' }, { from: 1100, to: 1500, name: 'The Skala' },
      { from: 2680, to: 3040, name: 'Round the cove' },
    ],
    // past the line the cape road swings right (north) along the outer coast, gently downhill
    runoff: { stopAt: 190, barrier: 'stone', legs: [
      { len: 30, curv: 2, grade: -0.03 }, { len: 70, curv: 8, grade: -0.05 }, { len: 90, curv: 9, grade: -0.06 },
      { len: 70, curv: 4, grade: -0.04 },
    ] },
    ramps: [
      { at: 572, len: 14, height: 1.4, style: 'stone' }, // Quay Steps: the quay's crest; lands on the beach road
      { at: 2410, len: 16, height: 1.6, style: 'stone' }, // Stair Jump: over a stair alley at the Balcony's end
    ],
    rings: [
      { at: 607 }, // Fish-market ring: mid-flight off the Quay Steps, over the fish market (-322, 12, -41)
      { gate: 0, t: 0.5 }, // Icarus ring: mid-span of the Icarus Leap, about 93 m over the cove (-1652, 93, -336)
    ],
    crowds: [
      { at: 52, side: 1, size: 3 }, // the theatre: start crowd (more sit in its lower rows, part of the theatre art)
      { at: 30, side: -1, size: 1 }, // the grid, stoa side
      { at: 1150, side: -1, size: 0.7 }, // hairpin 1, outside the apex on its stone bench
      { at: 2668, side: 1, size: 1 }, // the Icarus lip, inside the right-hander: cars launch past them
      { at: 3070, side: -1, size: 1 }, // the landing, on the cove's west rim
      { at: 3246, side: -1, size: 1.5 }, // the temple steps at the finish
      { at: 3250, side: 1, size: 1 }, // the finish, north side
    ],
    names: { ramps: ['Quay Steps', 'Stair Jump'], rings: ['Fish-market ring', 'Icarus ring'] },
    marks: [
      { x: 18, z: 206, label: 'Theatre' }, { x: 62, z: 44, label: 'Parthenon' }, { x: -1960, z: -258, label: 'Temple of Helios' },
      { x: -1650, z: -330, label: 'Icarus Cove' }, { x: -1150, z: -300, label: 'Asprochori' }, { x: -780, z: -458, label: 'Mill Ridge' },
      { x: -560, z: -180, label: 'Old port' }, { x: -2560, z: 300, label: 'Kameni' },
    ],
  };
}

/** Circuit round and over the Akropolis: the Theatre Straight, the Propylaia climb, the Sacred Way
 *  past the Parthenon, the Lion Leap gate off the east end, the Lykeion sweep back to the theatre. */
export function akropolis(): Def {
  const points: RoutePoint[] = [
    P(40, 268), P(-40, 266), P(-115, 262),
    // T1 (the Agora corner), then the Propylaia climb up the west shoulder
    P(-180, 248), P(-222, 214), P(-240, 150), P(-246, 80), P(-244, 25), P(-236, -8), P(-212, -38), P(-172, -48),
    P(-125, -42), P(-85, -32),
    // the Sacred Way along the north edge of the summit, the Parthenon on the right
    P(-20, -24), P(50, -22), P(120, -22), P(172, -22), P(190, -22),
    // the Lion Leap: the road drops round the north-east flank while the gate flies straight on
    P(206, -30), P(216, -55), P(230, -85), P(258, -108), P(300, -118), P(340, -110), P(368, -88),
    P(380, -58), P(384, -32), P(396, -15), P(420, -10), P(460, -6),
    // the Lykeion sweep back to the theatre
    P(548, 16), P(604, 64), P(626, 140), P(608, 214), P(556, 258), P(484, 273), P(390, 271), P(250, 270),
    P(120, 269),
  ];
  return {
    id: 'greece-akropolis', city: 'greece', name: 'Akropolis Ring', area: 'Helionisos: Kato Poli', theme: 'city', closed: true,
    points, width: 13, barrier: 'stone', checkpointSpacing: 280, minY: 3,
    wingGates: [{ launch: [188, -22], land: [414, -11] }],
    barrierZones: [{ from: 560, to: 700, kind: 'stone' }],
    driftZones: [
      { from: 220, to: 330, name: 'Agora corner' }, { from: 560, to: 700, name: 'Propylaia bends' },
      { from: 960, to: 1110, name: 'Lion Arches' }, { from: 1420, to: 1760, name: 'Lykeion sweep' },
    ],
    ramps: [{ at: 1982, len: 14, height: 1.3, style: 'planks' }], // Dig Ramp: planks over the dig's trench
    rings: [{ at: 2017 }], // Agora ring: mid-flight off the Dig Ramp (262, 33, 270)
    crowds: [
      { at: 22, side: 1, size: 3 }, { at: 0, side: -1, size: 1 }, // the theatre and the stoa side, as the sprint
      { at: 930, side: 1, size: 1 }, // Lion Leap: beside the kicker's run-up, the Parthenon behind them
      { at: 1290, side: 1, size: 1 }, // Lion Leap landing
    ],
    names: { ramps: ['Dig Ramp'], rings: ['Agora ring'] },
    marks: [
      { x: 18, z: 206, label: 'Theatre' }, { x: 62, z: 44, label: 'Parthenon' }, { x: 505, z: 135, label: 'Lykeion' },
    ],
  };
}

export const GREECE_ROUTES: Record<string, () => Def> = { 'greece-helios': helios, 'greece-akropolis': akropolis };
