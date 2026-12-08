// The bay city's two routes as RouteDefs, plus the extra fields this layout asks the framework for.
// Control points come from straight lines and circular arcs, so every radius is exact, and every
// point carries its own height (y): the profile is designed, not left to the terrain.

import type { RouteDef, RoutePoint, WingGateDef, DriftZoneDef, BarrierKind } from '/home/user/driftwing-gp/src/world/track.ts';
import { bayHeight } from './bayRegion.ts';

type P = RoutePoint;
type XZ = [number, number];
const r1 = (v: number) => Math.round(v * 10) / 10;
const D = Math.PI / 180;

/** Points from a to b every ~step metres (a included, b excluded). */
export function line(a: XZ, b: XZ, step: number): XZ[] {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const n = Math.max(1, Math.round(len / step));
  const out: XZ[] = [];
  for (let k = 0; k < n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  return out;
}
/** Points on a circular arc round (cx, cz), radius r, from angle a0 to a1 (radians; x = cos, z = sin;
 *  north is -90 deg). Increasing angle turns right (clockwise seen from above, north up).
 *  a0 included, a1 excluded. */
export function arc(cx: number, cz: number, r: number, a0: number, a1: number, step: number): XZ[] {
  const n = Math.max(2, Math.round((Math.abs(a1 - a0) * r) / step));
  const out: XZ[] = [];
  for (let k = 0; k < n; k++) { const a = a0 + ((a1 - a0) * k) / n; out.push([cx + r * Math.cos(a), cz + r * Math.sin(a)]); }
  return out;
}

/** A detour round the inland head of a ravine that crosses the road line z = zRoad, as the coast's
 *  coveDetour does: a short sharp turn off the line, a long arc round the head, a short sharp turn
 *  back onto the line. Also the wing gate that glides straight along the line across the ravine
 *  (lip 14 m before the detour, landing 24 m after it, as the coast's gates). */
export function ravineDetour(cx: number, cz: number, radX: number, radZ: number, zRoad: number, dir: 1 | -1, step = 9) {
  // dir +1 = the route runs east (x increasing), -1 = west. The head lies on the far side of the
  // line from the centre (the centre sits a little seaward of the line).
  const s = Math.asin(Math.max(-0.95, Math.min(0.95, (zRoad - cz) / radZ)));
  const head = Math.sign(zRoad - cz) || 1; // +1: head to the south (+z), -1: to the north
  // angles where the ellipse meets the line, on the west and east sides
  const aW = Math.PI - s, aE = s;
  // go from the entry side to the exit side the long way round, through the head
  const aHead = head > 0 ? Math.PI / 2 : -Math.PI / 2;
  let a0 = dir > 0 ? aW : aE, a1 = dir > 0 ? aE : aW;
  // unwrap so the sweep passes through aHead
  const through = (from: number, to: number) => {
    const lo = Math.min(from, to), hi = Math.max(from, to);
    return aHead > lo && aHead < hi;
  };
  if (!through(a0, a1)) { if (a1 < a0) a1 += 2 * Math.PI; else a1 -= 2 * Math.PI; }
  const n = Math.max(6, Math.round((Math.abs(a1 - a0) * (radX + radZ)) / 2 / step));
  const pts: XZ[] = [];
  for (let k = 0; k <= n; k++) { const a = a0 + ((a1 - a0) * k) / n; pts.push([cx + radX * Math.cos(a), cz + radZ * Math.sin(a)]); }
  const first = pts[0], last = pts[pts.length - 1];
  const gate: WingGateDef = { launch: [first[0] - dir * 14, zRoad], land: [last[0] + dir * 24, zRoad] };
  return { pts, gate, entryX: first[0], exitX: last[0] };
}

/** Heights straight from the terrain (city streets follow the gridded hills exactly). */
export const onGround = (q: XZ[], lift = 0): P[] => q.map(([x, z]) => ({ x: r1(x), z: r1(z), y: r1(bayHeight(x, z) + lift) }));
/** Constant height. */
export const level = (q: XZ[], y: number): P[] => q.map(([x, z]) => ({ x: r1(x), z: r1(z), y }));
/** Heights from [arc length, y] knots along the list (linear between knots). */
export function byKnots(q: XZ[], knots: [number, number][]): P[] {
  let s = 0;
  return q.map(([x, z], i) => {
    if (i > 0) s += Math.hypot(x - q[i - 1][0], z - q[i - 1][1]);
    let y = knots[knots.length - 1][1];
    for (let k = 1; k < knots.length; k++) if (s <= knots[k][0]) { y = knots[k - 1][1] + ((knots[k][1] - knots[k - 1][1]) * (s - knots[k - 1][0])) / (knots[k][0] - knots[k - 1][0]); break; }
    return { x: r1(x), z: r1(z), y: r1(y) };
  });
}
/** Heights from the ground smoothed along the road (+- window m) and held under maxGrade, pinned at
 *  given ends: the routes.ts `profiled` idea for the open-country stretches. */
export function smoothed(q: XZ[], window: number, maxGrade: number, y0?: number, y1?: number): P[] {
  const s = [0];
  for (let i = 1; i < q.length; i++) s.push(s[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
  const step = 3, total = s[s.length - 1];
  const m = Math.max(2, Math.round(total / step) + 1);
  const at = (d: number): XZ => {
    let i = 1;
    while (i < q.length - 1 && s[i] < d) i++;
    const f = (d - s[i - 1]) / Math.max(1e-6, s[i] - s[i - 1]);
    return [q[i - 1][0] + (q[i][0] - q[i - 1][0]) * f, q[i - 1][1] + (q[i][1] - q[i - 1][1]) * f];
  };
  const hs: number[] = [];
  for (let k = 0; k < m; k++) { const [x, z] = at((k * total) / (m - 1)); hs.push(bayHeight(x, z)); }
  if (y0 !== undefined) hs[0] = y0;
  if (y1 !== undefined) hs[m - 1] = y1;
  const w = Math.round(window / step);
  let sm = hs.map((_, i) => {
    let sum = 0, cnt = 0;
    for (let k = -w; k <= w; k++) { const j = i + k; if (j < 0 || j >= m) continue; const wt = 1 - Math.abs(k) / (w + 1); sum += hs[j] * wt; cnt += wt; }
    return sum / cnt;
  });
  if (y0 !== undefined) sm[0] = y0;
  if (y1 !== undefined) sm[m - 1] = y1;
  const lim = maxGrade * (total / (m - 1));
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 1; i < m; i++) sm[i] = Math.min(Math.max(sm[i], sm[i - 1] - lim), sm[i - 1] + lim);
    for (let i = m - 2; i >= 0; i--) sm[i] = Math.min(Math.max(sm[i], sm[i + 1] - lim), sm[i + 1] + lim);
  }
  return q.map(([x, z], i) => {
    const k = Math.round((s[i] / total) * (m - 1));
    return { x: r1(x), z: r1(z), y: r1(sm[k]) };
  });
}

// ------------------------------------------------------------------ the shared city streets

export const WATERFRONT_Y = 5;

/** The plaza corner the circuit takes: north off the Cable Drop, left onto the waterfront, R 45. */
export const PLAZA_LEFT = (): XZ[] => arc(255, -560, 45, 0, -90 * D, 6);
/** The plaza corner the sprint takes: north off the Cable Drop, right onto the waterfront, R 45. */
export const PLAZA_RIGHT = (): XZ[] => arc(345, -560, 45, 180 * D, 270 * D, 6);

/** W. Waterfront Boulevard, westbound, from the plaza corner to the marina corner (z = -605). The
 *  drawbridge over the canal is at x = -455 (WATERFRONT_Y throughout). */
export const WATERFRONT_W = (from: number, to: number): XZ[] => line([from, -605], [to, -605], 30);

/** The marina corner (circuit): west to south, R 80 round (-760, -525). */
export const MARINA_CORNER = (): XZ[] => arc(-760, -525, 80, -90 * D, -180 * D, 12);

/** B. Lagoon Rise: up the Heights in two long sweeps from the marina to Ridge Street; both routes
 *  use it from (-843, -440). */
export const LAGOON_RISE: XZ[] = [
  [-843, -440], [-846, -400], [-845, -360], [-836, -322], [-814, -288], [-782, -262], [-744, -240],
  [-704, -214], [-670, -182], [-640, -150], [-604, -122], [-560, -100], [-512, -86], [-466, -80],
];

/** C. Ridge Street, eastbound along the top of the Heights (z = -80): Painted Row on the right from
 *  x = -300 to -60, the park and the bay view on the left. Ends where Hydrangea Bends begins. */
export const RIDGE_STREET = (): XZ[] => line([-430, -80], [300, -80], 15);

/** D. Hydrangea Bends: the crooked flower street, from Ridge Street (x = 300) down Lantern Hill's
 *  north face to the top of the Cable Drop: hairpins of radius 15 m (left, right, left) linked by
 *  legs 30 m apart, then a quarter turn right onto the Cable Drop. The block falls 30 m. */
export function HYDRANGEA(): XZ[] {
  return [
    ...line([300, -80], [330, -80], 10),
    ...arc(330, -95, 15, 90 * D, -90 * D, 4), // hairpin 1, left: east to west via north
    ...line([330, -110], [270, -110], 10),
    ...arc(270, -125, 15, 90 * D, 270 * D, 4), // hairpin 2, right: west to east via north
    ...line([270, -140], [330, -140], 10),
    ...arc(330, -155, 15, 90 * D, -90 * D, 4), // hairpin 3, left
    ...line([330, -170], [315, -170], 7.5),
    ...arc(315, -185, 15, 90 * D, 180 * D, 4), // quarter turn right: west to north
  ];
}

/** E. The Cable Drop: straight down x = 300 (cable-car tracks in the middle) over the terraces at
 *  z = -190, -300, -410 and -520, to the plaza. Heights from the gridded hill. */
export const CABLE_DROP = (): XZ[] => line([300, -185], [300, -560], 6);

// ------------------------------------------------------------------ the circuit

export interface BayRoute extends RouteDef {
  /** grade limit (rise/run) for this route's height pipeline (current pipeline: 0.13) */
  maxGrade?: number;
  /** half width (m) of the height moving average (current pipeline: 24) */
  heightWindow?: number;
  /** stretches (m along the road) drawn by a landmark kit instead of the generic deck and pillars */
  landmarkDecks?: { from: number; to: number; kind: 'suspension' | 'drawbridge' }[];
}

export function lanternCircuit(): BayRoute {
  const ridgeY = (x: number) => bayHeight(x, -80);
  const pts: P[] = [
    // start/finish on the waterfront, facing west towards the bridge
    ...level(WATERFRONT_W(40, -760), WATERFRONT_Y),
    ...level(MARINA_CORNER(), WATERFRONT_Y),
    ...level([[-840, -490]], WATERFRONT_Y + 1.5),
    ...byKnots(LAGOON_RISE, [[0, WATERFRONT_Y + 4.5], [60, 12], [200, 25], [330, 37], [470, ridgeY(-466) - 0.5]]),
    ...onGround(RIDGE_STREET()),
  ];
  // Hydrangea Bends: an even fall along the driven line, from the top of the block to the terrace
  const hy = HYDRANGEA();
  const yTop = bayHeight(300, -80), yBot = bayHeight(300, -192);
  let len = 0;
  for (let i = 1; i < hy.length; i++) len += Math.hypot(hy[i][0] - hy[i - 1][0], hy[i][1] - hy[i - 1][1]);
  len += Math.hypot(300 - hy[hy.length - 1][0], -185 - hy[hy.length - 1][1]);
  pts.push(...byKnots(hy.slice(1), [[0, yTop], [len, yBot]]).map((p, i) => p));
  pts.push(...onGround(CABLE_DROP()));
  pts.push(...level(PLAZA_LEFT(), WATERFRONT_Y));
  pts.push(...level(WATERFRONT_W(255, 70), WATERFRONT_Y));
  return {
    id: 'lantern', name: 'Lantern Hill Circuit', area: 'San Francisco: the waterfront and Lantern Hill', theme: 'city', closed: true,
    points: dedupe(pts), width: 11, barrier: 'concrete', checkpointSpacing: 300, minY: 4.5,
    maxGrade: 0.2, heightWindow: 9,
  };
}

// ------------------------------------------------------------------ the sprint

export function foglineSprint(): BayRoute {
  // H. the headland road: west along the headland's south face from the viewpoint, round the head of
  // the Headland Gully (wing gate 1 glides straight across it), then a long left onto the bridge
  const gully = ravineDetour(-1300, -1915, 80, 100, -1940, -1);
  const headPlan: XZ[] = [
    ...line([-1000, -1952], [-1060, -1948], 20), ...line([-1060, -1948], [gully.entryX + 70, -1940], 20),
    ...line([gully.entryX + 70, -1940], [gully.entryX, -1940], 14),
    ...gully.pts.slice(1, -1),
    ...line([gully.exitX, -1940], [-1530, -1934], 20),
    ...arc(-1530, -1824, 110, -90 * D, -180 * D, 10), // the long left onto the bridge axis
    ...line([-1640, -1824], [-1640, -1700], 20),
  ];
  const head = smoothed(headPlan, 30, 0.105, 118, 52.5);
  // G. the bridge: north anchorage (z -1700) to south anchorage (z -660); towers at -1530 and -830.
  // The deck is 52 m over the water at the anchorages and rises 4 m to the middle of the main span.
  const deckPlan = line([-1640, -1700], [-1640, -660], 40);
  const deck = deckPlan.map(([x, z]) => {
    const t = (z + 1180) / 520; // -1 at the north anchorage, +1 at the south one, 0 mid-span
    return { x, z, y: r1(52 + 4 * (1 - t * t)) };
  });
  // P. off the bridge: Anchorage Corner (left, R 110) onto the bluff, then round the head of the
  // Hollow (wing gate 2 glides across it, down towards the marina), then down to the marina
  const hollow = ravineDetour(-1330, -545, 104, 124, -520, 1);
  const bluffPlan: XZ[] = [
    ...line([-1640, -660], [-1640, -630], 15),
    ...arc(-1530, -630, 110, 180 * D, 270 * D, 10),
    ...line([-1530, -520], [hollow.entryX, -520], 15),
    ...hollow.pts.slice(0, -1),
    ...line([hollow.exitX, -520], [-923, -520], 22),
    ...arc(-923, -440, 80, -90 * D, 0, 12), // right, onto Lagoon Rise
  ];
  const bluff = smoothed(bluffPlan, 25, 0.11, 52.2, WATERFRONT_Y + 1.5);
  const ridgeY = (x: number) => bayHeight(x, -80);
  const pts: P[] = [
    ...head, ...deck.slice(1),
    ...bluff.slice(1),
    ...byKnots(LAGOON_RISE.slice(1), [[0, WATERFRONT_Y + 3.5], [40, 10], [180, 23], [310, 35], [430, ridgeY(-466) - 0.5]]),
    ...onGround(RIDGE_STREET()),
  ];
  const hy = HYDRANGEA();
  const yTop = bayHeight(300, -80), yBot = bayHeight(300, -192);
  let len = 0;
  for (let i = 1; i < hy.length; i++) len += Math.hypot(hy[i][0] - hy[i - 1][0], hy[i][1] - hy[i - 1][1]);
  len += Math.hypot(300 - hy[hy.length - 1][0], -185 - hy[hy.length - 1][1]);
  pts.push(...byKnots(hy.slice(1), [[0, yTop], [len, yBot]]));
  pts.push(...onGround(CABLE_DROP()));
  pts.push(...level(PLAZA_RIGHT(), WATERFRONT_Y));
  pts.push(...level(line([345, -605], [480, -605], 15), WATERFRONT_Y), { x: 480, z: -605, y: WATERFRONT_Y });
  return {
    id: 'fogline', name: 'Fogline Run', area: 'San Francisco: the headlands, the bridge and Lantern Hill', theme: 'city', closed: false,
    points: dedupe(pts), width: 12, barrier: 'concrete', checkpointSpacing: 330, minY: 4.5,
    wingGates: [gully.gate, hollow.gate],
    maxGrade: 0.2, heightWindow: 9,
    runoff: { stopAt: 300, legs: [{ len: 120, curv: 0, grade: 0 }, { len: 260, curv: 0, grade: 0 }] },
  };
}

function dedupe(p: P[]): P[] {
  const out: P[] = [];
  for (const q of p) {
    const l = out[out.length - 1];
    if (l && Math.hypot(l.x - q.x, l.z - q.z) < 2.5) continue;
    out.push(q);
  }
  return out;
}
