// The bay city's street furniture (CITY.md section 8.5): Canary date palms in rows along the
// waterfront, at lateral +-23 m (behind the crowds), every 14 m, the right side 7 m later. A palm is
// skipped where a check entry, a crowd stand, a lamp post or water is, and where its trunk or crown
// (4 m round the trunk's top) comes within 2 m of GAP_SIGHT's line. Also FURNITURE_SIZES: every
// kind this file and lamps.ts add to the kit. Pure TS (no three.js).

import type { Track } from '../../world/track';
import type { FixedProp } from '../types';
import { hash2 } from '../../core/rng';
import { gapSightDistance } from './places';
import { checkProps } from './checks';
import { LAMP_SIZES, lampPosts, wetAt, clearance, sampleAt, onDressedSpan, footGround } from './lamps';

export const PALM = { radius: 3.0, height: 11.5, lateral: 23, spacing: 14, crown: 4 };

export const FURNITURE_SIZES: Record<string, { radius: number; height: number }> = {
  ...LAMP_SIZES,
  palm: { radius: PALM.radius, height: PALM.height },
};

/** The palm rows by route: race-distance spans. */
export const PALM_ROWS: Record<string, { from: number; to: number }[]> = {
  'baycity-fogline': [{ from: 3056, to: 3440 }, { from: 3640, to: 3790 }],
  'baycity-lantern': [{ from: 0, to: 170 }, { from: 2950, to: 3205 }],
};

export interface PalmProp extends FixedProp { kind: 'palm'; y: number; scale: number }

const cache = new WeakMap<Track, PalmProp[]>();

/** Does a palm at (x, y, z) of this scale come within 2 m of the sunset's sight line? */
export function palmNearSight(x: number, y: number, z: number, scale: number): boolean {
  const top = PALM.height * scale;
  for (let k = 0; k <= 6; k++) if (gapSightDistance(x, y + (top * k) / 6, z) < 2) return true;
  // the crown: 4 m round the trunk's top
  return gapSightDistance(x, y + top - 1.5, z) < 2 + PALM.crown * scale;
}

/** Every palm of a route (cached per track). */
export function palms(t: Track): PalmProp[] {
  const hit = cache.get(t);
  if (hit) return hit;
  const out: PalmProp[] = [];
  const checks = checkProps(t);
  const lamps = lampPosts(t);
  for (const row of PALM_ROWS[t.def.id] ?? []) {
    for (const side of [-1, 1] as const) {
      for (let s = row.from + (side === 1 ? PALM.spacing / 2 : 0); s <= row.to + 1e-6; s += PALM.spacing) {
        const i = sampleAt(t, s);
        if (onDressedSpan(t, i * t.ds, 6)) continue;
        const x = t.x[i] + t.rx[i] * PALM.lateral * side, z = t.z[i] + t.rz[i] * PALM.lateral * side;
        const h = hash2(Math.round(x * 3), Math.round(z * 3));
        const scale = 0.95 + h * 0.15;
        const r = PALM.radius * scale;
        if (wetAt(t, x, z) || wetAt(t, x + 1.5, z) || wetAt(t, x - 1.5, z) || wetAt(t, x, z + 1.5) || wetAt(t, x, z - 1.5)) continue;
        if (checks.some((c) => Math.hypot(c.x - x, c.z - z) < (c.radius ?? 0) + (c.kind === 'crowd-stand' ? 0.5 : r))) continue;
        if (lamps.some((p) => Math.hypot(p.x - x, p.z - z) < r + 1)) continue;
        const c = clearance(t, x, z, r);
        // 4 m (+0.5) from the corridor; a prop over 10 m keeps 20 m from the glide lines
        if (c.road < 4.5 || c.glide < 20.5) continue;
        const y = footGround(t, x, z, r) - 0.12;
        if (palmNearSight(x, y, z, scale)) continue;
        const rot = hash2(Math.round(z * 3) + 17, Math.round(x * 3) - 5) * Math.PI * 2;
        out.push({ kind: 'palm', x, z, y, rot, scale, variant: h, radius: r, height: PALM.height * scale });
      }
    }
  }
  cache.set(t, out);
  return out;
}
