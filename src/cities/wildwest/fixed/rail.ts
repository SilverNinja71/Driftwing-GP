// The railway's fixed props, lights and lamps (CITY.md §8.1-8.5, §9.6), and the line itself: metres
// along RAILWAY, where the Washout and Sundown trestles stand, and where their bents' feet land.
// Package P4. Pure TS (no three.js): art/rail.ts builds the geometry from the same numbers.
//
// The line:
//   LINE, LINE_CUM, LINE_LEN  RAILWAY's points and their cumulative length from the first point (x 4200)
//   LINE_ZERO                 the cumulative length at x +100 (the depot): line metre 0, where the Mail waits
//   railAt(m, out?)           the line at line metre m (from x +100, increasing west), with its heading; m
//                             may be negative (east of the depot); past either end it is clamped
// The trestles:
//   WASHOUT                   the Washout Trestle: its segment, the 31 m Howe pony truss over the road, the
//                             floor's underside, bents every 5 m and doubled piers at the truss's ends
//   SUNDOWN_TRESTLE           rim to rim along z -510: 22 bents every 5 m, caps at 149.2
//   washoutBents(track), sundownBents(track)   every bent: where, its yaw, its height, its feet

import type { Track } from '../../../world/track';
import type { FixedProp } from '../../types';
import type { Light } from '../lights';
import type { Spot } from '../places';
import { RAILWAY } from '../terrain';
import { PLACE } from '../places';
import { SIDING } from './town';
import { footprintCircle, footprintRect, spanCheck } from './util';

// ---------------------------------------------------------------- the line

export const LINE = RAILWAY;
/** cumulative horizontal length at each point of RAILWAY (m) */
export const LINE_CUM: number[] = [0];
for (let i = 1; i < LINE.length; i++) LINE_CUM.push(LINE_CUM[i - 1] + Math.hypot(LINE[i].x - LINE[i - 1].x, LINE[i].z - LINE[i - 1].z));
export const LINE_LEN = LINE_CUM[LINE_CUM.length - 1];
/** line metre 0: x +100 at the depot (CITY.md §9.6's table counts from here) */
export const LINE_ZERO = (() => {
  for (let i = 1; i < LINE.length; i++) if (LINE[i].x <= 100) {
    const f = (LINE[i - 1].x - 100) / (LINE[i - 1].x - LINE[i].x);
    return LINE_CUM[i - 1] + f * (LINE_CUM[i] - LINE_CUM[i - 1]);
  }
  return 0;
})();

export interface RailPoint { x: number; y: number; z: number; /** unit heading toward increasing m */ dx: number; dz: number; seg: number }

/** The line at line metre m (rail top y). Writes into `out` when given (no allocation). */
export function railAt(m: number, out: RailPoint = { x: 0, y: 0, z: 0, dx: 0, dz: 0, seg: 0 }): RailPoint {
  const L = Math.max(0, Math.min(LINE_LEN, m + LINE_ZERO));
  let i = 1;
  while (i < LINE.length - 1 && LINE_CUM[i] < L) i++;
  const a = LINE[i - 1], b = LINE[i];
  const len = LINE_CUM[i] - LINE_CUM[i - 1];
  const f = len > 0 ? (L - LINE_CUM[i - 1]) / len : 0;
  out.x = a.x + f * (b.x - a.x);
  out.y = a.y + f * (b.y - a.y);
  out.z = a.z + f * (b.z - a.z);
  out.dx = (b.x - a.x) / len;
  out.dz = (b.z - a.z) / len;
  out.seg = i - 1;
  return out;
}

/** The yaw that turns a model's local +x along (dx, dz), as three.js rotateY and FixedProp.rot do. */
export const yawOf = (dx: number, dz: number) => Math.atan2(-dz, dx);

// ---------------------------------------------------------------- the trestles

const segIndex = (kind: string, x: number) => LINE.findIndex((p) => p.kind === kind && p.x === x);

/** A trestle along segment `seg` of the line: its ends, length, heading and yaw (local +x from LINE[seg]). */
function trestleSeg(seg: number) {
  const a = LINE[seg], b = LINE[seg + 1];
  const len = Math.hypot(b.x - a.x, b.z - a.z);
  const dx = (b.x - a.x) / len, dz = (b.z - a.z) / len;
  return {
    a, b, len, dx, dz, yaw: yawOf(dx, dz),
    /** u metres along the segment from LINE[seg]: the point and the rail top there */
    at: (u: number) => ({ x: a.x + dx * u, z: a.z + dz * u, rail: a.y + ((b.y - a.y) * u) / len }),
  };
}

const W_SEG = segIndex('trestle', -555);
const S_SEG = segIndex('trestle', -1596);

/** The Washout Trestle (LANDMARKS 4.2): x -555 to -665; a 31 m Howe pony truss, x -590.1 to -621.1, over the
 *  road; its floor's underside at 124.2 m (10.5 m over the road at 113.7). */
export const WASHOUT = (() => {
  const t = trestleSeg(W_SEG);
  const uOf = (x: number) => ((t.a.x - x) / (t.a.x - t.b.x)) * t.len;
  const truss = { from: uOf(-590.1), to: uOf(-621.1) };
  return {
    ...t, seg: W_SEG, truss,
    trussLen: truss.to - truss.from,
    /** the truss's two planes stand this far either side of the track's centre */
    trussHalf: 1.9,
    trussDepth: 5,
    trussPanels: 6,
    /** the underside of the floor and of the truss's bottom chords (m) */
    floor: 124.2,
    spacing: 5,
    /** the doubled piers: a second bent this far outboard of each truss end */
    pierGap: 1.5,
  };
})();

/** The Sundown Trestle (LANDMARKS 2.2): rim to rim along z -510, x -1596 to -1708, rail top 150.5. */
export const SUNDOWN_TRESTLE = (() => {
  const t = trestleSeg(S_SEG);
  return { ...t, seg: S_SEG, spacing: 5 };
})();

/** rail top less this is a bent's cap top (stringers, ties and rails above it) */
export const CAP_DROP = 1.3;
/** a bent's outer posts: half spacing at the cap, and their batter (1 in 6) */
export const BENT_TOP = 1.6;
export const BENT_BATTER = 1 / 6;
/** bents shorter than this (cap to footing) aren't built: the ground meets the deck */
const BENT_MIN = 0.8;

export interface Bent {
  x: number; z: number;
  /** the ground under the bent */
  ground: number;
  /** the cap's top (m), and the bent's height from it to its footing (1 m into the ground) */
  cap: number; h: number;
  /** the trestle's yaw (local +x along the line), so the bent stands in the local yz plane */
  yaw: number;
  /** half spread of the outer posts' feet */
  foot: number;
  pier: boolean;
}

function bentAt(track: Track, t: ReturnType<typeof trestleSeg>, u: number, pier: boolean): Bent | null {
  const p = t.at(u);
  const ground = track.terrainHeight(p.x, p.z);
  const cap = p.rail - CAP_DROP;
  const h = cap - ground + 1.0;
  if (h < BENT_MIN) return null;
  return { x: p.x, z: p.z, ground, cap, h, yaw: t.yaw, foot: BENT_TOP + h * BENT_BATTER, pier };
}

/** The Washout's bents: every 5 m along the segment outside the truss, and a doubled pier at each truss end. */
export function washoutBents(track: Track): Bent[] {
  const W = WASHOUT, out: Bent[] = [];
  for (let u = 0; u <= W.len + 0.01; u += W.spacing) {
    if (u > W.truss.from - W.pierGap - 1.0 && u < W.truss.to + W.pierGap + 1.0) continue;
    const b = bentAt(track, W, u, false);
    if (b) out.push(b);
  }
  for (const u of [W.truss.from, W.truss.from - W.pierGap, W.truss.to, W.truss.to + W.pierGap]) {
    const b = bentAt(track, W, u, true);
    if (b) out.push(b);
  }
  return out;
}

/** The Sundown Trestle's bents: every 5 m from the west end (x -1708) to the east (x -1596). */
export function sundownBents(track: Track): Bent[] {
  const S = SUNDOWN_TRESTLE, out: Bent[] = [];
  // the segment runs east to west (from x -1596); step from the west end, as LANDMARKS' recipe does
  for (let k = 0; k * S.spacing <= S.len + 0.01; k++) {
    const b = bentAt(track, S, S.len - k * S.spacing, false);
    if (b) out.push(b);
  }
  return out;
}

/** The ground under a point lies below (or at) the river: its footprint needs water: true. */
function wet(track: Track, x: number, z: number) {
  const w = track.def.land.waterAt(x, z);
  return w !== null && track.terrainHeight(x, z) < w + 0.5;
}

/** A bent's feet as footprint circles of radius r: under each outer post, the middle, and between them
 *  where the bent is wide (at most 2r apart). */
function bentFeet(track: Track, kind: string, b: Bent, r: number): FixedProp[] {
  const ax = Math.sin(b.yaw), az = Math.cos(b.yaw); // local +z: across the line
  const n = Math.max(1, Math.ceil(b.foot / (2 * r)));
  const out: FixedProp[] = [];
  for (let k = -n; k <= n; k++) {
    const o = (b.foot * k) / n;
    const x = b.x + ax * o, z = b.z + az * o;
    out.push(footprintCircle(kind, x, z, r, b.h, { water: wet(track, x, z) }));
  }
  return out;
}

// ---------------------------------------------------------------- the telegraph and the idling engine (Tier 1b)

/** The telegraph line (LANDMARKS 4.5): a 7.5 m pole every 50 m from line metre -850 (out east of the depot)
 *  to 3,400 (the water stop), 3.8 m off the track on the side away from the road: north of the line east of
 *  the Washout (the road runs south of it there), south of it from the Washout on (the road has crossed
 *  under). No pole stands on a trestle or within 4 m of one; the wires skip those gaps. */
export const TELEGRAPH = { from: -850, to: 3400, every: 50, off: 3.8, sidingOff: 11.5, height: 7.5, radius: 0.3 };
/** the line metre where the poles change sides: the Washout's east end */
export const TELEGRAPH_SWAP = LINE_CUM[W_SEG] - LINE_ZERO;

/** A pole's offset from the line: beside the depot's siding (north of the line, x 110-190) the poles stand
 *  beyond it, not between the two tracks. */
export const poleOff = (x: number, side: number) => (side === 1 && x > SIDING.x0 - 5 && x < SIDING.x1 + 5 ? TELEGRAPH.sidingOff : TELEGRAPH.off);

export interface Pole { x: number; z: number; m: number; /** unit heading along the line */ dx: number; dz: number;
  /** +1 north of a westbound line (its left), -1 south */ side: number;
  /** false where the wire to the next pole is broken (a trestle between them) */ wired: boolean }

let poles: Pole[] | null = null;
/** Every telegraph pole, east to west (the same on both routes). */
export function telegraphPoles(): Pole[] {
  if (poles) return poles;
  const out: Pole[] = [];
  const onTrestle = (m: number) => [m - 4, m, m + 4].some((v) => LINE[railAt(v).seg].kind === 'trestle');
  let broken = false;
  for (let m = TELEGRAPH.from; m <= TELEGRAPH.to + 1e-6; m += TELEGRAPH.every) {
    if (onTrestle(m)) { broken = true; continue; }
    const p = railAt(m), side = m < TELEGRAPH_SWAP ? 1 : -1;
    if (out.length && broken) out[out.length - 1].wired = false;
    broken = false;
    const off = poleOff(p.x, side);
    out.push({ x: p.x - p.dz * off * side, z: p.z + p.dx * off * side, m, dx: p.dx, dz: p.dz, side, wired: true });
  }
  out[out.length - 1].wired = false;
  return (poles = out);
}

/** The idling engine (§9.6, LAYOUT 3.5): the Mail's loco and tender at LOD1 on the town's siding (fixed/town.ts
 *  SIDING), facing west, centred on PLACE.idler. `half` is half its length, buffer to buffer (art/rail.ts's
 *  CARS: 15.2 m); `lamp` is the headlamp's lens behind the front, and its height over the rail. */
export const IDLER = { x: PLACE.idler.x, z: SIDING.z, half: 7.6, lamp: { back: 1.2, y: 3.0 } };
/** The siding's rail top at x (the town draws its rails 0.29 m over ballast set 0.15 m over the ground). */
export const sidingRail = (track: Track) => track.terrainHeight((SIDING.x0 + SIDING.x1) / 2, SIDING.z) + 0.44;

// ---------------------------------------------------------------- the contract

export const isSprint = (track: Track) => track.def.id === 'wildwest-sundown';

/** The Washout's span over the road: its underside's height over the road (check-world's beam rule, ≥ 6.5). */
export function washoutSpan(track: Track): number {
  const W = WASHOUT;
  const mid = W.at((W.truss.from + W.truss.to) / 2);
  return spanCheck(track, mid.x, mid.z, W.yaw, W.trussLen / 2 + W.pierGap + 0.5, W.floor);
}

/** The footprints: the telegraph poles and the idling engine (both routes); on the sprint, the Wash and
 *  Sundown Trestle zones' bents' feet. The spans over the road and the river are never declared, only their
 *  legs (§8.2, §8.4). The poles use the telegraph office's kind at their own radius (props.ts, P1's, has no
 *  pole kind). */
export function fixed(track: Track): FixedProp[] {
  const out: FixedProp[] = [];
  for (const p of telegraphPoles()) out.push(footprintCircle('ww-telegraph', p.x, p.z, TELEGRAPH.radius, TELEGRAPH.height));
  out.push(...footprintRect('ww-idler', IDLER.x, IDLER.z, IDLER.half, 1.4, 0, 4.2));
  if (!isSprint(track)) return out;
  for (const b of washoutBents(track)) out.push(...bentFeet(track, b.pier ? 'ww-washout-pier' : 'ww-trestle-bent', b, 1.0));
  for (const b of sundownBents(track)) out.push(...bentFeet(track, 'ww-trestle-bent', b, 1.6));
  return out;
}

/** The railway's fixed lights: the idling engine's headlamp, a lantern halo (Tier 1b). The depot's lanterns
 *  and signal are the town's (P3); the Mail's headlamp moves, so the Mail draws its own halo (§8.5). */
export function lights(track: Track): Light[] {
  const x = IDLER.x - IDLER.half + IDLER.lamp.back;
  return [{ kind: 'lantern', x: x - 0.15, y: sidingRail(track) + IDLER.lamp.y, z: IDLER.z, phase: 0 }];
}

/** The railway has no zone lamps (§8.1). */
export function lamps(_track: Track): Spot[] {
  return [];
}
