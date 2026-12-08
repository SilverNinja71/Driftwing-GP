// Sundown Mesas (the Wild West city): one height function for the whole region.
// +x is east, +z is south, y is up, metres (the game's convention). There is no sea: the lowest
// ground is the river at the bottom of Sundown Gorge (76-80 m), so the sea plane at y = 0 is
// always hidden (the city should switch it off anyway).
// Pure TS (no three.js) so the layout checks run in Node.

import { Simplex } from '/home/user/driftwing-gp/src/core/rng';
import { clamp, lerp, smoothstep } from '/home/user/driftwing-gp/src/core/math';

const nA = new Simplex(18490124); // broad swells
const nB = new Simplex(1869); // outlines, ledges, erosion
const nC = new Simplex(5150); // badlands rills

// ---------------------------------------------------------------- data the builders reuse

/** Goldspur: the town site is levelled to the street (120 m). Main Street runs north-south on x = 0. */
export const TOWN = { x: -15, z: 30, rx: 300, rz: 340, y: 120 };

/** A flat-topped mesa or butte: a superellipse cap with a sheer caprock cliff and a talus apron. */
export interface Mesa {
  name: string;
  x: number; z: number;
  /** half extents of the flat top (m) and its rotation (rad, about y) */
  rx: number; rz: number; rot: number;
  /** absolute height of the top (m) */
  top: number;
  /** height of the sheer caprock cliff below the rim (m); the rest is talus */
  cliff: number;
  /** horizontal reach of the talus apron beyond the cliff foot (m) */
  talus: number;
  /** superellipse exponent: 2 = ellipse, 4 = rounded box */
  p?: number;
}

export const MESAS: Mesa[] = [
  // the great mesa north of everything: fills the view up Main Street and up the gorge
  { name: 'Broken Bow Mesa', x: -700, z: -1650, rx: 820, rz: 330, rot: 0.08, top: 268, cliff: 90, talus: 260, p: 3 },
  // the Reef: the long rock wall the Last Chance Tunnel goes through; it joins Broken Bow Mesa
  { name: 'Last Chance Reef', x: -1352, z: -880, rx: 105, rz: 560, rot: 0.04, top: 214, cliff: 48, talus: 90, p: 3.2 },
  // south of town: the anvil-topped butte the circuit swings past
  { name: 'Anvil Butte', x: -230, z: 700, rx: 120, rz: 70, rot: -0.3, top: 196, cliff: 46, talus: 120, p: 2.6 },
  // west bench, north of the arch: a low mesa that frames the gorge's far side
  { name: 'Redhorse Mesa', x: -2050, z: -1150, rx: 260, rz: 190, rot: -0.2, top: 214, cliff: 44, talus: 150, p: 3 },
  // horizon: east and north-east of town
  { name: 'Saddleback Mesa', x: 1550, z: -1250, rx: 520, rz: 260, rot: 0.35, top: 232, cliff: 60, talus: 220, p: 3 },
  { name: 'Lone Chimney Butte', x: 1150, z: 200, rx: 70, rz: 60, rot: 0.6, top: 228, cliff: 70, talus: 110, p: 2.4 },
  { name: 'Teapot Butte', x: 2350, z: 950, rx: 160, rz: 120, rot: -0.2, top: 210, cliff: 50, talus: 160, p: 2.8 },
  // horizon: south and south-west, past the badlands
  { name: 'Coffer Mesa', x: -1200, z: 1900, rx: 700, rz: 300, rot: -0.15, top: 236, cliff: 70, talus: 240, p: 3.2 },
  { name: 'Sentinel Butte', x: 600, z: 1750, rx: 110, rz: 90, rot: 0.2, top: 250, cliff: 90, talus: 130, p: 2.6 },
  // horizon: far north and north-west (in the far terrain ring)
  { name: 'High Table', x: -300, z: -3400, rx: 1300, rz: 500, rot: 0.05, top: 330, cliff: 110, talus: 320, p: 3.4 },
  { name: 'Blackhat Mesa', x: -3300, z: -2300, rx: 520, rz: 380, rot: 0.3, top: 250, cliff: 80, talus: 260, p: 3 },
];

/** Sundown Gorge: a sheer slot cut by the river, north to south. Centre line from upstream, the
 *  half width at the rim at each point, and the water level (falls downstream). */
export const GORGE = {
  pts: [
    [-1600, -1800], [-1605, -1500], [-1615, -1250], [-1630, -1000], [-1642, -860], [-1646, -740],
    [-1649, -670], [-1650, -600], [-1650, -560], [-1652, -500], [-1668, -380], [-1710, -220],
    [-1780, -40], [-1850, 160], [-1900, 380], [-1925, 650], [-1930, 1000],
  ] as [number, number][],
  // the Narrows (36) carry the road bridge; the leap crosses where the slot opens out again (50)
  w: [62, 58, 54, 50, 46, 44, 36, 46, 50, 55, 60, 64, 68, 70, 74, 76, 78],
  waterTop: 78, waterBottom: 78, // one level: the river is a deep, slow ribbon (the framework's WaterBody has one level)
};

/** The Sundown Flats: a dead-level dry lake west of the gorge. */
export const PLAYA = { x: -4300, z: -520, rx: 1500, rz: 1200, y: 104 };

/** The railway's bed: x, z, rail-top height. Straight-ish lines, gentle curves, a grade of at
 *  most 3.5 % (a narrow-gauge mining line; heights from scripts/rail-heights.ts). `kind` per point says what carries the line from that point to the next. */
export type RailKind = 'grade' | 'notch' | 'trestle';
export const RAILWAY: { x: number; z: number; y: number; kind: RailKind }[] = [
  { x: 4200, z: -330, y: 118.1, kind: 'grade' },
  { x: 2400, z: -280, y: 118.7, kind: 'grade' },
  { x: 1000, z: -245, y: 119.1, kind: 'grade' },
  { x: 300, z: -233, y: 119.6, kind: 'grade' }, // Goldspur depot: the platform is x 40..140
  { x: -300, z: -232, y: 118.9, kind: 'grade' },
  { x: -555, z: -234, y: 125.6, kind: 'trestle' }, // the Washout Trestle: over Long Wash and the road
  { x: -665, z: -240, y: 126.0, kind: 'grade' },
  { x: -860, z: -262, y: 132.1, kind: 'grade' },
  { x: -1040, z: -330, y: 138.7, kind: 'grade' },
  { x: -1170, z: -415, y: 144.3, kind: 'grade' },
  { x: -1225, z: -468, y: 147.0, kind: 'notch' }, // the Cut through Last Chance Reef
  { x: -1300, z: -506, y: 147.6, kind: 'notch' },
  { x: -1475, z: -510, y: 150.5, kind: 'grade' },
  { x: -1572, z: -510, y: 150.5, kind: 'trestle' }, // Sundown Trestle across the gorge
  { x: -1742, z: -510, y: 150.5, kind: 'grade' },
  { x: -1880, z: -508, y: 149.5, kind: 'grade' },
  { x: -2120, z: -500, y: 143.4, kind: 'grade' },
  { x: -2420, z: -490, y: 132.9, kind: 'grade' },
  { x: -2760, z: -470, y: 121.0, kind: 'grade' },
  { x: -3150, z: -450, y: 107.3, kind: 'grade' },
  { x: -3600, z: -430, y: 103.8, kind: 'grade' },
  { x: -6200, z: -400, y: 103.5, kind: 'grade' },
];

/** Rattlesnake Gully: a steep-sided dry wash the circuit's wing gate flies across. Centre line from
 *  its head (north) to where it opens into the wider wash; half width at the rim; depth. */
export const GULLY = {
  pts: [[-202, 165], [-200, 215], [-192, 270], [-175, 340], [-140, 420], [-90, 520], [-40, 640]] as [number, number][],
  w: [16, 26, 36, 40, 46, 54, 60],
  depth: 12,
};

/** Long Wash: a sandy arroyo west of town, draining south. Sundown Run drives up its floor
 *  from Wash Turn to the Slickrock Ramp, under the Washout Trestle. Centre line from upstream
 *  (north-west); half width of the floor's shoulders and depth below the land, per point. */
export const WASH = {
  pts: [[-800, -700], [-700, -600], [-650, -450], [-618, -360], [-607, -260], [-600, -150], [-575, 40], [-520, 200], [-470, 380], [-330, 560], [-40, 640], [300, 820]] as [number, number][],
  w: [22, 26, 28, 30, 32, 34, 34, 32, 30, 30, 30, 30],
  depth: [3, 4, 6, 8.5, 10, 8, 5, 4, 3.2, 3.2, 3.2, 3.2],
};

/** Boot Hill's knoll (the graveyard), raised on the levelled town site. */
export const BOOT_HILL_KNOLL = { x: -40, z: 192, r: 34, h: 6 };

/** The painted badlands: low striped hills south of town (and south-west of the circuit). */
export const BADLANDS = { x: 150, z: 1050, rx: 1300, rz: 620 };

// ---------------------------------------------------------------- helpers

function polyDist(pts: [number, number][], x: number, z: number) {
  let best = Infinity, seg = 0, t = 0, along = 0, acc = 0, bestAlong = 0;
  for (let i = 1; i < pts.length; i++) {
    const ax = pts[i - 1][0], az = pts[i - 1][1], dx = pts[i][0] - ax, dz = pts[i][1] - az;
    const l2 = dx * dx + dz * dz, l = Math.sqrt(l2);
    const u = clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1);
    const d = Math.hypot(x - ax - dx * u, z - az - dz * u);
    if (d < best) { best = d; seg = i - 1; t = u; bestAlong = acc + u * l; }
    acc += l;
  }
  void along;
  return { d: best, seg, t, along: bestAlong, total: acc };
}

const bbox = (pts: [number, number][], pad: number) => {
  const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]);
  return { x0: Math.min(...xs) - pad, x1: Math.max(...xs) + pad, z0: Math.min(...zs) - pad, z1: Math.max(...zs) + pad };
};
const inBox = (b: { x0: number; x1: number; z0: number; z1: number }, x: number, z: number) => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1;
const GORGE_BOX = bbox(GORGE.pts, 120);
const GULLY_BOX = bbox(GULLY.pts, 90);
const WASH_BOX = bbox(WASH.pts, 80);
const RAIL_PTS = RAILWAY.map((p) => [p.x, p.z] as [number, number]);

/** Distance from the gorge's centre line, the half width there and the water level. */
export function gorgeAt(x: number, z: number) {
  if (!inBox(GORGE_BOX, x, z)) return null;
  const q = polyDist(GORGE.pts, x, z);
  const w0 = GORGE.w[q.seg], w1 = GORGE.w[q.seg + 1];
  // walls wander a little: buttresses and alcoves
  const wander = 1 + 0.07 * nB.noise(x * 0.013, z * 0.013) + 0.035 * nB.noise(x * 0.05, z * 0.05);
  const w = lerp(w0, w1, q.t) * wander;
  const water = lerp(GORGE.waterTop, GORGE.waterBottom, q.along / q.total);
  return { d: q.d, w, water, along: q.along };
}

/** The mesa's height at (x, z), or -Infinity well outside it. */
function mesaHeight(m: Mesa, x: number, z: number) {
  const dx = x - m.x, dz = z - m.z;
  const reach = Math.max(m.rx, m.rz) + m.talus + 40;
  if (Math.abs(dx) > reach || Math.abs(dz) > reach) return -Infinity;
  const c = Math.cos(m.rot), s = Math.sin(m.rot);
  const lx = dx * c - dz * s, lz = dx * s + dz * c;
  const p = m.p ?? 3;
  const r = Math.pow(Math.pow(Math.abs(lx) / m.rx, p) + Math.pow(Math.abs(lz) / m.rz, p), 1 / p);
  // ragged outline: alcoves and buttresses tens of metres across
  const rag = 1 + 0.06 * nB.noise(x * 0.009 + m.x, z * 0.009) + 0.025 * nB.noise(x * 0.035, z * 0.035 + m.z);
  const out = (r * rag - 1) * Math.min(m.rx, m.rz); // metres beyond the rim (negative on top)
  if (out <= 0) return m.top - 1.5 * smoothstep(-40, 0, out) + 1.2 * nB.noise(x * 0.02, z * 0.02);
  const cliffW = 7 + m.cliff * 0.06; // a sheer face, a few metres of slope at the grid's scale
  const foot = m.top - m.cliff;
  if (out < cliffW) return lerp(m.top, foot, Math.pow(out / cliffW, 0.7));
  const t = clamp((out - cliffW) / m.talus, 0, 1);
  // concave talus: steep under the cliff, flattening out
  return foot - (foot - 100) * (1 - Math.pow(1 - t, 2.2)) - 4 * t;
}

// ---------------------------------------------------------------- the land

/** Rolling desert before the features: 118-160 m. The land rises towards the Reef and the mesa
 *  country north of town; west of the gorge it is the west bench falling to the flats. */
function baseLand(x: number, z: number) {
  // the east: town bench ~119 m, rising north-west to the Reef's feet (~156 m)
  const toReef = Math.hypot((x + 1352) / 1.6, (z + 700) / 1.25); // stretched distance to the Reef's middle
  let h = 119 + 39 * (1 - smoothstep(110, 720, toReef));
  // a gentle rise north of town towards Broken Bow Mesa
  h += 22 * smoothstep(-500, -1300, z) * (1 - smoothstep(-2600, -1200, x));
  // broad swells and small dunes
  h += 3.2 * nA.fbm(x * 0.0016, z * 0.0016, 3) + 0.9 * nB.fbm(x * 0.012, z * 0.012, 2);
  // west of the gorge: the west bench at ~149 m by the rim, falling to the playa (104 m)
  const g = polyDist(GORGE.pts, x, z);
  const westSide = x < -1500 ? smoothstep(-40, 40, (gorgeCentreX(z) - x)) : 0;
  if (westSide > 0) {
    const fromRim = Math.max(0, gorgeCentreX(z) - x - 60);
    const bench = 149 + 1.5 * nA.noise(x * 0.004, z * 0.004) - 45 * smoothstep(120, 1300, fromRim);
    h = lerp(h, bench, westSide);
  }
  void g;
  return h;
}

/** x of the gorge centre line at latitude z (the line runs north-south). */
export function gorgeCentreX(z: number) {
  const p = GORGE.pts;
  if (z <= p[0][1]) return p[0][0];
  for (let i = 1; i < p.length; i++) {
    if (z <= p[i][1]) return lerp(p[i - 1][0], p[i][0], (z - p[i - 1][1]) / (p[i][1] - p[i - 1][1]));
  }
  return p[p.length - 1][0];
}

/** Checks only: switch the railway's bed off to read the land under it. */
export const terrainDebug = { noRail: false };

/** Natural terrain height (before road carving). */
export function naturalHeight(x: number, z: number): number {
  let h = baseLand(x, z);
  // the painted badlands: rounded striped hills cut by rills
  const bl = Math.hypot((x - BADLANDS.x) / BADLANDS.rx, (z - BADLANDS.z) / BADLANDS.rz);
  if (bl < 1.2) {
    const k = 1 - smoothstep(0.75, 1.2, bl);
    const hills = Math.max(0, nC.fbm(x * 0.006, z * 0.006, 3) + 0.15) * 34;
    const rills = (1 - Math.abs(nC.noise(x * 0.045, z * 0.045))) * 5;
    h += k * (hills + rills * smoothstep(4, 14, hills));
  }
  // mesas and buttes stand on the land
  for (const m of MESAS) { const mh = mesaHeight(m, x, z); if (mh > h) h = mh; }
  // the Sundown Flats: dead level, with the faintest swell
  const pl = Math.hypot((x - PLAYA.x) / PLAYA.rx, (z - PLAYA.z) / PLAYA.rz);
  if (pl < 1.1) h = lerp(h, PLAYA.y + 0.25 * nA.noise(x * 0.002, z * 0.002), 1 - smoothstep(0.85, 1.1, pl));
  // Goldspur's town site, levelled to the street
  const tw = Math.hypot((x - TOWN.x) / TOWN.rx, (z - TOWN.z) / TOWN.rz);
  if (tw < 1.2) h = lerp(h, TOWN.y + 0.2 * nB.noise(x * 0.03, z * 0.03), 1 - smoothstep(0.7, 1.2, tw));
  // Boot Hill: the graveyard's knoll at the south edge of town
  const bh = Math.hypot(x - BOOT_HILL_KNOLL.x, z - BOOT_HILL_KNOLL.z);
  if (bh < BOOT_HILL_KNOLL.r) h += BOOT_HILL_KNOLL.h * (1 - smoothstep(BOOT_HILL_KNOLL.r * 0.25, BOOT_HILL_KNOLL.r, bh));
  // Long Wash: a sandy arroyo, deepest where the railway bridges it
  if (inBox(WASH_BOX, x, z)) {
    const q = polyDist(WASH.pts, x, z);
    const w = lerp(WASH.w[q.seg], WASH.w[q.seg + 1], q.t);
    const depth = lerp(WASH.depth[q.seg], WASH.depth[q.seg + 1], q.t);
    // a flat sandy floor, then cutbanks that steepen where the arroyo is deep
    if (q.d < w * 1.6) h -= depth * (1 - smoothstep(w * 0.5, w * (depth > 6 ? 1.15 : 1.6), q.d));
  }
  // Rattlesnake Gully: cutbanks 11 m deep, a sandy floor
  if (inBox(GULLY_BOX, x, z)) {
    const q = polyDist(GULLY.pts, x, z);
    const w = lerp(GULLY.w[q.seg], GULLY.w[q.seg + 1], q.t) * (1 + 0.08 * nB.noise(x * 0.04, z * 0.04));
    // the head is round: the depth eases in over the first 25 m of the centre line
    const depth = GULLY.depth * smoothstep(-12, 25, q.along) ;
    if (q.d < w * 1.05) {
      const u = clamp((q.d - w * 0.45) / (w * 0.6), 0, 1);
      h = lerp(h, h - depth, 1 - Math.pow(u, 2.2));
    }
  }
  // the railway bed: cuttings and embankments (not across the trestle: that's a bridge)
  if (!terrainDebug.noRail) h = railBed(x, z, h);
  // Sundown Gorge: sheer walls down to the river
  const gq = gorgeAt(x, z);
  if (gq && gq.d < gq.w * 1.05) {
    // a narrow river bed, then walls that are sheer at the top and lean out into talus at the foot
    const u = clamp((gq.d - gq.w * 0.15) / (gq.w * 0.87), 0, 1);
    h = lerp(h, gq.water - 2.5, 1 - Math.pow(u, 2.6));
  }
  return h;
}

/** The ground shaped round the railway: level under the ballast for 4 m either side of the
 *  centre, then a cutting (steep) or an embankment (1:1.5) back to the land. */
function railBed(x: number, z: number, h: number) {
  if (x > 4300 || x < -6300 || z < -620 || z > -170) return h;
  const q = polyDist(RAIL_PTS, x, z);
  if (q.d > 60) return h;
  const a = RAILWAY[q.seg], b = RAILWAY[q.seg + 1];
  if (a.kind === 'trestle') return h;
  const y = lerp(a.y, b.y, q.t) - 0.7; // formation under the ballast and sleepers
  const diff = Math.abs(h - y);
  const flat = 4.5;
  if (q.d <= flat) return y;
  // the Cut through the Reef has near-vertical walls; elsewhere cuttings lean back and banks fall at 1:1.5
  const fade = h > y ? (a.kind === 'notch' ? 2 + diff * 0.12 : 3 + diff * 0.9) : 2 + diff * 1.5;
  return lerp(y, h, smoothstep(flat, flat + fade, q.d));
}
