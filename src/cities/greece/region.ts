// Helionisos ("Sun Island"): the Greece city's terrain. A drowned volcano: a C-shaped island rings
// a caldera bay that opens to the west, towards the sunset. The Akropolis rock and its town stand at
// the head of the bay (east), sheer caldera cliffs with a white village on top run along its north
// side, and a cliff-top temple stands on the cape at the west end of those cliffs.
//
// +x east, +z south, y up, sea level y = 0. Pure TS (no three.js), so world checks run in Node.
// Cost: one naturalHeight() is a spatial-hash lookup of ~20 coast segments plus 6 noise calls.

import { Simplex } from '../../core/rng';
import { clamp, lerp, smoothstep } from '../../core/math';

const noise = new Simplex(20261208);
const noise2 = new Simplex(4242);

export const SEA_LEVEL = 0;

// ---------------------------------------------------------------------------------------------
// The coast: one closed outline round the whole island, the caldera's shore included (the bay is the
// sea inside the C). Each control point carries the cliff width W there: metres from the waterline
// to where the land reaches its full inland height. Small W = sheer cliff (the caldera), large W =
// a gentle shore (the town quay, the outer beaches).
// ---------------------------------------------------------------------------------------------

/** [x, z, W] */
export type CoastPt = [number, number, number];

export const COAST: CoastPt[] = [
  // the cape (west tip of the north arm), then east along the caldera's north cliffs
  [-2105, -238, 70], [-2070, -192, 46], [-1990, -168, 40], [-1880, -186, 40], [-1790, -206, 40],
  // Icarus Cove: a narrow slot in the cliffs that the rim road goes round (the wing gate flies across it)
  [-1735, -230, 34], [-1708, -275, 30], [-1692, -325, 28], [-1686, -370, 28], [-1665, -394, 28],
  [-1635, -394, 28], [-1614, -370, 28], [-1608, -325, 28], [-1592, -275, 30], [-1565, -230, 34],
  [-1440, -238, 42], [-1290, -262, 44], [-1130, -276, 44], [-980, -274, 44], [-840, -258, 46],
  [-720, -236, 52], [-610, -205, 70],
  // the head of the bay: Kato Poli's beach and quay (low, gentle shore)
  [-505, -165, 110], [-420, -118, 120], [-356, -52, 90], [-336, 30, 70], [-344, 118, 70],
  [-372, 196, 80], [-430, 262, 90],
  // the south arm's inner shore: low hills, olive slopes
  [-560, 306, 110], [-760, 336, 120], [-980, 352, 120], [-1200, 366, 120], [-1400, 384, 110],
  [-1560, 410, 100], [-1660, 446, 90], [-1700, 500, 80], [-1670, 556, 100],
  // the outer south coast
  [-1500, 612, 140], [-1220, 664, 160], [-920, 702, 160], [-600, 740, 170], [-280, 756, 170],
  [40, 744, 170], [330, 690, 170],
  // the east coast
  [600, 560, 170], [830, 330, 170], [930, 30, 170], [900, -330, 170], [720, -690, 170],
  // the north coast
  [420, -1000, 170], [40, -1230, 170], [-460, -1380, 160], [-980, -1430, 150], [-1480, -1350, 140],
  [-1890, -1120, 120],
  // the outer west coast of the north arm: cliffs, but lower than the caldera's
  [-2190, -820, 90], [-2290, -540, 80], [-2270, -360, 70],
];

interface Seg { ax: number; az: number; bx: number; bz: number; wa: number; wb: number }

const SEG_STEP = 10; // m between dense coast samples
const CELL = 60; // spatial hash cell (m)
const REACH = 420; // distances beyond this are clamped (every profile has saturated by then)

function catmull(p0: number, p1: number, p2: number, p3: number, t: number) {
  const t2 = t * t, t3 = t2 * t;
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}

/** The coast as a dense closed polyline (Catmull-Rom through the control points). */
export const COAST_DENSE: [number, number, number][] = (() => {
  const out: [number, number, number][] = [];
  const m = COAST.length;
  for (let i = 0; i < m; i++) {
    const p0 = COAST[(i - 1 + m) % m], p1 = COAST[i], p2 = COAST[(i + 1) % m], p3 = COAST[(i + 2) % m];
    const n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / SEG_STEP));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      out.push([catmull(p0[0], p1[0], p2[0], p3[0], t), catmull(p0[1], p1[1], p2[1], p3[1], t), lerp(p1[2], p2[2], t)]);
    }
  }
  return out;
})();

const SEGS: Seg[] = COAST_DENSE.map((p, i) => {
  const q = COAST_DENSE[(i + 1) % COAST_DENSE.length];
  return { ax: p[0], az: p[1], bx: q[0], bz: q[1], wa: p[2], wb: q[2] };
});

const HASH = new Map<number, number[]>();
const key = (gx: number, gz: number) => gx * 73856093 ^ gz * 19349663;
for (let s = 0; s < SEGS.length; s++) {
  const g = SEGS[s];
  const x0 = Math.floor((Math.min(g.ax, g.bx) - REACH) / CELL), x1 = Math.floor((Math.max(g.ax, g.bx) + REACH) / CELL);
  const z0 = Math.floor((Math.min(g.az, g.bz) - REACH) / CELL), z1 = Math.floor((Math.max(g.az, g.bz) + REACH) / CELL);
  for (let gx = x0; gx <= x1; gx++) for (let gz = z0; gz <= z1; gz++) {
    const k = key(gx, gz);
    let a = HASH.get(k);
    if (!a) HASH.set(k, (a = []));
    a.push(s);
  }
}

/** Even-odd inside test against the dense outline, for points farther than REACH from the coast. */
function insideIsland(x: number, z: number) {
  let inside = false;
  for (const g of SEGS) {
    if ((g.az > z) !== (g.bz > z) && x < g.ax + ((z - g.az) * (g.bx - g.ax)) / (g.bz - g.az)) inside = !inside;
  }
  return inside;
}
const FAR_CELL = 40;
const farInside = new Map<number, boolean>();

/** Squared distance from (x, z) to segment g. */
function segD2(g: Seg, x: number, z: number) {
  const dx = g.bx - g.ax, dz = g.bz - g.az;
  const l2 = dx * dx + dz * dz;
  const t = l2 > 0 ? clamp(((x - g.ax) * dx + (z - g.az) * dz) / l2, 0, 1) : 0;
  const ex = x - g.ax - dx * t, ez = z - g.az - dz * t;
  return ex * ex + ez * ez;
}

// Per 30 m cell, only the segments that can be the nearest for some point in it (built lazily from
// the 60 m hash): those whose box distance to the cell is within the cell centre's nearest distance
// plus the half diagonal (and within REACH). The nearest segment is always kept, in the hash's
// order, so coast() returns exactly what a scan of the whole hash list returns.
const FINE_CELL = 30;
const NEAR_LISTS = new Map<number, Int32Array>();
const EMPTY = new Int32Array(0);
function nearList(gx: number, gz: number): Int32Array {
  const k = (gx + 100000) * 200000 + gz; // collision-free
  let l = NEAR_LISTS.get(k);
  if (l) return l;
  const all = HASH.get(key(Math.floor(gx / 2), Math.floor(gz / 2)));
  if (!all) { NEAR_LISTS.set(k, EMPTY); return EMPTY; }
  const x0 = gx * FINE_CELL, z0 = gz * FINE_CELL, cx = x0 + FINE_CELL / 2, cz = z0 + FINE_CELL / 2;
  let u = Infinity;
  for (const s of all) u = Math.min(u, segD2(SEGS[s], cx, cz));
  const lim = Math.min(Math.sqrt(u) + FINE_CELL * Math.SQRT1_2, REACH) + 1e-6;
  const keep: number[] = [];
  for (const s of all) {
    const g = SEGS[s];
    // distance from the cell's box to the segment's box: a lower bound on any point-to-segment distance
    const bx = Math.max(0, Math.min(g.ax, g.bx) - (x0 + FINE_CELL), x0 - Math.max(g.ax, g.bx));
    const bz = Math.max(0, Math.min(g.az, g.bz) - (z0 + FINE_CELL), z0 - Math.max(g.az, g.bz));
    if (bx * bx + bz * bz <= lim * lim) keep.push(s);
  }
  NEAR_LISTS.set(k, (l = Int32Array.from(keep)));
  return l;
}

const coastOut = { d: 0, w: 100 };
/** Signed distance to the coast (m, + on land, clamped to +-REACH) and the cliff width there. */
export function coast(x: number, z: number) {
  const list = nearList(Math.floor(x / FINE_CELL), Math.floor(z / FINE_CELL));
  let best = Infinity, bi = -1;
  for (let i = 0; i < list.length; i++) {
    const d2 = segD2(SEGS[list[i]], x, z);
    if (d2 < best) { best = d2; bi = list[i]; }
  }
  best = Math.sqrt(best);
  if (best <= REACH) {
    const g = SEGS[bi];
    const dx = g.bx - g.ax, dz = g.bz - g.az, l2 = dx * dx + dz * dz;
    const t = l2 > 0 ? clamp(((x - g.ax) * dx + (z - g.az) * dz) / l2, 0, 1) : 0;
    const bs = dx * (z - g.az) - dz * (x - g.ax); // side of the segment the point lies on
    coastOut.d = (bs < 0 ? 1 : -1) * best * ORIENT;
    coastOut.w = lerp(g.wa, g.wb, t);
    return coastOut;
  }
  const k = key(Math.floor(x / FAR_CELL), Math.floor(z / FAR_CELL));
  let ins = farInside.get(k);
  if (ins === undefined) farInside.set(k, (ins = insideIsland((Math.floor(x / FAR_CELL) + 0.5) * FAR_CELL, (Math.floor(z / FAR_CELL) + 0.5) * FAR_CELL)));
  coastOut.d = ins ? REACH : -REACH;
  coastOut.w = 160;
  return coastOut;
}
// which side of the outline is land depends on its winding: fix the sign once from a known land point
let ORIENT = 1;
{
  const probe = coast(-1150, -700); // on the north plateau, well inland
  if (probe.d < 0) ORIENT = -1;
}

// ---------------------------------------------------------------------------------------------
// The interior: how high the land is away from the shore (before the landmarks are cut in)
// ---------------------------------------------------------------------------------------------

/** Height of the caldera rim along the north cliffs, by x: low at the bay head, highest above the
 *  white village, falling to the cape. */
export function rimHeight(x: number) {
  let h = 98;
  h = lerp(h, 112, smoothstep(-800, -1150, x));
  h = lerp(h, 100, smoothstep(-1250, -1450, x));
  h = lerp(h, 74, smoothstep(-1450, -1800, x));
  h = lerp(h, 56, smoothstep(-1850, -2100, x));
  return h;
}

/** The east edge of the north plateau (the slope the Skala zigzag climbs): x of the edge at z. */
export const plateauEdgeX = (z: number) => -560 - 0.12 * (z + 220);

/** The olive valley's floor: a gentle trough from the bay head's beach north-east into the hills. */
export const VALLEY: [number, number, number][] = [
  // x, z, floor height
  [-400, -130, 3], [-330, -330, 14], [-270, -520, 30], [-230, -700, 46], [-210, -900, 58], [-200, -1120, 64],
];

const VSEG = VALLEY.slice(1).map(([bx, bz, by], i) => {
  const [ax, az, ay] = VALLEY[i];
  return { ax, az, ay, by, dx: bx - ax, dz: bz - az, l2: (bx - ax) ** 2 + (bz - az) ** 2 };
});
const valleyOut = { d: 0, y: 0 };
function valleyFloor(x: number, z: number) {
  let best = Infinity, fy = 0;
  for (const g of VSEG) {
    const t = clamp(((x - g.ax) * g.dx + (z - g.az) * g.dz) / g.l2, 0, 1);
    const d = Math.hypot(x - g.ax - g.dx * t, z - g.az - g.dz * t);
    if (d < best) { best = d; fy = lerp(g.ay, g.by, t); }
  }
  valleyOut.d = best; valleyOut.y = fy;
  return valleyOut;
}

/** Land height before the coast profile, the landmarks and the noise. */
export function interior(x: number, z: number) {
  // north plateau: the caldera rim, falling gently northwards to the outer coast
  const north = rimHeight(x) - 0.035 * Math.max(0, -330 - z) - 0.00002 * Math.max(0, -330 - z) ** 2;
  // hills east of the olive valley
  const east = 24 + 45 * smoothstep(-200, -800, z) + 0.02 * Math.max(0, x);
  // the plateau ends in a steep slope down to the valley (the Skala zigzag climbs it)
  const pe = plateauEdgeX(z);
  let h = lerp(east, north, smoothstep(pe + 110, pe - 10, x));
  // the town round the bay head and the Akropolis: low ground rising gently eastwards
  const town = 8 + 0.035 * Math.max(0, x + 340);
  h = lerp(h, town, smoothstep(-560, -380, x) * smoothstep(-320, -130, z) * smoothstep(680, 480, z));
  // the south arm: a low ridge of olive terraces
  const south = 24 + 14 * Math.exp(-(((z - 560) / 140) ** 2)) - 6 * smoothstep(-900, -1650, x);
  h = lerp(h, south, smoothstep(200, 380, z) * smoothstep(-380, -560, x));
  // the olive valley: a trough with terraced sides, cut into everything above
  const v = valleyFloor(x, z);
  const side = v.y + 0.0011 * v.d * v.d + 0.05 * v.d;
  h = Math.min(h, lerp(side, h, smoothstep(170, 300, v.d)));
  return h;
}

/** The Skala: the caldera wall at the bay's north-east corner is an even slope here (not a cliff),
 *  so the zigzag road can climb it from the old port to the plateau. Height rises with distance
 *  inland from the shore; benches flatten the two hairpins. */
export const SKALA = { east: -440, west: -790, fade: 55, base: 4, rise: 0.25, top: 86, topFade: 80 };
export const SKALA_BENCHES: { x: number; z: number; r: number; y: number }[] = [
  { x: -733, z: -362, r: 30, y: 34 }, // hairpin 1
  { x: -481, z: -400, r: 30, y: 59 }, // hairpin 2
];
function skalaRamp(x: number, z: number, h: number, d: number) {
  const k = smoothstep(SKALA.east + SKALA.fade, SKALA.east, x) * smoothstep(SKALA.west - SKALA.fade, SKALA.west, x);
  if (k <= 0 || d <= 0) return h;
  const full = (SKALA.top - SKALA.base) / SKALA.rise; // inland distance where the ramp meets the plateau
  let r = SKALA.base + SKALA.rise * Math.min(d, full) + 1.2 * noise2.fbm(x * 0.03, z * 0.03, 2);
  for (const b of SKALA_BENCHES) {
    const q = Math.hypot(x - b.x, z - b.z);
    if (q < b.r + 30) r = lerp(r, b.y, smoothstep(b.r + 30, b.r, q));
  }
  return lerp(h, lerp(r, h, smoothstep(full - 10, full + SKALA.topFade, d)), k);
}

// ---------------------------------------------------------------------------------------------
// Landmarks cut into the ground
// ---------------------------------------------------------------------------------------------

/** The Akropolis: a limestone mesa, sheer on its north and south faces, with long shoulders east
 *  (the climb onto it) and west (the descent from the Propylaia). */
export const ROCK = { x: 40, z: 40, a: 170, b: 86, top: 57, rot: -0.06 };

const rockOut = { r: 0, u: 0, v: 0 };
const ROCK_C = Math.cos(ROCK.rot), ROCK_S = Math.sin(ROCK.rot);
function rockDist(x: number, z: number) {
  const c = ROCK_C, s = ROCK_S;
  const dx = x - ROCK.x, dz = z - ROCK.z;
  // the outline wanders a little, so the rock never reads as a stadium
  const wob = 1 + 0.05 * noise2.noise(x * 0.012, z * 0.012) + 0.025 * noise2.noise(x * 0.04, z * 0.04);
  const u = (dx * c - dz * s) / ROCK.a / wob, v = (dx * s + dz * c) / ROCK.b / wob;
  rockOut.r = Math.pow(Math.pow(Math.abs(u), 4) + Math.pow(Math.abs(v), 4), 0.25); // superellipse
  rockOut.u = u; rockOut.v = v;
  return rockOut;
}

/** Beyond this from the rock's centre its talus has met the ground (r >= 3.6 there, see rockHeight). */
const ROCK_FAR2 = 950 * 950;
export function rockHeight(x: number, z: number, ground: number) {
  if ((x - ROCK.x) ** 2 + (z - ROCK.z) ** 2 > ROCK_FAR2) return ground;
  const q = rockDist(x, z);
  const ends = smoothstep(0.55, 0.95, Math.abs(q.u)); // the east and west shoulders
  const cliffW = lerp(15, 70, ends), talusW = lerp(55, 150, ends);
  const d = Math.max(0, (q.r - 1) * lerp(ROCK.b, ROCK.a, ends));
  const top = ROCK.top - 4 * smoothstep(0.3, -1, q.u) + 1.5 * noise2.fbm(x * 0.01, z * 0.01, 2);
  if (d <= 0) return Math.max(ground, top);
  const foot = lerp(0.42, 0.62, ends) * top; // where the cliff meets its talus
  const h = d < cliffW
    ? lerp(top, foot, Math.pow(smoothstep(0, cliffW, d), lerp(0.55, 1, ends)))
    : lerp(foot, ground, smoothstep(cliffW, cliffW + talusW, d));
  return Math.max(ground, h);
}

/** The Propylaia ramp: the ancient way up the Akropolis' west shoulder, an even 10% slope along the
 *  circuit's climb (the ground within halfW of the line is set to the ramp, blending out over blend). */
export const PROPYLAIA_RAMP = {
  pts: [[-246, 60], [-240, 0], [-214, -38], [-170, -48], [-110, -38], [-50, -27]] as [number, number][],
  y0: 27, y1: 53, halfW: 16, blend: 34,
};
const RSEG = PROPYLAIA_RAMP.pts.slice(1).map(([bx, bz], i) => {
  const [ax, az] = PROPYLAIA_RAMP.pts[i];
  return { ax, az, dx: bx - ax, dz: bz - az, l: Math.hypot(bx - ax, bz - az) };
});
const RAMP_TOTAL = RSEG.reduce((a, g) => a + g.l, 0);
const RAMP_REACH = PROPYLAIA_RAMP.halfW + PROPYLAIA_RAMP.blend;
const RAMP_BOX = (() => {
  const xs = PROPYLAIA_RAMP.pts.map((p) => p[0]), zs = PROPYLAIA_RAMP.pts.map((p) => p[1]);
  return [Math.min(...xs) - RAMP_REACH, Math.min(...zs) - RAMP_REACH, Math.max(...xs) + RAMP_REACH, Math.max(...zs) + RAMP_REACH];
})();
function rampCut(x: number, z: number, h: number) {
  if (x < RAMP_BOX[0] || z < RAMP_BOX[1] || x > RAMP_BOX[2] || z > RAMP_BOX[3]) return h;
  const r = PROPYLAIA_RAMP;
  let best = Infinity, sAt = 0, acc = 0;
  for (const g of RSEG) {
    const t = clamp(((x - g.ax) * g.dx + (z - g.az) * g.dz) / (g.l * g.l), 0, 1);
    const d = Math.hypot(x - g.ax - g.dx * t, z - g.az - g.dz * t);
    if (d < best) { best = d; sAt = acc + t * g.l; }
    acc += g.l;
  }
  if (best > RAMP_REACH) return h;
  const y = lerp(r.y0, r.y1, sAt / RAMP_TOTAL);
  return lerp(h, y, smoothstep(r.halfW + r.blend, r.halfW, best));
}

/** Flat platforms: the Parthenon's and the cape temple's. */
export const PLATFORMS: { x: number; z: number; r: number; y: number; blend: number }[] = [
  { x: 62, z: 76, r: 36, y: 60, blend: 12 }, // the Parthenon's terrace (CITY.md 4.1)
  { x: -1960, z: -258, r: 30, y: 66, blend: 30 }, // the Temple of Helios on the cape
];

/** The Agora dig: a rectangular pit south of the circuit (CITY.md 4.1). Inside the rectangle the
 *  ground is at most `y`, eased in over `blend` m. */
export const DIG = { x: 300, z: 304, w: 60, d: 40, y: 28, blend: 3 };
function digCut(x: number, z: number, h: number) {
  const ex = Math.abs(x - DIG.x) - DIG.w / 2, ez = Math.abs(z - DIG.z) - DIG.d / 2;
  const out = Math.max(ex, ez); // < 0 inside the rectangle
  if (out >= 0 || h <= DIG.y) return h;
  return lerp(h, Math.min(h, DIG.y), smoothstep(0, DIG.blend, -out));
}

/** The ancient theatre: a cone of seats cut into the Akropolis' south slope, the audience facing
 *  south over the start straight and the agora. */
export const THEATRE = { x: 18, z: 206, orchR: 12, caveaR: 62, y: 19, rake: 0.43, spread: 2.2 };

function theatreCut(x: number, z: number, h: number) {
  const t = THEATRE;
  const dx = x - t.x, dz = z - t.z;
  const r = Math.hypot(dx, dz);
  if (r > t.caveaR + 25) return h;
  // the seats rise northwards (towards -z), within +-spread/2 of north
  const off = Math.abs(Math.atan2(dx, -dz));
  const inSector = smoothstep(t.spread / 2 + 0.3, t.spread / 2, off);
  const seat = t.y + Math.max(0, r - t.orchR) * t.rake;
  const k = Math.max(inSector * smoothstep(t.caveaR + 22, t.caveaR, r), smoothstep(t.orchR + 14, t.orchR, r));
  return lerp(h, r <= t.orchR ? t.y : inSector > 0.5 ? seat : t.y, k);
}

// ---------------------------------------------------------------------------------------------
// Natural height
// ---------------------------------------------------------------------------------------------

/** The far islands on the horizon and the burnt islet in the bay's mouth: [x, z, radius, height] */
export const ISLETS: [number, number, number, number][] = [
  [-2560, 300, 170, 46], // Kaméni, the burnt islet in the mouth of the bay
  [-4700, -900, 900, 190], // a long island to the west, under the sunset
  [-3600, 2600, 700, 140], // south-west
  [800, 3300, 900, 230], // south-east
  [-5200, 1200, 420, 70],
];

export function naturalHeight(x: number, z: number): number {
  const c = coast(x, z);
  let h: number;
  if (c.d < 0) {
    h = -3 + Math.max(c.d * 0.22, -40);
    for (const [ix, iz, ir, ih] of ISLETS) {
      const d = Math.hypot(x - ix, z - iz) / ir;
      if (d < 1.4) h = Math.max(h, ih * Math.pow(Math.max(0, 1 - d), 1.6) * (1 + 0.25 * noise.fbm(x * 0.004, z * 0.004, 3)) - 4);
    }
    return h;
  }
  const t = clamp(c.d / c.w, 0, 1);
  const cliff = 1 - Math.pow(1 - t, 2.4);
  const inner = interior(x, z);
  h = lerp(-3, inner, cliff);
  // rolling ground inland, never on the cliff faces
  const inland = smoothstep(c.w * 0.8, c.w + 90, c.d);
  h += inland * (6 * noise.fbm(x * 0.0021, z * 0.0021, 3) + 1.2 * noise2.fbm(x * 0.02, z * 0.02, 2));
  h = skalaRamp(x, z, h, c.d);
  h = rockHeight(x, z, h);
  h = rampCut(x, z, h);
  h = theatreCut(x, z, h);
  for (const p of PLATFORMS) {
    const d = Math.hypot(x - p.x, z - p.z);
    if (d < p.r + p.blend) h = lerp(h, p.y, smoothstep(p.r + p.blend, p.r, d));
  }
  return digCut(x, z, h);
}

export type Biome = 'town' | 'caldera' | 'olive' | 'scrub' | 'beach' | 'rock';

/** What kind of land this is: drives ground colours and what grows. */
export function biomeAt(x: number, z: number): Biome {
  const c = coast(x, z);
  if (c.d < 14 && c.w > 60) return 'beach';
  // r < 1.05 needs the point within a * 1.05 * 1.075 (the widest wobble) of the rock's centre
  if ((x - ROCK.x) ** 2 + (z - ROCK.z) ** 2 < 200 * 200 && rockDist(x, z).r < 1.05) return 'rock';
  if (x > -420 && z > -200 && z < 420 && x < 420) return 'town';
  if (c.d < c.w + 10 && c.w < 60) return 'caldera';
  if (noise2.noise(x * 0.004, z * 0.004) > 0.15) return 'scrub';
  return 'olive';
}
