// Shared helpers for laying out routes (pure TS).

import type { RoutePoint, WingGateDef } from './track';

/** Road round one side of a hollow (a garden bowl, an inlet) that leaves and rejoins a straight
 *  axis through its centre (cx, cz) heading (ux, uz); `side` +1 goes round on the right of travel.
 *  Also the wing gate that glides straight along the axis across the hollow, and points on the
 *  axis before and after it.
 *
 *  `fillet` (m, default 0): the radius of the arcs that ease the road off the axis into the detour
 *  and back onto it. At 0 the road meets the half-ellipse square on, which leaves two ~10 m
 *  corners where the axis and the detour meet. The arcs lie outside the hollow (before and after
 *  it along the axis); the gate's lip and landing move out to the arcs' ends when the arcs reach past
 *  the usual 14 m (lip) and 24 m (landing).
 *  `before`/`after` still measure from the hollow's ends on the axis, and must reach past the arcs. */
export function axisDetour(cx: number, cz: number, ux: number, uz: number, radAlong: number, radAcross: number, side: 1 | -1, steps: number, fillet = 0) {
  const rx = -uz * side, rz = ux * side; // to the detour's side
  const point = (along: number, across: number): RoutePoint => ({ x: cx + ux * along + rx * across, z: cz + uz * along + rz * across });
  const at = (a: number): RoutePoint => point(-radAlong * Math.cos(a), radAcross * Math.sin(a));
  const ellipse: RoutePoint[] = [];
  for (let i = 0; i <= steps; i++) ellipse.push(at((Math.PI * i) / steps));
  let pts = ellipse;
  if (fillet > 0) {
    // a quarter arc from the axis (heading along it) to square across it, centred `fillet` out on
    // each side; the ellipse's own ends (on the axis) give way to the arcs
    const r = fillet, n = Math.max(3, Math.ceil(r / 6));
    const inArc: RoutePoint[] = [], outArc: RoutePoint[] = [];
    for (let k = 0; k <= n; k++) {
      const t = (k / n) * (Math.PI / 2);
      inArc.push(point(-radAlong - r + r * Math.sin(t), r - r * Math.cos(t)));
      outArc.push(point(radAlong + r - r * Math.cos(t), r - r * Math.sin(t)));
    }
    // keep the ellipse points clear of the arcs (further across than the arcs reach)
    const mid = ellipse.slice(1, -1).filter((p) => ((p.x - cx) * rx + (p.z - cz) * rz) > r * 1.15);
    pts = [...inArc, ...mid, ...outArc];
  }
  // the lip stays 14 m before the hollow, or moves out to where the entry arc starts (the road
  // turns from the lip on, as a corner after a gate's lip does elsewhere); the landing likewise stays
  // 24 m past it, or where the exit arc ends: the glide grows by only what the arcs add past those
  const lip = point(-radAlong - Math.max(14, fillet), 0), landing = point(radAlong + Math.max(24, fillet), 0);
  const gate: WingGateDef = { launch: [lip.x, lip.z], land: [landing.x, landing.z] };
  const before = (d: number, y?: number): RoutePoint => {
    if (d <= fillet + 2) throw new Error(`axisDetour: before(${d}) falls inside the ${fillet} m fillet`);
    return { ...point(-radAlong - d, 0), y };
  };
  const after = (d: number, y?: number): RoutePoint => {
    if (d <= fillet + 2) throw new Error(`axisDetour: after(${d}) falls inside the ${fillet} m fillet`);
    return { ...point(radAlong + d, 0), y };
  };
  return { pts, gate, before, after };
}
