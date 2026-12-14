// Venice's check-only props and its clearance helper. Venice draws its landmarks, fabric and
// bridges in its own batches, so the props it registers here are drawn by nothing: they keep the
// searched props off the buildings, give the TV planner its blockers and hold every building to
// scripts/check-world.ts's rules. `clearFailures` is the stricter rule set every package's tests use
// (CITY.md §5.1): all four Volo lines, the ramps' flight spans and the corridor.
// Pure TS (no three.js).

import type { Track } from '../../world/track';
import type { FixedProp } from '../types';
import { CLEAR, LM, PT_CABLE, QUAY_Y, VOLO_LINES, voloDist, type LmBox } from './places';
import { isWater } from './region';

/** One thing Venice places, for the clearance rules. */
export interface ClearItem {
  name: string; x: number; z: number; r: number; h: number;
  /** a check-world footprint: also ≥ 4 m beyond the corridor edge */
  registered?: boolean;
  /** spans the road: no corridor rule */
  arch?: boolean;
  /** overhead items: the underside's height above the road under it */
  underside?: number;
}

/** The kind of a landmark's check-only props: 'lm-' and its tag in lower case. */
export const lmKind = (tag: string) => `lm-${tag.toLowerCase()}`;

const halfDiag = (b: LmBox) => Math.hypot(b.w, b.d) / 2;

/** Sizes of every check-only kind (kit.props.sizes): the landmarks' at one circle per box, the
 *  fabric's lots and campanili, the pontoons, the Porta di Terra's cable and the gate's dress. */
export const CHECK_SIZES: Record<string, { radius: number; height: number }> = {
  ...Object.fromEntries(Object.entries(LM).map(([tag, b]) => [lmKind(tag), { radius: halfDiag(b), height: b.h }])),
  fabric: { radius: 12, height: 24 },
  campanile: { radius: 5, height: 60 },
  pontoon: { radius: 6, height: 1.2 },
  'pt-cable': { radius: PT_CABLE.arch.post, height: PT_CABLE.top },
  'pylon-globo': { radius: 2.2, height: 9.8 },
  'board-punta': { radius: 0.8, height: 2.4 },
};

/** Every kind that is registered for the checks but drawn by Venice's own batches: buildProps draws
 *  nothing for these. */
export const CHECK_KINDS: readonly string[] = Object.keys(CHECK_SIZES);

/** Nearest road sample to (x, z) and its distance. */
function nearestSample(track: Track, x: number, z: number) {
  let best = Infinity, at = 0;
  for (let i = 0; i < track.n; i++) {
    const d = Math.hypot(track.x[i] - x, track.z[i] - z);
    if (d < best) { best = d; at = i; }
  }
  return { i: at, d: best };
}

/** Circles covering a box: a grid of cells no bigger than `cell` metres a side, each covered by its
 *  half-diagonal (the overrun past the box is about a fifth of the cell). Cells that `fine` finds
 *  near the road or the Volo are split into 5 m cells (an overrun of about 1 m). */
function lmCircles(b: LmBox, cell: number, fine: (x: number, z: number, r: number) => boolean): { x: number; z: number; r: number }[] {
  const c = Math.cos(b.rot ?? 0), s = Math.sin(b.rot ?? 0);
  const out: { x: number; z: number; r: number }[] = [];
  const grid = (u0: number, v0: number, w: number, d: number, size: number, split: boolean) => {
    const nu = Math.max(1, Math.ceil(w / size - 1e-6)), nv = Math.max(1, Math.ceil(d / size - 1e-6));
    const cw = w / nu, cd = d / nv, r = Math.hypot(cw, cd) / 2;
    for (let i = 0; i < nu; i++) {
      for (let j = 0; j < nv; j++) {
        const lu = u0 + cw * i, lv = v0 + cd * j;
        const lx = lu + cw / 2, lz = lv + cd / 2;
        const x = b.x + lx * c + lz * s, z = b.z - lx * s + lz * c;
        if (split && size > 5 && fine(x, z, r)) grid(lu, lv, cw, cd, 5, false);
        else out.push({ x, z, r });
      }
    }
  };
  grid(-b.w / 2, -b.d / 2, b.w, b.d, cell, true);
  return out;
}

/** Distance from (x, z) to this route's corridor edge (coarse: the nearest sample). */
function roadGap(track: Track, x: number, z: number) {
  return nearestSample(track, x, z).d - CLEAR.edge;
}

/** Within 30 m of the road or 45 m of a Volo line (after the radius `r`)? */
function nearHazard(track: Track, x: number, z: number, r: number) {
  if (Math.min(...VOLO_LINES.map((l) => voloDist(l, x, z))) - r < 45) return true;
  return roadGap(track, x, z) - r < 30;
}

/** The base cell (m) for a box's circles: 20 m within 60 m of this route's road or a Volo line
 *  (split to 5 m near them), else 40 m. */
function cellFor(track: Track, b: LmBox) {
  const hd = halfDiag(b);
  const volo = Math.min(...VOLO_LINES.map((l) => voloDist(l, b.x, b.z))) - hd;
  return roadGap(track, b.x, b.z) - hd < 60 || volo < 60 ? 20 : 40;
}

/** The Arco della Sera across the Piazza road (C 1125): a 26 m arch, 12 m clear. */
function arcoArch(): FixedProp {
  const b = LM.AR;
  return {
    kind: lmKind('AR'), x: b.x, z: b.z, y: QUAY_Y, rot: -Math.PI / 2, radius: 3, height: b.h,
    arch: { half: 16, clear: 12, post: 3 },
  };
}

/** The Porta di Terra's cable across the sprint's road, its clear height over the road at S 1062. */
function cableArch(track: Track): FixedProp {
  const x = (PT_CABLE.a[0] + PT_CABLE.b[0]) / 2, z = (PT_CABLE.a[1] + PT_CABLE.b[1]) / 2;
  const near = nearestSample(track, x, z);
  const y = near.d < 20 ? track.y[near.i] : QUAY_Y;
  return {
    kind: 'pt-cable', x, z, y, rot: -Math.PI / 2, radius: PT_CABLE.arch.post, height: PT_CABLE.top,
    arch: { ...PT_CABLE.arch },
  };
}

/** Check-only props for every LM box (circles of kind lm-<tag>, those of a land box over water
 *  left out; the Arco della Sera as an arch)
 *  and the Porta di Terra's cable (an arch). */
/** The Giardini del Molo's pavilion (art/cityscape/recipes.ts giardini(): 14 × 10 m, 8.6 m). */
const GR_PAVILION: LmBox = { x: LM.GR.x, z: LM.GR.z - 6, w: 15, d: 11, h: 8.6 };

export function landmarkChecks(track: Track): FixedProp[] {
  const out: FixedProp[] = [];
  for (const [tag, box] of Object.entries(LM)) {
    if (tag === 'AR') continue;
    // the Giardini del Molo is a garden: only its pavilion is a building (the scatter grows round it)
    const b = tag === 'GR' ? GR_PAVILION : box;
    const cell = cellFor(track, b);
    for (const c of lmCircles(b, cell, (x, z, r) => nearHazard(track, x, z, r))) {
      // a land box that overhangs a rio (GW straddles Rio Foscari): its circles on the water are
      // left out, since the building stands on the banks
      if (!b.water && isWater(c.x, c.z)) continue;
      out.push({
        kind: lmKind(tag), x: c.x, z: c.z, rot: b.rot ?? 0, radius: c.r, height: b.h,
        ...(b.water ? { water: true, y: 0 } : {}),
      });
    }
  }
  out.push(arcoArch(), cableArch(track));
  return out;
}

/** A fixed prop as a clearance item. */
export function clearItemOf(f: FixedProp, name = f.kind): ClearItem {
  const r = f.radius ?? CHECK_SIZES[f.kind]?.radius ?? 0;
  const h = f.height ?? CHECK_SIZES[f.kind]?.height ?? 0;
  if (f.arch) return { name, x: f.x, z: f.z, r: f.arch.post, h, arch: true, underside: f.arch.clear };
  return { name, x: f.x, z: f.z, r, h, registered: true };
}

/** Everything checks.ts registers: the landmarks, the Arco della Sera and the cable. */
export function clearItems(track: Track): ClearItem[] {
  return landmarkChecks(track).map((f) => clearItemOf(f));
}

/** One line per CITY.md §5.1 rule an item breaks, against all four VOLO_LINES, this route's ramp
 *  flight spans (CLEAR.flightSpans) and this route's corridor. */
export function clearFailures(track: Track, items: ClearItem[]): string[] {
  const out: string[] = [];
  const spans = CLEAR.flightSpans[track.def.id] ?? [];
  const edgeAt = (i: number) => track.halfW[i] + track.shoulder;
  for (const it of items) {
    const at = `${it.name} at (${it.x.toFixed(1)}, ${it.z.toFixed(1)})`;
    // the Volo lines
    let glide = Infinity;
    for (const l of VOLO_LINES) glide = Math.min(glide, voloDist(l, it.x, it.z) - it.r);
    if (glide < CLEAR.glide) out.push(`${at}: ${glide.toFixed(1)} m from a Volo line (needs ${CLEAR.glide})`);
    if (it.h > CLEAR.tallH && glide < CLEAR.tall) out.push(`${at}: ${it.h} m tall, ${glide.toFixed(1)} m from a Volo line (needs ${CLEAR.tall})`);
    // the corridor
    if (it.registered && !it.arch) {
      let gap = Infinity;
      for (let i = 0; i < track.n; i++) gap = Math.min(gap, Math.hypot(track.x[i] - it.x, track.z[i] - it.z) - edgeAt(i) - it.r);
      if (gap < CLEAR.corridor) out.push(`${at}: ${gap.toFixed(1)} m beyond the corridor edge (needs ${CLEAR.corridor})`);
    }
    // the ramps' flight spans
    for (const [from, to] of spans) {
      const i0 = Math.max(0, Math.floor(from / track.ds)), i1 = Math.min(track.n - 1, Math.ceil(to / track.ds));
      let over = false, beside = Infinity;
      for (let i = i0; i <= i1; i++) {
        const g = Math.hypot(track.x[i] - it.x, track.z[i] - it.z) - it.r - edgeAt(i);
        if (g < 0) over = true;
        beside = Math.min(beside, g);
      }
      if (it.underside !== undefined && over && it.underside < CLEAR.overhead) {
        out.push(`${at}: overhead ${it.underside} m over the flight span ${from}-${to} (needs ${CLEAR.overhead})`);
      }
      if (it.h > CLEAR.tallH && !it.arch && beside < CLEAR.beside) {
        out.push(`${at}: ${it.h} m tall, ${beside.toFixed(1)} m from the corridor beside the flight span ${from}-${to} (needs ${CLEAR.beside})`);
      }
    }
  }
  return out;
}
