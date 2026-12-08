// The bay city's lamp posts (CITY.md section 8.3): along every LAMP_ZONES entry of a route except
// the bridge's (its standards are the bridge's own), on both sides, the left at from + spacing k
// and the right half a spacing later, each at lateral +-(halfW + 7.4) on the road's outward normal.
// A post is skipped on a dressed span, on water, in a crowd stand or a check entry, and where its
// head comes within 2 m of GAP_SIGHT's line. Three original kinds: the globe, the hillcrest lantern
// and the seawall standard. No arm ever reaches over the road.
// Pure TS (no three.js): the kit's fixed props, check-world and the tests read it.

import type { Track } from '../../world/track';
import type { FixedProp } from '../types';
import { LAMP_ZONES, type LampPost } from './routes';
import { gapSightDistance } from './places';
import { checkProps } from './checks';

export type LampKind = 'lamp-globe' | 'lamp-hillcrest' | 'lamp-seawall';

/** Each kind's footprint and height (the kit's sizes); a post's own footprint is LAMP_FOOT. */
export const LAMP_SIZES: Record<LampKind, { radius: number; height: number }> = {
  'lamp-globe': { radius: 0.6, height: 4.7 },
  'lamp-hillcrest': { radius: 0.6, height: 4.9 },
  'lamp-seawall': { radius: 0.6, height: 6.4 },
};
/** The post's real footprint (a 0.5 m base): what the clearance rules measure. */
export const LAMP_FOOT = 0.25;
/** Lateral offset beyond the asphalt's half width (m). */
export const LAMP_OFFSET = 7.4;

/** Each kind's light heads in the post's local frame (x along the road, y up, z toward the road),
 *  with the halo's size (m). */
export const LAMP_HEADS: Record<LampKind, { x: number; y: number; z: number; halo: number }[]> = {
  'lamp-globe': [{ x: 0, y: 4.4, z: 0, halo: 1.4 }],
  'lamp-hillcrest': [{ x: 0, y: 4.45, z: 0, halo: 1.6 }],
  'lamp-seawall': [{ x: -0.8, y: 5.8, z: 0, halo: 1.2 }, { x: 0.8, y: 5.8, z: 0, halo: 1.2 }],
};

export interface LampPostProp extends FixedProp {
  kind: LampKind;
  y: number;
  /** the road sample it stands beside, and which side (+1 right, -1 left) */
  i: number;
  side: 1 | -1;
  /** the zone's light colour (sRGB hex) */
  colour: string;
}

const KIND: Record<Exclude<LampPost, 'bridge'>, LampKind> = {
  globe: 'lamp-globe', hillcrest: 'lamp-hillcrest', seawall: 'lamp-seawall',
};

/** Is the ground at (x, z) under water (as check-world measures it)? */
export function wetAt(t: Track, x: number, z: number): boolean {
  const land = t.def.land;
  const h = t.terrainHeight(x, z);
  return h < (land.waterAt(x, z) ?? -Infinity) || (land.seaLevel !== null && h < land.seaLevel);
}

/** Gap (m) from a footprint to the drivable corridor (asphalt + shoulder) of every road segment
 *  near it, and to the glide corridors (GLIDE_HALF_WIDTH 8.6 m round each glide line). */
export function clearance(t: Track, x: number, z: number, r: number, reach = 40): { road: number; glide: number } {
  let road = Infinity;
  const segs = t.closed ? t.n : t.n - 1;
  t.forEachSampleNear(x, z, reach, (k) => {
    for (let s = k - 1; s <= k; s++) {
      const a = s < 0 ? (t.closed ? s + t.n : -1) : s;
      if (a < 0 || a >= segs) continue;
      const b = (a + 1) % t.n;
      const ax = t.x[a], az = t.z[a], dx = t.x[b] - ax, dz = t.z[b] - az;
      const l2 = dx * dx + dz * dz;
      const f = l2 > 0 ? Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
      const g = Math.hypot(x - (ax + dx * f), z - (az + dz * f)) - (t.halfW[a] + (t.halfW[b] - t.halfW[a]) * f + t.shoulder) - r;
      if (g < road) road = g;
    }
  });
  let glide = Infinity;
  for (const gt of t.gates) {
    const ax = gt.start[0], az = gt.start[2], dx = gt.target[0] - ax, dz = gt.target[2] - az;
    const l2 = dx * dx + dz * dz;
    const f = l2 > 0 ? Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
    glide = Math.min(glide, Math.hypot(x - (ax + dx * f), z - (az + dz * f)) - 8.6 - r);
  }
  return { road, glide };
}

/** The sample nearest race distance s. */
export const sampleAt = (t: Track, s: number) => t.idx(Math.round(s / t.ds));

/** Is race distance s on one of the route's dressed spans (the bridge's deck, the drawbridges)? */
export function onDressedSpan(t: Track, s: number, pad = 0): boolean {
  for (const d of t.def.dressedSpans ?? []) if (s >= d.from - pad && s <= d.to + pad) return true;
  return false;
}

/** Yaw that turns a part's local +z toward the road from side `side` of sample i. */
export function yawToRoad(t: Track, i: number, side: 1 | -1): number {
  return Math.atan2(-side * t.rx[i], -side * t.rz[i]);
}

/** World position of a head of a post (local x along the road, z toward it). */
export function headWorld(p: { x: number; y: number; z: number; rot: number }, h: { x: number; y: number; z: number }): [number, number, number] {
  const c = Math.cos(p.rot), s = Math.sin(p.rot);
  return [p.x + h.x * c + h.z * s, p.y + h.y, p.z - h.x * s + h.z * c];
}

/** Lowest ground under a footprint (centre and four points round it), as the prop placer does. */
export function footGround(t: Track, x: number, z: number, r: number): number {
  const k = r * 0.75;
  return Math.min(t.terrainHeight(x, z), t.terrainHeight(x + k, z), t.terrainHeight(x - k, z), t.terrainHeight(x, z + k), t.terrainHeight(x, z - k));
}

const cache = new WeakMap<Track, LampPostProp[]>();

/** Every lamp post of a route (cached per track). */
export function lampPosts(t: Track): LampPostProp[] {
  const hit = cache.get(t);
  if (hit) return hit;
  const out: LampPostProp[] = [];
  const zones = LAMP_ZONES[t.def.id] ?? [];
  const checks = checkProps(t);
  for (const zone of zones) {
    if (zone.post === 'bridge') continue;
    for (const side of [-1, 1] as const) {
      const first = zone.from + (side === 1 ? zone.spacing / 2 : 0);
      for (let s = first; s <= zone.to + 1e-6; s += zone.spacing) {
        if (!t.closed && s > (t.n - 1) * t.ds) break;
        const post = zone.postFrom && s >= zone.postFrom.s ? zone.postFrom.post : zone.post;
        if (post === 'bridge') continue;
        const kind = KIND[post];
        const i = sampleAt(t, s);
        if (onDressedSpan(t, i * t.ds, 4)) continue;
        const off = t.halfW[i] + LAMP_OFFSET;
        const x = t.x[i] + t.rx[i] * off * side, z = t.z[i] + t.rz[i] * off * side;
        if (wetAt(t, x, z)) continue;
        // a post already there (zones meet), a check entry or a crowd stand
        if (out.some((p) => Math.hypot(p.x - x, p.z - z) < 4)) continue;
        if (checks.some((c) => Math.hypot(c.x - x, c.z - z) < (c.radius ?? 0) + (c.kind === 'crowd-stand' ? 0.5 : LAMP_FOOT + 0.5))) continue;
        const c = clearance(t, x, z, LAMP_FOOT);
        if (c.road < 4.5 || c.glide < 4.5) continue;
        const y = footGround(t, x, z, LAMP_FOOT) - 0.05;
        const rot = yawToRoad(t, i, side);
        const p: LampPostProp = { kind, x, z, y, rot, radius: LAMP_FOOT, height: LAMP_SIZES[kind].height, i, side, colour: zone.colour };
        // the sunset's sight line: no part of the post's top within 2 m of it
        let nearSight = false;
        for (const h of LAMP_HEADS[kind]) {
          const [hx, hy, hz] = headWorld(p, h);
          if (gapSightDistance(hx, hy, hz) < 2.6 || gapSightDistance(x, y + LAMP_SIZES[kind].height, z) < 2.6) nearSight = true;
        }
        if (nearSight) continue;
        out.push(p);
      }
    }
  }
  cache.set(t, out);
  return out;
}
