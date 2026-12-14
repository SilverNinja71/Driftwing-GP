// Check-only props: the bridge's portals and anchorage gates, the canal bridge's frame, the
// landmarks and the crowd stands, as FixedProps that scripts/check-world.ts holds to the rules
// (arches, glide clearance, dry ground). The city's districts draw them: buildProps draws nothing
// for these kinds. They also keep searched props and plants off the landmarks.

import type { Track } from '../../world/track';
import type { FixedProp } from '../types';
import { crowdSpots } from './crowds';

export const CHECK_SIZES: Record<string, { radius: number; height: number }> = {
  'bridge-portal': { radius: 17, height: 98 },
  anchorage: { radius: 20, height: 14 },
  'canal-frame': { radius: 12.6, height: 9 },
  'operator-house': { radius: 3.6, height: 9 },
  viewpoint: { radius: 6, height: 2 },
  rotunda: { radius: 21.5, height: 38 },
  campanile: { radius: 10.3, height: 62 },
  turntable: { radius: 6, height: 4 },
  gatehouse: { radius: 4.2, height: 8 },
  lantern: { radius: 2.3, height: 14.5 },
  'painted-row': { radius: 5.5, height: 13.2 },
  lookout: { radius: 8, height: 50 },
  'crowd-stand': { radius: 6, height: 2 },
};
export const CHECK_KINDS = new Set(Object.keys(CHECK_SIZES));

/** The highest road sample within `r` metres of (x, z) on this track (the deck under a portal). */
function roadTop(t: Track, x: number, z: number, r = 2): number {
  let best = -Infinity;
  for (let i = 0; i <= t.raceEnd; i++) if ((t.x[i] - x) ** 2 + (t.z[i] - z) ** 2 < r * r) best = Math.max(best, t.y[i]);
  return best;
}

/** Shortest distance from (x, z) to the track's centreline (samples). */
function nearRoad(t: Track, x: number, z: number): number {
  let best = Infinity;
  for (let i = 0; i < t.n; i += 2) best = Math.min(best, (t.x[i] - x) ** 2 + (t.z[i] - z) ** 2);
  return Math.sqrt(best);
}

const P = (kind: string, x: number, z: number, extra: Partial<FixedProp> = {}): FixedProp => ({
  kind, x, z, rot: 0, radius: CHECK_SIZES[kind].radius, height: CHECK_SIZES[kind].height, ...extra,
});

/** Every check-only entry for a route (landmarks within 720 m of it). */
export function checkProps(t: Track): FixedProp[] {
  const out: FixedProp[] = [];
  const fog = t.def.id === 'baycity-fogline';
  if (fog) {
    for (const z of [-1530, -830]) out.push(P('bridge-portal', -1640, z, { y: roadTop(t, -1640, z), water: true, arch: { half: 17, post: 3, clear: 14 } }));
    for (const z of [-1700, -660]) out.push(P('anchorage', -1640, z, { y: roadTop(t, -1640, z), arch: { half: 16.3, post: 3.7, clear: 7.0 } }));
    for (const x of [-1112, -1100, -1088]) out.push(P('viewpoint', x, -1959));
  }
  const landmarks: FixedProp[] = [
    P('canal-frame', -443, -605, { rot: Math.PI / 2, y: 5.0, arch: { half: 12.1, post: 0.5, clear: 8.1 } }),
    P('operator-house', -282, -622), P('operator-house', -318, -588),
    P('rotunda', -605, -470),
    P('campanile', 130, -655, { water: true }),
    P('turntable', 300, -632), P('gatehouse', -195, -40), P('lantern', 300, -20),
    ...[0, 1, 2, 3, 4, 5, 6].map((k) => P('painted-row', -14.5 + 11 * k, -98)),
    P('lookout', 650, -330),
  ];
  for (const p of landmarks) if (nearRoad(t, p.x, p.z) < 720) out.push(p);
  for (const g of crowdSpots(t)) for (const c of g.circles) out.push(P('crowd-stand', c.x, c.z));
  return out;
}
