// The gorge area's fixed props (CITY.md §8.2-8.4, D5, D6; package P5). Pure TS (no three.js).
//
// - Narrows Bridge's Howe truss: its 15 panel points (14 panels over the engine's deck, s 2,226-2,296)
//   are arch props, their posts behind the `wood` barrier zone (s 2,210-2,312). The planes' half
//   width is computed from the track (as Japan's torii are), so every post stands >= 2.5 m beyond the
//   wall line, and art/gorge.ts builds the truss from the same numbers (narrowsTruss()).
// - Sundown Arch: the road has no barrier there, so only the legs are declared, as plain footprints;
//   spanCheck() holds the span (selftest/gorge.ts). Its talus blocks are footprints too.
// - The rims' rope lines are undeclared zone geometry (posts 0.1 m, >= 4 m off the corridor).
// The arch's outline and placement live here too (ARCH), so the sun check reads the same numbers.

import type { Track } from '../../../world/track';
import type { FixedProp } from '../../types';
import type { Light } from '../lights';
import type { Spot } from '../places';
import { NARROWS, ARCH_S } from '../routes';
import { corridorGap, footprintCircle, footprintRect, sampleAt } from './util';

export const SPRINT = 'wildwest-sundown';

// ---------------------------------------------------------------- Narrows Bridge's truss

/** The truss's shape (LANDMARKS 6.1): 14 panels, 10 m tall, knee braces from 6.8 m. */
export const TRUSS = {
  panels: 14,
  height: 10,
  /** the lowest member over the road at the planes (knee braces' feet) */
  clear: 6.8,
  /** the declared post radius: the bottom chord's half thickness (0.225) plus a little */
  post: 0.25,
  /** kept beyond check-world's 2.5 m from the wall line */
  margin: 0.1,
};

export interface NarrowsTruss {
  /** the planes' half width (m), the same on both sides */
  half: number;
  /** the axis (unit, horizontal) from the east end to the west end, and its perpendicular */
  ux: number; uz: number; px: number; pz: number;
  /** panel points on the axis, east to west, with the deck's height there */
  points: { x: number; y: number; z: number; s: number }[];
  /** FixedProp.rot that turns a prop's local +x across the axis */
  rot: number;
}

const trussCache = new WeakMap<Track, NarrowsTruss>();

/** The truss from the track: the straight axis from the deck's east end (s 2,226) to its west end
 *  (s 2,296), a panel point every 5 m, and the smallest half width that puts every post on both
 *  sides 2.5 m + margin beyond the wall line (the corridor + 0.4 m), measured as check-world does. */
export function narrowsTruss(track: Track): NarrowsTruss {
  const hit = trussCache.get(track);
  if (hit) return hit;
  const a = sampleAt(track, NARROWS.from), b = sampleAt(track, NARROWS.to);
  const ax = track.x[a], az = track.z[a], bx = track.x[b], bz = track.z[b];
  const L = Math.hypot(bx - ax, bz - az);
  const ux = (bx - ax) / L, uz = (bz - az) / L;
  const px = -uz, pz = ux;
  const points: NarrowsTruss['points'] = [];
  for (let k = 0; k <= TRUSS.panels; k++) {
    const x = ax + (ux * L * k) / TRUSS.panels, z = az + (uz * L * k) / TRUSS.panels;
    const i = track.nearestGlobal(x, z);
    points.push({ x, z, y: track.y[i], s: track.sAt(i) });
  }
  let half = 0;
  for (const p of points) for (const side of [-1, 1]) {
    let h = 9;
    while (h < 25 && corridorGap(track, p.x + px * h * side, p.z + pz * h * side, TRUSS.post) - 0.4 < 2.5 + TRUSS.margin) h += 0.01;
    half = Math.max(half, h);
  }
  half = Math.ceil(half * 20) / 20;
  const t: NarrowsTruss = { half, ux, uz, px, pz, points, rot: Math.atan2(-pz, px) };
  trussCache.set(track, t);
  return t;
}

/** The 15 panel points as arch props (§8.4): the river runs under the deck, so water: true. */
function trussProps(track: Track): FixedProp[] {
  const t = narrowsTruss(track);
  return t.points.map((p) => ({
    kind: 'ww-narrows-panel', x: p.x, z: p.z, y: p.y, rot: t.rot, radius: t.half + 1, height: TRUSS.height,
    arch: { half: t.half, clear: TRUSS.clear, post: TRUSS.post }, water: true,
  }));
}

// ---------------------------------------------------------------- Sundown Arch

/** The arch (LANDMARKS 2.1, P4): centred 2.5 m north of the road at s 2,556; local x along the road
 *  (= world x), local z across it (= world z, so -z is north), y up from the road. */
export const ARCH = {
  x: -1862,
  z: -562.5,
  s: ARCH_S,
  /** the opening's inner outline [local z, height over the road], north foot to south foot */
  inner: [[-17.6, -7], [-17, 0], [-16.9, 6], [-16.5, 12], [-15.6, 18], [-14, 23.5], [-11.5, 28], [-8, 31.6], [-4.2, 33.5], [-1, 34], [2, 33.7], [6, 32.2], [10, 29.2], [13.2, 24.8], [15.4, 19], [16.6, 12], [17, 6], [17.1, 0], [17.3, -7]] as [number, number][],
  /** the outer outline, with the heavy north shoulder */
  outer: [[-31, -7], [-30.5, 0], [-29.6, 8], [-28.6, 16], [-27.4, 24], [-25.8, 31], [-23.4, 36.5], [-19.8, 40.6], [-15, 43], [-8, 43.3], [0, 42.4], [8, 41.6], [14, 40.3], [19, 37.4], [22.8, 32.4], [25.3, 25], [26.7, 17], [27.6, 8], [28.2, 0], [28.6, -7]] as [number, number][],
  /** the legs' footprints at the road (§8.4): world z ranges, x -1874..-1850 */
  legN: { z0: -595.3, z1: -579.5 },
  legS: { z0: -545.4, z1: -532.1 },
  legX: { x0: -1874, x1: -1850 },
  height: 43.3,
  /** talus blocks at the feet, local [x, z, r, h, turn] (LOD1 keeps the first 4) */
  talus: [[-9, -33, 3.2, 1.6, 0.3], [6, -35, 2.4, 1.2, 1.1], [11, -29, 1.8, 1.0, 2.0], [-12, 31, 2.6, 1.4, 0.7], [7, 33, 3.0, 1.5, 1.6], [-4, 37, 1.6, 0.9, 2.6], [12, -22, 1.4, 0.8, 0.4], [-11, 22, 1.5, 0.9, 2.2]] as [number, number, number, number, number][],
};

/** The road's height under the arch (the arch's y = 0). */
export const archBase = (track: Track) => track.y[sampleAt(track, ARCH.s)];

function archProps(): FixedProp[] {
  const out: FixedProp[] = [];
  const cx = (ARCH.legX.x0 + ARCH.legX.x1) / 2, hx = (ARCH.legX.x1 - ARCH.legX.x0) / 2;
  for (const leg of [ARCH.legN, ARCH.legS]) {
    out.push(...footprintRect('ww-arch-leg', cx, (leg.z0 + leg.z1) / 2, hx, (leg.z1 - leg.z0) / 2, 0, ARCH.height));
  }
  for (const [x, z, r, h] of ARCH.talus) out.push(footprintCircle('ww-talus', ARCH.x + x, ARCH.z + z, r, h * 1.1));
  return out;
}

// ---------------------------------------------------------------- the rims' rope lines

/** Rope lines along the road side of the rims' spectator boxes (LANDMARKS 6.2): polylines of
 *  [x, z]; posts every 3 m. East rim (Gorge zone) and west rim (West bench zone). */
export const ROPES = {
  east: [[-1551, -526], [-1551, -539], [-1529, -539], [-1529, -526]] as [number, number][],
  west: [[-1818, -596], [-1818, -583], [-1792, -583], [-1792, -596]] as [number, number][],
};

// ---------------------------------------------------------------- the contract

/** The footprints of everything the Gorge and West bench zones draw, and the truss's panel arches. */
export function fixed(track: Track): FixedProp[] {
  if (track.def.id !== SPRINT) return [];
  return [...trussProps(track), ...archProps()];
}

/** The gorge has no lamps. */
export function lights(_track: Track): Light[] {
  return [];
}

export function lamps(_track: Track): Spot[] {
  return [];
}
