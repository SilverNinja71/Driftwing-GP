// Lake Kagami: the land. The lake and the shared water plane sit at 0; +x is east, +z south, y up.
// The Akari Shrine stands on a mesa south of the lake, its axis (x = -40) running due north over
// the sunken Koi Garden and the Mirror Causeway, straight at Mount Takane 12.8 km away (the
// volcano itself is a backdrop, not terrain). Hanamura village lines the lake's south-west shore.
// Pure TS (no three.js).

import { Simplex } from '../../core/rng';
import { clamp, lerp, smoothstep } from '../../core/math';
import type { GroundSample, Land, WaterBody } from '../types';

const n1 = new Simplex(1868);
const n2 = new Simplex(2026);
const n3 = new Simplex(4111);
const n4 = new Simplex(77);

export const LAKE = { x: -40, z: -545, rx: 470, rz: 300 };
export const PRECINCT = { x0: -175, x1: 95, z0: 150, z1: 350, y: 28 };
/** The shrine hill is a mesa: the precinct on top, a shelf round it (the sunken garden is cut into
 *  the northern shelf), then the slope to the foot. Per direction: shelf reach S, shelf height Y at
 *  its edge, and where the slope reaches the plain F (m from the precinct). */
const HILL = {
  n: { S: 205, Y: 15, F: 440 },
  e: { S: 170, Y: 18, F: 420 },
  s: { S: 40, Y: 25, F: 520 },
  w: { S: 60, Y: 22, F: 420 },
};
export const AXIS_X = -40;
export const BOWL = { x: -40, z: 72, rx: 82, rz: 64, floor: 8.8 };
/** The koi pond: two lobes along the shrine's axis joined by a narrow waist, its water and its
 *  floor. The red bridge spans the waist across the axis, so from the terrace and the glide above
 *  it the arch stands side-on against the water, with the mountain beyond. */
export const POND = {
  lobes: [{ x: -46, z: 98, rx: 19, rz: 17 }, { x: -34, z: 46, rx: 21, rz: 16 }, { x: -40, z: 72, rx: 5.5, rz: 12 }],
  water: 8.2, floor: 6.8,
  /** the water reaches the banks: pondD below this (the cut eases out by 1.2) */
  edge: 1.15,
  /** the planted island in the north lobe (radius in m) */
  island: { x: -49, z: 101, r: 4.2 },
};
export const VILLAGE = { x: -530, z: -140, rx: 150, rz: 240, y0: 4, y1: 16 };
export const CAUSEWAY = { x: -40, z0: -150, z1: -905, half: 15, y: 1.6 };
/** The boat channel through the causeway, under the hump bridge: at least `floor` deep, and as deep
 *  as the lake bed round it. */
export const CHANNEL = { z0: -600, z1: -560, floor: -6 };
export const INLET = { x: -545, z: -625, rx: 58, rz: 66 };
export const SUMMIT = { x: -40, y: 2200, z: -12800 };
/** Where the bamboo grows thickest: the shrine hill's west foot, along the esses. */
export const BAMBOO = { x: -470, z: 360, rx: 120, rz: 290 };
/** Rice paddies on the low ground north of the inns. */
const PADDIES = { x0: -470, x1: -120, z0: -1130, z1: -990 };

const lakeD = (x: number, z: number) => Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz);
const bowlD = (x: number, z: number) => Math.hypot((x - BOWL.x) / BOWL.rx, (z - BOWL.z) / BOWL.rz);
const villageD = (x: number, z: number) => Math.hypot((x - VILLAGE.x) / VILLAGE.rx, (z - VILLAGE.z) / VILLAGE.rz);
/** Distance (m) from the precinct's rectangle. */
const precinctD = (x: number, z: number) =>
  Math.hypot(Math.max(PRECINCT.x0 - x, 0, x - PRECINCT.x1), Math.max(PRECINCT.z0 - z, 0, z - PRECINCT.z1));

/** The smallest normalized distance to a pond lobe (< 1 inside): the two lobes' shores wander in
 *  and out by up to 15 % in coves and points, and the island in the north lobe is dry. */
export function pondD(x: number, z: number) {
  // nothing reads it beyond 2.5 (the garden's planting): far away, skip the noise
  if (x < -102 || x > 28 || z < -1 || z > 148) return 9;
  let d = Infinity;
  POND.lobes.forEach((l, k) => {
    const e = Math.hypot((x - l.x) / l.rx, (z - l.z) / l.rz);
    d = Math.min(d, k < 2 ? e * (1 + 0.15 * n4.fbm(x * 0.07, z * 0.07, 2)) : e);
  });
  const isl = Math.hypot(x - POND.island.x, z - POND.island.z) / POND.island.r;
  if (isl < 1) d += (Math.max(d, 1.3) - d) * (1 - smoothstep(0.5, 1.0, isl));
  return d;
}

/** The shrine hill's foot at its widest (m from the precinct): beyond it the hill is no more than
 *  its 2 m of bumps, so ground above 2.5 m needs no look at it. */
const HILL_FOOT = Math.max(HILL.n.F, HILL.e.F, HILL.s.F, HILL.w.F);

/** The ground's height. Each part is skipped where it adds nothing (the far ridges' noise between
 *  them, the shore's noise under the lake, the shrine hill beyond its foot): the same heights
 *  (tests/cities/japanGround.test.ts), about three times as fast, which matters as the terrain is
 *  built before the title shows. */
export function naturalHeight(x: number, z: number): number {
  const d = lakeD(x, z);
  // land around the lake: low shore flats rising gently, small undulations
  let h = 2.2 + 18 * smoothstep(1.05, 2.6, d);
  if (d > 1.0) h += n1.fbm(x * 0.004, z * 0.004, 3) * 5 * smoothstep(1.0, 1.4, d);
  // hills all round: the front range in the north, wooded ridges east, west and south
  if (z < -1300 || z > 700 || Math.abs(x + 40) > 800) {
    const ridge = n2.ridge(x * 0.0007, z * 0.0007, 4);
    h += smoothstep(-1300, -2900, z) * (70 + 90 * ridge);
    h += smoothstep(800, 1700, Math.abs(x + 40)) * (60 + 70 * ridge) * smoothstep(-1500, -300, z);
    h += smoothstep(700, 1500, z) * (70 + 80 * ridge);
  }
  // the shrine hill: the precinct on its level crest, a shelf round it, then the slope
  const dp = precinctD(x, z);
  if (dp < HILL_FOOT || h <= 2.5) {
    const cx = (PRECINCT.x0 + PRECINCT.x1) / 2, cz = (PRECINCT.z0 + PRECINCT.z1) / 2;
    const ax = x - cx, az = z - cz, al = Math.hypot(ax, az) || 1;
    // each side's share: north, east, south, west
    const w0 = Math.max(0, -az / al) ** 2, w1 = Math.max(0, ax / al) ** 2, w2 = Math.max(0, az / al) ** 2, w3 = Math.max(0, -ax / al) ** 2;
    const ws = w0 + w1 + w2 + w3;
    const S = (HILL.n.S * w0 + HILL.e.S * w1 + HILL.s.S * w2 + HILL.w.S * w3) / ws;
    const Y = (HILL.n.Y * w0 + HILL.e.Y * w1 + HILL.s.Y * w2 + HILL.w.Y * w3) / ws;
    const F = (HILL.n.F * w0 + HILL.e.F * w1 + HILL.s.F * w2 + HILL.w.F * w3) / ws;
    const shelf = lerp(PRECINCT.y, Y, smoothstep(0, S, dp));
    // the shrine axis comes down the north face as one even slope: no bumps within 70 m of it
    const calm = 1 - (1 - smoothstep(40, 110, Math.abs(x - AXIS_X))) * smoothstep(0, 1, w0 / ws);
    const hill = dp < S ? shelf : lerp(Y, 0, smoothstep(S, F, dp)) + n1.fbm(x * 0.012, z * 0.012, 2) * 2 * smoothstep(S, S + 40, dp) * calm;
    h = Math.max(h, hill);
  }
  // the Koi Garden: a bowl in the hill's north face, its floor well below the glide
  const bd = bowlD(x, z);
  const bk = 1 - smoothstep(0.75, 1.2, bd);
  h = lerp(h, BOWL.floor + 3 * smoothstep(0.2, 0.75, bd), bk);
  // the koi pond in the bowl's floor: two lobes joined at a waist
  const pd = pondD(x, z);
  if (pd < 1.25) h = lerp(h, POND.floor, 1 - smoothstep(0.85, 1.2, pd));
  // the village: level ground rising gently to the south
  const vk = 1 - smoothstep(0.85, 1.25, villageD(x, z));
  h = lerp(h, lerp(VILLAGE.y0, VILLAGE.y1, smoothstep(-330, 120, z)), vk);
  // the lake: a shelving bowl
  if (d < 1.06) {
    const under = lerp(-12, -0.8, smoothstep(0.55, 1.0, d));
    h = lerp(under, h, smoothstep(1.0, 1.06, d));
  }
  // Heron Inlet: a stream mouth cutting into the west shore
  const id = Math.hypot((x - INLET.x) / INLET.rx, (z - INLET.z) / INLET.rz);
  if (id < 1.3) h = lerp(h, -3, 1 - smoothstep(0.8, 1.2, id));
  // the Mirror Causeway: a stone-faced embankment straight across the lake, cut by the boat
  // channel under the hump bridge down to the lake bed (no shelf left to show through the water)
  if (z < CAUSEWAY.z0 && z > CAUSEWAY.z1) {
    const ck = 1 - smoothstep(CAUSEWAY.half, CAUSEWAY.half + 6, Math.abs(x - CAUSEWAY.x));
    const cut = smoothstep(CHANNEL.z0 - 4, CHANNEL.z0 + 6, z) * (1 - smoothstep(CHANNEL.z1 - 6, CHANNEL.z1 + 4, z));
    h = Math.max(h, lerp(h, lerp(CAUSEWAY.y, Math.min(CHANNEL.floor, h), cut), ck));
  }
  return clamp(h, -14, 400);
}

export type Biome = 'lake' | 'village' | 'precinct' | 'garden' | 'cedar' | 'bamboo' | 'shore' | 'fields' | 'forest';

export function biomeAt(x: number, z: number): Biome {
  if (lakeD(x, z) < 1.0) return 'lake';
  if (precinctD(x, z) < 4) return 'precinct';
  if (bowlD(x, z) < 1.12) return 'garden';
  if (villageD(x, z) < 1.0) return 'village';
  const b = Math.hypot((x - BAMBOO.x) / BAMBOO.rx, (z - BAMBOO.z) / BAMBOO.rz) + n3.noise(x * 0.01, z * 0.01) * 0.15;
  if (b < 1) return 'bamboo';
  // the shrine hill's slopes, wherever it stands above the plain
  if (precinctD(x, z) < 430 && z > -200) return 'cedar';
  if (lakeD(x, z) < 1.35) return 'shore';
  if (z > 500 && Math.abs(x + 40) < 900) return 'fields';
  return 'forest';
}

export function treeDensity(x: number, z: number) {
  return clamp(0.55 + n2.fbm(x * 0.003 + 7, z * 0.003 - 3, 2) * 0.6, 0, 1);
}

export function regionNoise(x: number, z: number, f = 0.01) {
  return n1.noise(x * f, z * f);
}

export const WATERS: WaterBody[] = [
  { id: 'koi-pond', kind: 'pond', level: POND.water, ellipses: POND.lobes, edge: POND.edge, colour: '#3d6b5e', calm: 0.05 },
];

export function waterAt(x: number, z: number): number | null {
  return pondD(x, z) < POND.edge ? POND.water : null;
}

// ---------- ground colours ----------

/** sRGB hex to linear RGB (as three.js stores colours). */
function lin(hex: string): [number, number, number] {
  const v = parseInt(hex.slice(1), 16);
  const f = (c: number) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return [f((v >> 16) & 255), f((v >> 8) & 255), f(v & 255)];
}

const G = {
  village: [lin('#8c7a62'), lin('#9c8b70')], precinct: [lin('#a69e8d'), lin('#958d7c')], garden: [lin('#4f6236'), lin('#64743f')],
  cedar: [lin('#4a4030'), lin('#3e4f28')], bamboo: [lin('#8a7c4e'), lin('#7d7044')], shore: [lin('#6b7d3f'), lin('#7d8a48')],
  fields: [lin('#7fa04a'), lin('#93ad55')], forest: [lin('#2f3d24'), lin('#3a4529')], lake: [lin('#6b7d3f'), lin('#7d8a48')],
} as Record<Biome, [number, number, number][]>;
const PEBBLES = lin('#8d8a80'), WET = lin('#5d5a50'), BED = lin('#3d5248'), DEEP = lin('#1b3a40'), MUD = lin('#5f5a44');
const GRANITE = lin('#76746f'), DIRT = lin('#7a6a54'), MOSS = lin('#3f5a2a'), STONE = lin('#9a978f');
const SANDO = lin('#b9b3a6'), SETTS = lin('#857f73'), POND_FLOOR = lin('#6b6a58');
const PADDY = lin('#566f69'), RICE = lin('#7c9a4a'), BUND = lin('#76664c'), TEA = lin('#36502a'), SOIL = lin('#6b5a40');

const mixInto = (o: GroundSample, c: [number, number, number], k: number) => {
  o.r += (c[0] - o.r) * k; o.g += (c[1] - o.g) * k; o.b += (c[2] - o.b) * k;
};

export function ground(x: number, z: number, h: number, ny: number, roadDist: number, _theme: string, o: GroundSample) {
  const biome = biomeAt(x, z);
  const n = regionNoise(x, z, 0.012) * 0.5 + 0.5;
  o.veg = 0; o.rock = 0; o.tone = 1;
  // under water: the lake bed, and the koi pond's pebble floor showing through its clear water
  const water = waterAt(x, z);
  if (h < -0.3 || (water !== null && h < water - 0.25)) {
    const depth = water !== null ? water - h : -h;
    const c = water !== null ? POND_FLOOR : BED;
    o.r = c[0]; o.g = c[1]; o.b = c[2];
    mixInto(o, DEEP, smoothstep(0.5, 10, depth) * (water !== null ? 0.5 : 1));
    return;
  }
  const [a, b] = G[biome];
  o.r = a[0]; o.g = a[1]; o.b = a[2];
  mixInto(o, b, n * 0.8);
  o.veg = biome === 'precinct' ? 0 : biome === 'village' ? 0.35 : 1;
  // the waterline: mud and wet grass, with pebble beaches in patches
  const above = water !== null ? h - water : h;
  if (above < 1.2 && biome !== 'precinct' && biome !== 'village' && biome !== 'garden') {
    const k = 1 - smoothstep(0.25, 1.2, above);
    mixInto(o, MUD, k * 0.75);
    const beach = smoothstep(-0.05, 0.3, regionNoise(x, z, 0.07));
    mixInto(o, PEBBLES, k * beach);
    mixInto(o, WET, 1 - smoothstep(0.05, 0.5, above));
    o.rock = 0.4 * beach * k;
    o.veg *= 1 - k * 0.8;
    return;
  }
  if (biome === 'garden') {
    // moss, with raked gravel by the pond in places (the outsides of its bends) and granite
    // edging stones where the moss meets the water
    const pd = pondD(x, z);
    const gravel = (1 - smoothstep(1.25, 1.6, pd)) * smoothstep(0.1, 0.22, regionNoise(x, z, 0.05));
    mixInto(o, G.precinct[0], gravel * 0.8);
    mixInto(o, MOSS, (1 - gravel) * (1 - smoothstep(1.3, 1.9, pd)) * 0.45);
    const edging = (1 - smoothstep(1.14, 1.26, pd)) * (1 - gravel);
    mixInto(o, STONE, edging * 0.75);
    o.veg *= 1 - Math.max(gravel, edging);
  }
  if (biome === 'precinct') {
    // weathered gravel in patches, moss creeping in from the edges, and a granite sando either
    // side of the road
    const inside = Math.min(x - PRECINCT.x0, PRECINCT.x1 - x, z - PRECINCT.z0, PRECINCT.z1 - z);
    const patch = regionNoise(x + 57, z - 23, 0.04);
    mixInto(o, G.precinct[1], smoothstep(0.1, 0.4, patch) * 0.6);
    mixInto(o, MOSS, (1 - smoothstep(0, 14, inside)) * smoothstep(-0.2, 0.4, regionNoise(x, z, 0.06)) * 0.65);
    if (roadDist < 4) mixInto(o, SANDO, 0.85 * (1 - smoothstep(3.2, 4, roadDist)));
  }
  if (biome === 'village' && roadDist < 2.5) mixInto(o, SETTS, 0.8 * (1 - smoothstep(1.8, 2.5, roadDist)));
  // rice paddies: flooded plots and young rice between earth bunds
  if (x > PADDIES.x0 && x < PADDIES.x1 && z > PADDIES.z0 && z < PADDIES.z1 && ny > 0.97) {
    const u = (x - PADDIES.x0) / 22, v = (z - PADDIES.z0) / 14;
    const fu = u - Math.floor(u), fv = v - Math.floor(v);
    const plot = n1.noise(Math.floor(u) * 0.71, Math.floor(v) * 1.37);
    const edge = Math.min(x - PADDIES.x0, PADDIES.x1 - x, z - PADDIES.z0, PADDIES.z1 - z);
    const k = smoothstep(0, 12, edge);
    const bund = fu < 0.06 || fv < 0.08;
    mixInto(o, bund ? BUND : plot > 0 ? RICE : PADDY, k * 0.9);
    o.veg *= bund ? 0.5 : 0.2;
  }
  // tea rows on the gentle slopes of the fields
  if (biome === 'fields' && ny > 0.97 && regionNoise(x - 300, z + 140, 0.006) > 0.2) {
    const row = z / 1.9 - Math.floor(z / 1.9);
    mixInto(o, row < 0.62 ? TEA : SOIL, 0.85);
    o.veg *= 0.5;
  }
  // rock on steep faces: the precinct's retaining wall and the hill's scarps
  const rock = smoothstep(0.25, 0.45, 1 - ny);
  if (rock > 0) {
    const tone: [number, number, number] = biome === 'precinct' || biome === 'garden' ? STONE : GRANITE;
    mixInto(o, tone, rock * (0.85 + n * 0.15));
    o.rock = rock;
    o.veg *= 1 - rock;
  }
  // moss in the shade of the cedars
  if (biome === 'cedar') mixInto(o, MOSS, 0.25 * smoothstep(0.4, 0.8, n));
  // worn verges near the road (the precinct's sando and the street's setts are their own)
  if (roadDist < 10 && biome !== 'precinct') {
    mixInto(o, DIRT, (1 - roadDist / 10) * 0.5);
    o.veg *= 0.4 + 0.6 * roadDist / 10;
  }
}

export const land: Land = {
  height: naturalHeight,
  biome: biomeAt,
  trees: treeDensity,
  noise: regionNoise,
  seaLevel: 0,
  waters: WATERS,
  waterAt,
  fine: (x0, z0, x1, z1) => x1 > BOWL.x - BOWL.rx * 1.2 && x0 < BOWL.x + BOWL.rx * 1.2 && z1 > BOWL.z - BOWL.rz * 1.2 && z0 < BOWL.z + BOWL.rz * 1.2,
  ground,
};

/** Where Mount Takane's summit is seen from (x, y, z) looking along (dx, dz): how far off the
 *  heading (rad), how high above the horizon (rad), and how far away (m). */
export function summitView(x: number, y: number, z: number, dx: number, dz: number) {
  const sx = SUMMIT.x - x, sz = SUMMIT.z - z;
  const dist = Math.hypot(sx, sz);
  const a = Math.atan2(dx * sz - dz * sx, dx * sx + dz * sz);
  return { off: Math.abs(a), elev: Math.atan2(SUMMIT.y - y, dist), dist };
}
