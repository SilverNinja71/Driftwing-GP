// The cave's check-only props: the Sky Gate arch (CITY.md 6.8). The cave zone draws it; this entry
// holds it to check-world's arch rule (posts behind the barrier, the beam high over the road and the
// flight) and gives the replay cameras its two posts as blockers. Pure TS.

import type { Track } from '../../../world/track';
import type { FixedProp, PropWant } from '../../types';
import { ARCH, TUNNEL } from '../places';

/** Every kind this group places: check-only (its zone draws it; buildProps draws nothing). */
export const CAVE_KINDS: string[] = ['sky-gate-arch'];

/** Footprint radius and height (m) of each kind: the arch's posts, and its crown. */
export const SIZES: Record<string, { radius: number; height: number }> = {
  'sky-gate-arch': { radius: ARCH.check.post, height: ARCH.crown },
};

/** The group's props at exact spots: the Sky Gate arch, on the sprint only. */
export function caveFixed(track: Track): FixedProp[] {
  if (track.def.id !== TUNNEL.route) return [];
  return [{
    kind: 'sky-gate-arch', x: ARCH.x, z: ARCH.z, y: ARCH.y, rot: ARCH.rot,
    radius: ARCH.check.post, height: ARCH.crown,
    arch: { half: ARCH.check.half, clear: ARCH.check.clear, post: ARCH.check.post },
  }];
}

/** Props the placer searches for: none. */
export function wants(track: Track): PropWant[] {
  void track;
  return [];
}
