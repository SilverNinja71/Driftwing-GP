// The city fabric's lots: every Victorian house on the grid and on Fort Hill Steps, with its block
// and tile (P4 fills this in). Pure TS.

import type { Track } from '../../world/track';

export interface Lot {
  x: number; z: number; yaw: number;
  /** frontage width, depth (m) */
  w: number; d: number;
  floors: number; gabled: boolean; bay: boolean;
  /** body colour (sRGB hex) */
  body: string;
  block: number; tile: number;
  /** lowest ground under it */
  ground: number;
}

/** Every lot near a route (stub: none yet). */
export function lots(_track: Track): Lot[] { return []; }
/** Lots that carry a neon blade (Tier 1b; stub: none). */
export function bladeLots(_track: Track): Lot[] { return []; }
