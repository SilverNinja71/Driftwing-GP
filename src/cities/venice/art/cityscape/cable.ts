// The Porta di Terra's cable (CITY.md §8.1, `PT_CABLE`): a catenary between the towers' inner faces,
// carrying 5 iron lanterns. The lanterns hang 1.1 m under it, so the cable's lowest point sits
// 13.6 m over the road and the lanterns' bottoms 12.5 m (the registered clear height). Pure maths
// here (Node-testable); the geometry is built in secondary.ts. P7 can place the 5 glows from
// `cableLanterns`.

import type { Track } from '../../../../world/track';
import { PT_CABLE, QUAY_Y } from '../../places';

/** the towers' half width: the cable leaves their inner faces */
const FACE = 6;
/** how far the lanterns hang under the cable (hanger + lamp) */
export const LANTERN_DROP = 1.1;
/** the ends' height over the ground at the towers (PT_CABLE.top, raised 1.5 m for the lanterns) */
const END_ABOVE = PT_CABLE.top + 1.5;

export interface CableSpan {
  /** world points along the cable, end to end */
  pts: [number, number, number][];
  /** the 5 lanterns' glass centres */
  lanterns: [number, number, number][];
  /** the highest road under the cable (QUAY_Y when no road passes under it) */
  road: number;
  /** the cable's lowest point */
  low: number;
}

/** The highest road height under the line a→b (within the road's half width + 1 m), or null. */
function roadUnder(track: Track, ax: number, az: number, bx: number, bz: number): number | null {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
  let best: number | null = null;
  for (let i = 0; i < track.n; i++) {
    const t = ((track.x[i] - ax) * dx + (track.z[i] - az) * dz) / l2;
    if (t < 0 || t > 1) continue;
    const d = Math.hypot(track.x[i] - ax - dx * t, track.z[i] - az - dz * t);
    if (d <= track.halfW[i] + 1) best = Math.max(best ?? -Infinity, track.y[i]);
  }
  return best;
}

/** y(t) of a catenary through (0, yEnd) and (1, yEnd) with lowest point yLow at t = 0.5, span L. */
function catenary(L: number, yEnd: number, yLow: number) {
  const sag = Math.max(0.01, yEnd - yLow);
  // solve sag = a (cosh(L / 2a) - 1) for a by bisection
  let lo = 0.01, hi = 1e5;
  for (let k = 0; k < 80; k++) { const a = (lo + hi) / 2; if (a * (Math.cosh(L / (2 * a)) - 1) > sag) lo = a; else hi = a; }
  const a = (lo + hi) / 2;
  return (t: number) => yLow + a * (Math.cosh(((t - 0.5) * L) / a) - 1);
}

/** The cable over this track's road (the sprint passes under it; on the circuit nothing does). */
export function cableSpan(track: Track, segs = 16): CableSpan {
  const [ax, az0] = PT_CABLE.a, [bx, bz0] = PT_CABLE.b;
  const dirZ = Math.sign(bz0 - az0);
  const az = az0 + dirZ * FACE, bz = bz0 - dirZ * FACE;
  const road = roadUnder(track, ax, az, bx, bz) ?? QUAY_Y;
  const low = road + PT_CABLE.low + LANTERN_DROP;
  const yEnd = Math.max(QUAY_Y + END_ABOVE, low + 1.2);
  const y = catenary(Math.hypot(bx - ax, bz - az), yEnd, low);
  const at = (t: number): [number, number, number] => [ax + (bx - ax) * t, y(t), az + (bz - az) * t];
  const pts: [number, number, number][] = [];
  for (let i = 0; i <= segs; i++) pts.push(at(i / segs));
  const lanterns: [number, number, number][] = [];
  for (let i = 0; i < PT_CABLE.lanterns; i++) {
    const p = at((i + 1) / (PT_CABLE.lanterns + 1));
    lanterns.push([p[0], p[1] - 0.75, p[2]]);
  }
  return { pts, lanterns, road, low };
}

/** The 5 lanterns' glass centres (world), for the glows. */
export const cableLanterns = (track: Track) => cableSpan(track).lanterns;
