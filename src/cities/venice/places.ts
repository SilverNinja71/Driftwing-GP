// Venice: every number two or more packages share. The ground's levels, the waterfront roads and
// the Punta's detour, the humped bridges, every landmark's box, the open zones, the clearance rules
// round the Volo della Dogana and the ramps, the gate's dress and the Porta di Terra's cable.
// Pure data (no three.js). Axes: +x east, +z south (towards the open lagoon), y up.

import type { HumpDef } from '../../world/humps';

// ---- the ground (CITY.md §3.1) ----

/** the sea plane: canals and lagoon */
export const WATER_Y = 0;
/** every quay, campo and fondamenta */
export const QUAY_Y = 2.0;
/** the mainland polygon */
export const MAINLAND_Y = 3.0;
/** canal beds and the lagoon floor */
export const CANAL_BED = -2.6;
export const LAGOON_BED = -3.4;
/** the routes' lowest road and the height over the ground where the road becomes a bridge */
export const ROUTE_MIN_Y = 2.3;
export const BRIDGE_ABOVE = 4.5;
export const SEA_LEVEL = 0;

// ---- the waterfront roads and the Punta (CITY.md §4.1) ----

/** the Molo and the Riva (San Marco), and the Zattere (Dorsoduro), 69 m further south */
export const MOLO_Z = 121;
export const ZATTERE_Z = 190;
/** the Grand Canal detour round the Punta: up the Dorsoduro bank (x west), over the Ponte di Legno
 *  (z bridgeZ), down the San Marco bank (x east), with corners of radius r */
export const DETOUR = { west: -386, east: -270, bridgeZ: 40, r: 22 } as const;

/** Humped bridges (engine change EC1). Launch speed off a crest of radius R is sqrt(g R). */
export const HUMPS: Record<'fanali' | 'grande' | 'legno' | 'trovaso' | 'sfide', HumpDef> = {
  fanali: { name: 'R1 Ponte dei Fanali (Rio di Palazzo, on the Riva)', at: [147, 121], rise: 1.7, grade: 0.10, crest: 24, sag: 40 },
  grande: { name: 'R2 Ponte Grande (Grand Canal)', at: [-328, -70], rise: 5.2, grade: 0.10, crest: 34, sag: 60 },
  legno: { name: 'Ponte di Legno (Grand Canal, the detour)', at: [-328, 40], rise: 1.2, grade: 0.05, crest: 200, sag: 120 },
  trovaso: { name: 'Ponte di San Trovaso (Zattere)', at: [-546, 190], rise: 0.6, grade: 0.05, crest: 120, sag: 80 },
  sfide: { name: 'R3 Ponte delle Sfide (Rio di San Polo; sprint)', at: [-656, -142], rise: 1.8, grade: 0.10, crest: 22, sag: 40 },
};

// ---- landmark and secondary-building boxes (CITY.md §7, §8.1, after §5.2's moves) ----

/** A box: centre (x, z), size along x (w) and z (d) before the yaw `rot` (rad), height h (m), and
 *  whether it stands on water. One box per part where a tag has parts of different heights. */
export interface LmBox { x: number; z: number; w: number; d: number; rot?: number; h: number; water?: boolean }

const span = (x0: number, x1: number, z0: number, z1: number, h: number, water?: boolean): LmBox =>
  ({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0, h, ...(water ? { water } : {}) });

export const LM: Record<string, LmBox> = {
  // the San Marco group (P3)
  BT: { x: -2, z: -28, w: 12, d: 12, h: 98 },
  BA: { x: 40, z: -66, w: 64, d: 58, h: 43 },
  DP: span(60.4, 136.7, -26, 101, 31.8), // V4: origin (97.8, 37.5), 127 m deep
  C1: { x: 4, z: 88, w: 3, d: 3, h: 20.2 },
  C2: { x: 47, z: 88, w: 3, d: 3, h: 20.8 },
  CT: { x: -35, z: -118, w: 14, d: 12, h: 32 },
  PN: { x: -115, z: -112, w: 140, d: 12, h: 21.8 },
  PS: { x: -98, z: -28, w: 172, d: 12, h: 23.8 },
  AR: { x: -201, z: -70, w: 22, d: 96, h: 20 },
  LI: span(-28, -10, -14.8, 104.3, 21.8), // V5: 32 bays of 3.7 m, 18 m deep, front at x -10
  'LI-mint': span(-66, -28, 44.3, 104.3, 18), // the Mint block behind it, facing the Molo
  PR: { x: 185, z: 50, w: 60, d: 100, h: 20 },
  FL: { x: 2, z: -66, w: 2, d: 30, h: 24 },
  LN: { x: 46, z: -110, w: 14, d: 3, h: 2 },
  // the Punta (P3)
  SA: span(-472.5, -414.0, 86.3, 123.7, 62), // V3
  // §5.2 moved DT 9 m off the Volo line to (-369.2, 137.6), which left it 2.6 m from the detour's
  // corridor edge; P1 moved it to stand 5.8 m beyond the corridor and 32 m off the Volo lines, on DO's
  // south end, and shortened DO to match
  DT: span(-370.5, -361.5, 129, 138, 25.6),
  DO: span(-371, -361, 75, 129, 12),
  // across the Bacino (P3, V6)
  SG: span(150 - 73, 150 + 73, 402, 476, 75), // origin (150, 430), facade at z 402, 146 × 74
  GU: span(-600 - 19, -600 + 19, 395, 451, 50), // Il Voto: origin (-600, 420), facade at z 395, 38 × 56
  'GU-mill': { x: -1150, z: 440, w: 90, d: 30, h: 58 }, // the brick mill and its 58 m tower
  // secondary buildings (P4, §8.1)
  MW: span(-240, -172, 56, 88, 16), // §5.2: the 16 m block ends at z 88
  'MW-arcade': span(-240, -172, 88, 100, 9.5), // the north strip: arcade, terrace, awnings
  GR: { x: -120, z: 82, w: 100, d: 44, h: 10 },
  RE: { x: 255, z: 80, w: 66, d: 40, h: 24 }, // V6
  ZA: { x: 290, z: -40, w: 44, d: 60, h: 45 }, // the church 34 m, its campanile 45 m
  LT: { x: 400, z: -50, w: 7, d: 7, h: 42 },
  AS: { x: 615, z: -20, w: 70, d: 16, h: 26, water: true },
  SL: { x: 232.5, z: -95, w: 145, d: 66, h: 20 }, // the blocks 18 m, the church block 20 m
  MK: { x: -427, z: -111, w: 84, d: 40, h: 9.5 }, // §5.2: capped at 9.5 m
  GE: span(-270, -223, -40, 26, 22), // §5.2: trimmed to x -270…-223; P1: and to z -40, 20 m clear of R2's flight span
  GW: { x: -410, z: -10, w: 60, d: 50, h: 22 },
  ZT: { x: -507.5, z: 145, w: 55, d: 30, h: 30 }, // the warehouses 12-18 m, the twin towers 30 m
  CR: { x: -605, z: -105, w: 60, d: 24, h: 9 },
  FR: { x: -560, z: -300, w: 40, d: 90, h: 70 },
  CD: { x: -870, z: -818, w: 26, d: 20, h: 22 },
  SP: { x: -612, z: -350, w: 26, d: 60, h: 38 }, // the church 10 m, its detached campanile 38 m
  VI: { x: -2600, z: -560, w: 60, d: 40, h: 18 },
  GS: { x: -2520, z: -619, w: 80, d: 12, h: 8 }, // 1 m south of LAYOUT's, to keep 4 m from the corridor
  RS: { x: -1440, z: -655, w: 90, d: 40, h: 14 },
  IF: { x: -2050, z: -770, w: 70, d: 50, h: 22 },
  PT1: { x: -1505, z: -754, w: 12, d: 12, h: 24 },
  PT2: { x: -1505, z: -700, w: 12, d: 12, h: 24 },
};

/** The four corners of a box in plan, after its yaw (the model's local +x turns to (cos, -sin)). */
export function lmCorners(b: LmBox): [number, number][] {
  const c = Math.cos(b.rot ?? 0), s = Math.sin(b.rot ?? 0);
  const out: [number, number][] = [];
  for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const lx = (u * b.w) / 2, lz = (v * b.d) / 2;
    out.push([b.x + lx * c + lz * s, b.z - lx * s + lz * c]);
  }
  return out;
}

/** Is (x, z) inside the box, grown by `pad` metres? */
export function inLm(b: LmBox, x: number, z: number, pad = 0): boolean {
  const c = Math.cos(b.rot ?? 0), s = Math.sin(b.rot ?? 0);
  const dx = x - b.x, dz = z - b.z;
  const lx = dx * c - dz * s, lz = dx * s + dz * c;
  return Math.abs(lx) <= b.w / 2 + pad && Math.abs(lz) <= b.d / 2 + pad;
}

// ---- open zones: paving, no fabric (LAYOUT §4.2) ----

export interface Zone { name: string; x0: number; x1: number; z0: number; z1: number }

export const OPEN_ZONES: Zone[] = [
  { name: 'the Piazzetta', x0: -10, x1: 62, z0: -20, z1: 131 },
  { name: 'the Piazza', x0: -190, x1: 0, z0: -106, z1: -34 },
  { name: 'the Riva and the Molo', x0: -330, x1: 760, z0: 104, z1: 131 },
  { name: 'Campo dei Remi', x0: -635, x1: -575, z0: -117, z1: -93 },
  { name: 'the Zattere', x0: -1000, x1: -330, z0: 180, z1: 200 },
  { name: 'the Punta', x0: -386, x1: -330, z0: 131, z1: 200 },
  { name: 'Campo San Polo', x0: -625, x1: -599, z0: -380, z1: -320 },
  { name: 'the mainland start', x0: -2600, x1: -2340, z0: -700, z1: -600 },
];

export function inOpenZone(x: number, z: number, pad = 0): boolean {
  return OPEN_ZONES.some((o) => x >= o.x0 - pad && x <= o.x1 + pad && z >= o.z0 - pad && z <= o.z1 + pad);
}

// ---- the Volo della Dogana and the flight lines (CITY.md §5) ----

/** A Volo line in plan: the lip (a) to the landing target (b), for a route and a landing offset
 *  (`landLat` 0 today; -3 with the contract's C1, which moves the target 3 m north). */
export interface VoloLine { route: string; landLat: number; ax: number; az: number; bx: number; bz: number }

export const VOLO_LINES: VoloLine[] = [
  { route: 'venice-laguna', landLat: 0, ax: -418.1, az: 195.5, bx: -224.1, bz: 121.1 },
  { route: 'venice-laguna', landLat: -3, ax: -418.1, az: 195.5, bx: -224.1, bz: 118.1 },
  { route: 'venice-ponte', landLat: 0, ax: -417.4, az: 195.5, bx: -223.6, bz: 121.1 },
  { route: 'venice-ponte', landLat: -3, ax: -417.4, az: 195.5, bx: -223.6, bz: 118.1 },
];

/** Distance (m) from (x, z) to a Volo line's segment, ends included. */
export function voloDist(l: VoloLine, x: number, z: number): number {
  const dx = l.bx - l.ax, dz = l.bz - l.az, l2 = dx * dx + dz * dz;
  const t = Math.max(0, Math.min(1, ((x - l.ax) * dx + (z - l.az) * dz) / l2));
  return Math.hypot(x - (l.ax + dx * t), z - (l.az + dz * t));
}

/** The clearance rules (CITY.md §5.1). */
export const CLEAR = {
  /** any footprint to a glide line: off - r at least this */
  glide: 12.6,
  /** anything over `tallH` m tall to a glide line: off - r at least this */
  tall: 28.6,
  tallH: 10,
  /** under-glide items inside the band: their top at least this far under the line */
  underGlide: 10,
  /** overhead items over a ramp flight span: underside at least this over the road */
  overhead: 16,
  /** over `tallH` m tall beside a flight span: at least this in plan from the corridor edge */
  beside: 20,
  /** registered footprints: at least this beyond the corridor edge */
  corridor: 4,
  /** the corridor edge from the centre line: half the 14 m road plus the 2.6 m shoulder */
  edge: 9.6,
  /** the ramps' flight spans (road metres), the contract's zones stretched to the real flights */
  flightSpans: {
    'venice-laguna': [[1221, 1420]],
    'venice-ponte': [[415, 535], [2380, 2600]],
  } as Record<string, [number, number][]>,
} as const;

// ---- the gate's dress (CITY.md §13.1, measured with gp/synth-pylons.ts) ----

export interface DressSpot { name: string; kind: 'pylon-globo' | 'board-punta'; x: number; z: number; r: number; h: number; water?: boolean; y?: number }

export const GATE_DRESS: DressSpot[] = [
  { name: 'north pylon', kind: 'pylon-globo', x: -438, z: 170, r: 2.2, h: 9.8 },
  { name: 'south pylon', kind: 'pylon-globo', x: -432, z: 214, r: 2.2, h: 9.8, water: true, y: 0 },
  { name: 'board 1', kind: 'board-punta', x: -410, z: 170, r: 0.8, h: 2.4 },
  { name: 'board 2', kind: 'board-punta', x: -405, z: 168, r: 0.8, h: 2.4 },
];

// ---- the Porta di Terra's cable (CITY.md §8.1) ----

/** A catenary between the towers PT1 and PT2, 14 m up at the towers and 12.5 m over the road at
 *  its lowest (S 1062), carrying 5 iron lanterns. Registered as an arch across the road. */
export const PT_CABLE = {
  a: [-1505, -754] as [number, number],
  b: [-1505, -700] as [number, number],
  /** height of the ends above the ground at the towers (m) */
  top: 14,
  /** its lowest point over the road (m) */
  low: 12.5,
  lanterns: 5,
  /** the sprint's road metre under it */
  s: 1062,
  /** the arch registration: half span, post radius (the towers), clear height over the road */
  arch: { half: 27, post: 6, clear: 12.5 },
} as const;

// ---- palette roles (LANDMARKS §2.3) ----

/** gilding: the globes, the vane, finials */
export const GOLD = '#e0b84e';
/** Istrian stone: copings, columns, the pylons' bases */
export const STONE = '#ece6d8';
export const BRONZE = '#7a6040';
export const VENETIAN_RED = '#8e1b1b';
