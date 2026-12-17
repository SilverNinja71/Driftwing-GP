// The bay city's shared places: every constant two packages use (the bridge, the landmarks, the
// waterfront, where nothing may grow, the kickers' flight zones, the sunset's sight line, Fort Hill's
// house strip) and `roadNear`, the distance to the nearer route. Pure TS (no three.js).

import { FOGLINE_POINTS, LANTERN_POINTS } from './points';
import type { RoutePoint } from '../../world/track';

/** The bridge over the strait (never named). Heights of the deck come from Fogline's samples. */
export const BRIDGE = {
  x: -1640,
  /** tower centres (z) and their Fogline stations */
  northZ: -1530, southZ: -830, northS: 1027, southS: 1727,
  /** anchorage gates (the road passes through them) */
  anchorN: -1700, anchorS: -660,
  /** main cables: x either side of the axis, the saddles' crest, the sag at mid-span */
  cableX: 13.5, saddleY: 153.8, sagY: 68.0, midZ: -1180,
  /** the dressed span on Fogline (road s) */
  from: 857, to: 1897,
} as const;

/** A landmark's footprint: centre, ground (y), size (w along x, d along z before yaw), height, yaw. */
export interface Landmark { x: number; z: number; y: number; w: number; d: number; h: number; yaw: number }
const L = (x: number, y: number, z: number, w: number, d: number, h: number, yaw = 0): Landmark => ({ x, y, z, w, d, h, yaw });

/** Every landmark's centre, ground and size (CITY.md 7.1 and 7.6). */
export const LM = {
  fort: L(-1640, 8.8, -750, 50, 80, 14),
  viewpoint: L(-1100, 117.5, -1959, 30, 12, 2),
  rotunda: L(-605, 13, -470, 43, 43, 38),
  campanile: L(130, 3.2, -655, 12, 12, 62),
  clockPier: L(130, 3.2, -705, 160, 120, 12),
  yachtClub: L(-910, 3.2, -740, 6, 18, 10),
  seaLions: L(-680, 0.3, -672, 40, 6, 0.6),
  turntable: L(300, 4, -632, 12, 12, 4),
  gatehouse: L(-195, 58.5, -40, 6, 6, 8),
  lantern: L(300, 88.4, -20, 4.6, 4.6, 14.5),
  lookout: L(650, 70.5, -330, 12, 12, 50),
  hotelA: L(352, 93, 338, 40, 25, 45),
  hotelB: L(408, 93, 318, 40, 25, 60),
  mast: L(-360, 259.1, 1360, 10, 10, 112.6),
  lighthouse: L(240, 34, -1460, 6, 6, 24.5),
  cellhouse: L(310, 38, -1460, 90, 25, 14),
  waterTower: L(380, 26, -1440, 10, 10, 30),
  operatorNE: L(-282, 5, -622, 6, 5.4, 9),
  operatorSW: L(-318, 7, -588, 6, 5.4, 9),
  canalBridge: L(-455, 5, -605, 16, 24, 9),
  paintedRow: L(18.5, 0, -103, 77, 19, 13.2),
  downtown: L(955, 0, 0, 390, 600, 180),
} satisfies Record<string, Landmark>;

/** The waterfront: the road along it, the seawall line, the marina and the piers. */
export const WATERFRONT = {
  roadZ: -605, seawallZ: -645, roadY: 5.0,
  marina: { x0: -910, x1: -430, z0: -805, z1: -645 },
  fingerPiers: [420, 540, 660, 780, 900],
  slip: { x0: -311, x1: -289, z: -605 },
  canal: { x: -455, z: -605 },
  /** harbour lights on the marina's mole heads */
  harbourRed: [-600, -805] as [number, number],
  harbourGreen: [-470, -805] as [number, number],
} as const;

export interface Rect { x0: number; x1: number; z0: number; z1: number }
export interface Circle { x: number; z: number; r: number }
export interface Ellipse { x: number; z: number; rx: number; rz: number }

/** Where no plant may grow (CITY.md 9.2); FORT_HILL_STRIP is tested separately. */
export const NO_SCATTER: { rects: Rect[]; circles: Circle[]; ellipses: Ellipse[] } = {
  rects: [
    { x0: -1670, x1: -1610, z0: -795, z1: -705 }, // the Brick Fort
    { x0: -1662, x1: -1618, z0: -1717, z1: -1683 }, // the north anchorage gate
    { x0: -1662, x1: -1618, z0: -677, z1: -643 }, // the south anchorage gate
    { x0: -1125, x1: -1075, z0: -1975, z1: -1943 }, // the viewpoint terrace
    { x0: -26, x1: 63, z0: -116, z1: -88 }, // Painted Row
  ],
  circles: [
    { x: -605, z: -470, r: 30 }, // the Rotunda
    { x: 300, z: -20, r: 25 }, // the lantern garden
    { x: 650, z: -330, r: 15 }, // the lookout
    { x: 300, z: -632, r: 20 }, // the turntable plaza
  ],
  ellipses: [{ x: -195.6, z: -80, rx: 51.75, rz: 40.25 }], // the Old Reservoir's basin
};

/** The flight zones of the routes' kickers (rampFlightZones, top 12 m): nothing overhead in them. */
export const FLIGHT_ZONES: Record<'fogline' | 'lantern', { from: number; to: number; top: number }[]> = {
  fogline: [{ from: 2875, to: 2995, top: 12 }],
  lantern: [{ from: 185, to: 305, top: 12 }, { from: 2665, to: 2785, top: 12 }],
};

/** The sunset's sight line: from the circuit's chase eye on the line to a point 63 m over the
 *  cables' sag at mid-span (Between the Towers). */
export const GAP_SIGHT = { eye: [47, 7.6, -605] as [number, number, number], target: [-1640, 131.0, -1180] as [number, number, number] };

/** Distance from a point to GAP_SIGHT's line (beyond the eye, toward the target), in metres. */
export function gapSightDistance(x: number, y: number, z: number): number {
  const [ex, ey, ez] = GAP_SIGHT.eye, [tx, ty, tz] = GAP_SIGHT.target;
  const dx = tx - ex, dy = ty - ey, dz = tz - ez;
  const l2 = dx * dx + dy * dy + dz * dz;
  const t = Math.max(0, ((x - ex) * dx + (y - ey) * dy + (z - ez) * dz) / l2);
  const px = ex + dx * t - x, py = ey + dy * t - y, pz = ez + dz * t - z;
  return Math.hypot(px, py, pz);
}

// ---------------------------------------------------------------- route polylines

interface Poly { x: Float64Array; z: Float64Array; s: Float64Array }
function poly(pts: RoutePoint[], closed: boolean): Poly {
  const n = pts.length + (closed ? 1 : 0);
  const x = new Float64Array(n), z = new Float64Array(n), s = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const p = pts[i % pts.length];
    x[i] = p.x; z[i] = p.z;
    if (i > 0) s[i] = s[i - 1] + Math.hypot(x[i] - x[i - 1], z[i] - z[i - 1]);
  }
  return { x, z, s };
}
let polys: { fogline: Poly; lantern: Poly } | null = null;
const routePolys = () => (polys ??= { fogline: poly(FOGLINE_POINTS, false), lantern: poly(LANTERN_POINTS, true) });

/** Distance from (x, z) to a polyline, and the polyline's s there. */
function polyNear(p: Poly, x: number, z: number, s0 = -Infinity, s1 = Infinity) {
  let best = Infinity, bs = 0;
  for (let i = 1; i < p.x.length; i++) {
    if (p.s[i] < s0 || p.s[i - 1] > s1) continue;
    const ax = p.x[i - 1], az = p.z[i - 1], dx = p.x[i] - ax, dz = p.z[i] - az;
    const l2 = dx * dx + dz * dz;
    const t = l2 > 0 ? Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
    const d = Math.hypot(ax + dx * t - x, az + dz * t - z);
    if (d < best) { best = d; bs = p.s[i - 1] + t * Math.sqrt(l2); }
  }
  return { d: best, s: bs };
}

/** Fort Hill Steps' house strip: Fogline s 2,650-3,050 (+4 m at each end), out to 40 m beyond the
 *  corridor + 4 m (52.6 m from the centreline). The ground paints it as city and nothing grows on it. */
export const FORT_HILL_STRIP = { from: 2650, to: 3050, ends: 4, reach: 52.6, box: { x0: -1120, x1: -700, z0: -700, z1: -500 } };
export function inFortHillStrip(x: number, z: number): boolean {
  const b = FORT_HILL_STRIP.box;
  if (x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1) return false;
  const f = FORT_HILL_STRIP;
  const r = polyNear(routePolys().fogline, x, z, f.from - f.ends - 60, f.to + f.ends + 60);
  return r.d < f.reach && r.s > f.from - f.ends && r.s < f.to + f.ends;
}

/** Whether (x, z) is somewhere no plant may grow (NO_SCATTER or Fort Hill's strip). */
export function noScatter(x: number, z: number): boolean {
  for (const r of NO_SCATTER.rects) if (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1) return true;
  for (const c of NO_SCATTER.circles) if ((x - c.x) ** 2 + (z - c.z) ** 2 < c.r * c.r) return true;
  for (const e of NO_SCATTER.ellipses) if (((x - e.x) / e.rx) ** 2 + ((z - e.z) / e.rz) ** 2 < 1) return true;
  return inFortHillStrip(x, z);
}

// ---------------------------------------------------------------- roadNear

/** roadNear's grid: 10 m cells over x -2,600..1,400, z -2,400..1,000, capped at 255 m. */
export const ROAD_GRID = { x0: -2600, z0: -2400, cell: 10, nx: 400, nz: 340, cap: 255 };
let grid: Uint8Array | null = null;

function buildRoadGrid(): Uint8Array {
  const { x0, z0, cell, nx, nz, cap } = ROAD_GRID;
  // nearest route point per cell, propagated from cells the polylines pass near (vector transform)
  const N = nx * nz;
  const px = new Float32Array(N).fill(NaN), pz = new Float32Array(N).fill(NaN), d = new Float32Array(N).fill(1e9);
  const seed = (x: number, z: number) => {
    const ci = Math.floor((x - x0) / cell), cj = Math.floor((z - z0) / cell);
    for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) {
      if (i < 0 || j < 0 || i >= nx || j >= nz) continue;
      const k = j * nx + i, cx = x0 + (i + 0.5) * cell, cz = z0 + (j + 0.5) * cell;
      const dd = Math.hypot(cx - x, cz - z);
      if (dd < d[k]) { d[k] = dd; px[k] = x; pz[k] = z; }
    }
  };
  const p = routePolys();
  for (const q of [p.fogline, p.lantern]) {
    for (let i = 1; i < q.x.length; i++) {
      const len = q.s[i] - q.s[i - 1], steps = Math.max(1, Math.ceil(len / 2));
      for (let k = 0; k <= steps; k++) {
        const t = k / steps;
        seed(q.x[i - 1] + (q.x[i] - q.x[i - 1]) * t, q.z[i - 1] + (q.z[i] - q.z[i - 1]) * t);
      }
    }
  }
  const relax = (k: number, n: number, cx: number, cz: number) => {
    if (Number.isNaN(px[n])) return;
    const ex = cx - px[n], ez = cz - pz[n], dd = Math.sqrt(ex * ex + ez * ez);
    if (dd < d[k]) { d[k] = dd; px[k] = px[n]; pz[k] = pz[n]; }
  };
  for (let pass = 0; pass < 2; pass++) {
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i, cx = x0 + (i + 0.5) * cell, cz = z0 + (j + 0.5) * cell;
      if (i > 0) relax(k, k - 1, cx, cz);
      if (j > 0) { relax(k, k - nx, cx, cz); if (i > 0) relax(k, k - nx - 1, cx, cz); if (i < nx - 1) relax(k, k - nx + 1, cx, cz); }
    }
    for (let j = nz - 1; j >= 0; j--) for (let i = nx - 1; i >= 0; i--) {
      const k = j * nx + i, cx = x0 + (i + 0.5) * cell, cz = z0 + (j + 0.5) * cell;
      if (i < nx - 1) relax(k, k + 1, cx, cz);
      if (j < nz - 1) { relax(k, k + nx, cx, cz); if (i < nx - 1) relax(k, k + nx + 1, cx, cz); if (i > 0) relax(k, k + nx - 1, cx, cz); }
    }
  }
  const g = new Uint8Array(N);
  for (let k = 0; k < N; k++) g[k] = Math.min(cap, Math.round(d[k]));
  return g;
}

/** Distance (m, capped at 255) from (x, z) to the nearer route's centreline, from a 10 m grid. */
export function roadNear(x: number, z: number): number {
  grid ??= buildRoadGrid();
  const { x0, z0, cell, nx, nz, cap } = ROAD_GRID;
  const i = Math.floor((x - x0) / cell), j = Math.floor((z - z0) / cell);
  if (i < 0 || j < 0 || i >= nx || j >= nz) return cap;
  return grid[j * nx + i];
}

/** The exact distance to the nearer route's centreline (tests compare roadNear with it). */
export function roadNearExact(x: number, z: number): number {
  const p = routePolys();
  return Math.min(polyNear(p.fogline, x, z).d, polyNear(p.lantern, x, z).d);
}
