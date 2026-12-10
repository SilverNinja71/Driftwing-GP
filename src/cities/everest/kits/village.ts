// The tea-house village, the lodges and the start stand (CITY.md 8, LANDMARKS 5.3, 5.5). Pure TS:
// the placer, check-world and the tests read the same spots that art/village.ts draws.
// The village stands left of the start (not a sacred site); the kani gate is Tier 2.

import type { Track } from '../../../world/track';
import type { FixedProp, PropWant } from '../../types';
import { LODGE_SPOTS } from '../places';

/** Every kind this group places: check-only (its zone draws it; buildProps draws nothing). */
export const VILLAGE_KINDS: string[] = ['lodge', 'start-stand'];

/** Footprint radius and height (m) of each kind. */
export const SIZES: Record<string, { radius: number; height: number }> = {
  lodge: { radius: 6.5, height: 9 },
  'start-stand': { radius: 4.5, height: 2.2 },
};

export interface VillageSite {
  kind: 'lodge' | 'start-stand';
  x: number;
  z: number;
  rot: number;
  /** a lodge's look: 0-2 the roof tin (green, blue, red), and whether it is bare stone */
  variant: number;
  /** a lodge that carries one of the four pattern boards over its door (0-3), or -1 */
  board: number;
}

/** The start stand on the tea-house side, west of the grid, facing the road. */
export const START_STAND = { x: -20, z: 22 } as const;

let sites: VillageSite[] | null = null;

/** Every village site (built once). Kits face their local −z; lodges and the stand turn it to the road (east, +x), lodges with LODGE_SPOTS' yaw offsets. */
export function villageSites(): VillageSite[] {
  if (sites) return sites;
  const s: VillageSite[] = LODGE_SPOTS.map(([x, z, a], i) => ({
    kind: 'lodge' as const, x, z, rot: -Math.PI / 2 + a, variant: i, board: i % 3 === 0 && i < 12 ? i / 3 : -1,
  }));
  s.push({ kind: 'start-stand', x: START_STAND.x, z: START_STAND.z, rot: -Math.PI / 2, variant: 0, board: -1 });
  return (sites = s);
}

/** The group's props at exact spots. */
export function villageFixed(track: Track): FixedProp[] {
  void track;
  return villageSites().map((s) => ({ kind: s.kind, x: s.x, z: s.z, rot: s.rot }));
}

/** Props the placer searches for. */
export function wants(track: Track): PropWant[] {
  void track;
  return [];
}
