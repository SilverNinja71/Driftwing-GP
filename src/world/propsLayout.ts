// Where the landmarks and billboards go: the Gull Point lighthouse, the Corniche chapel, the
// granite chapel on Halvard's col, windmills, Porto Lume's fishing boats, market stalls, café
// tables and beach umbrellas, and trackside billboards. The same rule as the trees holds: nothing within SCENERY_CLEARANCE of
// the drivable corridor or a glide line (scripts/check-world.ts proves it), and every model is
// scaled to fit inside its footprint, whatever shape Meshy gives it.
// Pure TS (no three.js) so the check runs in Node.

import { shoreZ, BASINS, SEA_LEVEL } from './region';
import type { Track } from './track';
import { itemClearance, corridorDistance, SCENERY_CLEARANCE } from './sceneryLayout';
import { hash2 } from '../core/rng';

export type PropKind =
  | 'billboard' | 'lighthouse' | 'chapel' | 'chapel_alpine' | 'windmill' | 'fishing_boat' | 'market_stall' | 'cafe_table'
  | 'beach_umbrella';

export const PROP_KINDS: PropKind[] = [
  'billboard', 'lighthouse', 'chapel', 'chapel_alpine', 'windmill', 'fishing_boat', 'market_stall', 'cafe_table', 'beach_umbrella',
];

/** Footprint radius and height (m). Models and stand-ins are scaled to fit inside both. */
export const PROP_SIZE: Record<PropKind, { radius: number; height: number }> = {
  billboard: { radius: 4.6, height: 7.6 },
  lighthouse: { radius: 6.5, height: 21 },
  chapel: { radius: 7, height: 11 },
  chapel_alpine: { radius: 7, height: 11 },
  windmill: { radius: 6, height: 13 },
  fishing_boat: { radius: 4.2, height: 3.4 },
  market_stall: { radius: 2.6, height: 3.2 },
  cafe_table: { radius: 1.6, height: 2.4 },
  beach_umbrella: { radius: 1.9, height: 2.6 },
};

/** The billboards' advertisers, all invented for the Solmara Coast. */
export const BRANDS = [
  { picture: 'bb_citrus', name: 'SOLMARA FIZZ', line: 'Sparkling lemon since 1931', ink: '#1d3a2a', panel: '#ffd23f' },
  { picture: 'bb_ferry', name: 'LUME FERRIES', line: 'The islands, every hour', ink: '#ffffff', panel: '#1d6fa5' },
  { picture: 'bb_tyres', name: 'TIDEGRIP', line: 'Tyres for wet coast roads', ink: '#ffffff', panel: '#23262b' },
  { picture: 'bb_radio', name: 'RADIO SOLMARA 98.4', line: 'Sunset hits, all night', ink: '#ffffff', panel: '#e4573d' },
  { picture: 'bb_gelato', name: 'GELATERIA LUME', line: 'Twenty flavours on the quay', ink: '#4a2a3a', panel: '#ffc4d6' },
] as const;

export interface PropItem {
  kind: PropKind;
  x: number; y: number; z: number;
  /** yaw (rad): the model's +z (its front) turns to (sin rot, cos rot) */
  rot: number;
  radius: number;
  height: number;
  /** billboards: which brand; others: a 0..1 variation */
  variant: number;
  /** floats on the sea */
  water: boolean;
}

type Ground = 'land' | 'water' | 'shore';
type Facing = 'road' | 'sea' | 'random';

interface Want {
  kind: PropKind;
  at: [number, number];
  /** how far from `at` the search may look (m) */
  reach: number;
  ground: Ground;
  /** keep it in view: no further than this from the corridor edge (m) */
  maxRoad?: number;
  facing?: Facing;
  /** how many to place, at least `spacing` apart */
  count?: number;
  spacing?: number;
  /** largest height difference across the footprint (m) */
  level?: number;
}

/** Extra metres kept beyond SCENERY_CLEARANCE, as the trees do. */
const MARGIN = 0.5;

const onCoast = (x: number, inland: number): [number, number] => [x, shoreZ(x) - inland];

/** What each route asks for. Search points are rough: the placer finds legal ground nearby. */
function wants(track: Track): Want[] {
  switch (track.def.id) {
    case 'corniche':
      return [
        // on the headland the road swings inland to round, between the road and the sea
        { kind: 'chapel', at: onCoast(-2190, 170), reach: 70, ground: 'land', maxRoad: 90, facing: 'road', level: 2.5 },
        { kind: 'windmill', at: onCoast(-1180, 150), reach: 70, ground: 'land', maxRoad: 80, facing: 'sea', level: 2.5 },
        { kind: 'windmill', at: onCoast(-3420, 150), reach: 70, ground: 'land', maxRoad: 90, facing: 'sea', level: 2.5 },
      ];
    case 'gull':
      return [
        // on the cape between the coast road and the cliff edge, the sea behind it
        { kind: 'lighthouse', at: onCoast(1600, 22), reach: 60, ground: 'land', maxRoad: 40, facing: 'sea', level: 3 },
        { kind: 'windmill', at: onCoast(1120, 175), reach: 60, ground: 'land', facing: 'sea', level: 2.5 },
        { kind: 'windmill', at: onCoast(1420, 190), reach: 60, ground: 'land', facing: 'sea', level: 2.5 },
        // a viewpoint café on the cape, near the lighthouse
        { kind: 'cafe_table', at: onCoast(1530, 20), reach: 90, ground: 'land', maxRoad: 24, facing: 'sea', count: 4, spacing: 4.5, level: 1 },
      ];
    case 'porto': {
      const b = BASINS[0];
      return [
        { kind: 'fishing_boat', at: [b.x, b.z], reach: 60, ground: 'water', facing: 'random', count: 4, spacing: 18 },
        { kind: 'fishing_boat', at: [b.x + 40, shoreZ(b.x + 40) + 40], reach: 120, ground: 'water', facing: 'random', count: 3, spacing: 22 },
        { kind: 'market_stall', at: [310, -215], reach: 90, ground: 'land', maxRoad: 14, facing: 'road', count: 3, spacing: 7, level: 1 },
        { kind: 'cafe_table', at: [390, -210], reach: 90, ground: 'land', maxRoad: 14, facing: 'road', count: 5, spacing: 4.5, level: 0.8 },
        { kind: 'beach_umbrella', at: [b.x - 120, shoreZ(b.x - 120) - 4], reach: 110, ground: 'shore', facing: 'sea', count: 4, spacing: 6 },
      ];
    }
    case 'halvard':
      return [
        // the col chapel, in the middle of Chapel Hairpin: the road wraps round it
        { kind: 'chapel_alpine', at: [-2324, -2828], reach: 24, ground: 'land', maxRoad: 30, facing: 'road', level: 2 },
      ];
    default:
      return [];
  }
}

/** Ground heights at the centre and four points around a footprint. */
function footprint(track: Track, x: number, z: number, r: number) {
  const k = r * 0.75;
  const hs = [
    track.terrainHeight(x, z), track.terrainHeight(x + k, z), track.terrainHeight(x - k, z),
    track.terrainHeight(x, z + k), track.terrainHeight(x, z - k),
  ];
  return { min: Math.min(...hs), max: Math.max(...hs), centre: hs[0] };
}

function groundOk(g: Ground, f: { min: number; max: number }, level: number) {
  if (g === 'water') return f.max < SEA_LEVEL - 0.8;
  if (g === 'shore') return f.min > SEA_LEVEL + 0.35 && f.max < SEA_LEVEL + 3.2 && f.max - f.min <= level;
  return f.min > SEA_LEVEL + 1.2 && f.max - f.min <= level;
}

function clearOf(items: PropItem[], x: number, z: number, r: number, gap: number) {
  for (const o of items) if (Math.hypot(o.x - x, o.z - z) < o.radius + r + gap) return false;
  return true;
}

/** Yaw that turns the model's front towards the nearest point of the road. */
function faceRoad(track: Track, x: number, z: number) {
  const i = track.nearestGlobal(x, z);
  return Math.atan2(track.x[i] - x, track.z[i] - z);
}

function placeWant(track: Track, w: Want, out: PropItem[], seed: number) {
  const size = PROP_SIZE[w.kind];
  const count = w.count ?? 1;
  const level = w.level ?? 2;
  const spacing = w.spacing ?? 0;
  const mine: PropItem[] = [];
  // a deterministic outward spiral of candidate points, nearest first
  const step = Math.max(2.5, size.radius * 0.6);
  for (let ring = 0; ring * step <= w.reach && mine.length < count; ring++) {
    const around = ring === 0 ? 1 : Math.ceil((2 * Math.PI * ring * step) / step);
    const turn = hash2(ring * 13 + seed, seed * 7) * Math.PI * 2;
    for (let s = 0; s < around && mine.length < count; s++) {
      const a = turn + (s / around) * Math.PI * 2;
      const x = w.at[0] + Math.cos(a) * ring * step, z = w.at[1] + Math.sin(a) * ring * step;
      if (!clearOf(mine, x, z, size.radius, Math.max(0, spacing - 2 * size.radius))) continue;
      if (!clearOf(out, x, z, size.radius, 1.5)) continue;
      const item = { x, z, radius: size.radius };
      if (itemClearance(track, item) < SCENERY_CLEARANCE + MARGIN) continue;
      if (w.maxRoad !== undefined && corridorDistance(track, x, z) - size.radius > w.maxRoad) continue;
      const f = footprint(track, x, z, size.radius);
      if (!groundOk(w.ground, f, level)) continue;
      const v = hash2(Math.round(x * 3), Math.round(z * 3) + seed);
      const rot = w.facing === 'road' ? faceRoad(track, x, z)
        : w.facing === 'sea' ? 0
          : v * Math.PI * 2;
      mine.push({
        kind: w.kind, x, z, rot, radius: size.radius, height: size.height, variant: v,
        water: w.ground === 'water',
        y: w.ground === 'water' ? SEA_LEVEL : f.min - 0.12,
      });
    }
  }
  out.push(...mine);
}

/** Billboards along the route, on straights the driver can read them from, facing traffic. */
function placeBillboards(track: Track, out: PropItem[]) {
  const count = Math.max(3, Math.min(7, Math.round(track.length / 520)));
  const size = PROP_SIZE.billboard;
  const ds = track.ds;
  // open routes: placed along the race only (the run-off past the old end is not a place for them)
  const n = track.closed ? track.n : track.raceEnd + 1;
  const runIn = Math.round(120 / ds); // the road before it must be straight-ish for this far
  const keepOut: [number, number][] = [];
  // the start and finish area keeps its gantry; the wing gates keep their approach clear
  keepOut.push([track.startIndex - Math.round(40 / ds), track.startIndex + Math.round(80 / ds)]);
  if (!track.closed) keepOut.push([track.finishIndex - Math.round(90 / ds), n]);
  for (const g of track.gates) keepOut.push([g.kickFrom - Math.round(140 / ds), g.land + Math.round(40 / ds)]);
  const blocked = (i: number) => keepOut.some(([a, b]) => (track.closed ? inLoop(i, a, b, n) : i >= a && i <= b));
  let brand = Math.abs(Math.round(track.x[0] * 0.37 + track.z[0] * 0.11)) % BRANDS.length;
  for (let k = 0; k < count; k++) {
    const centre = Math.round(((k + 0.5) / count) * n);
    let placed = false;
    for (let tryOff = 0; tryOff < n / count / 2 && !placed; tryOff += 4) {
      for (const sgn of [1, -1]) {
        const i = track.closed ? ((centre + sgn * tryOff) % n + n) % n : centre + sgn * tryOff;
        if (i < runIn || (!track.closed && i >= n - 1)) continue;
        if (blocked(i)) continue;
        let turn = 0;
        for (let j = 1; j <= runIn; j++) {
          const a = track.closed ? (i - j + n) % n : i - j;
          if (a < 0) break;
          turn += Math.abs(track.curv[a]) * ds;
        }
        if (turn > 0.5) continue;
        // left (-1) side first on open coast roads: inland, away from the cliff edge
        for (const side of [-1, 1] as const) {
          for (const extra of [0.8, 3, 6]) {
            const off = track.halfW[i] + track.shoulder + SCENERY_CLEARANCE + size.radius + extra;
            const x = track.x[i] + track.rx[i] * off * side, z = track.z[i] + track.rz[i] * off * side;
            if (!clearOf(out, x, z, size.radius, 6)) continue;
            if (itemClearance(track, { x, z, radius: size.radius }) < SCENERY_CLEARANCE + MARGIN) continue;
            const f = footprint(track, x, z, size.radius);
            if (f.min < SEA_LEVEL + 1.2 || f.max - f.min > 2.5) continue;
            if (Math.abs(f.centre - track.y[i]) > 3) continue; // not over a drop or up a bank
            // face back along the road, turned a little towards it
            const nx = -track.tx[i] - 0.55 * side * track.rx[i], nz = -track.tz[i] - 0.55 * side * track.rz[i];
            out.push({
              kind: 'billboard', x, z, y: f.min - 0.15, rot: Math.atan2(nx, nz), radius: size.radius,
              height: size.height, variant: brand, water: false,
            });
            brand = (brand + 1) % BRANDS.length;
            placed = true;
            break;
          }
          if (placed) break;
        }
        if (placed) break;
      }
    }
  }
}

/** Is i within [a, b] on a loop of n samples (a and b may wrap)? */
function inLoop(i: number, a: number, b: number, n: number) {
  const len = b - a;
  if (len >= n) return true;
  return ((i - a) % n + n) % n <= len;
}

/** The props for a route. Deterministic: the same route always gets the same props. */
export function placeProps(track: Track): PropItem[] {
  const out: PropItem[] = [];
  const list = wants(track);
  list.forEach((w, i) => placeWant(track, w, out, i * 31 + 7));
  placeBillboards(track, out);
  return out;
}

/** True where nothing may grow because a prop stands there (for the tree placer). */
export function propBlocks(props: PropItem[], x: number, z: number, r: number) {
  for (const p of props) if (Math.hypot(p.x - x, p.z - z) < p.radius + r + 1) return true;
  return false;
}
