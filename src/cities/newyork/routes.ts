// New York's two routes (CITY.md section 5). Rainlight Run is the sprint: Ropewalk Street's brick
// canyon (with the canyon plate), the Ferry Slip glide, the Quay under the bridge, the Belgian
// Block Bends, the canal bascule, the Anchorage Curve, the Granite Bridge and the Lumen Leap over
// the El into Lumen Square. Lumen Loop is the circuit: Lantern Avenue, the tow plates on Clock
// Street, Iron Avenue under the El, the steam plates on Pier Street, River Drive, the Flyover and
// the Leap every lap. Built with the prototype's Path (docs/cities/newyork/scripts/nycRoutes.ts).

import type { RouteDef, RoutePoint } from '../../world/track';
import type { SkySweep } from '../../render/tod';
import { lerp, smoothstep } from '../../core/math';
import { land, nyNaturalHeight } from './land';
import { GRANITE, graniteDeckY } from './places';

/** Every sprint road metre in the source documents is +250 here (CITY.md 5.1). */
export const SPRINT_SHIFT = 250;

interface PathPt { x: number; z: number; y?: number }

class Path {
  pts: PathPt[] = [];
  constructor(x: number, z: number, y?: number) { this.pts.push({ x, z, y }); }
  get last() { return this.pts[this.pts.length - 1]; }
  line(x: number, z: number, y?: number, step = 45) {
    const a = this.last;
    const L = Math.hypot(x - a.x, z - a.z);
    const n = Math.max(1, Math.round(L / step));
    for (let k = 1; k < n; k++) this.pts.push({ x: lerp(a.x, x, k / n), z: lerp(a.z, z, k / n) });
    this.pts.push({ x, z, y });
    return this;
  }
  arc(cx: number, cz: number, a1: number, y?: number, step = 14) {
    const a = this.last;
    const r = Math.hypot(a.x - cx, a.z - cz);
    const a0 = Math.atan2(a.z - cz, a.x - cx);
    let da = a1 - a0;
    while (da > Math.PI) da -= 2 * Math.PI;
    while (da < -Math.PI) da += 2 * Math.PI;
    const n = Math.max(2, Math.round((Math.abs(da) * r) / step));
    for (let k = 1; k < n; k++) this.pts.push({ x: cx + r * Math.cos(a0 + (da * k) / n), z: cz + r * Math.sin(a0 + (da * k) / n) });
    this.pts.push({ x: cx + r * Math.cos(a1), z: cz + r * Math.sin(a1), y });
    return this;
  }
  /** heights linear in distance between anchored points */
  heights(): RoutePoint[] {
    const s: number[] = [0];
    for (let i = 1; i < this.pts.length; i++) s.push(s[i - 1] + Math.hypot(this.pts[i].x - this.pts[i - 1].x, this.pts[i].z - this.pts[i - 1].z));
    const ys = this.pts.map((p) => p.y);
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

const W = -Math.PI / 2, S = 0;

/** Turn from the path's last point, heading `heading`, by `turnBy` rad (+ right) on radius r. */
function turn(p: Path, heading: number, turnBy: number, r: number, y?: number, step = 14) {
  const a = p.last;
  const rx = -Math.cos(heading), rz = Math.sin(heading);
  const sg = turnBy > 0 ? 1 : -1;
  const cx = a.x + rx * r * sg, cz = a.z + rz * r * sg;
  const a0 = Math.atan2(a.z - cz, a.x - cx);
  p.arc(cx, cz, a0 + turnBy, y, step);
  return heading - turnBy;
}

/** The Terminal Loop: round the head of the Ferry Slip (the road under the Slip glide). */
function slipDetour(p: Path) {
  let h = turn(p, S, -Math.PI / 2, 22, 5.0);
  p.line(338, -275, 5.0);
  h = turn(p, h, Math.PI / 2, 30, 5.0);
  p.line(368, -185, 5.0);
  h = turn(p, h, Math.PI / 2, 30, 5.0);
  p.line(278, -155, 5.0);
  turn(p, h, -Math.PI / 2, 22, 5.0);
}

/** The Leap's detour: the exit ramp north, Cannon Street west under the El, Lumen Lane south. */
function lumenDetour(p: Path) {
  let h = turn(p, W, Math.PI / 2, 22, 18.2);
  p.line(-542, -60, 15.0);
  h = turn(p, h, -Math.PI / 2, 50, 8.2);
  p.line(-628, -110, 5.5);
  p.line(-674, -110, 5.5);
  h = turn(p, h, -Math.PI / 2, 50, 5.5);
  p.line(-724, -22, 5.5);
  turn(p, h, Math.PI / 2, 22, 5.5);
}

/** Silver Noon (GAMEPLAY C6, ATMOSPHERE 6): the time trials' look on both routes: the city by day
 *  under a silver overcast, damp streets, a high sun that puts a flying car's shadow on the deck. */
const SILVER_NOON: SkySweep = { from: 12.0, to: 13.0, weather: [{ t: 0, wet: 0.35, rain: 0, cloud: 0.25, fog: 0.05 }], sunYaw: 0, baseCloud: 0.45 };

/** Bridge stretches whose supports New York draws itself (E10). */
export const DRESSED_SPANS: Record<'rainlight' | 'lumen', { from: number; to: number; dress: string }[]> = {
  rainlight: [
    { from: 1638, to: 1686, dress: 'newyork-bascule' },
    { from: 1946, to: 2386, dress: 'newyork-arches' },
    { from: 2386, to: 3130, dress: 'newyork-suspended' },
    { from: 3130, to: 3328, dress: 'newyork-arches' },
    { from: 3328, to: 3362, dress: 'newyork-bastion' },
    { from: 3362, to: 3484, dress: 'newyork-arches' },
  ],
  lumen: [
    { from: 1709, to: 2159, dress: 'newyork-trestle' },
    { from: 2159, to: 2277, dress: 'newyork-arches' },
    { from: 2277, to: 2311, dress: 'newyork-bastion' },
    { from: 2311, to: 2433, dress: 'newyork-arches' },
  ],
};

export function rainlightRun(): RouteDef {
  const p = new Path(810, -480, nyNaturalHeight(810, -480) + 0.2);
  p.line(560, -480, 5.5);
  p.line(308, -480, 5.0, 45);
  let h = turn(p, W, -Math.PI / 2, 52, 5.0);
  p.line(256, -297, 5.0);
  slipDetour(p);
  p.line(256, -100, 5.3);
  h = S;
  p.line(256, 114, 5.3, 45);
  h = turn(p, h, -Math.PI / 2, 30, 5.0);
  p.line(408, 144, 5.0);
  h = turn(p, h, Math.PI / 2, 28, 5.0);
  h = turn(p, h, -Math.PI / 2, 28, 5.2);
  p.line(540, 200, 5.5);
  p.line(580, 200, 5.5);
  p.line(760, 200, 5.5, 45);
  h = turn(p, h, -Math.PI / 2, 28, 6.4);
  p.line(788, 130, 8.2);
  h = turn(p, h, -Math.PI / 2, 130, 16.0, 16);
  p.line(GRANITE.anchorX[1], 0, GRANITE.deckAnchorE, 45);
  p.line(GRANITE.towerX[1], 0, GRANITE.deckAtTower, 45);
  for (let x = 170; x >= -170; x -= 85) p.pts.push({ x, z: 0, y: graniteDeckY(x) });
  p.line(GRANITE.towerX[0], 0, GRANITE.deckAtTower);
  p.line(GRANITE.anchorX[0], 0, GRANITE.deckAnchorW);
  p.line(-520, 0, 20.5, 44);
  lumenDetour(p);
  p.line(-880, 0, 5.5);
  p.line(-910, 0, 5.5);
  return {
    id: 'newyork-rainlight', name: 'Rainlight Run', area: 'New York: Ropewalk Wharf to Lumen Square',
    city: 'newyork', theme: 'wharf', closed: false, land,
    points: p.heights(), width: 13, shoulder: 2.0, barrier: 'concrete', minY: 0.5, bridgeAbove: 6, checkpointSpacing: 320,
    wingGates: [
      { launch: [256, -326], land: [256, -100], rivals: { gap: 1, stream: true } }, // the Ferry Slip
      { launch: [-520, 0], land: [-746, 0], minApex: 11.5, rivals: { gap: 1, stream: true } }, // the Lumen Leap, 10 m over the El
    ],
    driftZones: [
      { from: 1276, to: 1604, name: 'Belgian Block Bends' },
      { from: 1926, to: 2180, name: 'Anchorage Curve' },
    ],
    barrierZones: [
      { from: 1122, to: 1316, kind: 'guardrail' },
      { from: 1634, to: 1686, kind: 'guardrail' },
      { from: 1976, to: 2408, kind: 'stone' },
      { from: 2408, to: 3108, kind: 'guardrail' },
      { from: 3108, to: 3494, kind: 'stone' },
    ],
    ramps: [
      { s: 236, kind: 'kicker', style: 'plate' }, // the canyon plate
      { s: 1680, kind: 'kicker', len: 30, h: 2.5, flight: 70, style: 'plate' }, // the bascule's leaf
    ],
    rings: [
      { ramp: 0, t: 0.5 }, // the Canyon Ring
      { gate: 0, t: 0.5 }, // the Slip Ring, beside the ferry
      { gate: 1, t: 0.53 }, // the Lumen Ring, over the El
    ],
    crowds: [
      { x: 303, z: -215, size: 0.6 }, // the ferry's top deck
      { x: 508, z: 0, size: 0.5 }, // the market under the Brooklyn arches
      { x: -760, z: 35, size: 1 }, // the Leap's landing crowd
    ],
    dressedSpans: DRESSED_SPANS.rainlight,
    ttSweep: SILVER_NOON,
    runoff: {
      stopAt: 360, barrier: 'concrete', legs: [
        { len: 90, curv: 0, grade: 0 },
        { len: 200, curv: 0, grade: 0.005 },
        { len: 110, curv: 1.2, grade: 0.005 },
        { len: 110, curv: 1.2, grade: 0 },
      ],
    },
  };
}

export function lumenLoop(): RouteDef {
  const p = new Path(-880, 0, 5.5);
  p.line(-972, 0, 5.5);
  let h = turn(p, W, -Math.PI / 2, 28, 5.5);
  p.line(-1000, 272, 6.1, 50);
  h = turn(p, h, -Math.PI / 2, 28, 6.1);
  p.line(-945, 300, 6.1);
  p.line(-905, 300, 6.0);
  p.line(-668, 300, 5.7, 45);
  h = turn(p, h, Math.PI / 2, 28, 5.6);
  p.line(-640, 622, 5.4, 49);
  h = turn(p, h, -Math.PI / 2, 28, 5.4);
  p.line(-585, 650, 5.4);
  p.line(-545, 650, 5.4);
  p.line(-282, 650, 5.2, 50);
  h = turn(p, h, -Math.PI / 2, 28, 5.1);
  p.line(-254, 452, 5.0, 45);
  const fa = Math.acos(1 - 86 / 190); // the Flyover's S moves the road 86 m west
  h = turn(p, h, -fa, 95, 8.0);
  h = turn(p, h, fa, 95, 11.0);
  p.line(-340, 92, 19.0, 45);
  h = turn(p, h, -Math.PI / 2, 92, 22.3);
  p.line(-520, 0, 20.5, 44);
  lumenDetour(p);
  p.line(-840, 0, 5.5);
  // where the Flyover's Big Left merges onto the Manhattan approach (x -432..-340, z < 18), ease
  // its height onto the sprint's deck so the two roads meet level
  const points = p.heights().map((q) => {
    if (q.x > -440 && q.x < -330 && q.z > 0 && q.z < 18) {
      const deck = graniteDeckY(Math.max(q.x, -300)) + Math.min(0, q.x + 300) * (4.5 / 220);
      const w = smoothstep(18, 4, q.z);
      return { ...q, y: +(q.y! + (Math.max(q.y!, deck) - q.y!) * w).toFixed(2) };
    }
    return q;
  });
  return {
    id: 'newyork-lumen', name: 'Lumen Loop', area: 'New York: Lumen Square and the river',
    city: 'newyork', theme: 'avenue', closed: true, land,
    points, width: 14, shoulder: 2.0, barrier: 'concrete', minY: 0.5, bridgeAbove: 6, checkpointSpacing: 330,
    wingGates: [{ launch: [-520, 0], land: [-746, 0], minApex: 11.5, rivals: { gap: 1, stream: true } }], // the Lumen Leap
    driftZones: [
      { from: 350, to: 460, name: 'Clock Corner' },
      { from: 690, to: 802, name: 'Iron Corner' },
      { from: 1689, to: 2199, name: 'The Flyover' },
      { from: 2290, to: 2651, name: 'Cannon Street' },
    ],
    barrierZones: [
      { from: 1474, to: 1675, kind: 'guardrail' },
      { from: 1675, to: 2189, kind: 'concrete' },
      { from: 2189, to: 2443, kind: 'stone' },
    ],
    ramps: [
      { s: 490, kind: 'kicker', len: 9, h: 1.4, w: 8, lat: 0, flight: 70, style: 'plate' }, // the tow-truck plates
      { s: 1176, kind: 'kicker', len: 10, h: 1.6, flight: 70, style: 'plate' }, // the steam-main plates
    ],
    rings: [
      { gate: 0, t: 0.53 }, // the Lumen Ring
      { ramp: 1, t: 0.35, r: 3 }, // the Steam Ring, in steam column #13
    ],
    crowds: [
      { s: 250, side: -1, size: 0.6 }, // Lantern Avenue's theatre crowd
      { x: -760, z: 35, size: 1 }, // the landing crowd
    ],
    dressedSpans: DRESSED_SPANS.lumen,
    ttSweep: SILVER_NOON,
  };
}

export const ROUTES: Record<string, () => RouteDef> = { 'newyork-rainlight': rainlightRun, 'newyork-lumen': lumenLoop };
export const ROUTE_ORDER = ['newyork-rainlight', 'newyork-lumen'];
