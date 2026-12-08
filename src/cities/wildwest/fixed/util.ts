// Footprint helpers for the fixed props (CITY.md §8.2-8.4). Pure TS (no three.js).
//
// The rules every fixed item meets (placeProps and scripts/check-world.ts):
// - a plain footprint (no arch, underGlide or water) is silently dropped by placeProps when it
//   stands under 4.5 m from the corridor (SCENERY_CLEARANCE 4 + 0.5 margin): declare only what
//   stands >= 4.5 m off, and check the rest (>= 4.0 m) in the owner's selftest;
// - plain footprints keep 4 m from a glide corridor, and anything over 10 m that isn't an arch 20 m;
// - an arch's posts stand >= 2.5 m beyond the wall line, behind a barrier that isn't 'none', and
//   >= 8.6 m from a glide line; its lowest beam is >= 6.5 m over the highest centre-line point
//   within +-half along the span and +-2 m across it, and >= 4 m over any flight;
// - every arch gives y = track.y at its sample, so the beam rule measures from the road;
// - a prop whose ground lies under waterAt needs water: true.
// Where the road has no barrier, a span declares only its legs, and spanCheck() holds the span.

import type { Track } from '../../../world/track';
import type { FixedProp } from '../../types';

/** The 4 m clearance plus placeProps' 0.5 m margin: a plain footprint must stand this far off. */
export const DECLARE_GAP = 4.5;
/** Undeclared zone geometry must still stand this far off the corridor. */
export const UNDECLARED_GAP = 4.0;
/** The arch and span rule: the lowest beam over the road (m). */
export const BEAM_CLEAR = 6.5;

/** Circles covering a rectangle: radius r = min(hx, hz), centres every r/2 along the long axis.
 *  `rot` turns the rectangle's local +x along (cos rot, -sin rot), as FixedProp.rot. */
export function footprintRect(kind: string, cx: number, cz: number, hx: number, hz: number, rot: number, height: number, o: { water?: boolean } = {}): FixedProp[] {
  const r = Math.min(hx, hz);
  const long = Math.max(hx, hz);
  const ux = Math.cos(rot), uz = -Math.sin(rot); // local +x
  const vx = Math.sin(rot), vz = Math.cos(rot); // local +z
  const alongX = hx >= hz;
  const span = long - r;
  const n = span > 0 ? Math.ceil((2 * span) / (r / 2)) + 1 : 1;
  const out: FixedProp[] = [];
  for (let k = 0; k < n; k++) {
    const a = n === 1 ? 0 : -span + (2 * span * k) / (n - 1);
    const x = cx + (alongX ? ux : vx) * a, z = cz + (alongX ? uz : vz) * a;
    out.push({ kind, x, z, rot, radius: r, height, ...(o.water ? { water: true } : {}) });
  }
  return out;
}

export function footprintCircle(kind: string, x: number, z: number, r: number, height: number, o: { water?: boolean } = {}): FixedProp {
  return { kind, x, z, rot: 0, radius: r, height, ...(o.water ? { water: true } : {}) };
}

/** Yaw that turns a prop's local +x along the road's right at sample i (an arch spans the road). */
export const across = (t: Track, i: number) => Math.atan2(-t.rz[i], t.rx[i]);

/** The sample nearest road metre s. */
export const sampleAt = (t: Track, s: number) => {
  const i = Math.round(s / t.ds);
  return t.closed ? ((i % t.n) + t.n) % t.n : Math.max(0, Math.min(t.n - 1, i));
};

/** An arch centred on the centre line at road metre s, turned across the road (+ turn), with
 *  y = track.y there and radius half + 1. */
export function archProp(track: Track, kind: string, s: number, half: number, clear: number, post: number, height: number, o: { turn?: number; water?: boolean } = {}): FixedProp {
  const i = sampleAt(track, s);
  return {
    kind, x: track.x[i], z: track.z[i], y: track.y[i], rot: across(track, i) + (o.turn ?? 0),
    radius: half + 1, height, arch: { half, clear, post }, ...(o.water ? { water: true } : {}),
  };
}

/** check-world's beam rule for a span that isn't an arch prop: the underside's height (`under`,
 *  absolute m) above the highest centre-line point within +-half along the span and +-2 m across
 *  it. Must be >= 6.5. Infinity when no road passes under. */
export function spanCheck(track: Track, x: number, z: number, rot: number, half: number, under: number): number {
  const ux = Math.cos(rot), uz = -Math.sin(rot);
  let high = -Infinity;
  for (let i = 0; i < track.n; i++) {
    const rx = track.x[i] - x, rz = track.z[i] - z;
    if (Math.abs(rx * ux + rz * uz) <= half && Math.abs(rx * -uz + rz * ux) <= 2) high = Math.max(high, track.y[i]);
  }
  return high > -Infinity ? under - high : Infinity;
}

/** Smallest gap (m) from a footprint circle to the drivable corridor (asphalt plus shoulder),
 *  measured against every road segment, as check-world does. */
export function corridorGap(track: Track, x: number, z: number, radius = 0): number {
  const segs = track.closed ? track.n : track.n - 1;
  let best = Infinity;
  for (let i = 0; i < segs; i++) {
    const j = (i + 1) % track.n;
    const ax = track.x[i], az = track.z[i], dx = track.x[j] - ax, dz = track.z[j] - az;
    const l2 = dx * dx + dz * dz;
    const t = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
    const d = Math.hypot(x - (ax + dx * t), z - (az + dz * t));
    best = Math.min(best, d - (track.halfW[i] * (1 - t) + track.halfW[j] * t + track.shoulder) - radius);
  }
  return best;
}
