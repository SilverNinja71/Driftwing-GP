// The Solmara Coast: one terrain function for the whole region.
// +x is east, +z is south (towards the sea), y is up. Sea level is y = 0.
// Pure TS (no three.js) so world checks run in Node.

import { Simplex } from '../core/rng';
import { clamp, smoothstep, lerp } from '../core/math';

const noise = new Simplex(20261203);
const noise2 = new Simplex(77);

export const SEA_LEVEL = 0;

export interface Cove {
  x: number; z: number; rx: number; rz: number; rot: number;
}

/** Coves cut into the cliffs: two on the Corniche Alta, one on the Gull Point headland. Wing
 *  gates glide across their mouths. Centred a little inland of the shoreline so most of the
 *  ellipse is an inlet. */
export const COVES: Cove[] = [
  { x: -2950, z: 0, rx: 42, rz: 95, rot: 0 },
  { x: -1800, z: 0, rx: 40, rz: 92, rot: 0 },
  { x: 1285, z: 0, rx: 40, rz: 70, rot: 0 },
];

/** Line of Porto Lume's waterfront road (a causeway where it runs out over the bay). */
export const WATERFRONT_Z = 40;

/** Porto Lume's harbour: a quay-walled basin on the waterfront, open to the bay. The road
 *  swings round its quays; the harbour wing gate jumps straight across its mouth. */
export const BASINS: Cove[] = [
  { x: 322, z: WATERFRONT_Z + 20, rx: 50, rz: 42, rot: 0 },
];

/** A river gorge in the forest: sheer granite walls down to still water, round at its head (the
 *  upstream end) and closing up again downstream. Greywater Pines' road swings round the head
 *  while its wing gate glides straight across. */
export interface Gorge {
  /** centre line, from the head downstream */
  pts: [number, number][];
  /** half width at the rim (m) */
  w: number;
  /** water level (m above the sea) */
  water: number;
}

export const GORGES: Gorge[] = [
  {
    pts: [[-2350, -960], [-2352, -885], [-2342, -810], [-2310, -740], [-2255, -690], [-2185, -660]],
    w: 37, water: 102,
  },
];

interface GorgeShape { g: Gorge; len: number[]; total: number; minx: number; maxx: number; minz: number; maxz: number }
const GORGE_SHAPES: GorgeShape[] = GORGES.map((g) => {
  const len = [0];
  for (let i = 1; i < g.pts.length; i++) len.push(len[i - 1] + Math.hypot(g.pts[i][0] - g.pts[i - 1][0], g.pts[i][1] - g.pts[i - 1][1]));
  const xs = g.pts.map((p) => p[0]), zs = g.pts.map((p) => p[1]);
  const pad = g.w * 1.4;
  return {
    g, len, total: len[len.length - 1],
    minx: Math.min(...xs) - pad, maxx: Math.max(...xs) + pad, minz: Math.min(...zs) - pad, maxz: Math.max(...zs) + pad,
  };
});

/** Where a point lies against a gorge: distance from its centre line (m), how far along it
 *  (0 at the head, 1 at the downstream end) and its half width there. Null when well clear. */
function gorgeAt(s: GorgeShape, x: number, z: number) {
  if (x < s.minx || x > s.maxx || z < s.minz || z > s.maxz) return null;
  const p = s.g.pts;
  let best = Infinity, along = 0, side = 1;
  for (let i = 1; i < p.length; i++) {
    const ax = p[i - 1][0], az = p[i - 1][1], dx = p[i][0] - ax, dz = p[i][1] - az;
    const l2 = dx * dx + dz * dz;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1);
    const d = Math.hypot(x - ax - dx * t, z - az - dz * t);
    if (d < best) {
      best = d;
      along = (s.len[i - 1] + t * (s.len[i] - s.len[i - 1])) / s.total;
      side = dx * (z - az) - dz * (x - ax) > 0 ? 1 : -1;
    }
  }
  // the walls wander, with buttresses and alcoves a few tens of metres apart, and the slot
  // narrows to nothing at its downstream end
  const wander = 1 + 0.12 * noise2.noise(x * 0.011, z * 0.011) + 0.06 * noise2.noise(x * 0.047, z * 0.047);
  const w = s.g.w * wander * (1 - 0.8 * smoothstep(0.7, 1, along));
  return { d: best, along, side, w };
}

/** Height of a gorge's walls over the natural ground h: a talus at the foot steepening to a
 *  sheer rim. */
function gorgeCut(s: GorgeShape, x: number, z: number, h: number) {
  const q = gorgeAt(s, x, z);
  if (!q || q.d > q.w * 1.05) return h;
  const u = clamp((q.d - q.w * 0.34) / (q.w * 0.71), 0, 1);
  return lerp(h, s.g.water - 3, 1 - Math.pow(u, 2.4));
}

/** Whether the rectangle [x0, x1] x [z0, z1] reaches a gorge (its terrain needs finer cells). */
export function gorgeInRect(x0: number, z0: number, x1: number, z1: number): boolean {
  return GORGE_SHAPES.some((s) => x1 >= s.minx && x0 <= s.maxx && z1 >= s.minz && z0 <= s.maxz);
}

/** Where (x, z) lies in a gorge: its water level, how far down the gorge (m) and which wall
 *  (+1 or -1). Null outside every gorge. */
export function gorgeAtPoint(x: number, z: number): { water: number; along: number; side: number } | null {
  for (const s of GORGE_SHAPES) {
    const q = gorgeAt(s, x, z);
    if (q && q.d < q.w * 1.05) return { water: s.g.water, along: q.along * s.total, side: q.side };
  }
  return null;
}

/** The water level of the gorge at (x, z), or null if there is no gorge there. */
export function gorgeWater(x: number, z: number): number | null {
  return gorgeAtPoint(x, z)?.water ?? null;
}

/** A small mountain lake: still water at a fixed level inside an ellipse. bowl > 0 deepens the
 *  ground under it by up to that much (0: the hollow is natural and the terrain is unchanged). */
export interface Tarn { x: number; z: number; rx: number; rz: number; water: number; bowl: number }

export const TARNS: Tarn[] = [
  { x: -2410, z: -1916, rx: 48, rz: 42, water: 243.5, bowl: 0 }, // Tarnside, below Halvard Pass's Rim
];

/** The water level of the tarn whose ellipse holds (x, z), or null. */
export function tarnWater(x: number, z: number): number | null {
  for (const t of TARNS) if (((x - t.x) / t.rx) ** 2 + ((z - t.z) / t.rz) ** 2 < 1) return t.water;
  return null;
}

/** The quays round a basin: paved at QUAY_Y, flat for QUAY_FLAT metres beyond the wall, then
 *  blending back into the land over ten more. */
export const QUAY_Y = 3;
export const QUAY_FLAT = 12;

/** Where a point lies against a basin: its angle round the ellipse and its distance beyond the
 *  edge in metres (negative inside), measured along the line from the centre. */
export function basinPolar(b: Cove, x: number, z: number) {
  const dx = x - b.x, dz = z - b.z;
  let a = Math.atan2(dz / b.rz, dx / b.rx);
  if (a < Math.PI / 2) a += Math.PI * 2; // [pi/2, 5pi/2): the inland side (north, pi*1.5) in the middle
  const r = Math.hypot(dx / b.rx, dz / b.rz);
  const dist = Math.hypot(dx, dz);
  return { a, out: r > 1e-6 ? dist - dist / r : -Math.min(b.rx, b.rz) };
}

/** The stretch of each basin's edge that meets the land, as angles [from, to]: the quay walls
 *  run along it. Found from the shoreline before the basin was cut. */
export const QUAY_ARCS: [number, number][] = BASINS.map((b) => {
  const land = (a: number) => shoreZ(b.x + b.rx * Math.cos(a)) - (b.z + b.rz * Math.sin(a)) > -5;
  let from = Math.PI * 1.5, to = Math.PI * 1.5;
  while (from > Math.PI / 2 && land(from - 0.01)) from -= 0.01;
  while (to < Math.PI * 2.5 && land(to + 0.01)) to += 0.01;
  return [from, to];
});

/** z coordinate of the shoreline at x. */
export function shoreZ(x: number): number {
  return (
    120 * Math.sin(x * 0.0011 + 0.4) +
    60 * Math.sin(x * 0.0029 + 1.7) +
    25 * Math.sin(x * 0.0071 + 0.3) -
    250 * Math.exp(-(((x - 200) / 260) ** 2)) + // Porto Lume bay
    120
  );
}

for (const c of COVES) c.z = shoreZ(c.x) - c.rz * 0.3;

/** Height of the cliff top / coastal plain above the sea, varying along the coast. */
export function plateau(x: number) {
  const west = 72 + 8 * Math.sin(x * 0.002);
  const harbour = 3.5;
  const headland = 34;
  const city = 6;
  let p = west;
  p = lerp(p, harbour, smoothstep(-1100, -350, x));
  p = lerp(p, headland, smoothstep(650, 1050, x));
  p = lerp(p, city, smoothstep(1750, 2150, x));
  return p;
}

function cliffWidth(x: number) {
  let w = 34;
  w = lerp(w, 90, smoothstep(-900, -400, x));
  w = lerp(w, 30, smoothstep(650, 1000, x));
  w = lerp(w, 70, smoothstep(1800, 2100, x));
  return w;
}

function coveDepth(c: Cove, x: number, z: number) {
  const dx = x - c.x, dz = z - c.z;
  const cs = Math.cos(c.rot), sn = Math.sin(c.rot);
  const lx = (dx * cs - dz * sn) / c.rx;
  const lz = (dx * sn + dz * cs) / c.rz;
  return Math.sqrt(lx * lx + lz * lz); // <1 inside
}

/** Natural terrain height (before road carving). */
export function naturalHeight(x: number, z: number): number {
  const sz = shoreZ(x);
  const d = sz - z; // inland distance (negative = sea)
  const p = plateau(x);
  const cw = cliffWidth(x);
  let h: number;
  if (d < 0) {
    h = -3 + Math.max(d * 0.22, -38);
  } else {
    const t = clamp(d / cw, 0, 1);
    // steep cliff face with a soft top edge
    const cliff = 1 - Math.pow(1 - t, 2.6);
    h = lerp(-3, p, cliff);
  }
  // inland: hills rising to the mountains in the north
  const inland = smoothstep(120, 2600, d);
  const ridge = noise.ridge(x * 0.00055, z * 0.00055, 4);
  h += inland * (120 + 520 * ridge);
  h += smoothstep(0, 260, d) * noise.fbm(x * 0.0024, z * 0.0024, 4) * 18;
  h += noise2.fbm(x * 0.018, z * 0.018, 3) * 1.6 * smoothstep(-4, 6, d);

  // coves: sheer-sided inlets dropping to the sea
  for (const c of COVES) {
    const r = coveDepth(c, x, z);
    if (r < 1.6) {
      const k = 1 - smoothstep(0.82, 1.18, r);
      h = lerp(h, -6, k);
    }
  }
  for (const s of GORGE_SHAPES) h = gorgeCut(s, x, z, h);
  // harbour basins: along the stretch that meets the land, a flat quay round a sheer drop (the
  // step sits under the quay's paving, behind its wall); elsewhere a soft edge to the bay
  for (let k = 0; k < BASINS.length; k++) {
    const b = BASINS[k];
    const r = coveDepth(b, x, z);
    if (r > 2) continue;
    const { a, out } = basinPolar(b, x, z);
    const [from, to] = QUAY_ARCS[k];
    const quayed = smoothstep(from - 0.12, from + 0.02, a) * (1 - smoothstep(to - 0.02, to + 0.12, a));
    h = lerp(h, QUAY_Y, quayed * (1 - smoothstep(QUAY_FLAT, QUAY_FLAT + 10, out)));
    const basin = lerp(1 - smoothstep(0.95, 1.05, r), 1 - smoothstep(0, 3.5, out), quayed);
    h = lerp(h, -4, basin);
  }
  // the city sits on reclaimed flat land
  const cityK = smoothstep(1900, 2150, x) * smoothstep(-20, 30, d);
  h = lerp(h, 6 + 0.4 * noise.fbm(x * 0.01, z * 0.01, 2), cityK * (1 - inland * 0.6));
  return h;
}

export type Biome = 'cliff' | 'harbour' | 'headland' | 'forest' | 'mountain' | 'city';

/** Which kind of land this is: drives colours and scenery. */
export function biomeAt(x: number, z: number): Biome {
  const d = shoreZ(x) - z;
  if (x > 1950 && d < 900) return 'city';
  if (d > 1700) return 'mountain';
  if (d > 650) return 'forest';
  if (x > -500 && x < 700) return 'harbour';
  if (x >= 700) return 'headland';
  return 'cliff';
}

/** 0..1 forest density used for tree placement. */
export function treeDensity(x: number, z: number) {
  const d = shoreZ(x) - z;
  const n = noise2.fbm(x * 0.004, z * 0.004, 3) * 0.5 + 0.5;
  const coast = smoothstep(30, 140, d);
  const forest = smoothstep(400, 900, d);
  const alpine = 1 - smoothstep(2200, 2800, d);
  const town = biomeAt(x, z) === 'city' ? 0.05 : 1;
  return clamp((0.25 * coast + 0.75 * forest) * alpine * town * (0.35 + n * 0.9), 0, 1);
}

export function regionNoise(x: number, z: number, f = 0.01) {
  return noise2.noise(x * f, z * f);
}
