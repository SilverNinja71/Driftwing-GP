// Street lamps along each route's PLANNED.lampZones (CITY.md 8.4): cast-iron posts in Kato Poli,
// whitewashed wall lamps in Asprochori and stone-pier lanterns on the Skala. Each lamp stands
// LAMP_OFFSET beyond the corridor edge, every `spacing` metres, on the zone's side(s); spots on wet
// ground or steep slopes, on the viaduct, by a glide line, in a site mask, near either route's road
// or within 3 m of another fixed prop are skipped. The other props are read at call time, so the
// lamps keep clear of whatever the town, harbour and rows packages place.
// Pure TS (no three.js).

import type { Track } from '../../world/track';
import type { FixedProp } from '../types';
import { hash2 } from '../../core/rng';
import { PLANNED } from './routes';
import { SITE_MASKS, VIADUCT } from './places';
import { roadTrack, ROAD_IDS } from './roadGrid';
import { siteChecks, CHECK_SIZES } from './sites';
import { townFixed, TOWN_SIZES } from './town';
import { harbourFixed, HARBOUR_SIZES } from './harbour';
import { rowsFixed, ROW_SIZES } from './rows';

export const LAMP_SIZES: Record<string, { radius: number; height: number }> = {
  lamp_post: { radius: 0.9, height: 4.2 },
  lamp_wall: { radius: 0.9, height: 2.8 },
  lamp_pier: { radius: 0.9, height: 1.1 },
};

export type LampKind = 'lamp_post' | 'lamp_wall' | 'lamp_pier';
export const LAMP_KINDS: LampKind[] = ['lamp_post', 'lamp_wall', 'lamp_pier'];

/** Each lamp's light (sRGB hex), ATMOSPHERE 9.1. */
export const LAMP_LIGHT: Record<LampKind, string> = { lamp_post: '#ffb35c', lamp_wall: '#ffc47a', lamp_pier: '#ffb35c' };

/** The lantern's centre in the lamp's own frame (m): up from its base, forward (+z, to the road). */
export const LAMP_HEAD: Record<LampKind, { y: number; z: number }> = {
  lamp_post: { y: 3.72, z: 0 },
  lamp_wall: { y: 2.5, z: 0.55 },
  lamp_pier: { y: 0.92, z: 0 },
};

/** Metres from the corridor edge to a lamp's centre (CITY.md says 5.9; 6.0 keeps the 5.0 m gap on
 *  the inside of bends too). */
export const LAMP_OFFSET = 6.0;
/** Smallest gap from a lamp's footprint to either route's corridor edge or a glide corridor (m). */
export const LAMP_ROAD_GAP = 5.0;
/** Smallest gap between a lamp's footprint and any other fixed prop's (m). */
export const LAMP_PROP_GAP = 3.0;
/** Steepest ground a lamp stands on (rise over run). */
export const LAMP_MAX_SLOPE = 0.5;

/** The kind each zone uses, by route (CITY.md 8.4's table). */
const ZONE_KINDS: Record<string, LampKind[]> = {
  'greece-helios': ['lamp_post', 'lamp_pier', 'lamp_wall'],
  'greece-akropolis': ['lamp_post', 'lamp_post', 'lamp_post', 'lamp_post'],
};

/** The light level a lamp turns on at: 0.21..0.35 from its variant (CITY.md 10.4), so the towns
 *  light up lamp by lamp and are all dark again by 0.2. */
export const lampThreshold = (variant: number) => 0.21 + 0.14 * variant;

const OTHER_SIZES: Record<string, { radius: number; height: number }> = {
  ...CHECK_SIZES, ...TOWN_SIZES, ...HARBOUR_SIZES, ...ROW_SIZES,
};

/** world/sceneryLayout's GLIDE_HALF_WIDTH (that module loads the city registry, which loads this). */
const GLIDE_HALF_WIDTH = 8.6;

/** Distance from (x, z) to the edge of a track's drivable corridor (asphalt plus shoulder), exact
 *  within `reach` of the road; farther out a lower bound. */
export function corridorGap(t: Track, x: number, z: number, reach = 60): number {
  const segs = t.closed ? t.n : t.n - 1;
  let best = Infinity;
  t.forEachSampleNear(x, z, reach, (k) => {
    for (let a = k - 1; a <= k; a++) {
      const i = a < 0 ? (t.closed ? a + t.n : -1) : a;
      if (i < 0 || i >= segs) continue;
      const j = (i + 1) % t.n;
      const ax = t.x[i], az = t.z[i], dx = t.x[j] - ax, dz = t.z[j] - az, l2 = dx * dx + dz * dz;
      const u = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
      const gap = Math.hypot(x - ax - dx * u, z - az - dz * u) - (t.halfW[i] + (t.halfW[j] - t.halfW[i]) * u + t.shoulder);
      if (gap < best) best = gap;
    }
  });
  return Math.min(best, reach);
}

/** Horizontal distance from (x, z) to the nearest glide line (lip to landing target). */
export function glideGap(t: Track, x: number, z: number): number {
  let best = Infinity;
  for (const g of t.gates) {
    const ax = g.start[0], az = g.start[2], dx = g.target[0] - ax, dz = g.target[2] - az, l2 = dx * dx + dz * dz;
    const u = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
    best = Math.min(best, Math.hypot(x - ax - dx * u, z - az - dz * u));
  }
  return best;
}

export interface Disc { x: number; z: number; r: number; kind: string }

/** Every other package's fixed prop as a footprint disc (an arch counts as its two posts). */
export function otherProps(track: Track): Disc[] {
  const out: Disc[] = [];
  const all: FixedProp[] = [...siteChecks(track), ...townFixed(track), ...harbourFixed(track), ...rowsFixed(track)];
  for (const f of all) {
    if (f.arch) {
      const ux = Math.cos(f.rot), uz = -Math.sin(f.rot);
      for (const s of [-1, 1]) out.push({ x: f.x + ux * f.arch.half * s, z: f.z + uz * f.arch.half * s, r: f.arch.post, kind: f.kind });
      continue;
    }
    const size = OTHER_SIZES[f.kind];
    const r = f.radius ?? (size ? size.radius * (f.scale ?? 1) : 1);
    out.push({ x: f.x, z: f.z, r, kind: f.kind });
  }
  return out;
}

/** Why a lamp can't stand at (x, z), or null when it can. */
export function lampMiss(track: Track, x: number, z: number, others: Disc[] = otherProps(track)): string | null {
  const r = LAMP_SIZES.lamp_post.radius;
  const h = track.terrainHeight(x, z);
  const sea = track.def.land.seaLevel ?? -Infinity;
  if (h < sea + 0.3) return 'wet ground';
  const e = 1.0;
  const gx = (track.terrainHeight(x + e, z) - track.terrainHeight(x - e, z)) / (2 * e);
  const gz = (track.terrainHeight(x, z + e) - track.terrainHeight(x, z - e)) / (2 * e);
  if (Math.hypot(gx, gz) > LAMP_MAX_SLOPE) return 'slope';
  for (const id of ROAD_IDS) {
    const t = id === track.def.id ? track : roadTrack(id);
    if (corridorGap(t, x, z) - r < LAMP_ROAD_GAP) return `road ${id}`;
  }
  if (glideGap(track, x, z) - r - GLIDE_HALF_WIDTH < LAMP_ROAD_GAP) return 'flight';
  for (const m of SITE_MASKS) if (Math.hypot(x - m.x, z - m.z) < m.r + r) return `mask ${m.why}`;
  for (const o of others) if (Math.hypot(x - o.x, z - o.z) < o.r + r + LAMP_PROP_GAP) return `prop ${o.kind}`;
  return null;
}

/** Where to try a lamp, in order: [along the zone, in units of its spacing; metres further out]. */
const TRIES: [number, number][] = [[0, 0], [0, 2], [0, 4], [0.3, 0], [-0.3, 0], [0.3, 2.5], [-0.3, 2.5], [0, 6.5]];

const cache = new WeakMap<Track, FixedProp[]>();

/** This route's lamps, along its own PLANNED.lampZones. */
export function lampsFixed(track: Track): FixedProp[] {
  const hit = cache.get(track);
  if (hit) return hit;
  const lamps: FixedProp[] = [];
  const plan = PLANNED[track.def.id];
  const kinds = ZONE_KINDS[track.def.id];
  if (!plan || !kinds) return lamps;
  const others = otherProps(track);
  const viaduct = track.def.id === 'greece-akropolis' ? [VIADUCT.abutments[0][0], VIADUCT.abutments[1][1]] : null;
  plan.lampZones.forEach((zone, zi) => {
    const kind = kinds[zi] ?? 'lamp_post';
    // the lamps are centred in their zone, so both ends keep the same margin
    const n = Math.max(1, Math.floor((zone.to - zone.from) / zone.spacing) + 1);
    const pad = (zone.to - zone.from - (n - 1) * zone.spacing) / 2;
    for (let k = 0; k < n; k++) {
      const s0 = zone.from + pad + k * zone.spacing;
      for (const side of zone.side === 0 ? [1, -1] as const : [zone.side]) {
        // the spot on the line first; where that's steep or taken, a little further out or along
        for (const [along, further] of TRIES) {
          const s = s0 + along * zone.spacing;
          if (s < zone.from || s > zone.to) continue;
          if (viaduct && s >= viaduct[0] && s <= viaduct[1]) continue;
          const i = track.idx(Math.round(s / track.ds));
          const off = track.halfW[i] + track.shoulder + LAMP_OFFSET + further;
          const x = track.x[i] + track.rx[i] * off * side, z = track.z[i] + track.rz[i] * off * side;
          if (lampMiss(track, x, z, others)) continue;
          const variant = hash2(Math.round(x * 3), Math.round(z * 3) + 977);
          // the lantern's front (+z) turns to the road
          const rot = Math.atan2(-track.rx[i] * side, -track.rz[i] * side);
          lamps.push({ kind, x, z, rot, variant });
          others.push({ x, z, r: LAMP_SIZES[kind].radius, kind });
          break;
        }
      }
    }
  });
  cache.set(track, lamps);
  return lamps;
}
