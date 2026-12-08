// New York (Driftwing GP world tour): the two race routes, the ramps and the rings.
// Same frame as nycLand.ts: +x east (Brooklyn), +z south (the harbour), y up, water at y = 0,
// origin at mid-span of the Granite Bridge on the race centreline. Headings are atan2(dx, dz)
// like Track.pointAt().heading: 0 = south, +pi/2 = east, -pi/2 = west, pi = north.

import type { RouteDef, RoutePoint, BarrierKind } from './nyTrack';
import { lerp, GRANITE, graniteDeckY } from './nycLand';

interface PathPt { x: number; z: number; y?: number; tag?: string }

class Path {
  pts: PathPt[] = [];
  constructor(x: number, z: number, y?: number, tag?: string) { this.pts.push({ x, z, y, tag }); }
  get last() { return this.pts[this.pts.length - 1]; }
  /** straight to (x, z), with intermediate points every `step` metres */
  line(x: number, z: number, y?: number, tag?: string, step = 45) {
    const a = this.last;
    const L = Math.hypot(x - a.x, z - a.z);
    const n = Math.max(1, Math.round(L / step));
    for (let k = 1; k < n; k++) this.pts.push({ x: lerp(a.x, x, k / n), z: lerp(a.z, z, k / n) });
    this.pts.push({ x, z, y, tag });
    return this;
  }
  /** circular arc round (cx, cz) to angle a1 (radians, x = cos, z = sin), points every ~step m */
  arc(cx: number, cz: number, a1: number, y?: number, tag?: string, step = 14) {
    const a = this.last;
    const r = Math.hypot(a.x - cx, a.z - cz);
    const a0 = Math.atan2(a.z - cz, a.x - cx);
    let da = a1 - a0;
    while (da > Math.PI) da -= 2 * Math.PI;
    while (da < -Math.PI) da += 2 * Math.PI;
    const n = Math.max(2, Math.round((Math.abs(da) * r) / step));
    for (let k = 1; k < n; k++) this.pts.push({ x: cx + r * Math.cos(a0 + (da * k) / n), z: cz + r * Math.sin(a0 + (da * k) / n) });
    this.pts.push({ x: cx + r * Math.cos(a1), z: cz + r * Math.sin(a1), y, tag });
    return this;
  }
  /** fill missing heights: linear in distance between anchored points; `fn` overrides where given */
  heights(fn?: (p: PathPt) => number | undefined): RoutePoint[] {
    const s: number[] = [0];
    for (let i = 1; i < this.pts.length; i++) s.push(s[i - 1] + Math.hypot(this.pts[i].x - this.pts[i - 1].x, this.pts[i].z - this.pts[i - 1].z));
    const ys = this.pts.map((p) => fn?.(p) ?? p.y);
    const anchors = ys.map((y, i) => (y !== undefined ? i : -1)).filter((i) => i >= 0);
    return this.pts.map((p, i) => {
      let y = ys[i];
      if (y === undefined) {
        const a = [...anchors].reverse().find((k) => k < i) ?? anchors[0];
        const b = anchors.find((k) => k > i) ?? anchors[anchors.length - 1];
        y = a === b ? ys[a]! : lerp(ys[a]!, ys[b]!, (s[i] - s[a]) / (s[b] - s[a]));
      }
      return { x: +p.x.toFixed(1), z: +p.z.toFixed(1), y: +y.toFixed(2) };
    });
  }
}

const D = Math.PI / 180;
const W = -Math.PI / 2, S = 0, E = Math.PI / 2, N = Math.PI;

/** Turn from the path's last point, heading `heading`, by `turn` rad (+ = right) on radius r.
 *  Returns the new heading. Right of heading h is (-cos h, sin h) in this frame. */
export function turn(p: Path, heading: number, turnBy: number, r: number, y?: number, tag?: string, step = 14) {
  const a = p.last;
  const rx = -Math.cos(heading), rz = Math.sin(heading);
  const s = turnBy > 0 ? 1 : -1;
  const cx = a.x + rx * r * s, cz = a.z + rz * r * s;
  const a0 = Math.atan2(a.z - cz, a.x - cx);
  p.arc(cx, cz, a0 + turnBy, y, tag, step); // a right turn increases atan2(z, x) here
  return heading - turnBy;
}

/** The two detours under the wing glides (the road a car takes when it misses the kicker). Both
 *  are street blocks: off the axis with a right-angle turn of radius 22, round the block, and
 *  back onto the axis the same way, so the junctions are no tighter than the game's other routes. */
function slipDetour(p: Path) {
  // Terminal Loop: round the head of the Ferry Slip on the land side (east)
  let h = turn(p, S, -Math.PI / 2, 22, 5.0, 'Terminal Loop: east along the slip');
  p.line(338, -275, 5.0);
  h = turn(p, h, Math.PI / 2, 30, 5.0, 'Terminal Loop: south past the ferry terminal');
  p.line(368, -185, 5.0);
  h = turn(p, h, Math.PI / 2, 30, 5.0, 'Terminal Loop: west along the slip');
  p.line(278, -155, 5.0);
  turn(p, h, -Math.PI / 2, 22, 5.0, 'Terminal Loop rejoins Wharf Road');
}
function lumenDetour(p: Path) {
  // the Bridge Street exit ramp: north off the viaduct, west along Cannon Street under the El at
  // street level, south into Lumen Square
  let h = turn(p, W, Math.PI / 2, 22, 18.2, 'exit ramp: north off the viaduct');
  p.line(-542, -60, 15.0);
  h = turn(p, h, -Math.PI / 2, 50, 8.2, 'Cannon Street, west');
  p.line(-628, -110, 5.5, 'Cannon Street: under the El (street level)');
  p.line(-688, -110, 5.5);
  h = turn(p, h, -Math.PI / 2, 50, 5.5, 'Lumen Lane, south');
  p.line(-738, -22, 5.5);
  turn(p, h, Math.PI / 2, 22, 5.5, 'into Lumen Square');
}

export interface Built { def: RouteDef; path: Path }

// ---------------------------------------------------------------------------------------------
// ROUTE 1: RAINLIGHT RUN (sprint): Ropewalk Wharf (Brooklyn) -> Wharf Road and the Ferry Slip ->
// the Quay -> Dock Street and the canal bascule -> the Granite Bridge -> the Lumen Leap -> Lumen Square
// ---------------------------------------------------------------------------------------------
export function buildRainlight(): Built {
  const p = new Path(560, -480, 5.5, 'road start (Ropewalk Street)');
  p.line(308, -480, 5.0, 'Ropewalk Street ends: the Ferry Landing sweep', 45);
  let h = turn(p, W, -Math.PI / 2, 52, 5.0, 'Wharf Road, south (river on the right, the Granite tower ahead)');
  p.line(256, -297, 5.0, 'slip gate: past the lip');
  slipDetour(p);
  // the Quay is a raised granite quay, 0.3 m above the wharf: where the sprint passes under its own
  // bridge deck the terrain may be matched to the deck sample above (Track.terrainHeight ignores y)
  // and return the natural 5.0 m, which then stays under this road instead of poking through it
  p.line(256, -100, 5.3, 'Ferry Slip landing');
  h = S;
  p.line(256, 114, 5.3, 'end of the Quay', 45);
  h = turn(p, h, -Math.PI / 2, 30, 5.0, 'Dock Street, east');
  p.line(408, 144, 5.0, 'the Jog');
  h = turn(p, h, Math.PI / 2, 28, 5.0);
  h = turn(p, h, -Math.PI / 2, 28, 5.2, 'end of the Jog');
  p.line(540, 200, 5.5, 'canal bascule: leaf hinge');
  p.line(580, 200, 5.5, 'BASCULE: lip (east bank)');
  p.line(760, 200, 5.5, 'end of Dock Street', 45);
  h = turn(p, h, -Math.PI / 2, 28, 6.4, 'Anchorage Road, north');
  p.line(788, 130, 8.2, 'the Anchorage Curve');
  h = turn(p, h, -Math.PI / 2, 130, 16.0, 'Granite approach (stone arches), heading west', 16);
  p.line(GRANITE.anchorX[1], 0, GRANITE.deckAnchorE, 'E anchorage', 45);
  p.line(GRANITE.towerX[1], 0, GRANITE.deckAtTower, 'E tower arch', 45);
  for (let x = 170; x >= -170; x -= 85) p.pts.push({ x, z: 0, y: graniteDeckY(x), tag: x === 0 ? 'mid-span (crown, 30 m)' : undefined });
  p.line(GRANITE.towerX[0], 0, GRANITE.deckAtTower, 'W tower arch');
  p.line(GRANITE.anchorX[0], 0, GRANITE.deckAnchorW, 'W anchorage');
  p.line(-520, 0, 20.5, 'LUMEN LEAP: lip', 44);
  lumenDetour(p);
  p.line(-880, 0, 5.5, 'FINISH (Lumen Square)');
  p.line(-910, 0, 5.5, 'race road end');
  void h;
  const def: RouteDef = {
    id: 'ny-rainlight', name: 'Rainlight Run', area: 'New York: Ropewalk Wharf to Lumen Square', theme: 'city', closed: false,
    points: p.heights(), width: 13, shoulder: 2.0, barrier: 'concrete', minY: 0.5, bridgeAbove: 6, checkpointSpacing: 320,
    wingGates: [
      { launch: [256, -326], land: [256, -100] },
      { launch: [-520, 0], land: [-760, 0], minSpeed: 22 },
    ],
    // today a gate needs a full wing (Race.gateReason) and the Ferry Slip gate comes 13 s in, before
    // any drift: start charged. (With the new free-gate rule this field no longer matters.)
    startWing: 1,
    driftZones: [], barrierZones: [], // filled in from the tags by verify.ts
    runoff: {
      stopAt: 360, barrier: 'concrete', legs: [
        { len: 90, curv: 0, grade: 0 },
        { len: 200, curv: 0, grade: 0.005 },
        { len: 110, curv: 1.2, grade: 0.005 },
        { len: 110, curv: 1.2, grade: 0 },
      ],
    },
  };
  return { def, path: p };
}

// ---------------------------------------------------------------------------------------------
// ROUTE 2: LUMEN LOOP (circuit): Lumen Square -> Lantern Avenue -> Clock Street (tow ramp) ->
// Iron Avenue under the El -> Pier Street (plate ramp) -> River Drive -> the Flyover -> Lumen Leap
// ---------------------------------------------------------------------------------------------
export function buildLumen(): Built {
  const p = new Path(-880, 0, 5.5, 'START / FINISH (Lumen Square)');
  p.line(-972, 0, 5.5, 'turn-in: Lantern Avenue');
  let h = turn(p, W, -Math.PI / 2, 28, 5.5, 'Lantern Avenue, south');
  p.line(-1000, 272, 6.1, 'end of Lantern Avenue', 50);
  h = turn(p, h, -Math.PI / 2, 28, 6.1, 'Clock Street, east');
  p.line(-945, 300, 6.1, 'tow ramp: foot');
  p.line(-905, 300, 6.0, 'TOW RAMP: lip');
  p.line(-668, 300, 5.7, 'turn-in: Iron Avenue', 45);
  h = turn(p, h, Math.PI / 2, 28, 5.6, 'Iron Avenue, south (under the El)');
  p.line(-640, 622, 5.4, 'end of Iron Avenue', 49);
  h = turn(p, h, -Math.PI / 2, 28, 5.4, 'Pier Street, east');
  p.line(-585, 650, 5.4, 'plate ramp: foot');
  p.line(-545, 650, 5.4, 'PLATE RAMP: lip');
  p.line(-282, 650, 5.2, 'turn-in: River Drive', 50);
  h = turn(p, h, -Math.PI / 2, 28, 5.1, 'River Drive, north (river on the right, no rail)');
  p.line(-254, 452, 5.0, 'the Flyover leaves the quay', 45);
  const fa = Math.acos(1 - 86 / 190); // the Flyover S moves the road 86 m west
  h = turn(p, h, -fa, 95, 8.0, 'the Flyover S');
  h = turn(p, h, fa, 95, 11.0, 'Flyover S done');
  p.line(-340, 92, 19.0, 'the Big Left', 45);
  h = turn(p, h, -Math.PI / 2, 92, 22.3, 'on the Granite approach, heading west');
  p.line(-520, 0, 20.5, 'LUMEN LEAP: lip', 44);
  lumenDetour(p);
  p.line(-840, 0, 5.5, 'grid');
  void h; void N;
  const def: RouteDef = {
    id: 'ny-lumen', name: 'Lumen Loop', area: 'New York: Lumen Square and the river', theme: 'city', closed: true,
    points: p.heights(), width: 14, shoulder: 2.0, barrier: 'concrete', minY: 0.5, bridgeAbove: 6, checkpointSpacing: 300,
    wingGates: [{ launch: [-520, 0], land: [-760, 0], minSpeed: 22 }],
    driftZones: [], barrierZones: [],
  };
  return { def, path: p };
}

// ---------------------------------------------------------------------------------------------
// ---------------------------------------------------------------------------------------------
// NEW TYPES this layout asks the framework / gameplay team for (proposals)
// ---------------------------------------------------------------------------------------------

/** A physical launch ramp on the road (launches the wing for free). */
export interface RampDef {
  id: string;
  name: string;
  kind: 'bascule' | 'tow-flatbed' | 'plate-ramp';
  /** metres along the road of the lip (the ramp runs `length` metres before it) */
  at: number;
  /** lip centre, world */
  lip: [number, number, number];
  /** heading of travel at the lip, atan2(dx, dz) */
  heading: number;
  /** ramp length along the road, lip height above the road, width across (m) */
  length: number; height: number; width: number;
  /** lateral centre (m, + = right of the road centre) */
  lat: number;
  /** where a clean flight comes down: metres along the road (a range of straight road) */
  landFrom: number; landTo: number;
  over: string;
}

/** A glowing ring in the air. */
export interface RingDef {
  id: string;
  name: string;
  centre: [number, number, number];
  /** the ring's axis (the way through it), atan2(dx, dz) */
  heading: number;
  radius: number;
  on: string;
}

/** Per-side barrier zone (proposal: today's barrierZones apply to both sides and 'none' keeps the
 *  physics wall). side: +1 = right of travel, -1 = left, omitted = both. */
export interface SideBarrierZone { from: number; to: number; kind: BarrierKind; side?: 1 | -1; note?: string }

/** Structure under the road (proposal): today any sample > bridgeAbove gets box pillars every
 *  24 m, which would plant pillars in the river under a suspension span. */
export interface StructureZone { from: number; to: number; kind: 'stone-arches' | 'suspended' | 'steel-viaduct' | 'bascule' | 'quay'; note?: string }

export { Path, W, S, E, N };
export type { RoutePoint };
