// New York's check props (CITY.md 6.4): every big footprint near a race road or a glide line, as
// FixedProps that scripts/check-world.ts can measure. A rectangle becomes inscribed circles (r =
// half its short side) at most r apart along its long axis, plus 0.5 m circles at its corners.
// The engine's prop path draws none of these kinds: New York's extras draw them.

import type { Track } from '../../world/track';
import type { FixedProp } from '../types';
import { LUMEN_GATE } from './places';

interface Rect { kind: string; x: number; z: number; w: number; d: number; h: number; water?: boolean }

/** Every rectangle (w along x, d along z, h tall). */
export const CHECK_RECTS: Rect[] = [
  { kind: 'newyork-terrace', x: -560, z: 48.5, w: 46, d: 26, h: 22 },
  { kind: 'newyork-ferry', x: 309, z: -215, w: 50, d: 16, h: 17, water: true },
  { kind: 'newyork-sheds', x: 302.5, z: -380, w: 51, d: 70, h: 18 },
  { kind: 'newyork-terminal', x: 348, z: -215, w: 12, d: 56, h: 22 },
  { kind: 'newyork-refinery', x: 296, z: -580, w: 52, d: 40, h: 46 },
  { kind: 'newyork-aurelian', x: -1500, z: -300, w: 70, d: 70, h: 380 },
  { kind: 'newyork-vela', x: -1100, z: 1000, w: 60, d: 60, h: 420 },
  { kind: 'newyork-clockworks', x: -1035, z: 335, w: 24, d: 24, h: 72 },
  { kind: 'newyork-courthouse', x: -440, z: 150, w: 60, d: 50, h: 38 },
  { kind: 'newyork-theatres-w', x: -1040, z: 150, w: 48, d: 220, h: 70 },
  { kind: 'newyork-theatres-e', x: -960, z: 160, w: 40, d: 200, h: 60 },
  { kind: 'newyork-screens-ne', x: -800, z: -100, w: 60, d: 40, h: 110 },
  { kind: 'newyork-screens-n', x: -910, z: -100, w: 70, d: 50, h: 140 },
  { kind: 'newyork-screens-nw', x: -1040, z: -95, w: 60, d: 40, h: 120 },
  { kind: 'newyork-screens-se', x: -790, z: 100, w: 60, d: 40, h: 100 },
  { kind: 'newyork-screens-s', x: -900, z: 100, w: 70, d: 50, h: 130 },
  { kind: 'newyork-screens-sw', x: -1060, z: 95, w: 50, d: 40, h: 95 },
  { kind: 'newyork-el-station', x: -640, z: -240, w: 16, d: 60, h: 18 },
  { kind: 'newyork-bascule-hut', x: 526, z: 180, w: 12, d: 12, h: 12 },
];

export const CHECK_KINDS = ['newyork-lumen-gate', 'newyork-ferry-aft', ...CHECK_RECTS.map((r) => r.kind)];

/** Footprint radius and height by kind (the whole rectangle's circumradius). */
export const CHECK_SIZES: Record<string, { radius: number; height: number }> = Object.fromEntries([
  ['newyork-lumen-gate', { radius: LUMEN_GATE.half + LUMEN_GATE.post, height: LUMEN_GATE.height }],
  ['newyork-ferry-aft', { radius: 8, height: 5 }],
  ...CHECK_RECTS.map((r) => [r.kind, { radius: Math.hypot(r.w, r.d) / 2, height: r.h }]),
]);

function rectCircles(r: Rect, out: FixedProp[]) {
  const along = r.w >= r.d ? 'x' : 'z';
  const long = Math.max(r.w, r.d), short = Math.min(r.w, r.d);
  const rad = short / 2;
  const span = long - short;
  const n = Math.max(1, Math.ceil(span / rad) + 1);
  for (let k = 0; k < n; k++) {
    const u = n === 1 ? 0 : -span / 2 + (span * k) / (n - 1);
    out.push({
      kind: r.kind, x: along === 'x' ? r.x + u : r.x, z: along === 'z' ? r.z + u : r.z, rot: 0,
      radius: rad, height: r.h, water: r.water,
    });
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    out.push({ kind: r.kind, x: r.x + sx * (r.w / 2 - 0.5), z: r.z + sz * (r.d / 2 - 0.5), rot: 0, radius: 0.5, height: r.h, water: r.water });
  }
}

/** Every check prop, the same on both routes (world positions). */
export function checkProps(_track: Track): FixedProp[] {
  const out: FixedProp[] = [];
  const g = LUMEN_GATE;
  // the Lumen Gate: one arch over the Leap's line (its towers are the posts, its lintel the beam)
  out.push({ kind: 'newyork-lumen-gate', x: g.x, z: g.z, y: g.y, rot: -Math.PI / 2, arch: { half: g.half, clear: g.clear, post: g.post }, radius: g.half + g.post, height: g.height });
  out.push({ kind: 'newyork-ferry-aft', x: 277.5, z: -215, rot: 0, radius: 8, height: 5, water: true });
  for (const r of CHECK_RECTS) rectCircles(r, out);
  return out;
}
