// Humped bridges: a bump laid on a route's road heights after smoothing and grade limiting, so a
// stone bridge over a canal rises and falls in a short, steep hump instead of the long, gentle
// slope the smoothing would make of it. Pure TS (no three.js). A route without `humps` is unchanged.

/** A humped bridge: straight ramps of `grade` joined by a crest arc (radius `crest`) and two sag
 *  arcs (radius `sag`), `rise` metres above the road it is laid on, centred on the road sample
 *  nearest `at`. */
export interface HumpDef {
  name: string;
  at: [number, number];
  rise: number;
  /** the ramps' slope (default 0.13) */
  grade?: number;
  /** the crest arc's radius (m, default 30) */
  crest?: number;
  /** the sag arcs' radius (m, default 50) */
  sag?: number;
}

/** The hump's parts: the grade, the radii, the crest and sag arcs' lengths, the straight ramp's
 *  length and the half length of the whole hump (m along the road). */
export function humpParts(h: HumpDef) {
  const g = h.grade ?? 0.13, rc = h.crest ?? 30, rf = h.sag ?? 50;
  const dc = rc * g, df = rf * g;
  const ls = Math.max(0, (h.rise - (rc * g * g) / 2 - (rf * g * g) / 2) / g);
  return { g, rc, rf, dc, df, ls, half: dc + ls + df };
}

/** The hump's height (m) at `d` metres from its top. */
export function humpProfile(d: number, h: HumpDef) {
  const { g, rc, rf, dc, ls, half } = humpParts(h);
  if (d < dc) return h.rise - (d * d) / (2 * rc);
  if (d < dc + ls) return h.rise - (rc * g * g) / 2 - g * (d - dc);
  if (d < half) return ((half - d) ** 2) / (2 * rf);
  return 0;
}
