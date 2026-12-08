// Both routes' corridors for the Tier 1b dress (CITY.md 8.4): whatever stands beside a street keeps
// the corridor + 4 m (hw + 2.6 + 4) of both routes, and the parked cars keep 60 m from the crests.
// Pure TS: the routes are built once and shared.

import { Track } from '../../../world/track';
import { ROUTES } from '../routes';

export const ROUTE_IDS = ['baycity-fogline', 'baycity-lantern'] as const;

/** The crests cars fly off (route s): Fort Hill Steps' three on Fogline (the last is the kicker's
 *  crossing), the Drop's two on Lantern (CITY.md 5.3 and 8.1). */
export const CRESTS: Record<string, number[]> = {
  'baycity-fogline': [2580, 2740, 2890],
  'baycity-lantern': [2681, 2791],
};

const built = new Map<string, Track>();
/** Both routes (the given track stands in for its own route). */
export function bothRoutes(given?: Track): Track[] {
  return ROUTE_IDS.map((id) => {
    if (given && given.def.id === id) return given;
    let t = built.get(id);
    if (!t) { t = new Track(ROUTES[id]()); built.set(id, t); }
    return t;
  });
}

const BK = 40;
const key = (i: number, j: number) => (i + 1000) * 4096 + (j + 1000);

/** Every sample of both routes in 40 m buckets, each with its clearance need (hw + 2.6 + 4). */
export class Corridors {
  private buckets = new Map<number, number[]>();
  /** x, z, need per sample */
  private pts: number[] = [];
  /** the crests' points (x, z) */
  readonly crests: [number, number][] = [];

  constructor(tracks: Track[]) {
    for (const t of tracks) {
      for (let i = 0; i < t.n; i++) {
        const k = key(Math.floor(t.x[i] / BK), Math.floor(t.z[i] / BK));
        let b = this.buckets.get(k);
        if (!b) this.buckets.set(k, (b = []));
        b.push(this.pts.length);
        this.pts.push(t.x[i], t.z[i], t.halfW[i] + t.shoulder + 4);
      }
      for (const s of CRESTS[t.def.id] ?? []) {
        const i = Math.round(s / t.ds);
        this.crests.push([t.x[i], t.z[i]]);
      }
    }
  }

  /** Least (distance - need) from (x, z) to either route (1e9 when none is within ~40 m). */
  margin(x: number, z: number): number {
    let m = 1e9;
    const bx = Math.floor(x / BK), bz = Math.floor(z / BK);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const b = this.buckets.get(key(bx + i, bz + j));
      if (!b) continue;
      for (const p of b) {
        const dx = this.pts[p] - x, dz = this.pts[p + 1] - z;
        m = Math.min(m, Math.sqrt(dx * dx + dz * dz) - this.pts[p + 2]);
      }
    }
    return m;
  }

  /** Distance from (x, z) to the nearest crest of either route. */
  crestDistance(x: number, z: number): number {
    let m = Infinity;
    for (const [cx, cz] of this.crests) m = Math.min(m, Math.hypot(cx - x, cz - z));
    return m;
  }
}

let shared: Corridors | null = null;
/** Both routes' corridors, built once. */
export function corridors(given?: Track): Corridors {
  return (shared ??= new Corridors(bothRoutes(given)));
}
