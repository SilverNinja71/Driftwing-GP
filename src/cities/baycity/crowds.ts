// The bay city's crowd groups: where people stand to watch (the viewpoint at the sprint's start, the
// promenade at the finish and the circuit's line, the gates, the kickers and the routes' own spots),
// laid out as circles of up to 30 figures, each at least 4 m beyond the corridor. Pure: the check
// entries (checks.ts) keep plants off them, and the drawn crowd (art/crowd.ts) stands in them.

import type { Track } from '../../world/track';
import { PLACEMENTS } from './routes';
import { LM } from './places';

export interface CrowdCircle { x: number; z: number; r: number }
export interface CrowdGroup { name: string; figures: number; circles: CrowdCircle[] }

/** Each circle's radius (m) and the most figures it holds. */
export const CROWD_CIRCLE = { r: 6, figures: 30 };

const sample = (t: Track, s: number) => t.idx(Math.round(s / t.ds));

/** A strip of circles beside the road from s0 to s1 on one side, between lateral lat0 and lat1
 *  metres from the road's edge (beyond the corridor), holding `figures` in all. */
function strip(t: Track, name: string, s0: number, s1: number, side: 1 | -1, lat0: number, lat1: number, figures: number): CrowdGroup {
  const circles: CrowdCircle[] = [];
  const need = Math.max(1, Math.ceil(figures / CROWD_CIRCLE.figures));
  const rows = lat1 - lat0 >= 2 * CROWD_CIRCLE.r + 4 ? 2 : 1;
  const per = Math.ceil(need / rows);
  for (let row = 0; row < rows; row++) {
    const lat = rows === 1 ? (lat0 + lat1) / 2 : row === 0 ? lat0 + CROWD_CIRCLE.r : lat1 - CROWD_CIRCLE.r;
    for (let k = 0; k < per && circles.length < need; k++) {
      const s = per === 1 ? (s0 + s1) / 2 : s0 + ((s1 - s0) * (k + 0.5)) / per;
      const i = sample(t, s);
      const off = t.halfW[i] + t.shoulder + 4 + CROWD_CIRCLE.r + Math.max(0, lat - CROWD_CIRCLE.r);
      circles.push({ x: t.x[i] + t.rx[i] * off * side, z: t.z[i] + t.rz[i] * off * side, r: CROWD_CIRCLE.r });
    }
  }
  return { name, figures, circles };
}

/** Every crowd group of a route, each counted once (CITY.md 11.4). */
export function crowdSpots(t: Track): CrowdGroup[] {
  const out: CrowdGroup[] = [];
  if (t.def.id === 'baycity-fogline') {
    // the viewpoint's 70 stand on its stone terrace (30 x 12 m): three overlapping circles along it
    const vp = LM.viewpoint;
    out.push({ name: 'viewpoint', figures: 70, circles: [-9, 0, 9].map((dx) => ({ x: vp.x + dx, z: vp.z, r: CROWD_CIRCLE.r })) });
    out.push(strip(t, 'viewpoint bank', 4, 56, -1, 0, 5, 50));
    out.push(strip(t, 'finish promenade', 3640, 3790, 1, 0, 7, 100), strip(t, 'finish promenade south', 3640, 3790, -1, 0, 7, 100));
    out.push(strip(t, 'Headland Gully', 70, 100, -1, 8, 18, 60));
    out.push(strip(t, 'the Hollow', 2560, 2590, 1, 3, 13, 50));
    out.push(strip(t, 'Fort Hill kicker', 2850, 2875, 1, 3, 13, 30), strip(t, 'Fort Hill kicker west', 2850, 2875, -1, 3, 13, 30));
    for (const c of PLACEMENTS.fogline.crowds) {
      if (c.s === 2545) continue; // the Hollow's group above
      const n = Math.round(30 * (c.size ?? 1));
      out.push(strip(t, `s ${c.s}`, c.s - 10, c.s + 10, ((c.side as number) === -1 ? -1 : 1), 0, 6, n));
    }
  } else if (t.def.id === 'baycity-lantern') {
    out.push(strip(t, 'promenade line', 3150, 3200, 1, 0, 7, 50), strip(t, 'promenade line south', 3150, 3200, -1, 0, 7, 50));
    out.push(strip(t, 'promenade', 10, 80, 1, 0, 7, 50), strip(t, 'promenade south', 10, 80, -1, 0, 7, 50));
    out.push(strip(t, 'promenade kicker', 160, 182, 1, 3, 13, 30), strip(t, 'promenade kicker south', 160, 182, -1, 3, 13, 30));
    out.push(strip(t, 'Drop kicker', 2640, 2662, 1, 3, 13, 30), strip(t, 'Drop kicker west', 2640, 2662, -1, 3, 13, 30));
    for (const c of PLACEMENTS.lantern.crowds) {
      const n = Math.round(30 * (c.size ?? 1));
      if (c.s === undefined) {
        // the Old Reservoir's lawn by the gatehouse, behind a railing
        out.push({ name: 'Old Reservoir lawn', figures: 80, circles: [-222, -208, -194, -180, -166].map((x) => ({ x, z: -33, r: CROWD_CIRCLE.r })) });
        continue;
      }
      if (c.side === 0) {
        out.push(strip(t, `s ${c.s}`, c.s - 10, c.s + 10, 1, 0, 6, Math.ceil(n / 2)), strip(t, `s ${c.s} far`, c.s - 10, c.s + 10, -1, 0, 6, Math.ceil(n / 2)));
      } else out.push(strip(t, `s ${c.s}`, c.s - 12, c.s + 12, ((c.side as number) === -1 ? -1 : 1), 0, 6, n));
    }
  }
  return out;
}
