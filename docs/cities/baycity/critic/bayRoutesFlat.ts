// The bay city's two routes as RouteDefs, built with a turtle (straights and exact circular arcs, so
// every corner radius is known), plus the extra fields this layout asks the framework for.
// Every control point carries its height: the profile is designed, not left to the terrain.
// World: +x east, +z south, y up, sea level 0. Heading 0 = east, +90 deg = south; + turns right.

import type { RouteDef, RoutePoint, WingGateDef } from '/home/user/driftwing-gp/src/world/track.ts';
import { bayHeight, BRIDGE_X, SLIP, CANAL, RESERVOIR } from '../scripts/bayRegion.ts';

type XZ = [number, number];
const r1 = (v: number) => Math.round(v * 10) / 10;
const D = Math.PI / 180;

/** A pen that draws straights and circular arcs, recording arc length and named places. */
export class Turtle {
  pts: XZ[] = [];
  s: number[] = [];
  marks: Record<string, number> = {};
  constructor(public x: number, public z: number, public h: number) { this.pts.push([x, z]); this.s.push(0); }
  get len() { return this.s[this.s.length - 1]; }
  private push(x: number, z: number) {
    const [px, pz] = this.pts[this.pts.length - 1];
    this.pts.push([x, z]);
    this.s.push(this.len + Math.hypot(x - px, z - pz));
    this.x = x; this.z = z;
  }
  fwd(len: number, step = 10) {
    const n = Math.max(1, Math.round(len / step));
    const x0 = this.x, z0 = this.z;
    for (let k = 1; k <= n; k++) this.push(x0 + Math.cos(this.h) * (len * k) / n, z0 + Math.sin(this.h) * (len * k) / n);
    return this;
  }
  /** Arc of radius r through `deg` degrees (+ right, - left). */
  turn(r: number, deg: number, step = 5) {
    const ang = deg * D, side = Math.sign(ang);
    const cx = this.x + r * Math.cos(this.h + (side * Math.PI) / 2), cz = this.z + r * Math.sin(this.h + (side * Math.PI) / 2);
    const a0 = Math.atan2(this.z - cz, this.x - cx);
    const n = Math.max(2, Math.round((Math.abs(ang) * r) / step));
    for (let k = 1; k <= n; k++) { const a = a0 + (ang * k) / n; this.push(cx + r * Math.cos(a), cz + r * Math.sin(a)); }
    this.h += ang;
    return this;
  }
  /** A bulge off the straight road line, round the head of a ravine that crosses it: a fillet of
   *  radius rf turning off by theta, a straight, an arc of radius rh turning back by 2 theta, a
   *  straight, a fillet back onto the line. side +1 bulges right of travel, -1 left. Returns the
   *  wing gate that glides straight along the line across the ravine (lip 14 m before the bulge,
   *  landing 24 m after it, as the coast's gates). */
  bulge(side: 1 | -1, rf: number, theta: number, straight: number, rh: number): WingGateDef {
    const ux = Math.cos(this.h), uz = Math.sin(this.h);
    const a: XZ = [this.x, this.z];
    this.turn(rf, side * theta, 4).fwd(straight, 8).turn(rh, -side * 2 * theta, 4).fwd(straight, 8).turn(rf, side * theta, 4);
    const b: XZ = [this.x, this.z];
    return { launch: [r1(a[0] - ux * 14), r1(a[1] - uz * 14)], land: [r1(b[0] + ux * 24), r1(b[1] + uz * 24)] };
  }
  mark(name: string) { this.marks[name] = this.len; return this; }
}

// ------------------------------------------------------------------ heights

/** Height of each turtle point from [s, y] knots (piecewise-linear in s from point i0). */
function knots(t: Turtle, i0: number, i1: number, k: [number, number][]) {
  const s0 = t.s[i0];
  const out: number[] = [];
  for (let i = i0; i <= i1; i++) {
    const s = t.s[i] - s0;
    let y = k[k.length - 1][1];
    for (let j = 1; j < k.length; j++) if (s <= k[j][0]) { y = k[j - 1][1] + ((k[j][1] - k[j - 1][1]) * (s - k[j - 1][0])) / (k[j][0] - k[j - 1][0]); break; }
    out.push(y);
  }
  return out;
}
/** Heights that follow the ground, smoothed along the road (+-window m, triangular) and held under
 *  maxGrade, pinned at the ends: the open-country stretches. */
function smoothedGround(t: Turtle, i0: number, i1: number, window: number, maxGrade: number, y0: number, y1: number) {
  const s = t.s.slice(i0, i1 + 1).map((v) => v - t.s[i0]);
  const total = s[s.length - 1], step = 2;
  const m = Math.round(total / step) + 1;
  const at = (d: number): XZ => {
    let i = 1;
    while (i < s.length - 1 && s[i] < d) i++;
    const f = (d - s[i - 1]) / Math.max(1e-6, s[i] - s[i - 1]);
    const p = t.pts[i0 + i - 1], q = t.pts[i0 + i];
    return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
  };
  const hs: number[] = [];
  for (let k = 0; k < m; k++) { const [x, z] = at((k * total) / (m - 1)); hs.push(bayHeight(x, z)); }
  const w = Math.round(window / step);
  const sm = hs.map((_, i) => {
    let sum = 0, cnt = 0;
    for (let k = -w; k <= w; k++) { const j = i + k; if (j < 0 || j >= m) continue; const wt = 1 - Math.abs(k) / (w + 1); sum += hs[j] * wt; cnt += wt; }
    return sum / cnt;
  });
  // pin the ends, blending each pin in over 80 m so the join has no kink
  const e0 = y0 - sm[0], e1 = y1 - sm[m - 1];
  for (let k = 0; k < m; k++) {
    const d0 = (k * total) / (m - 1), d1 = total - d0;
    const w0 = Math.max(0, 1 - d0 / 80), w1 = Math.max(0, 1 - d1 / 80);
    sm[k] += e0 * w0 * w0 * (3 - 2 * w0) + e1 * w1 * w1 * (3 - 2 * w1);
  }
  sm[0] = y0; sm[m - 1] = y1;
  const lim = maxGrade * (total / (m - 1));
  for (let pass = 0; pass < 4; pass++) {
    for (let i = 1; i < m; i++) sm[i] = Math.min(Math.max(sm[i], sm[i - 1] - lim), sm[i - 1] + lim);
    for (let i = m - 2; i >= 0; i--) sm[i] = Math.min(Math.max(sm[i], sm[i + 1] - lim), sm[i + 1] + lim);
  }
  return s.map((d) => sm[Math.round((d / total) * (m - 1))]);
}
/** Ridge Street's heights: the gridded ground up to x = 150, then an eased climb onto the flat top of
 *  Lantern Hill (no crest to jump right before the first hairpin). */
function ridgeHeights(t: Turtle, i0: number, i1: number) {
  const yTop = bayHeight(300, -80);
  const k: [number, number][] = [[150, bayHeight(150, -80)], [230, yTop - 4.3], [280, yTop - 0.5], [300, yTop]];
  return t.pts.slice(i0, i1 + 1).map(([x, z]) => {
    if (x <= 150) return bayHeight(x, z);
    for (let j = 1; j < k.length; j++) if (x <= k[j][0]) return k[j - 1][1] + ((k[j][1] - k[j - 1][1]) * (x - k[j - 1][0])) / (k[j][0] - k[j - 1][0]);
    return yTop;
  });
}
/** Hydrangea Bends' heights: level along the first leg, then an even fall to the Cable Drop's top
 *  terrace along the driven line. */
// CRITIC VARIANT: the fall is carried by the straight legs; each bend's core falls at CORE_SHARE of the legs' rate
export let CORE_SHARE = 1;
export function setCoreShare(v: number) { CORE_SHARE = v; }
function hydrangeaHeights(t: Turtle, i0: number, i1: number) {
  const yTop = bayHeight(300, -80), yBot = bayHeight(t.pts[i1][0], t.pts[i1][1]);
  if (CORE_SHARE >= 1) {
    const hl = t.s[i1] - t.s[i0];
    return knots(t, i0, i1, [[0, yTop], [HAIRPIN_LEG / 2, yTop], [hl, yBot]]);
  }
  // weight each step by how straight it is: a step inside a bend (turning faster than 1 rad per 30 m) falls less
  const n = i1 - i0, wts: number[] = [0];
  for (let k = 1; k <= n; k++) {
    const i = i0 + k, a = t.pts[Math.max(i0, i - 1)], b = t.pts[i], c = t.pts[Math.min(i1, i + 1)];
    const h1 = Math.atan2(b[1] - a[1], b[0] - a[0]), h2 = Math.atan2(c[1] - b[1], c[0] - b[0]);
    let dh = Math.abs(h2 - h1); if (dh > Math.PI) dh = 2 * Math.PI - dh;
    const ds = t.s[i] - t.s[i - 1], ds2 = Math.max(1e-6, (t.s[Math.min(i1, i + 1)] - t.s[Math.max(i0, i - 1)]) / 2);
    const bend = dh / ds2 > 1 / 30;
    const flatLead = t.s[i] - t.s[i0] <= HAIRPIN_LEG / 2;
    wts.push(wts[k - 1] + (flatLead ? 0 : ds * (bend ? CORE_SHARE : 1)));
  }
  const tot = wts[n];
  return wts.map((w) => yTop + (yBot - yTop) * (w / tot));
}
const ground = (t: Turtle, i0: number, i1: number) => t.pts.slice(i0, i1 + 1).map(([x, z]) => bayHeight(x, z));
const level = (i0: number, i1: number, y: number) => new Array(i1 - i0 + 1).fill(y);

// ------------------------------------------------------------------ the shared city streets

export const WATERFRONT_Z = -605;
export const WATERFRONT_Y = 5;
/** the bridge: north anchorage, towers, south anchorage (z), deck height at the anchorages */
export const BRIDGE = { x: BRIDGE_X, north: -1700, northTower: -1530, southTower: -830, south: -660, deckY: 52, camber: 4 };
export const bridgeDeckY = (z: number) => {
  const t = (z - (BRIDGE.north + BRIDGE.south) / 2) / ((BRIDGE.south - BRIDGE.north) / 2);
  return BRIDGE.deckY + BRIDGE.camber * (1 - t * t);
};

/** Ridge Street (east along z = -80 to x = 300), Hydrangea Bends (the crooked street: three hairpins
 *  round an 18 m core, legs 38.7 m apart, dropping north down Lantern Hill), the Cable Drop (north
 *  down x = 300 over the terraces) to the plaza. Returns the point indices where each part starts. */
export const HAIRPIN_R = 18, HAIRPIN_LEG = 57, HAIRPIN_SPIRAL = { r: 40, deg: 20 };
export const DROP_END_Z = -545; // where the plaza corner (R 60) begins at the foot of the Cable Drop
export const PLAZA_R = 60;
/** Fort Hill Steps' bends (deg, both R300) and the sprint's finish line on the waterfront (x) */
export const STEPS_DEG = 14.4, SPRINT_FINISH_X = -40;
/** the reservoir loop's bulge: fillets R45 x 75 deg, 29 m straights, R45 round the end (188.9 m along
 *  the line, 293.6 m of road, 94.7 m to the side) */
export const RES_BULGE = { rf: 45, theta: 75, straight: 29, rh: 45, along: 188.89 };
function cityFinale(t: Turtle) {
  const ridge = t.pts.length - 1;
  // Ridge Street: east along z = -80, looping north round the Old Reservoir (the circuit's wing gate
  // glides straight across it), then on to Lantern Hill
  t.mark('ridge').fwd(RESERVOIR.x - RES_BULGE.along / 2 - t.x, 12);
  t.mark('reservoir');
  const wg = t.bulge(-1, RES_BULGE.rf, RES_BULGE.theta, RES_BULGE.straight, RES_BULGE.rh);
  t.mark('paintedRow').fwd(300 - t.x, 15);
  const hydrangea = t.pts.length - 1;
  const R = HAIRPIN_R, L = HAIRPIN_LEG, S = HAIRPIN_SPIRAL;
  // each hairpin: an R40 x 20 deg lead-in, the R18 core (140 deg) and an R40 x 20 deg lead-out, so
  // the steering winds on and off (legs 38.7 m apart centre to centre, 57 m straight between bends)
  const hairpin = (side: 1 | -1) => t.turn(S.r, side * S.deg, 3).turn(R, side * (180 - 2 * S.deg), 3).turn(S.r, side * S.deg, 3);
  t.mark('hydrangea').fwd(L / 2, 9);
  hairpin(-1); t.fwd(L, 9); // hairpin 1, left
  hairpin(1); t.fwd(L, 9); // hairpin 2, right
  hairpin(-1); // hairpin 3, left
  // quarter turn right (R40 then R20) onto the Cable Drop, which runs down x = 300 exactly
  t.fwd(L / 2 - S.r * Math.sin(S.deg * D) - 20 * (1 - Math.sin(S.deg * D)), 3).turn(S.r, S.deg, 3).turn(20, 90 - S.deg, 3);
  const drop = t.pts.length - 1;
  t.mark('cableDrop').fwd(t.z - DROP_END_Z, 5);
  return { ridge, hydrangea, drop, wg };
}

/** A ramp (framework addition): a fixed kicker that launches the wing for free, then a glide to a
 *  landing further along the same road. Same geometry fields as a wing gate (lip and landing,
 *  world x z), plus the kicker's size, the band of road it covers and the landmark kit it is. */
export interface RampDef extends WingGateDef {
  name: string;
  kit: 'drawbridge-leaf' | 'roadworks-plate';
  /** which part of the road the kicker covers (as seen driving onto it) */
  lane: 'full' | 'left' | 'right';
  kickLen: number; // m
  kickH: number; // m at the lip
}
/** The Drawbridge Leap: the double-leaf bascule over the ferry slip, both leaves raised 9 degrees
 *  (tips 1.7 m up, a 1 m gap between them): a crest with a gap, the same both ways. Stood in as a
 *  wing gate for the race checks: lip at the slip's middle, landing short of the canal bridge
 *  (circuit, westbound) or 110 m before the finish line (sprint, eastbound). */
export const DRAWBRIDGE_WEST: RampDef = { name: 'Drawbridge Leap', kit: 'drawbridge-leaf', lane: 'full', kickLen: SLIP.w / 2, kickH: 1.7, launch: [SLIP.x, -605], land: [-440, -605] };
export const DRAWBRIDGE_EAST: RampDef = { ...DRAWBRIDGE_WEST, land: [-150, -605] };

export interface BayRoute extends RouteDef {
  /** fixed ramps that launch the wing for free (framework addition) */
  ramps?: RampDef[];
  /** grade limit (rise/run) for this route's height pipeline (current pipeline: 0.13 everywhere) */
  maxGrade?: number;
  /** half width (m) of the height moving average along the road (current pipeline: 24) */
  heightWindow?: number;
  marks: Record<string, number>;
  turtle: Turtle;
}

/** Rounds the designed profile into long vertical curves before the game's own short smoothing:
 *  each point in [from, to) (m along the route) becomes a triangular average of the raw heights within
 *  +-window m along the road. The Cable Drop is left out, so its terraces keep their sharp crests. */
function presmooth(t: Turtle, ys: number[], zones: { from: number; to: number; window: number }[]) {
  const raw = ys.slice();
  for (let i = 0; i < ys.length; i++) {
    const z = zones.find((q) => t.s[i] >= q.from && t.s[i] < q.to);
    if (!z || z.window <= 0) continue;
    let sum = 0, cnt = 0;
    for (let j = i; j >= 0 && t.s[i] - t.s[j] <= z.window; j--) { const w = 1 - (t.s[i] - t.s[j]) / (z.window + 1); sum += raw[j] * w; cnt += w; }
    for (let j = i + 1; j < ys.length && t.s[j] - t.s[i] <= z.window; j++) { const w = 1 - (t.s[j] - t.s[i]) / (z.window + 1); sum += raw[j] * w; cnt += w; }
    ys[i] = sum / cnt;
  }
}

function assemble(t: Turtle, ys: number[]): RoutePoint[] {
  if (ys.length !== t.pts.length) throw new Error(`heights ${ys.length} != points ${t.pts.length}`);
  const out: RoutePoint[] = [];
  t.pts.forEach(([x, z], i) => {
    const l = out[out.length - 1];
    if (l && Math.hypot(l.x - x, l.z - z) < 2.5) return;
    out.push({ x: r1(x), z: r1(z), y: r1(ys[i]) });
  });
  return out;
}
/** The plaza corner and the waterfront after it: the ground, eased down to the waterfront's level. */
const easeToWaterfront = (yp: number[]) => yp.map((y, i) => Math.max(WATERFRONT_Y, Math.min(y, WATERFRONT_Y + Math.max(0, 6 - i * 0.4))));

// ------------------------------------------------------------------ the circuit

export function lanternCircuit(): BayRoute {
  const t = new Turtle(40, WATERFRONT_Z, 180 * D); // the start/finish line, facing west down the waterfront
  const ys: number[] = [];
  t.mark('waterfront').fwd(640, 20); // past the canal's drawbridge (x = -455) to x = -600
  t.mark('marinaCorner').turn(80, -90, 6); // left, R 80: west to south
  const wEnd = t.pts.length - 1;
  ys.push(...level(0, wEnd, WATERFRONT_Y));
  // Lagoon Rise: south up the Heights' north face past the Lagoon, then a long left (R 240) onto Ridge Street
  t.mark('lagoonRise').fwd(205, 15).mark('lagoonSweep').turn(240, -90, 8);
  const ridgeY = bayHeight(t.x, t.z);
  ys.push(...knots(t, wEnd, t.pts.length - 1, [[0, WATERFRONT_Y], [30, 6], [130, 14], [430, 42], [560, ridgeY - 0.4], [582, ridgeY]]).slice(1));
  const f = cityFinale(t);
  ys.push(...ridgeHeights(t, f.ridge, f.hydrangea).slice(1));
  ys.push(...hydrangeaHeights(t, f.hydrangea, f.drop).slice(1));
  const dropEnd = t.pts.length - 1;
  ys.push(...ground(t, f.drop, dropEnd).slice(1));
  t.mark('plaza').turn(PLAZA_R, -90, 6); // left, R 60, at the foot of the Cable Drop
  t.fwd(t.x - 40 - 20, 20); // back along the waterfront to 20 m before the line (the loop closes)
  ys.push(...easeToWaterfront(ground(t, dropEnd, t.pts.length - 1)).slice(1));
  const m = t.marks;
  presmooth(t, ys, [
    { from: m.lagoonRise - 60, to: m.ridge, window: 40 },
    { from: m.ridge, to: m.hydrangea, window: 22 },
    { from: m.hydrangea, to: m.cableDrop - 4, window: 10 },
    { from: m.plaza, to: t.len + 1, window: 12 },
  ]);
  const pts = assemble(t, ys);
  return {
    id: 'lantern', name: 'Lantern Hill Circuit', area: 'San Francisco: the waterfront, the Heights and Lantern Hill', theme: 'city', closed: true,
    points: pts, width: 11.5, barrier: 'concrete', checkpointSpacing: 300, minY: 4.5,
    // s on the westbound waterfront from x (the line is at x = 40)
    barrierZones: [
      { from: 0, to: 40 - (SLIP.x + 40), kind: 'none' }, // the promenade: kerbs, bollards, the start crowd
      { from: 40 - (SLIP.x + 40), to: 40 - (CANAL.x - 25), kind: 'guardrail' }, // the slip and canal drawbridges' railings
      { from: 40 - (CANAL.x - 25), to: m.lagoonRise + 40, kind: 'stone' }, // the marina's granite seawall parapet
      { from: m.lagoonRise + 40, to: m.ridge, kind: 'wood' }, // Lagoon Rise and Sweep: the park's white rail fence
      { from: m.ridge, to: m.paintedRow, kind: 'stone' }, // round the Old Reservoir: its brick parapet
      { from: m.paintedRow, to: m.hydrangea, kind: 'none' }, // Ridge Street past Painted Row: kerbs and street trees
      { from: m.hydrangea, to: m.cableDrop, kind: 'stone' }, // Hydrangea Bends: low garden walls
      { from: m.cableDrop, to: m.plaza, kind: 'concrete' }, // the Cable Drop: the race's striped blocks
      { from: m.plaza, to: t.len + 30, kind: 'none' }, // the plaza and the promenade back to the line
    ],
    driftZones: [
      { from: m.lagoonSweep, to: m.ridge, name: 'Lagoon Sweep' },
      { from: m.hydrangea, to: m.cableDrop + 10, name: 'Hydrangea Bends' },
    ],
    wingGates: [f.wg],
    ramps: [DRAWBRIDGE_WEST],
    maxGrade: 0.2, heightWindow: 9, marks: m, turtle: t,
  };
}

// ------------------------------------------------------------------ the sprint

export function foglineSprint(): BayRoute {
  // H. the headland road: west along the headland's south face from the viewpoint, round the head of
  // the Headland Gully (wing gate 1 glides straight across it), then a long left onto the bridge
  const t = new Turtle(-1080, -1940, 180 * D);
  t.mark('headland').fwd(-1080 - (-1300 + 94.5), 15);
  t.mark('gully');
  const wg1 = t.bulge(1, 45, 75, 29, 45); // bulges north (right of westbound), round the gully head
  t.fwd(t.x - -1530, 15).mark('bridgeBend').turn(110, -90, 8); // left, R 110: west to south
  t.fwd(BRIDGE.north - t.z, 15);
  const iBridge0 = t.pts.length - 1;
  t.mark('bridge').fwd(BRIDGE.south - BRIDGE.north, 20);
  const iBridge1 = t.pts.length - 1;
  t.mark('bridgeEnd').fwd(50, 10).mark('anchorageCorner').turn(110, -90, 8); // left, R 110: south to east
  t.fwd(-1330 - 94.5 - t.x, 15).mark('hollow');
  const wg2 = t.bulge(1, 45, 75, 29, 45); // bulges south (right of eastbound), round the Hollow's head
  // Fort Hill Steps: off the plateau to the marina on a long diagonal (a left and a right of R300),
  // three 13.6 % ramps between two level crossings; the crossings' downhill edges are the crests
  t.mark('landing2').fwd(40, 10);
  const iSteps = t.pts.length - 1;
  const th = STEPS_DEG * D, diag = (WATERFRONT_Z - t.z === 0 ? 0 : (Math.abs(WATERFRONT_Z - t.z) - 2 * 300 * (1 - Math.cos(th))) / Math.sin(th));
  t.mark('steps').turn(300, -STEPS_DEG, 8).fwd(diag, 15).turn(300, STEPS_DEG, 8);
  const iJoin = t.pts.length - 1;
  // the waterfront east, over the drawbridge, to the finish line (the road runs on 30 m past it)
  const WF_X0 = t.x;
  t.mark('waterfront').fwd(SPRINT_FINISH_X + 30 - t.x, 15);
  const iEnd = t.pts.length - 1;

  const ys: number[] = [];
  const m0 = t.marks, bulgeEnd = m0.gully + 293.6, sB = t.s[iBridge0];
  // the headland road, designed: 7-8 % down to the gully's lip, an easy fall round the gully's head
  // (the glide drops 19 m), out of the cutting into the long left, and eased onto the deck
  ys.push(...knots(t, 0, iBridge0, [[0, 115], [m0.gully - 14, 107], [m0.gully, 106], [m0.gully + 147, 100], [bulgeEnd, 90],
    [bulgeEnd + 24, 88.5], [m0.bridgeBend, 80], [m0.bridgeBend + 172.8, 64], [sB - 60, 56.4], [sB, bridgeDeckY(BRIDGE.north)]]));
  ys.push(...t.pts.slice(iBridge0 + 1, iBridge1 + 1).map(([, z]) => bridgeDeckY(z)));
  const yTop = bayHeight(t.pts[iSteps][0], t.pts[iSteps][1]);
  ys.push(...smoothedGround(t, iBridge1, iSteps, 40, 0.09, bridgeDeckY(BRIDGE.south), yTop).slice(1));
  const L = t.s[iJoin] - t.s[iSteps], drop = (yTop - WATERFRONT_Y) / 3;
  ys.push(...knots(t, iSteps, iJoin, [[0, yTop], [20, yTop], [130, yTop - drop], [175, yTop - drop], [285, yTop - 2 * drop], [330, yTop - 2 * drop], [440, WATERFRONT_Y], [L, WATERFRONT_Y]]).slice(1));
  ys.push(...level(iJoin, iEnd, WATERFRONT_Y).slice(1));
  const m = t.marks;
  presmooth(t, ys, [
    { from: 0, to: m.bridge + 60, window: 30 },
    { from: m.bridgeEnd - 60, to: m.steps + 10, window: 40 },
    { from: m.waterfront - 30, to: t.len + 1, window: 12 },
  ]);
  const pts = assemble(t, ys);
  return {
    id: 'fogline', name: 'Fogline Run', area: 'San Francisco: the headlands, the bridge, Fort Hill and the waterfront', theme: 'city', closed: false,
    points: pts, width: 12, barrier: 'concrete', checkpointSpacing: 330, minY: 4.5,
    // gate 1 is 98 m from a standing start: it asks 65 km/h, so it never shuts with 'Too slow' on the
    // run-up (Halvard's gate asks 72 km/h for a similar reason); the glide still flies at 101 km/h or more
    wingGates: [{ ...wg1, minSpeed: 18 }, wg2],
    barrierZones: [
      { from: 0, to: 60, kind: 'none' }, // the viewpoint: the grid on the open headland, the start crowd
      { from: 60, to: m.bridgeBend, kind: 'wood' }, // the headland road: timber posts and rail
      { from: m.bridgeBend, to: m.bridge, kind: 'stone' }, // the north approach: stone parapets
      { from: m.bridge, to: m.bridgeEnd, kind: 'guardrail' }, // the bridge: its own railing (landmark kit)
      { from: m.bridgeEnd, to: m.hollow, kind: 'stone' }, // the fort's bluff
      { from: m.hollow, to: m.steps, kind: 'wood' }, // round the Hollow: split-rail fence in the woods
      { from: m.steps, to: m.waterfront, kind: 'stone' }, // Fort Hill Steps: retaining walls
      { from: m.waterfront, to: m.waterfront + (CANAL.x - 25) - WF_X0, kind: 'stone' }, // the marina's seawall
      { from: m.waterfront + (CANAL.x - 25) - WF_X0, to: m.waterfront + (SLIP.x + 25) - WF_X0, kind: 'guardrail' }, // the two drawbridges
      { from: m.waterfront + (SLIP.x + 25) - WF_X0, to: t.len + 400, kind: 'none' }, // the finish promenade and the run-off
    ],
    driftZones: [
      { from: m.bridgeBend - 10, to: m.bridgeBend + 190, name: 'Fogline Bend' },
      { from: m.anchorageCorner - 10, to: m.anchorageCorner + 190, name: 'Anchorage Corner' },
    ],
    // past the finish line the waterfront carries on east under the clock tower to the plaza
    runoff: { stopAt: 220, legs: [{ len: 300, curv: 0, grade: 0 }] },
    ramps: [DRAWBRIDGE_EAST],
    maxGrade: 0.2, heightWindow: 9, marks: m, turtle: t,
  };
}
