// Where the landmarks and billboards go: each city's kit says what each route asks for (a chapel
// on a headland, a lantern by a shrine...) and the placer here finds legal ground for it. The same
// rule as the trees holds: nothing within SCENERY_CLEARANCE of the drivable corridor or a glide
// line (scripts/check-world.ts proves it), and every model is scaled to fit inside its footprint,
// whatever shape Meshy gives it.
// Pure TS (no three.js) so the check runs in Node.

import type { Track } from './track';
import { cityOf } from '../cities';
import type { FixedProp, PropGround, PropWant } from '../cities/types';
import { itemClearance, corridorDistance, SCENERY_CLEARANCE } from './sceneryLayout';
import { hash2 } from '../core/rng';

/** A kind of landmark or prop: the city's kit names them. */
export type PropKind = string;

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
  /** uniform scale of the kind's shape (fixed props; default 1) */
  scale?: number;
  /** spans the road (FixedProp.arch) */
  arch?: FixedProp['arch'];
  /** stands under a glide line (FixedProp.underGlide) */
  underGlide?: boolean;
  /** lines the road (FixedProp.lining) */
  lining?: number;
}

/** Extra metres kept beyond SCENERY_CLEARANCE, as the trees do. */
const MARGIN = 0.5;

/** Ground heights at the centre and four points around a footprint. */
function footprint(track: Track, x: number, z: number, r: number) {
  const k = r * 0.75;
  const hs = [
    track.terrainHeight(x, z), track.terrainHeight(x + k, z), track.terrainHeight(x - k, z),
    track.terrainHeight(x, z + k), track.terrainHeight(x, z - k),
  ];
  return { min: Math.min(...hs), max: Math.max(...hs), centre: hs[0] };
}

function groundOk(g: PropGround, f: { min: number; max: number }, level: number, sea: number) {
  if (g === 'water') return f.max < sea - 0.8;
  if (g === 'shore') return f.min > sea + 0.35 && f.max < sea + 3.2 && f.max - f.min <= level;
  return f.min > sea + 1.2 && f.max - f.min <= level;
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

function placeWant(track: Track, w: PropWant, out: PropItem[], seed: number) {
  const size = cityOf(track.def.city).kit.props.sizes[w.kind];
  const sea = track.def.land.seaLevel ?? -Infinity;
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
      if (!groundOk(w.ground, f, level, sea)) continue;
      const v = hash2(Math.round(x * 3), Math.round(z * 3) + seed);
      const rot = w.facing === 'road' ? faceRoad(track, x, z)
        : w.facing === 'sea' ? 0
          : typeof w.facing === 'number' ? w.facing
            : v * Math.PI * 2;
      mine.push({
        kind: w.kind, x, z, rot, radius: size.radius, height: size.height, variant: v,
        water: w.ground === 'water',
        y: w.ground === 'water' ? sea : f.min - 0.12,
      });
    }
  }
  out.push(...mine);
}

/** Billboards along the route, on straights the driver can read them from, facing traffic. */
function placeBillboards(track: Track, out: PropItem[]) {
  const props = cityOf(track.def.city).kit.props;
  const BRANDS = props.brands ?? [];
  if (!BRANDS.length) return;
  const sea = track.def.land.seaLevel ?? -Infinity;
  const count = Math.max(3, Math.min(7, Math.round(track.length / 520)));
  const size = props.sizes.billboard;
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
        // left (-1) side first on open roads: a road along a drop keeps it on its right
        for (const side of [-1, 1] as const) {
          for (const extra of [0.8, 3, 6]) {
            const off = track.halfW[i] + track.shoulder + SCENERY_CLEARANCE + size.radius + extra;
            const x = track.x[i] + track.rx[i] * off * side, z = track.z[i] + track.rz[i] * off * side;
            if (!clearOf(out, x, z, size.radius, 6)) continue;
            if (itemClearance(track, { x, z, radius: size.radius }) < SCENERY_CLEARANCE + MARGIN) continue;
            const f = footprint(track, x, z, size.radius);
            if (f.min < sea + 1.2 || f.max - f.min > 2.5) continue;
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

/** A fixed prop as an item, standing on the lowest ground under its footprint unless it says. */
function fixedItem(track: Track, f: FixedProp): PropItem {
  const size = cityOf(track.def.city).kit.props.sizes[f.kind];
  const scale = f.scale ?? 1;
  const radius = f.radius ?? size.radius * scale;
  return {
    kind: f.kind, x: f.x, z: f.z, rot: f.rot, radius, height: f.height ?? size.height * scale,
    y: f.y ?? footprint(track, f.x, f.z, Math.min(radius, 6)).min - 0.12,
    variant: f.variant ?? hash2(Math.round(f.x * 3), Math.round(f.z * 3)),
    water: !!f.water, scale, arch: f.arch, underGlide: f.underGlide, lining: f.lining,
  };
}

/** The props for a route. Deterministic: the same route always gets the same props. */
export function placeProps(track: Track): PropItem[] {
  const out: PropItem[] = [];
  const props = cityOf(track.def.city).kit.props;
  // the city's own spots first, so the searched-for props keep clear of them. A spot laid out
  // for one route may crowd another's road where it bends away: such a prop is left out there.
  // Props that span the road, line it or stand under a glide line keep their own rules (check-world).
  for (const f of props.fixed?.(track) ?? []) {
    const it = fixedItem(track, f);
    if (!it.arch && !it.underGlide && !it.water && it.lining === undefined && itemClearance(track, it) < SCENERY_CLEARANCE + MARGIN) continue;
    out.push(it);
  }
  props.wants(track).forEach((w, i) => placeWant(track, w, out, i * 31 + 7));
  placeBillboards(track, out);
  return out;
}

/** True where nothing may grow because a prop stands there (for the tree placer). */
export function propBlocks(props: PropItem[], x: number, z: number, r: number) {
  for (const p of props) if (Math.hypot(p.x - x, p.z - z) < p.radius + r + 1) return true;
  return false;
}

/** propBlocks for many questions (the tree placer asks for every tree): the same answers, from
 *  the props sorted into 50 m cells, so each question looks only at the cells within reach. */
export function propBlocker(props: PropItem[]): (x: number, z: number, r: number) => boolean {
  const CELL = 50;
  const cells = new Map<number, PropItem[]>();
  const key = (i: number, j: number) => i * 65536 + j;
  let reachR = 0;
  for (const p of props) {
    reachR = Math.max(reachR, p.radius);
    const k = key(Math.floor(p.x / CELL), Math.floor(p.z / CELL));
    const list = cells.get(k);
    if (list) list.push(p);
    else cells.set(k, [p]);
  }
  return (x, z, r) => {
    const reach = reachR + r + 1;
    const i1 = Math.floor((x + reach) / CELL), j1 = Math.floor((z + reach) / CELL);
    for (let i = Math.floor((x - reach) / CELL); i <= i1; i++) {
      for (let j = Math.floor((z - reach) / CELL); j <= j1; j++) {
        const list = cells.get(key(i, j));
        if (list) for (const p of list) if (Math.hypot(p.x - x, p.z - z) < p.radius + r + 1) return true;
      }
    }
    return false;
  };
}
