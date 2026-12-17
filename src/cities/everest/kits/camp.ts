// Base camp: tents, platforms, barrels, yaks, the puja mast and the crowd stands (CITY.md 8).
// P5a. Pure TS: the layout here is the one truth both the placer (fixed props, check-only) and
// art/camp.ts (the zone and the instanced kits) read, so what check-world holds is what is drawn.
//
// Where things stand (LANDMARKS 7, CITY.md 8.2 and 5.3):
//   - 60 dome tents and 20 A-frames on levelled stone platforms, in terraces of 4-10 along the
//     contour, inside CAMP_RECT (east of the base-camp straight, which both routes share at x 197.5);
//   - 40 blue barrels in 8 stacks of 5 at the terraces' ends;
//   - the puja mast (232, -1075), 14 m, with eight flag strings to stakes, all east of the road;
//   - 36 yaks in the Yak Bends' pasture (150, -655): 24, then a caravan of 6 (High), then 6 more (Ultra);
//   - the stands for the crowd groups: base camp's two 30 m rails, the circuit's two start stands,
//     the Serac stand and the Snout stand (each within 15 m of its group in CROWD_GROUPS).
// Positions don't depend on which route is built (the art rebuilds per route; the fixed props must
// match), so the yaks keep their distance from a fixed outline of the Yak Bends, not from `track`.

import type { Track } from '../../../world/track';
import type { FixedProp, PropWant } from '../../types';
import { CAMP_RECT, CROWD_GROUPS, LM } from '../places';

/** Every kind this group places: check-only (its zone draws it; buildProps draws nothing). */
export const CAMP_KINDS: string[] = [
  'dome-tent', 'a-frame-tent', 'barrel-stack', 'yak', 'puja-mast', 'flag-stake', 'camp-rail', 'camp-stand',
];

/** Footprint radius and height (m) of each kind. */
export const SIZES: Record<string, { radius: number; height: number }> = {
  'dome-tent': { radius: 2.0, height: 1.5 },      // the 3.0 x 2.6 m platform and its tent
  'a-frame-tent': { radius: 1.9, height: 1.5 },
  'barrel-stack': { radius: 1.0, height: 1.8 },   // four barrels and one on top
  yak: { radius: 1.8, height: 1.9 },
  'puja-mast': { radius: 1.6, height: 14.6 },
  'flag-stake': { radius: 0.5, height: 2.8 },
  'camp-rail': { radius: 1.6, height: 1.4 },      // one 3 m bay of a crowd rail and its banner
  'camp-stand': { radius: 4.5, height: 3.2 },     // an 8 x 4 m two-tier timber stand
};

// ---------------------------------------------------------------- the layout

export type TentKind = 'dome' | 'aframe';

export interface CampTent { kind: TentKind; x: number; z: number; yaw: number; colour: string }
export interface CampBarrel { x: number; z: number; yaw: number }
export interface CampYak { x: number; z: number; yaw: number; coat: number }
export interface CampRail { x: number; z: number; len: number; yaw: number; group: string }
export interface CampStand { id: string; x: number; z: number; w: number; d: number; yaw: number; group: string | null }

export interface CampLayout {
  tents: CampTent[];
  /** stacks of BARREL_STACK barrels: each stack's centre */
  stacks: CampBarrel[];
  /** 24 pasture yaks, then the caravan of 6 (High), then 6 more (Ultra) */
  yaks: CampYak[];
  mast: { x: number; z: number; h: number };
  /** the flag stakes the mast's strings run to */
  stakes: { x: number; z: number; h: number }[];
  /** base camp's crowd rails, in 3 m bays */
  rails: CampRail[];
  stands: CampStand[];
}

/** Barrels in a stack (four standing, one on top). */
export const BARREL_STACK = 5;

/** Yaks kept by preset (CITY.md 8.7): 12 / 24 / 24 + a caravan of 6 / 30 + 6. */
export const YAK_CAP = { low: 12, medium: 24, high: 30, ultra: 36 } as const;

/** The tent colours (sRGB): orange and yellow mostly, 1 in 8 red, green or blue (LANDMARKS 7.2). */
export const TENT_COLOURS = { orange: '#e8742a', yellow: '#efc23a', red: '#c8392b', green: '#3f8f4f', blue: '#3b7fc4' } as const;

/** The terraces: [first tent x, z, count, kind]. Rows run along the contour (east-west: the camp
 *  rises gently to the north), 5.6 m between dome platforms and 5.2 m between A-frames. */
const TERRACES: [number, number, number, TentKind][] = [
  [222, -836, 8, 'dome'], [272, -836, 8, 'dome'],
  [225, -870, 10, 'aframe'], [285, -870, 5, 'dome'],
  [222, -905, 8, 'dome'], [275, -905, 8, 'dome'],
  [250, -942, 8, 'dome'],
  [232, -990, 4, 'dome'], [268, -990, 10, 'aframe'],
  [250, -1035, 5, 'dome'],
  [240, -1136, 6, 'dome'],
];

/** The Yak Bends as both routes drive them (sprint s 600-950 every 25 m, the R 60 bends of the
 *  review fixes): the pasture keeps off it. */
const YAK_ROAD: [number, number][] = [
  [39.8, -525.5], [60.3, -539.9], [78.0, -557.8], [86.7, -580.5], [85.4, -605.7], [77.1, -629.6], [75.3, -654.2],
  [83.5, -677.5], [100.4, -695.5], [123.1, -705.3], [147.2, -711.8], [170.5, -721.2], [188.2, -739.2], [196.8, -762.1],
  [197.5, -787.3],
];
/** A yak's centre keeps this far from the bends' centreline: 11 m of corridor, 6 m to the walls,
 *  its own 1.8 m and 3 m for the two routes' small differences and the outline's chords. */
const YAK_ROAD_GAP = 21.8;

function segDist(px: number, pz: number, ax: number, az: number, bx: number, bz: number) {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
  const t = l2 > 0 ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2)) : 0;
  return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
}
function yakRoadDist(x: number, z: number) {
  let d = Infinity;
  for (let i = 0; i + 1 < YAK_ROAD.length; i++) d = Math.min(d, segDist(x, z, ...YAK_ROAD[i], ...YAK_ROAD[i + 1]));
  return d;
}

/** The yaw that turns a kit's front (local −z) toward the direction (fx, fz). */
export const yawToward = (fx: number, fz: number) => Math.atan2(-fx, -fz);

let cached: CampLayout | null = null;

/** The camp's layout (made once; plain data). */
export function campLayout(): CampLayout {
  if (cached) return cached;
  let seed = 7331;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

  // tents: terraces along the contour, doors downhill (south, +z), yaw within ±25° of the row
  const tents: CampTent[] = [];
  const C = TENT_COLOURS;
  for (const [x0, z, n, kind] of TERRACES) {
    const step = kind === 'dome' ? 5.6 : 5.2;
    for (let i = 0; i < n; i++) {
      const r = rnd();
      const colour = r < 0.875 ? (rnd() < 0.55 ? C.orange : C.yellow) : [C.red, C.green, C.blue][Math.floor(rnd() * 3)];
      tents.push({
        kind, x: x0 + i * step + (rnd() - 0.5) * 0.8, z: z + (rnd() - 0.5) * 1.6,
        yaw: Math.PI + (rnd() - 0.5) * 2 * 0.436, colour,
      });
    }
  }
  // barrels: 8 stacks of 5 beside the terraces' ends (east of the last tent)
  const stacks: CampBarrel[] = [];
  for (const k of [0, 1, 3, 4, 5, 6, 8, 10]) {
    const [x0, z, n, kind] = TERRACES[k];
    const step = kind === 'dome' ? 5.6 : 5.2;
    stacks.push({ x: Math.min(CAMP_RECT.x1 - 2, x0 + (n - 1) * step + 4.6), z: z + 0.6, yaw: rnd() * Math.PI });
  }

  // yaks: rejection-sampled in the pasture's disc, apart from each other and off the bends
  const P = LM.yakPasture;
  const yaks: CampYak[] = [];
  const free = (x: number, z: number) =>
    yakRoadDist(x, z) >= YAK_ROAD_GAP && yaks.every((y) => Math.hypot(y.x - x, y.z - z) > 4.5);
  const pasture = (count: number) => {
    for (let tries = 0; tries < 4000 && count > 0; tries++) {
      const a = rnd() * Math.PI * 2, r = P.r * Math.sqrt(rnd());
      const x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r;
      if (!free(x, z)) continue;
      yaks.push({ x, z, yaw: rnd() * Math.PI * 2, coat: rnd() });
      count--;
    }
  };
  pasture(24);
  // the caravan: six yaks nose to tail on the old foot path through the pasture, heading for camp
  for (let i = 0; i < 6; i++) {
    yaks.push({ x: 132 + i * 4.2, z: -642 - i * 1.4, yaw: yawToward(1, -0.33) + (rnd() - 0.5) * 0.2, coat: rnd() });
  }
  pasture(6);

  // the puja mast and its eight strings, every stake east of the road (x ≥ 218)
  const mast = { x: LM.pujaMast.x, z: LM.pujaMast.z, h: 14 };
  const stakes: CampLayout['stakes'] = [];
  for (const deg of [-120, -85, -50, -15, 15, 50, 85, 120]) {
    const a = (deg * Math.PI) / 180, R = 22 + rnd() * 4;
    stakes.push({ x: mast.x + Math.cos(a) * R, z: mast.z + Math.sin(a) * R, h: 2.8 });
  }

  // the crowd stands. Base camp's rails: 30 m each side of the straight at the camp-rails group, in
  // 3 m bays, 4.9 m past the corridor's edge (LANDMARKS 7.4's x 218 and 177 left them 20 m from the
  // group; check-world's 4 m rule sets how close they can come).
  const rails: CampRail[] = [];
  const camp = CROWD_GROUPS[0];
  for (const side of [1, -1]) {
    for (let i = 0; i < 10; i++) {
      rails.push({
        x: camp.x + side * 16.3, z: camp.z - 13.5 + i * 3, len: 3,
        yaw: side > 0 ? Math.PI / 2 : -Math.PI / 2, group: camp.id,
      });
    }
  }
  const snout = CROWD_GROUPS[1], serac = CROWD_GROUPS[2];
  const stands: CampStand[] = [
    // the circuit's start and finish: on the camp's side and across the straight (LANDMARKS 7.4)
    { id: 'circuit-east', x: LM.circuitStandEast.x, z: LM.circuitStandEast.z, w: 8, d: 4, yaw: Math.PI / 2, group: null },
    { id: 'circuit-west', x: LM.circuitStandWest.x, z: LM.circuitStandWest.z, w: 8, d: 4, yaw: -Math.PI / 2, group: null },
    // the Serac group watches the Double Kicker and the circuit's Snout Hairpin from the east
    { id: 'serac', x: serac.x + 4.4, z: serac.z - 1.5, w: 8, d: 4, yaw: yawToward(-1, 0.1), group: serac.id },
    // the Snout group stands outside the bend before the Snout Kicker, facing the lip
    { id: 'snout', x: snout.x + 6.5, z: snout.z + 3.0, w: 10, d: 4, yaw: yawToward(-0.86, 0.51), group: snout.id },
  ];

  cached = { tents, stacks, yaks, mast, stakes, rails, stands };
  return cached;
}

/** A stand's footprint radius (m): half its diagonal. */
export const standRadius = (s: { w: number; d: number }) => Math.hypot(s.w, s.d) / 2;

/** The group's props at exact spots. All check-only: the camp zone and the instanced kits draw them. */
export function campFixed(track: Track): FixedProp[] {
  void track;
  const L = campLayout();
  const out: FixedProp[] = [];
  for (const t of L.tents) out.push({ kind: t.kind === 'dome' ? 'dome-tent' : 'a-frame-tent', x: t.x, z: t.z, rot: t.yaw });
  for (const b of L.stacks) out.push({ kind: 'barrel-stack', x: b.x, z: b.z, rot: b.yaw });
  for (const y of L.yaks) out.push({ kind: 'yak', x: y.x, z: y.z, rot: y.yaw });
  out.push({ kind: 'puja-mast', x: L.mast.x, z: L.mast.z, rot: 0 });
  for (const s of L.stakes) out.push({ kind: 'flag-stake', x: s.x, z: s.z, rot: 0 });
  for (const r of L.rails) out.push({ kind: 'camp-rail', x: r.x, z: r.z, rot: r.yaw });
  for (const s of L.stands) out.push({ kind: 'camp-stand', x: s.x, z: s.z, rot: s.yaw, radius: standRadius(s) });
  return out;
}

/** Props the placer searches for: none (every camp prop has its exact spot). */
export function wants(track: Track): PropWant[] {
  void track;
  return [];
}
