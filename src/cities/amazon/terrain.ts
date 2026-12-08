// Sumaúma Falls' terrain: one height function for the whole map, and what grows where. A wide
// brown river in the south (y 0), a floodplain of creeks, a lagoon and a flooded forest, a 45-50 m
// escarpment, and a sandstone plateau (about 52 m at the rim) cut by the falls' gorge. Anything
// below 0 is the river's water plane. Pure TS (no three.js), ported from the layout's prototype
// with CITY.md 4.1's changes (no tepuis in the land; hummocks to 1.2 m; the Mother Tree's glade).

import { Simplex } from '../../core/rng';
import { clamp, lerp, smoothstep } from '../../core/math';
import {
  AMZ, CAIMAN_CREEK, CAIMAN_RAVINE, CLEARINGS, FALLS_CREEK, FLOODED, GORGE_CHANNEL, LAGOON, PLATEAU_RIVER, SANDBARS,
  type Channel,
} from './places';

const nA = new Simplex(AMZ.seedA);
const nB = new Simplex(AMZ.seedB);

// ---------------------------------------------------------------- the main river
/** z of the main river's north waterline at x (east of x 450 it swings north to the beach finish). */
export function bankZ(x: number) {
  return 600 + 45 * Math.sin(x * 0.0012 + 0.7) + 22 * Math.sin(x * 0.0037 + 2.1) - 250 * smoothstep(450, 950, x);
}
/** z of the far (south) waterline. */
export function farBankZ(x: number) {
  return bankZ(x) + 1150 + 140 * Math.sin(x * 0.0007 + 1.3);
}

// ---------------------------------------------------------------- the escarpment
/** z of the escarpment's top edge (the rim): the plateau lies north of it (smaller z). */
export function rimZ(x: number) {
  return -210 + 35 * Math.sin(x * 0.0021 + 0.4) + 18 * Math.sin(x * 0.0053 + 1.1);
}
/** Horizontal depth of the escarpment face, rim to foot (m). */
export const FACE = AMZ.face;

// ---------------------------------------------------------------- channels
interface Shape { c: Channel; len: number[]; total: number; minx: number; maxx: number; minz: number; maxz: number }
const shape = (c: Channel): Shape => {
  const len = [0];
  for (let i = 1; i < c.pts.length; i++) len.push(len[i - 1] + Math.hypot(c.pts[i][0] - c.pts[i - 1][0], c.pts[i][1] - c.pts[i - 1][1]));
  const pad = Math.max(...c.w) * 1.6;
  const xs = c.pts.map((p) => p[0]), zs = c.pts.map((p) => p[1]);
  return { c, len, total: len[len.length - 1], minx: Math.min(...xs) - pad, maxx: Math.max(...xs) + pad, minz: Math.min(...zs) - pad, maxz: Math.max(...zs) + pad };
};
const SHAPES = {
  gorge: shape(GORGE_CHANNEL), falls: shape(FALLS_CREEK), caiman: shape(CAIMAN_CREEK), ravine: shape(CAIMAN_RAVINE), plateau: shape(PLATEAU_RIVER),
};

/** The most a bank's wander widens a channel (1 + 0.1 x noise, noise within -1..1, with margin). */
const WANDER_MAX = 1.11;

interface ChannelHit { d: number; along: number; w: number }
const HIT: ChannelHit = { d: 0, along: 0, w: 0 };

/** Distance from (x, z) to a channel's centre line, how far along (0..1) and its half width there
 *  (into a shared scratch object: read it before the next call), or null far from it. */
function channelAt(s: Shape, x: number, z: number, reach = Infinity): ChannelHit | null {
  if (x < s.minx || x > s.maxx || z < s.minz || z > s.maxz) return null;
  const p = s.c.pts;
  let best = Infinity, along = 0, wi = 0;
  for (let i = 1; i < p.length; i++) {
    const ax = p[i - 1][0], az = p[i - 1][1], dx = p[i][0] - ax, dz = p[i][1] - az;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1);
    const d = Math.hypot(x - ax - dx * t, z - az - dz * t);
    if (d < best) {
      best = d;
      along = (s.len[i - 1] + t * (s.len[i] - s.len[i - 1])) / s.total;
      wi = lerp(s.c.w[i - 1], s.c.w[i], t);
    }
  }
  // past `reach` half widths even at the widest wander: skip the noise (load time)
  if (best > wi * WANDER_MAX * reach) return null;
  // banks wander a little so the channels never look drawn with a compass
  const wander = 1 + 0.1 * nB.noise(x * 0.013, z * 0.013);
  HIT.d = best; HIT.along = along; HIT.w = wi * wander;
  return HIT;
}

/** How far (x, z) is from the plateau river's centre line, in half widths (Infinity far off). */
export function plateauRiverD(x: number, z: number) {
  const q = channelAt(SHAPES.plateau, x, z);
  return q ? q.d / q.w : Infinity;
}

/** The plateau river's water level where its channel holds water, else null: never over the
 *  gorge's pit, where the falls take over. The land's waterAt, and its 'river' zone up there. */
export function plateauWaterAt(x: number, z: number): number | null {
  const q = channelAt(SHAPES.plateau, x, z);
  if (!q || q.d > q.w * 1.5) return null;
  const h = amazonHeight(x, z);
  return h < AMZ.plateauWater && h > PLATEAU_RIVER.bed - 1.5 ? AMZ.plateauWater : null;
}

/** Cut a channel into ground height h. */
function cut(s: Shape, x: number, z: number, h: number, bedAt?: (along: number) => number) {
  const q = channelAt(s, x, z, s.c.sheer > 0.5 ? 1.05 : 1.5);
  if (!q) return h;
  const edge = q.w * (s.c.sheer > 0.5 ? 1.05 : 1.5);
  if (q.d > edge) return h;
  const bed = bedAt ? bedAt(q.along) : s.c.bed;
  if (s.c.sheer > 0.5) {
    // gorge walls: a talus at the foot steepening to a sheer rim
    const u = clamp((q.d - q.w * 0.34) / (q.w * 0.71), 0, 1);
    return lerp(h, bed, 1 - Math.pow(u, 2.4));
  }
  // creek banks: a soft bank down to a flat bed
  const u = smoothstep(q.w * 0.55, edge, q.d);
  return Math.min(h, lerp(bed, h, u));
}

// ---------------------------------------------------------------- the height function
/** The sandbars with their turn's cosine and sine worked out once. */
const BARS = SANDBARS.map((b) => ({ ...b, c: Math.cos(b.rot), sn: Math.sin(b.rot) }));

/** Floodplain (várzea) ground between the escarpment's foot and the river. */
function floodplain(x: number, z: number) {
  const dB = bankZ(x) - z; // metres inland of the north waterline (negative: in the river)
  const far = z - farBankZ(x); // metres south of the far waterline
  if (dB < 0 && far < 0) {
    // the river: shelving to 9 m deep, sandy shallows at each bank
    const off = Math.min(-dB, -far);
    return -0.8 - Math.min(8.5, off * 0.045);
  }
  const d = dB >= 0 ? dB : far;
  // a beach for the first 30 m, a natural levee 60-140 m in, then the floodplain rising gently inland
  const beach = lerp(-0.8, 2.4, smoothstep(0, 30, d));
  const levee = 1.1 * Math.exp(-(((d - 95) / 45) ** 2));
  const plain = 3.3 + 3.2 * smoothstep(60, 900, d) + levee + 1.1 * nA.fbm(x * 0.0045, z * 0.0045, 3);
  return d < 30 ? beach : lerp(beach, plain, smoothstep(30, 70, d));
}

function plateau(x: number, z: number) {
  const s = rimZ(x) - z; // metres north of the rim
  // (no hills within 500 m of the rim: skip their noise)
  const hills = s <= 500 ? 0 : 75 * smoothstep(500, 2600, s) * (0.55 + 0.45 * nA.ridge(x * 0.0009, z * 0.0009, 3));
  return AMZ.plateau + 3.5 * nA.fbm(x * 0.003, z * 0.003, 3) + hills;
}

/** Ground height before the roads carve it. */
export function amazonHeight(x: number, z: number): number {
  const s = rimZ(x) - z; // + on the plateau, - below the rim
  let h: number;
  if (s >= 0) h = plateau(x, z);
  else if (s <= -FACE) h = floodplain(x, z);
  else {
    const t = (s + FACE) / FACE; // 0 at the foot, 1 at the rim
    const k = 0.35 * smoothstep(0, 0.55, t) + 0.65 * smoothstep(0.5, 0.95, t);
    h = lerp(floodplain(x, z), plateau(x, z), k);
  }
  // the flooded forest, then the lagoon: a bowl open to the river. The trees stand on hummocks
  // just above the water; none under the boardwalk's band (z 470-560 round the omega, a 16 m band
  // elsewhere) or the lagoon's glide, so the deck stays a bridge.
  const r0 = Math.hypot((x - FLOODED.x) / FLOODED.rx, (z - FLOODED.z) / FLOODED.rz);
  // (the noise grows r by 8 % at most: skip it well outside)
  if (r0 * 0.9 < 1.15) {
    const r = r0 * (1 + 0.08 * nB.noise(x * 0.01, z * 0.01));
    if (r < 1.15) {
      h = Math.min(h, lerp(AMZ.floodFloor, h, smoothstep(0.85, 1.12, r)));
      const band = x > -345 && x < -120 ? z > 470 && z < 560 : Math.abs(z - 543) < 16;
      const isle = nA.noise(x * 0.05, z * 0.05) + 0.35 * nB.noise(x * 0.13, z * 0.13);
      if (r < 0.85 && !band && isle > 0.25) h = Math.max(h, lerp(AMZ.floodFloor, AMZ.hummock, smoothstep(0.25, 0.5, isle)));
    }
  }
  {
    const r = Math.hypot((x - LAGOON.x) / LAGOON.rx, (z - LAGOON.z) / LAGOON.rz);
    if (r < 1.5) h = lerp(h, AMZ.lagoonFloor, 1 - smoothstep(0.8, 1.25, r));
  }
  // channels
  h = cut(SHAPES.plateau, x, z, h);
  // the ravine's bed steps down the face: the plateau stream's level at its head, the pool at its foot
  h = cut(SHAPES.ravine, x, z, h, (a) => lerp(47, -1, smoothstep(0.05, 1, a)));
  h = cut(SHAPES.caiman, x, z, h);
  h = cut(SHAPES.falls, x, z, h);
  h = cut(SHAPES.gorge, x, z, h);
  // sandbars just above the water
  for (const b of BARS) {
    if (h >= 0.7) break;
    const dx = x - b.x, dz = z - b.z, c = b.c, sn = b.sn;
    const r = Math.hypot((dx * c - dz * sn) / b.rx, (dx * sn + dz * c) / b.rz);
    if (r < 1.3) h = lerp(h, AMZ.sandbar, 1 - smoothstep(0.7, 1.15, r));
  }
  // fine ground roughness, none in the water (nor its noise)
  if (h > -0.5) h += 0.5 * nB.fbm(x * 0.02, z * 0.02, 2) * smoothstep(-0.5, 2, h);
  return h;
}

// ---------------------------------------------------------------- what grows where
export type AmazonZone = 'river' | 'flooded' | 'beach' | 'varzea' | 'face' | 'terra' | 'gorge';

/** Inside the flooded forest's ellipse (no noise). */
export function inFlooded(x: number, z: number) {
  return Math.hypot((x - FLOODED.x) / FLOODED.rx, (z - FLOODED.z) / FLOODED.rz) < 1;
}

/** Inside the gorge's walls. */
export function inGorge(x: number, z: number) {
  const g = channelAt(SHAPES.gorge, x, z);
  return !!g && g.d < g.w * 1.05;
}

/** The kind of ground at (x, z), from its height (pass it when known). */
export function zoneAt(x: number, z: number, h = amazonHeight(x, z)): AmazonZone {
  if (h < 0.2) return 'river';
  if (plateauWaterAt(x, z) !== null) return 'river'; // the plateau river: no trees, no canopy
  if (inFlooded(x, z)) return 'flooded';
  if (inGorge(x, z)) return 'gorge';
  if (h < 2.6) return 'beach';
  const s = rimZ(x) - z;
  if (s > 0) return 'terra';
  if (s > -FACE) return 'face';
  return 'varzea';
}

/** Inside a clearing (by `frac` of its radius), or null. */
export function clearingAt(x: number, z: number, frac = 1) {
  for (const c of CLEARINGS) if (Math.hypot(x - c.x, z - c.z) < c.r * frac) return c;
  return null;
}

/** Height of the forest canopy's top above the river (0 = open ground: water, beaches, the gorge).
 *  The canopy shell's surface, the far silhouette and the sightline checks. */
export function canopyTop(x: number, z: number): number {
  const h = amazonHeight(x, z);
  const zn = zoneAt(x, z, h);
  if (zn === 'river' || zn === 'beach' || zn === 'gorge') return 0;
  const lumps = 4 * nA.fbm(x * 0.02, z * 0.02, 2) + 3 * nB.noise(x * 0.006, z * 0.006);
  // the face: rock, vine curtains and shrubs; the flooded forest: trees standing in the water
  let height = zn === 'varzea' ? 27 : zn === 'flooded' ? 24 : zn === 'face' ? 8 : 34;
  for (const c of CLEARINGS) {
    const d = Math.hypot(x - c.x, z - c.z);
    if (d < c.r) height = Math.min(height, lerp(2, height, smoothstep(c.r * 0.8, c.r, d)));
  }
  return Math.max(h, 0) + height + lumps;
}

/** Shared smooth noise for the land (-1..1). */
const nLand = new Simplex(AMZ.seedLand);
export function landNoise(x: number, z: number, f = 1) {
  return nLand.noise(x * 0.01 * f, z * 0.01 * f);
}

/** The bounds that need the fine terrain mesh: the gorge and the ravine. */
const box = (pts: [number, number][], pad: number) => ({
  x0: Math.min(...pts.map((p) => p[0])) - pad, x1: Math.max(...pts.map((p) => p[0])) + pad,
  z0: Math.min(...pts.map((p) => p[1])) - pad, z1: Math.max(...pts.map((p) => p[1])) + pad,
});
const FINE = [box(GORGE_CHANNEL.pts, 110), box(CAIMAN_RAVINE.pts, 40)];

/** Chunks that need the fine terrain mesh: the gorge, the ravine and the escarpment's face. */
export function fineAt(x0: number, z0: number, x1: number, z1: number) {
  for (const b of FINE) if (x1 > b.x0 && x0 < b.x1 && z1 > b.z0 && z0 < b.z1) return true;
  for (const x of [x0, (x0 + x1) / 2, x1]) {
    const r = rimZ(x);
    if (z1 > r - 10 && z0 < r + FACE + 10) return true;
  }
  return false;
}
