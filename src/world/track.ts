// Route building: spline road, banking, width, walls, ramp pads, checkpoints,
// racing line and speed profile. Pure TS (no three.js) so it runs in Node tests.

import type { Land } from '../cities/types';
import type { SkySweep } from '../render/tod';
import { clamp, lerp, smoothstep } from '../core/math';
import { rampAt, type CrowdSite, type RampHit, type RampSite, type RingSite } from './placements';
import { humpParts, humpProfile, type HumpDef } from './humps';

export type BarrierKind = 'guardrail' | 'stone' | 'concrete' | 'wood' | 'none';
/** A city's tag for the look of a route ('shrine', 'lake'...); the city's kit reads it. */
export type Theme = string;

export interface RoutePoint {
  x: number;
  z: number;
  /** absolute road height; omitted = follow the terrain */
  y?: number;
}

/** How rivals take a wing gate (WingGateDef.rivals). Absent, or any field left out: today's rules.
 *  Read from Stage 1 (W8; clearLane: W7). */
export interface GateRivals {
  /** the closest a rival may be to the lip when it is handed the gate (m, default 80) */
  nearest?: number;
  /** least time between two rivals handed the gate (s, default RIVAL_GATE_GAP: 8) */
  gap?: number;
  /** several rivals may be lined up for the gate at once (default false: one at a time) */
  stream?: boolean;
  /** with `stream`: least spacing between lined-up rivals (m, default 15) */
  queue?: number;
  /** rivals not committed to the gate leave the kicker's lane this far before the kicker's foot
   *  (kickFrom, GLIDE.kickLen before the lip; m, default 70, as gateWeight measures today) */
  clearLane?: number;
}

export interface WingGateDef {
  /** approximate world position where the ramp leaves the road */
  launch: [number, number];
  /** approximate world position of the landing zone */
  land: [number, number];
  /** the glide's target moved across the landing road (m, + = the road's right, Track.rx;
   *  default 0). Read from Stage 1 (W11). */
  landLat?: number;
  /** how far the glide turns onto the landing road's heading over its last quarter (0..1,
   *  default 0). Read from Stage 1 (W11). */
  flare?: number;
  /** how far before the lip the gate starts judging a car's line and speed ("Bad angle",
   *  "Too slow"; m, default 70). Read from Stage 1 (W12), which replaces that window. */
  judge?: number;
  /** how rivals take this gate (default: today's rules). Read from Stage 1 (W7, W8). */
  rivals?: GateRivals;
  /** m/s a car needs to open this gate (default GLIDE.minSpeed): a gate up a climb out of a
   *  slow corner can ask less */
  minSpeed?: number;
  /** optional chase-camera hint while gliding through this gate: turn the view by `yaw` radians
   *  (+ to the car's right) between glide fractions `from` and `to`, eased in and out */
  look?: GateLook;
  /** the glide's lowest apex above the straight lip-to-target line, in metres (default: only what
   *  the ground under the line needs, at least 5); still capped at GLIDE.maxApex */
  minApex?: number;
}

/** A gate's chase-camera hint (WingGateDef.look). */
export interface GateLook { yaw: number; from: number; to: number }

/** A stretch where drift points count double, in metres along the road (like barrierZones). */
export interface DriftZoneDef {
  from: number;
  to: number;
  name: string;
}

/** A stretch, in metres along the road, with its own barrier (RouteDef.barrierZones). */
export interface BarrierZoneDef {
  from: number;
  to: number;
  kind: BarrierKind;
  /** one side only: +1 the road's right (Track.rx), -1 its left (default: both sides).
   *  Read from Stage 1 (W3). */
  side?: 1 | -1;
  /** that side has no collision wall, so a car can leave the road there (default false). Never
   *  inferred from kind 'none': 'none' without `open` is still walled. Read from Stage 1 (W3). */
  open?: boolean;
  /** seconds of fall camera before the fade, for a car that falls off this zone (default 1.0).
   *  Read from Stage 1 (W4). */
  fallCamera?: number;
}

/** When a car that left the road counts as fallen (RouteDef.fall). Read from Stage 1 (W4). */
export interface FallRule {
  /** metres below the road at its nearest sample (default 6) */
  depth?: number;
  /** seconds the car must stay that low (default 0.5) */
  hold?: number;
  /** the fade's colour before the respawn (sRGB hex, default '#000000') */
  fade?: string;
}

/** Road lamps' pools of light on the asphalt after dark (RouteDef.lampZones).
 *  Read from Stage 2 (W23). */
export interface LampZone {
  from: number;
  to: number;
  /** metres between lamps */
  spacing: number;
  /** +1 the road's right, -1 its left, 0 both sides */
  side: 1 | -1 | 0;
  /** the pools' colour (sRGB hex; default CitySky.lamp, else today's amber) */
  colour?: string;
  /** side 0 only: the far side's lamps sit half a spacing along (default false) */
  stagger?: boolean;
}

/** A replay shot the director uses once, when the followed car passes `s` (RouteDef.setPieces).
 *  Read from Stage 2 (W24). */
export interface SetPiece {
  /** metres along the road */
  s: number;
  kind: 'tunnel' | 'crane' | 'glide' | 'low';
  /** the camera's side of the road: +1 right, -1 left (default: the director's choice) */
  side?: 1 | -1;
  /** a fixed camera position, world x, y, z (default: the kind's own placement) */
  at?: [number, number, number];
  /** where that camera looks, world x, y, z (default: the followed car) */
  look?: [number, number, number];
}

export interface RouteDef {
  id: string;
  name: string;
  area: string;
  /** the city the route belongs to (src/cities) */
  city: string;
  /** the city's land: the ground every builder stands things on */
  land: Land;
  theme: Theme;
  closed: boolean;
  points: RoutePoint[];
  width?: number;
  shoulder?: number;
  barrier: BarrierKind;
  wingGates?: WingGateDef[];
  /** ramps, glowing rings and crowd spots (src/world/placements.ts) */
  ramps?: RampSite[];
  rings?: RingSite[];
  crowds?: CrowdSite[];
  checkpointSpacing?: number;
  /** open routes: where the checkpoints stand (m along the road) instead of every checkpointSpacing,
   *  to keep them out of a set piece's frame (one in a glide shortcut moves past its landing) */
  checkpointsAt?: number[];
  /** minimum road height above the land's sea level (and its lakes) */
  minY?: number;
  /** zones, in metres along the road, that use a different barrier */
  barrierZones?: BarrierZoneDef[];
  /** how high (m) the road may stand above the ground on an earth bank before it becomes a
   *  bridge (default 7) */
  bridgeAbove?: number;
  /** wing charge (0..1) every car started with, when gates needed a charge. Unread: gates and
   *  ramps launch for free, so no route sets it */
  startWing?: number;
  /** stretches where drift points count double */
  driftZones?: DriftZoneDef[];
  /** when a car that left the road counts as fallen (default: FallRule's defaults).
   *  Read from Stage 1 (W4). */
  fall?: FallRule;
  /** road lamps after dark, at most 4 zones (default none). Read from Stage 2 (W23). */
  lampZones?: LampZone[];
  /** replay set pieces (default none). Read from Stage 2 (W24). */
  setPieces?: SetPiece[];
  /** the time trial's sky on this route (default: the route's first non-sunset event's sweep).
   *  Read from Stage 1 (W15). */
  ttSweep?: SkySweep;
  /** open routes: road that carries on past the old end, where finished cars stop (see RunoffDef) */
  runoff?: RunoffDef;
  /** how the run-off's far end is closed (default: by the theme, else trestles and blocks) */
  closure?: { style: 'trestle' | 'gate'; extras: ('blocks' | 'logs' | 'heap')[] };
  /** stretches where the terrain carve is shaped by the route (absent: the carve is unchanged) */
  carveZones?: CarveZoneDef[];
  /** humped bridges laid on the road after its heights are smoothed and grade-limited (src/world/
   *  humps.ts; default none: the heights are unchanged) */
  humps?: HumpDef[];
  /** stretches (m along the road) whose bridge the city dresses itself (an arch, an arcade): the
   *  road mesh draws no pillars inside them (default none) */
  dressedSpans?: { from: number; to: number; dress: string }[];
  /** steepest grade the height limiter allows (rise/run; default 0.13) */
  maxGrade?: number;
  /** half-width of the height smoothing window (m; default 24) */
  heightWindow?: number;
  /** the AI's planned speed cut (m/s) on downhill corners (radius under 70 m, grade under -4 %) and
   *  the 40 m before them, floored at 6 m/s (default 0: no cut) */
  downhillCut?: number;
  /** the grade under which a corner gets downhillCut (default -0.04: downhill only; 1: every corner) */
  cutGrade?: number;
}

/**
 * A stretch, in metres along the road, where the terrain carve is shaped by the route: a trench for
 * a cave, a sheer rock wall beside a ledge. Inside it the carve's flat half-width is at least `floor`
 * (the ground stays level with the road's edge out to there) and cuts rise to the land over `cutFade`
 * metres instead of the usual min(5 + 0.9 x height, 45). Both blend back to the usual carve over 10 m
 * past each end. `side` limits it to one side of the road (default both).
 */
export interface CarveZoneDef {
  from: number;
  to: number;
  floor?: number;
  cutFade?: number;
  side?: 'left' | 'right' | 'both';
}

/**
 * One leg of a run-off. Curvature and grade change linearly over the leg, from where the previous
 * leg left them (at the old road end: the road's own) to the leg's values; a value left out is held.
 */
export interface RunoffLeg {
  /** length along the road (m) */
  len: number;
  /** curvature at the end of the leg (1/km, + = turning right) */
  curv?: number;
  /** grade at the end of the leg (rise/run, + = uphill) */
  grade?: number;
}

/** level ground carried on past a run-off's end (m), before it meets the land (Track.terrainHeight) */
export const RUNOFF_APRON = 6;
/** the corner radius of that level apron (m) */
export const RUNOFF_APRON_ROUND = 3.5;

/**
 * Road built past an open route's old end, so finished cars have somewhere to stop. The race never
 * reaches it: the finish line, the race distance and every sample up to the old end are unchanged,
 * because the run-off is appended after the old road is built.
 */
export interface RunoffDef {
  legs: RunoffLeg[];
  /** metres past the finish line where the first finisher's centre comes to rest (game/finishStop.ts) */
  stopAt: number;
  /** barrier along the run-off (default: the barrier at the old end) */
  barrier?: BarrierKind;
  /** fill (m above the natural ground) past which a run-off sample counts as a bridge
   *  (default: the route's bridgeAbove); an embankment can be taller than the route's bridges */
  bridgeAbove?: number;
}

export interface Wall {
  x1: number; z1: number; x2: number; z2: number;
  /** unit normal pointing into the drivable area */
  nx: number; nz: number;
  y: number; // base height
  top: number; // height of the barrier above base
  /** set on holographic barrier segments: solid only while that gate is closed */
  gate?: number;
  /** set along a gate's landing gap, which has no rail so a glide can come in over the edge:
   *  solid to cars on the ground, so a slide can't carry them out through it */
  land?: number;
}

/** A wing gate: a kicker plate in the outer lane that rises only when the gate opens,
 *  a holographic barrier over the wall gap, and a straight glide across the cove. */
export interface WingGate {
  kickFrom: number; // sample index where the kicker starts rising
  launch: number; // sample index of the kicker lip
  land: number; // sample index of the landing zone centre
  side: 1 | -1; // edge the glide leaves by (+1 = right side of the road)
  inSide: 1 | -1; // edge of the landing road the glide arrives over
  latIn: number; // kicker band, as lateral offset times side
  latOut: number;
  kickH: number;
  /** lip centre and landing point (world) */
  start: [number, number, number];
  target: [number, number, number];
  bearing: number; // heading from lip to target
  span: number; // glide line length (m)
  apex: number; // glide apex above the straight lip-to-target line
  minSpeed: number; // m/s a car needs to open it
  /** the chase camera's hint while gliding (WingGateDef.look); absent = the default camera */
  look?: GateLook;
  /** the wall gap that the holographic barrier fills (launch side) */
  holo: { from: number; to: number };
  /** gap ranges in walls (sample index ranges and side) */
  gaps: { from: number; to: number; side: 1 | -1 }[];
}

/** Vertical glide profile over the lip-to-target line: 0 at both ends with flat tangents, 1 in the middle. */
export function glideShape(t: number) {
  const u = clamp(t, 0, 1);
  return 16 * u * u * (1 - u) * (1 - u);
}

export const GLIDE = {
  // m/s (86 km/h): an open gate stays open down to this, and opening one takes 2 m/s more
  // (94 km/h, Race.gateReason). A gate can ask less (WingGateDef.minSpeed)
  minSpeed: 24,
  maxApex: 16, // m above the lip-to-target line
  kickLen: 18, // m
  kickH: 1.15, // m
  maxHeadingError: 0.45, // rad between the car and the glide bearing
};

export interface GroundHit {
  y: number;
  nx: number; ny: number; nz: number;
  surface: 'asphalt' | 'gravel' | 'grass' | 'water' | 'ramp';
  onRoad: boolean; // inside the drivable corridor
  index: number;
  lat: number;
}

const DS = 2; // metres between road samples

function catmull(p0: number, p1: number, p2: number, p3: number, t: number) {
  const t2 = t * t, t3 = t2 * t;
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}

const RAMP_HIT: RampHit = { h: 0, slope: 0 };

export class Track {
  def: RouteDef;
  closed: boolean;
  n = 0;
  ds = DS;
  length = 0;
  // per-sample arrays
  x!: Float32Array; y!: Float32Array; z!: Float32Array;
  tx!: Float32Array; tz!: Float32Array; // horizontal unit tangent
  rx!: Float32Array; rz!: Float32Array; // horizontal unit right
  halfW!: Float32Array; // asphalt half width
  bank!: Float32Array; // radians, positive raises the left edge (tilts into right-hand turns)
  curv!: Float32Array; // signed curvature (1/m), positive = turning right
  grade!: Float32Array;
  bridge!: Uint8Array;
  lineOff!: Float32Array; // racing line lateral offset
  lineCurv!: Float32Array; // signed curvature of the racing line (1/m), positive = right
  lineHeading!: Float32Array; // heading of the racing line
  speed!: Float32Array; // target speed on the racing line (m/s)
  shoulder: number;
  walls: Wall[] = [];
  gates: WingGate[] = [];
  /** 0 = kicker flush with the road, 1 = fully raised (set by the race each frame) */
  kickRaise = new Float32Array(0);
  checkpoints: number[] = [];
  startIndex = 0;
  finishIndex = 0;
  /** the last sample the race uses: the old road end (n - 1 on closed routes and on open routes
   *  without a run-off). Samples after it are the run-off. */
  raceEnd = 0;
  /** the route's drift zones, and the one each sample lies in (-1 for none) */
  zones: DriftZoneDef[] = [];
  zoneAt = new Int8Array(0);
  /** carve zones per sample and side (index 2i left, 2i + 1 right): how far the level ground
   *  reaches past the usual edge, and the cut fade with its weight (0: the usual fade). Empty
   *  without RouteDef.carveZones. */
  private carveEdge = new Float32Array(0);
  private carveFade = new Float32Array(0);
  private carveW = new Float32Array(0);
  private grid = new Map<number, number[]>();
  private wallGrid = new Map<number, number[]>();
  private gridCell = 40;
  private wallCell = 16;

  constructor(def: RouteDef) {
    this.def = def;
    this.closed = def.closed;
    this.shoulder = def.shoulder ?? 2.6;
    this.build();
  }

  // ---------- building ----------

  private build() {
    const def = this.def;
    const pts = def.points;
    const m = pts.length;
    const ctrlY = pts.map((p) => p.y ?? Math.max(def.land.height(p.x, p.z), def.minY ?? 2.5));
    // dense polyline through control points
    const dense: number[] = [];
    const segs = this.closed ? m : m - 1;
    const get = (i: number) => {
      if (this.closed) return pts[((i % m) + m) % m];
      return pts[clamp(i, 0, m - 1)];
    };
    const getY = (i: number) => (this.closed ? ctrlY[((i % m) + m) % m] : ctrlY[clamp(i, 0, m - 1)]);
    for (let i = 0; i < segs; i++) {
      const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2);
      const segLen = Math.hypot(p2.x - p1.x, p2.z - p1.z);
      const steps = Math.max(4, Math.ceil(segLen / 0.5));
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        dense.push(
          catmull(p0.x, p1.x, p2.x, p3.x, t),
          catmull(getY(i - 1), getY(i), getY(i + 1), getY(i + 2), t),
          catmull(p0.z, p1.z, p2.z, p3.z, t),
        );
      }
    }
    if (!this.closed) dense.push(pts[m - 1].x, ctrlY[m - 1], pts[m - 1].z);
    // arc length resample (horizontal distance)
    const dn = dense.length / 3;
    const acc = new Float64Array(dn + 1);
    for (let i = 1; i < dn; i++) {
      acc[i] = acc[i - 1] + Math.hypot(dense[i * 3] - dense[(i - 1) * 3], dense[i * 3 + 2] - dense[(i - 1) * 3 + 2]);
    }
    let total = acc[dn - 1];
    if (this.closed) {
      total += Math.hypot(dense[0] - dense[(dn - 1) * 3], dense[2] - dense[(dn - 1) * 3 + 2]);
      acc[dn] = total;
    }
    const n = Math.floor(total / DS) + (this.closed ? 0 : 1);
    this.n = n;
    this.ds = this.closed ? total / n : DS;
    this.length = this.closed ? total : (n - 1) * DS;
    this.x = new Float32Array(n); this.y = new Float32Array(n); this.z = new Float32Array(n);
    let j = 0;
    for (let i = 0; i < n; i++) {
      const s = i * this.ds;
      while (j < dn - 1 && acc[j + 1] < s) j++;
      const a = j, b = this.closed ? (j + 1) % dn : Math.min(j + 1, dn - 1);
      const segL = (this.closed && j === dn - 1 ? total : acc[j + 1]) - acc[j];
      const f = segL > 0 ? clamp((s - acc[j]) / segL, 0, 1) : 0;
      this.x[i] = lerp(dense[a * 3], dense[b * 3], f);
      this.y[i] = lerp(dense[a * 3 + 1], dense[b * 3 + 1], f);
      this.z[i] = lerp(dense[a * 3 + 2], dense[b * 3 + 2], f);
    }
    // gentle Laplacian smoothing of the plan view removes kinks
    this.smoothXZ(3, 0.35);
    this.computeFrames();
    this.computeHeights();
    this.computeFrames();
    this.computeWidthAndBank();
    this.computeCarve();
    this.computeGates();
    this.computeWalls();
    this.computeCheckpoints();
    this.computeDriftZones();
    this.computeRacingLine();
    this.raceEnd = this.n - 1;
    this.appendRunoff();
    this.computeCarve();
    this.buildGrid();
  }

  /** Precomputes RouteDef.carveZones per sample (nothing without them). */
  private computeCarve() {
    const zones = this.def.carveZones;
    if (!zones || zones.length === 0) return;
    const n = this.n, BLEND = 10;
    this.carveEdge = new Float32Array(2 * n); this.carveFade = new Float32Array(2 * n); this.carveW = new Float32Array(2 * n);
    for (let i = 0; i < n; i++) {
      const s = i * this.ds, edge = this.halfW[i] + this.shoulder + 1.2;
      for (let k = 0; k < 2; k++) {
        let e = edge, w = 0, fade = 0;
        for (const z of zones) {
          if ((z.side === 'left' && k === 1) || (z.side === 'right' && k === 0)) continue;
          const zw = 1 - smoothstep(0, BLEND, Math.max(z.from - s, s - z.to, 0));
          if (zw <= 0) continue;
          if (z.floor !== undefined) e = Math.max(e, lerp(edge, Math.max(edge, z.floor), zw));
          if (z.cutFade !== undefined && zw > w) { w = zw; fade = z.cutFade; }
        }
        this.carveEdge[2 * i + k] = e - edge; this.carveW[2 * i + k] = w; this.carveFade[2 * i + k] = fade;
      }
    }
  }

  idx(i: number) {
    const n = this.n;
    if (this.closed) return ((i % n) + n) % n;
    return clamp(i, 0, n - 1);
  }

  /** idx() that never looks past the old road end: what racing (the AI's look-ahead) may see. */
  raceIdx(i: number) {
    if (this.closed) return this.idx(i);
    return clamp(i, 0, this.raceEnd);
  }

  private smoothXZ(iter: number, k: number) {
    const n = this.n;
    const tx = new Float32Array(n), tz = new Float32Array(n);
    for (let it = 0; it < iter; it++) {
      for (let i = 0; i < n; i++) {
        if (!this.closed && (i === 0 || i === n - 1)) { tx[i] = this.x[i]; tz[i] = this.z[i]; continue; }
        const a = this.idx(i - 1), b = this.idx(i + 1);
        tx[i] = lerp(this.x[i], (this.x[a] + this.x[b]) / 2, k);
        tz[i] = lerp(this.z[i], (this.z[a] + this.z[b]) / 2, k);
      }
      this.x.set(tx); this.z.set(tz);
    }
  }

  private computeFrames() {
    const n = this.n;
    this.tx = new Float32Array(n); this.tz = new Float32Array(n);
    this.rx = new Float32Array(n); this.rz = new Float32Array(n);
    this.curv = new Float32Array(n);
    this.grade = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const a = this.idx(i - 1), b = this.idx(i + 1);
      let dx = this.x[b] - this.x[a], dz = this.z[b] - this.z[a];
      const l = Math.hypot(dx, dz) || 1;
      dx /= l; dz /= l;
      this.tx[i] = dx; this.tz[i] = dz;
      // right of forward (dx, dz) in an x-east, z-south, y-up world
      this.rx[i] = -dz; this.rz[i] = dx;
      this.grade[i] = (this.y[b] - this.y[a]) / l;
    }
    for (let i = 0; i < n; i++) {
      const a = this.idx(i - 2), b = this.idx(i + 2);
      const ha = Math.atan2(this.tz[a], this.tx[a]);
      const hb = Math.atan2(this.tz[b], this.tx[b]);
      let dh = hb - ha;
      while (dh > Math.PI) dh -= 2 * Math.PI;
      while (dh < -Math.PI) dh += 2 * Math.PI;
      // heading measured from +x towards +z: increasing angle = turning right
      const dist = this.ds * (this.closed || (i > 1 && i < n - 2) ? 4 : 2);
      this.curv[i] = dh / dist;
    }
    // smooth curvature
    const c = new Float32Array(n);
    for (let it = 0; it < 4; it++) {
      for (let i = 0; i < n; i++) c[i] = (this.curv[this.idx(i - 1)] + this.curv[i] * 2 + this.curv[this.idx(i + 1)]) / 4;
      this.curv.set(c);
    }
  }

  private computeHeights() {
    const n = this.n;
    const minY = this.def.minY ?? 2.5;
    // moving-average smoothing (±24 m) then grade limiting
    const src = Float32Array.from(this.y);
    const w = Math.round((this.def.heightWindow ?? 24) / this.ds);
    for (let i = 0; i < n; i++) {
      let sum = 0, cnt = 0;
      for (let k = -w; k <= w; k++) {
        if (!this.closed && (i + k < 0 || i + k >= n)) continue;
        const wt = 1 - Math.abs(k) / (w + 1);
        sum += src[this.idx(i + k)] * wt;
        cnt += wt;
      }
      this.y[i] = Math.max(minY, sum / cnt);
    }
    const maxStep = (this.def.maxGrade ?? 0.13) * this.ds;
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 1; i < n; i++) this.y[i] = clamp(this.y[i], this.y[i - 1] - maxStep, this.y[i - 1] + maxStep);
      for (let i = n - 2; i >= 0; i--) this.y[i] = clamp(this.y[i], this.y[i + 1] - maxStep, this.y[i + 1] + maxStep);
    }
    for (const h of this.def.humps ?? []) {
      const i0 = this.nearestGlobal(h.at[0], h.at[1]);
      const w = Math.ceil(humpParts(h).half / this.ds);
      for (let k = -w; k <= w; k++) {
        const i = i0 + k;
        if (!this.closed && (i < 0 || i >= n)) continue;
        this.y[this.idx(i)] += humpProfile(Math.abs(k * this.ds), h);
      }
    }
    this.bridge = new Uint8Array(n);
    const bank = this.def.bridgeAbove ?? 7;
    for (let i = 0; i < n; i++) {
      const nat = this.def.land.height(this.x[i], this.z[i]);
      if (this.y[i] - nat > bank) this.bridge[i] = 1;
    }
    // close tiny bridge gaps so decks are continuous
    for (let i = 0; i < n; i++) {
      if (this.bridge[i]) continue;
      let l = -1, r = -1;
      for (let k = 1; k < 6; k++) { if (this.bridge[this.idx(i - k)]) { l = k; break; } }
      for (let k = 1; k < 6; k++) { if (this.bridge[this.idx(i + k)]) { r = k; break; } }
      if (l > 0 && r > 0) this.bridge[i] = 2;
    }
  }

  private computeWidthAndBank() {
    const n = this.n;
    const base = (this.def.width ?? 13) / 2;
    this.halfW = new Float32Array(n);
    this.bank = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const k = Math.abs(this.curv[i]);
      this.halfW[i] = base + clamp(k * 70, 0, 3); // corners get wider
      this.bank[i] = clamp(this.curv[i] * 5, -0.07, 0.07);
    }
    // smooth both
    const h = new Float32Array(n), b = new Float32Array(n);
    for (let it = 0; it < 8; it++) {
      for (let i = 0; i < n; i++) {
        h[i] = (this.halfW[this.idx(i - 1)] + this.halfW[i] + this.halfW[this.idx(i + 1)]) / 3;
        b[i] = (this.bank[this.idx(i - 1)] + this.bank[i] + this.bank[this.idx(i + 1)]) / 3;
      }
      this.halfW.set(h); this.bank.set(b);
    }
  }

  private computeGates() {
    this.gates = [];
    (this.def.wingGates ?? []).forEach((g) => {
      const iL = this.nearestGlobal(g.launch[0], g.launch[1]);
      const iT = this.nearestGlobal(g.land[0], g.land[1]);
      // the glide leaves over the outside of the turn that follows the lip
      let turn = 0;
      for (let k = 0; k < 30; k++) turn += this.curv[this.idx(iL + k)];
      const side: 1 | -1 = turn < 0 ? 1 : -1;
      const kickFrom = this.idx(iL - Math.round(GLIDE.kickLen / this.ds));
      const hw = this.halfW[iL];
      const latIn = hw * 0.12, latOut = hw + this.shoulder;
      const lip = this.pointAt(iL, side * (latIn + latOut) / 2);
      const y0 = lip.y + GLIDE.kickH;
      const tx = this.x[iT], ty = this.y[iT] + 0.2, tz = this.z[iT];
      const span = Math.hypot(tx - lip.x, tz - lip.z);
      const bearing = Math.atan2(tx - lip.x, tz - lip.z);
      const along = (t: number) => ({ x: lip.x + (tx - lip.x) * t, z: lip.z + (tz - lip.z) * t });
      // where the glide line leaves the road corridor after the lip, and joins it before the target
      let exitIdx = iL, enterIdx = iT, hint = iL;
      for (let t = 0; t <= 0.5; t += 1 / span) {
        const p = along(t);
        hint = this.nearestLocal(p.x, p.z, hint, 20);
        const pr = this.project(p.x, p.z, hint);
        if (Math.abs(pr.lat) > this.halfW[pr.a] + this.shoulder + 1.5) break;
        exitIdx = hint;
      }
      hint = iT;
      let inSide: 1 | -1 = 1;
      for (let t = 1; t >= 0.5; t -= 1 / span) {
        const p = along(t);
        hint = this.nearestLocal(p.x, p.z, hint, 20);
        const pr = this.project(p.x, p.z, hint);
        inSide = pr.lat >= 0 ? 1 : -1;
        if (Math.abs(pr.lat) > this.halfW[pr.a] + this.shoulder + 1.5) break;
        enterIdx = hint;
      }
      // apex high enough to keep 4 m over the terrain under the line (less near the lip and the landing)
      let apex = 5;
      for (let k = 2; k < 64; k++) {
        const t = k / 64;
        const p = along(t);
        const ground = Math.max(0, this.terrainHeight(p.x, p.z));
        const clearance = 0.4 + 3.6 * smoothstep(0.03, 0.3, Math.min(t, 1 - t));
        const need = ground + clearance - lerp(y0, ty, t);
        if (need > 0) apex = Math.max(apex, need / glideShape(t));
      }
      apex = Math.min(Math.max(apex, g.minApex ?? 0), GLIDE.maxApex);
      const extra = Math.ceil(8 / this.ds);
      const holo = { from: kickFrom, to: Math.max(exitIdx, iL) + extra };
      const gaps = [
        { from: holo.from, to: holo.to, side },
        { from: Math.min(enterIdx, iT) - extra * 2, to: iT + extra, side: inSide },
      ];
      this.gates.push({
        kickFrom, launch: iL, land: iT, side, inSide, latIn, latOut, kickH: GLIDE.kickH,
        start: [lip.x, y0, lip.z], target: [tx, ty, tz], bearing, span, apex, holo, gaps,
        minSpeed: g.minSpeed ?? GLIDE.minSpeed,
        ...(g.look ? { look: { ...g.look } } : {}),
      });
    });
    this.kickRaise = new Float32Array(this.gates.length);
  }

  /** Index distance from a to b going forward along the route (negative if behind on open routes). */
  forward(a: number, b: number) {
    if (!this.closed) return b - a;
    return ((b - a) % this.n + this.n) % this.n;
  }

  /** Signed index distance from a to b: the short way round on closed routes. */
  delta(a: number, b: number) {
    const d = this.forward(a, b);
    return this.closed && d > this.n / 2 ? d - this.n : d;
  }

  /** Height of a gate's kicker plate (fully raised) at sample a + f and lateral lat; 0 outside. */
  kickerHeight(g: WingGate, a: number, f: number, lat: number) {
    const len = this.forward(g.kickFrom, g.launch);
    const d = this.forward(g.kickFrom, a);
    if (d < 0 || d >= len) return 0;
    const sl = lat * g.side;
    if (sl < g.latIn - 0.4 || sl > g.latOut + 0.3) return 0;
    const t = (d + f) / len;
    const edge = smoothstep(g.latIn - 0.4, g.latIn + 0.6, sl);
    return g.kickH * t * t * edge;
  }

  inGap(i: number, side: 1 | -1) {
    for (const g of this.gates) for (const gp of g.gaps) {
      if (gp.side !== side) continue;
      if (this.closed) {
        const d = ((i - gp.from) % this.n + this.n) % this.n;
        if (d <= gp.to - gp.from) return true;
      } else if (i >= gp.from && i <= gp.to) return true;
    }
    return false;
  }

  barrierAt(i: number): BarrierKind {
    if (!this.closed && i > this.raceEnd) return this.def.runoff?.barrier ?? this.barrierAt(this.raceEnd);
    const s = i * this.ds;
    for (const z of this.def.barrierZones ?? []) if (s >= z.from && s <= z.to) return z.kind;
    return this.def.barrier;
  }

  /** Lateral distance of the wall from the centreline at sample i. */
  wallOffset(i: number) {
    return this.halfW[i] + this.shoulder + 0.4;
  }

  /** a wall segment along the road edge on one side, from sample a to b */
  private wallEdge(a: number, b: number, side: 1 | -1, extra: Partial<Wall> = {}) {
    const oa = this.wallOffset(a) * side, ob = this.wallOffset(b) * side;
    const x1 = this.x[a] + this.rx[a] * oa, z1 = this.z[a] + this.rz[a] * oa;
    const x2 = this.x[b] + this.rx[b] * ob, z2 = this.z[b] + this.rz[b] * ob;
    let nx = -(z2 - z1), nz = x2 - x1;
    const l = Math.hypot(nx, nz) || 1;
    nx /= l; nz /= l;
    // point the normal towards the centreline
    if (nx * (this.x[a] - x1) + nz * (this.z[a] - z1) < 0) { nx = -nx; nz = -nz; }
    const y = Math.min(this.y[a], this.y[b]) + Math.tan(this.bank[a]) * -oa;
    this.walls.push({ x1, z1, x2, z2, nx, nz, y, top: 1.25, ...extra });
  }

  private computeWalls() {
    this.walls = [];
    const n = this.n;
    const last = this.closed ? n : n - 1;
    const edge = (a: number, b: number, side: 1 | -1, extra: Partial<Wall> = {}) => this.wallEdge(a, b, side, extra);
    for (const side of [1, -1] as const) {
      for (let i = 0; i < last; i++) {
        const a = i, b = this.idx(i + 1);
        if (this.inGap(a, side) && this.inGap(b, side)) continue;
        edge(a, b, side);
      }
    }
    this.gates.forEach((g, gi) => {
      // holographic barriers: walls of any height while their gate is closed
      for (let i = g.holo.from; i < g.holo.to; i++) {
        const a = this.idx(i), b = this.idx(i + 1);
        edge(a, b, g.side, { y: Math.min(this.y[a], this.y[b]) - 2, top: 60, gate: gi });
      }
      // the landing gap: open to a glide, closed to cars on the ground
      const land = g.gaps[1];
      for (let i = land.from; i < land.to; i++) edge(this.idx(i), this.idx(i + 1), land.side, { land: gi });
    });
    this.hashWalls();
  }

  private hashWalls() {
    this.wallGrid.clear();
    this.walls.forEach((w, wi) => {
      const minx = Math.floor(Math.min(w.x1, w.x2) / this.wallCell), maxx = Math.floor(Math.max(w.x1, w.x2) / this.wallCell);
      const minz = Math.floor(Math.min(w.z1, w.z2) / this.wallCell), maxz = Math.floor(Math.max(w.z1, w.z2) / this.wallCell);
      for (let gx = minx; gx <= maxx; gx++) for (let gz = minz; gz <= maxz; gz++) {
        const k = gx * 73856093 ^ gz * 19349663;
        let arr = this.wallGrid.get(k);
        if (!arr) this.wallGrid.set(k, (arr = []));
        arr.push(wi);
      }
    });
  }

  /** Is sample i inside a glide shortcut (no checkpoints allowed there)? */
  inShortcut(i: number) {
    return this.shortcutAt(i) !== null;
  }

  /** The wing gate whose shortcut (from 6 samples before its lip to 6 past its landing) holds
   *  sample i, or null. */
  shortcutAt(i: number): WingGate | null {
    for (const g of this.gates) {
      const from = g.launch - 6, to = g.land + 6;
      if (this.closed && to < from) { if (i >= from || i <= to) return g; }
      else if (i >= from && i <= to) return g;
    }
    return null;
  }

  private computeCheckpoints() {
    const spacing = this.def.checkpointSpacing ?? 320;
    const step = Math.round(spacing / this.ds);
    this.checkpoints = [];
    if (this.closed) {
      this.startIndex = 0;
      this.finishIndex = 0;
      for (let i = step; i < this.n - step / 2; i += step) {
        let k = i;
        while (this.inShortcut(k) && k < this.n - 1) k++;
        if (k < this.n - step / 3) this.checkpoints.push(k);
      }
      this.checkpoints.push(0); // the line itself closes every lap
    } else {
      this.startIndex = Math.round(36 / this.ds);
      this.finishIndex = this.n - 1 - Math.round(30 / this.ds);
      const at = this.def.checkpointsAt?.map((s) => Math.round(s / this.ds));
      for (const i of at ?? []) {
        let k = i;
        while (this.inShortcut(k) && k < this.finishIndex - 1) k++;
        if (k > this.startIndex && k < this.finishIndex) this.checkpoints.push(k);
      }
      if (at) { this.checkpoints.push(this.finishIndex); return; }
      for (let i = this.startIndex + step; i < this.finishIndex - step / 2; i += step) {
        let k = i;
        while (this.inShortcut(k) && k < this.finishIndex - 1) k++;
        if (k < this.finishIndex - step / 3) this.checkpoints.push(k);
      }
      this.checkpoints.push(this.finishIndex);
    }
  }

  private computeDriftZones() {
    this.zones = this.def.driftZones ?? [];
    this.zoneAt = new Int8Array(this.n).fill(-1); // an Int8Array starts at 0, which would be zone 0 everywhere
    this.zones.forEach((z, k) => {
      for (let i = Math.ceil(z.from / this.ds); i <= Math.min(this.n - 1, Math.floor(z.to / this.ds)); i++) this.zoneAt[i] = k;
    });
  }

  private computeRacingLine() {
    const n = this.n;
    const off = new Float32Array(n);
    const px = new Float32Array(n), pz = new Float32Array(n);
    for (let it = 0; it < 220; it++) {
      for (let i = 0; i < n; i++) { px[i] = this.x[i] + this.rx[i] * off[i]; pz[i] = this.z[i] + this.rz[i] * off[i]; }
      for (let i = 0; i < n; i++) {
        if (!this.closed && (i < 2 || i > n - 3)) continue;
        const a = this.idx(i - 2), b = this.idx(i + 2);
        const mx = (px[a] + px[b]) / 2 - px[i], mz = (pz[a] + pz[b]) / 2 - pz[i];
        const d = mx * this.rx[i] + mz * this.rz[i];
        const lim = this.halfW[i] - 2.2;
        off[i] = clamp(off[i] + d * 0.5, -lim, lim);
      }
    }
    this.lineOff = off;
    // curvature of the line
    const k = new Float32Array(n);
    for (let i = 0; i < n; i++) { px[i] = this.x[i] + this.rx[i] * off[i]; pz[i] = this.z[i] + this.rz[i] * off[i]; }
    for (let i = 0; i < n; i++) {
      const a = this.idx(i - 3), b = this.idx(i + 3);
      const ax = px[i] - px[a], az = pz[i] - pz[a];
      const bx = px[b] - px[i], bz = pz[b] - pz[i];
      const cross = ax * bz - az * bx;
      const la = Math.hypot(ax, az), lb = Math.hypot(bx, bz), lc = Math.hypot(px[b] - px[a], pz[b] - pz[a]);
      k[i] = la * lb * lc > 1e-6 ? (2 * cross) / (la * lb * lc) : 0;
    }
    // speed profile (base grip 1.0; the AI scales it for weather and skill)
    const g = 9.81, mu = 1.05;
    const v = new Float32Array(n);
    for (let i = 0; i < n; i++) v[i] = Math.min(95, Math.sqrt((mu * g) / Math.max(Math.abs(k[i]), 1e-4)));
    const brake = 9.5, accel = 6;
    for (let pass = 0; pass < 2; pass++) {
      for (let i = n - 2 + (this.closed ? 1 : 0); i >= 0; i--) {
        const nxt = this.idx(i + 1);
        v[i] = Math.min(v[i], Math.sqrt(v[nxt] * v[nxt] + 2 * brake * this.ds));
      }
      for (let i = 1; i < n + (this.closed ? 1 : 0); i++) {
        const cur = this.idx(i), prv = this.idx(i - 1);
        v[cur] = Math.min(v[cur], Math.sqrt(v[prv] * v[prv] + 2 * accel * this.ds));
      }
    }
    const cut = this.def.downhillCut ?? 0;
    if (cut > 0) {
      const mark = new Uint8Array(n), pre = Math.round(40 / this.ds);
      for (let i = 0; i < n; i++) {
        if (Math.abs(this.curv[i]) > 1 / 70 && this.grade[i] < (this.def.cutGrade ?? -0.04)) {
          for (let j = -pre; j <= 0; j++) if (this.closed || i + j >= 0) mark[this.idx(i + j)] = 1;
        }
      }
      for (let i = 0; i < n; i++) if (mark[i]) v[i] = Math.max(6, v[i] - cut);
    }
    this.speed = v;
    this.lineCurv = k;
    const hd = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const a = this.idx(i - 1), b = this.idx(i + 1);
      hd[i] = Math.atan2(px[b] - px[a], pz[b] - pz[a]);
    }
    this.lineHeading = hd;
  }

  /**
   * Builds the run-off (RouteDef.runoff) past an open route's old end. Every sample up to the old end
   * (raceEnd) keeps its values bit for bit: the run-off's samples, walls and line are only appended.
   */
  private appendRunoff() {
    const ro = this.def.runoff;
    if (this.closed || !ro || !ro.legs.length) return;
    const K = this.n - 1, ds = this.ds;
    const total = ro.legs.reduce((a, l) => a + l.len, 0);
    const M = Math.round(total / ds);
    const N = K + 1 + M;
    const grow = <T extends Float32Array | Uint8Array | Int8Array>(a: T): T => {
      const b = new (a.constructor as new (n: number) => T)(N);
      b.set(a);
      return b;
    };
    this.x = grow(this.x); this.y = grow(this.y); this.z = grow(this.z);
    this.tx = grow(this.tx); this.tz = grow(this.tz); this.rx = grow(this.rx); this.rz = grow(this.rz);
    this.halfW = grow(this.halfW); this.bank = grow(this.bank); this.curv = grow(this.curv); this.grade = grow(this.grade);
    this.bridge = grow(this.bridge); this.lineOff = grow(this.lineOff); this.lineCurv = grow(this.lineCurv);
    this.lineHeading = grow(this.lineHeading); this.speed = grow(this.speed);
    this.zoneAt = grow(this.zoneAt);
    // curvature (1/m) and grade knots: each leg eases linearly from the last value to its own
    const ks = [0], kv = [this.curv[K]], kg = [this.grade[K]];
    for (const leg of ro.legs) {
      ks.push(ks[ks.length - 1] + leg.len);
      kv.push(leg.curv !== undefined ? leg.curv / 1000 : kv[kv.length - 1]);
      kg.push(leg.grade ?? kg[kg.length - 1]);
    }
    const knot = (s: number, v: number[]) => {
      let j = 1;
      while (j < ks.length - 1 && ks[j] < s) j++;
      return lerp(v[j - 1], v[j], clamp((s - ks[j - 1]) / (ks[j] - ks[j - 1]), 0, 1));
    };
    let h = Math.atan2(this.z[K] - this.z[K - 1], this.x[K] - this.x[K - 1]); // from +x towards +z
    let px = this.x[K], pz = this.z[K], py = this.y[K];
    const minY = this.def.minY ?? 2.5;
    for (let j = 1; j <= M; j++) {
      const sm = (j - 0.5) * ds, k = knot(sm, kv);
      const hm = h + (k * ds) / 2;
      px += Math.cos(hm) * ds; pz += Math.sin(hm) * ds;
      h += k * ds;
      // the road's lowest height (minY) is met on a sag curve (radius 1500 m), never as a kink
      const g = Math.max(knot(sm, kg), -Math.sqrt((2 * Math.max(0, py - minY)) / 1500));
      py = Math.max(minY, py + g * ds);
      const i = K + j;
      this.x[i] = px; this.y[i] = py; this.z[i] = pz;
      this.curv[i] = knot(j * ds, kv);
    }
    this.n = N;
    const base = (this.def.width ?? 13) / 2;
    for (let i = K + 1; i < N; i++) {
      const a = i - 1, b = Math.min(i + 1, N - 1);
      let dx = this.x[b] - this.x[a], dz = this.z[b] - this.z[a];
      const l = Math.hypot(dx, dz) || 1;
      dx /= l; dz /= l;
      this.tx[i] = dx; this.tz[i] = dz;
      this.rx[i] = -dz; this.rz[i] = dx;
      this.grade[i] = (this.y[b] - this.y[a]) / l;
      // width and bank settle from the old end's to the run-off's own over 30 m; the racing line
      // eases to the centre over 40 m
      const sr = (i - K) * ds, t = smoothstep(0, 30, sr);
      this.halfW[i] = lerp(this.halfW[K], base + clamp(Math.abs(this.curv[i]) * 70, 0, 3), t);
      this.bank[i] = lerp(this.bank[K], clamp(this.curv[i] * 5, -0.07, 0.07), t);
      this.lineOff[i] = this.lineOff[K] * (1 - smoothstep(0, 40, sr));
      this.lineCurv[i] = this.curv[i];
      this.zoneAt[i] = -1;
    }
    for (let i = K + 1; i < N; i++) {
      const a = i - 1, b = Math.min(i + 1, N - 1);
      const ax = this.x[a] + this.rx[a] * this.lineOff[a], az = this.z[a] + this.rz[a] * this.lineOff[a];
      const bx = this.x[b] + this.rx[b] * this.lineOff[b], bz = this.z[b] + this.rz[b] * this.lineOff[b];
      this.lineHeading[i] = Math.atan2(bx - ax, bz - az);
      // nothing races here; the profile just says "slow to a stop by the end"
      const vc = Math.sqrt((1.05 * 9.81) / Math.max(Math.abs(this.curv[i]), 1e-4));
      this.speed[i] = Math.min(95, vc, Math.sqrt(2 * 6 * (N - 1 - i) * ds));
    }
    // bridges, as computeHeights marks them: wherever the ground falls more than `bank` under the
    // run-off's road (a dip under its lowest height, minY, gets a short deck)
    const bank = ro.bridgeAbove ?? this.def.bridgeAbove ?? 7;
    for (let i = K + 1; i < N; i++) if (this.y[i] - this.def.land.height(this.x[i], this.z[i]) > bank) this.bridge[i] = 1;
    for (const side of [1, -1] as const) for (let i = K; i < N - 1; i++) this.wallEdge(i, i + 1, side);
    this.hashWalls();
  }

  private buildGrid() {
    this.grid.clear();
    for (let i = 0; i < this.n; i++) {
      const k = this.cellKey(this.x[i], this.z[i]);
      let arr = this.grid.get(k);
      if (!arr) this.grid.set(k, (arr = []));
      arr.push(i);
    }
  }

  private cellKey(x: number, z: number) {
    return Math.floor(x / this.gridCell) * 73856093 ^ Math.floor(z / this.gridCell) * 19349663;
  }

  // ---------- queries ----------

  /** Calls fn(i) for every sample within radius of (x, z), and possibly a few more. */
  forEachSampleNear(x: number, z: number, radius: number, fn: (i: number) => void) {
    const c = this.gridCell;
    const x0 = Math.floor((x - radius) / c), x1 = Math.floor((x + radius) / c);
    const z0 = Math.floor((z - radius) / c), z1 = Math.floor((z + radius) / c);
    for (let ix = x0; ix <= x1; ix++) for (let iz = z0; iz <= z1; iz++) {
      const arr = this.grid.get(ix * 73856093 ^ iz * 19349663);
      if (arr) for (const i of arr) fn(i);
    }
  }

  /** Nearest sample by searching the whole route (grid accelerated, exact). */
  nearestGlobal(x: number, z: number, y?: number): number {
    let best = -1, bestD = Infinity;
    const cell = this.gridCell;
    const gx = Math.floor(x / cell), gz = Math.floor(z / cell);
    const consider = (i: number) => {
      let d = (this.x[i] - x) ** 2 + (this.z[i] - z) ** 2;
      if (y !== undefined) d += Math.max(0, Math.abs(this.y[i] - y) - 4) ** 2 * 4;
      if (d < bestD) { bestD = d; best = i; }
    };
    for (let r = 0; r <= 10; r++) {
      for (let ix = gx - r; ix <= gx + r; ix++) {
        // walk only the ring's border cells
        const edge = ix === gx - r || ix === gx + r;
        for (let iz = gz - r; iz <= gz + r; iz += edge || r === 0 ? 1 : 2 * r) {
          const arr = this.grid.get(ix * 73856093 ^ iz * 19349663);
          if (arr) for (const i of arr) consider(i);
        }
      }
      // every sample not yet seen lies in ring r + 1 or further: at least r cells away
      if (best >= 0 && bestD <= (r * cell) ** 2) return best;
    }
    for (let i = 0; i < this.n; i++) consider(i);
    return best;
  }

  /** Nearest sample searching around a hint (for things moving along the road). */
  nearestLocal(x: number, z: number, hint: number, window = 14): number {
    let best = hint, bestD = Infinity;
    for (let k = -window; k <= window; k++) {
      const i = this.idx(hint + k);
      const d = (this.x[i] - x) ** 2 + (this.z[i] - z) ** 2;
      if (d < bestD) { bestD = d; best = i; }
    }
    return best;
  }

  /** Decompose a point into (sample index, fraction to next sample, lateral offset). */
  project(x: number, z: number, i: number) {
    const dx = x - this.x[i], dz = z - this.z[i];
    let along = (dx * this.tx[i] + dz * this.tz[i]) / this.ds;
    let a = i;
    if (along < 0 && (this.closed || i > 0)) { a = this.idx(i - 1); along += 1; }
    const b = this.idx(a + 1);
    const f = clamp(along, 0, 1);
    const cx = lerp(this.x[a], this.x[b], f), cz = lerp(this.z[a], this.z[b], f);
    const rx = lerp(this.rx[a], this.rx[b], f), rz = lerp(this.rz[a], this.rz[b], f);
    const lat = (x - cx) * rx + (z - cz) * rz;
    return { a, b, f, lat };
  }

  roadY(a: number, b: number, f: number, lat: number) {
    const bank = lerp(this.bank[a], this.bank[b], f);
    return lerp(this.y[a], this.y[b], f) - Math.tan(bank) * lat;
  }

  /** Terrain height including road carving (also used to build the terrain mesh). */
  terrainHeight(x: number, z: number, i?: number): number {
    const nat = this.def.land.height(x, z);
    const idx = i ?? this.nearestGlobal(x, z);
    if (idx < 0) return nat;
    const p = this.project(x, z, idx);
    const dist = Math.abs(p.lat);
    const e = this.n - 1;
    if (idx >= e - 1 && this.raceEnd < e) {
      // past the run-off's end the ground carries on level for a few metres, then meets the land
      // the way the road's own sides do, so the asphalt never ends on a raw edge over a drop
      const past = (x - this.x[e]) * this.tx[e] + (z - this.z[e]) * this.tz[e];
      if (past > 0) return this.endApron(nat, past, (x - this.x[e]) * this.rx[e] + (z - this.z[e]) * this.rz[e]);
    }
    const along = Math.hypot(x - lerp(this.x[p.a], this.x[p.b], p.f), z - lerp(this.z[p.a], this.z[p.b], p.f));
    if (along > Math.abs(p.lat) + 6) return nat; // beyond the end of an open route
    const road = this.halfW[p.a] + this.shoulder + 1.2;
    const roadY = this.roadY(p.a, p.b, p.f, clamp(p.lat, -road, road)) - 0.25;
    // a carve zone widens the level ground and steepens the cut beside it
    const c = this.carveEdge.length > 2 * p.a + 1 ? 2 * p.a + (p.lat > 0 ? 1 : 0) : -1;
    const edge = c >= 0 ? road + this.carveEdge[c] : road;
    const isBridge = this.bridge[p.a] || this.bridge[p.b];
    if (dist <= edge) {
      if (isBridge && nat < roadY - 1.5) return nat; // leave the valley under bridges
      return roadY;
    }
    const diff = Math.abs(nat - roadY);
    // fills drop away steeply (a road along a steep face keeps it); cuts lean back further
    let fade = nat < roadY ? Math.min(3 + diff * 0.3, 16) : Math.min(5 + diff * 0.9, 45);
    if (c >= 0 && nat >= roadY && this.carveW[c] > 0) fade = lerp(fade, this.carveFade[c], this.carveW[c]);
    const t = smoothstep(edge, edge + fade, dist);
    if (isBridge && nat < roadY) return nat;
    return lerp(roadY, nat, t);
  }

  /** The ground past the run-off's end, `past` metres beyond it and `lat` across: level with the
   *  road (as under it) for RUNOFF_APRON metres, then easing to the land as a fill or a cut does. */
  private endApron(nat: number, past: number, lat: number) {
    const e = this.n - 1;
    const edge = this.halfW[e] + this.shoulder + 1.2;
    const roadY = this.y[e] - Math.tan(this.bank[e]) * clamp(lat, -edge, edge) - 0.25;
    // the level apron's outline is a rectangle with rounded corners, so it never ends as a square plinth
    const round = RUNOFF_APRON_ROUND;
    const side = Math.max(0, Math.abs(lat) - edge + round), ahead = Math.max(0, past - RUNOFF_APRON + round);
    const dist = Math.hypot(side, ahead) - round;
    if (dist <= 0) return roadY;
    const diff = Math.abs(nat - roadY);
    // ahead of the end, an embankment of about 1:1.5 down to the land; beside it the road's own
    // sides, which fall steeper (keeping steep faces steep); round the corners, between the two
    const fill = lerp(Math.min(3 + diff * 0.3, 16), Math.min(4 + diff * 2.3, 50), smoothstep(0, 1, ahead / (side + ahead)));
    const fade = nat < roadY ? fill : Math.min(5 + diff * 0.9, 45);
    return lerp(roadY, nat, smoothstep(0, fade, dist));
  }

  ground(x: number, z: number, hint: number, out: GroundHit = { y: 0, nx: 0, ny: 1, nz: 0, surface: 'asphalt', onRoad: true, index: 0, lat: 0 }): GroundHit {
    const i = this.nearestLocal(x, z, hint, 10);
    const p = this.project(x, z, i);
    const corridor = this.halfW[p.a] + this.shoulder;
    out.nx = 0; out.ny = 1; out.nz = 0; out.surface = 'asphalt'; out.onRoad = true; out.index = i; out.lat = p.lat;
    const along = Math.hypot(x - lerp(this.x[p.a], this.x[p.b], p.f), z - lerp(this.z[p.a], this.z[p.b], p.f));
    const pastEnd = !this.closed && along > Math.abs(p.lat) + 3;
    if (Math.abs(p.lat) <= corridor + 0.6 && !pastEnd) {
      out.y = this.roadY(p.a, p.b, p.f, p.lat);
      out.surface = Math.abs(p.lat) <= this.halfW[p.a] ? 'asphalt' : 'gravel';
      // a raised kicker plate adds its ramp
      let kick = 0, kickSlope = 0;
      for (let gi = 0; gi < this.gates.length; gi++) {
        const raise = this.kickRaise[gi];
        if (raise <= 0) continue;
        const h = this.kickerHeight(this.gates[gi], p.a, p.f, p.lat);
        if (h > 0) {
          kick = h * raise;
          const h2 = this.kickerHeight(this.gates[gi], p.a, p.f + 0.25, p.lat);
          kickSlope = ((h2 - h) * raise) / (0.25 * this.ds);
          out.surface = 'ramp';
        }
      }
      // a kicker from the route's placements
      if (rampAt(this, p.a, p.f, p.lat, RAMP_HIT).h > 0) {
        kick = RAMP_HIT.h;
        kickSlope = RAMP_HIT.slope;
        out.surface = 'ramp';
      }
      out.y += kick;
      // normal from grade and bank
      const g = lerp(this.grade[p.a], this.grade[p.b], p.f) + kickSlope;
      const bank = lerp(this.bank[p.a], this.bank[p.b], p.f);
      const tx = this.tx[p.a], tz = this.tz[p.a];
      // tangent (tx, g, tz), right (rx, -tan(bank), rz)
      const rX = -tz, rY = -Math.tan(bank), rZ = tx;
      // n = right x tangent... choose ordering so ny > 0
      let nx = rY * tz - rZ * g;
      let ny = rZ * tx - rX * tz;
      let nz = rX * g - rY * tx;
      if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; }
      const l = Math.hypot(nx, ny, nz);
      out.nx = nx / l; out.ny = ny / l; out.nz = nz / l;
      return out;
    }
    out.onRoad = false;
    const h = this.terrainHeight(x, z, i);
    if (h < 0) {
      out.y = 0; out.surface = 'water';
      return out;
    }
    const e = 1.5;
    const hx = this.terrainHeight(x + e, z, i), hz = this.terrainHeight(x, z + e, i);
    const nx = -(hx - h) / e, nz = -(hz - h) / e;
    const l = Math.hypot(nx, 1, nz);
    out.y = h; out.nx = nx / l; out.ny = 1 / l; out.nz = nz / l;
    out.surface = 'grass';
    return out;
  }

  /** Walls near a point (indices into this.walls). */
  wallsNear(x: number, z: number): number[] {
    const gx = Math.floor(x / this.wallCell), gz = Math.floor(z / this.wallCell);
    const out: number[] = [];
    for (let ix = gx - 1; ix <= gx + 1; ix++) for (let iz = gz - 1; iz <= gz + 1; iz++) {
      const arr = this.wallGrid.get(ix * 73856093 ^ iz * 19349663);
      if (arr) for (const w of arr) if (!out.includes(w)) out.push(w);
    }
    return out;
  }

  /** Distance along the route from start to sample i (handles laps outside). */
  sAt(i: number) {
    return i * this.ds;
  }

  pointAt(i: number, lat = 0) {
    const k = this.idx(i);
    return {
      x: this.x[k] + this.rx[k] * lat,
      y: this.y[k] - Math.tan(this.bank[k]) * lat,
      z: this.z[k] + this.rz[k] * lat,
      heading: Math.atan2(this.tx[k], this.tz[k]),
    };
  }
}
