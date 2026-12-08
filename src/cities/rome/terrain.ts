// Rome's ground: one height function for the Eternal City. +x is east, +z south, y up. The Tiber's
// water stands at y 0 between high stone quays; every other bit of ground stays above it. Distances
// between the hills are squeezed to about 70 % of the real city so a lap stays near 3 km; monuments
// keep their real sizes. A port of docs/cities/rome/scripts/romeRegion.ts with CITY.md section 4.1's
// two additions (the cut under the white monument and the arena's floor). Pure TS (no three.js).

import { Simplex } from '../../core/rng';
import { clamp, lerp, smoothstep } from '../../core/math';

const noise = new Simplex(753);

export const RIVER_BED = -4;
/** the banchine: paved quays at the water's edge, under the embankment walls */
export const QUAY_Y = 2.5;
/** the city's flat ground, which is also the top of the embankment walls (the Lungotevere) */
export const PLAIN_Y = 15;

/** The Tiber's centre line, upstream (north-west) to downstream (south). */
export const TIBER: [number, number][] = [
  [-560, -1750], [-520, -1200], [-600, -820], [-800, -560], [-960, -360], [-1000, -120],
  [-900, 90], [-720, 210], [-560, 262], [-430, 290], [-320, 318], [-245, 360], [-222, 420],
  [-220, 500], [-220, 640], [-232, 720], [-262, 820], [-300, 940], [-350, 1100], [-430, 1330],
  [-600, 1660], [-780, 2050],
];
export const TIBER_HALF = 40;
/** quay strip between the water and the embankment wall, on both banks */
export const QUAY_W = 26;

/** The river widens west round the island: a pool of water, and the boat-shaped island in it. */
export const POOL = { x: -268, z: 445, rx: 66, rz: 118, rot: 0.08 };
export const ISLAND = { x: -272, z: 445, rx: 27, rz: 92, rot: 0.08, top: 9 };

export interface Hill { name: string; x: number; z: number; rx: number; rz: number; rot: number; top: number; flat: number }
/** The hills, as tuff plateaus: flat on top (inside `flat` of the radius) with steep sides. */
export const HILLS: Hill[] = [
  { name: 'Capitoline', x: -40, z: 196, rx: 112, rz: 122, rot: 0.2, top: 23, flat: 0.66 },
  { name: 'Palatine', x: 232, z: 600, rx: 165, rz: 112, rot: 0.49, top: 21, flat: 0.6 },
  { name: 'Oppian', x: 700, z: 190, rx: 190, rz: 120, rot: 0.45, top: 9, flat: 0.3 },
  { name: 'Celian', x: 690, z: 830, rx: 210, rz: 150, rot: 0.3, top: 17, flat: 0.5 },
  { name: 'Aventine', x: 60, z: 960, rx: 210, rz: 150, rot: 0.49, top: 19, flat: 0.55 },
  { name: 'Quirinal', x: 260, z: -330, rx: 260, rz: 150, rot: -0.3, top: 30, flat: 0.45 },
  { name: 'Esquiline', x: 900, z: 120, rx: 300, rz: 200, rot: 0.2, top: 26, flat: 0.4 },
  { name: 'Pincio', x: -120, z: -1150, rx: 380, rz: 220, rot: 0.1, top: 34, flat: 0.45 },
  { name: 'Vatican', x: -1750, z: -520, rx: 330, rz: 300, rot: 0, top: 22, flat: 0.35 },
  { name: 'Monte Mario', x: -1550, z: -1900, rx: 520, rz: 360, rot: 0.5, top: 105, flat: 0.15 },
  { name: 'Testaccio', x: -260, z: 1720, rx: 110, rz: 90, rot: 0, top: 26, flat: 0.1 },
];

/** The Janiculum: a long ridge west of the Tiber, from the Vatican south past Trastevere. */
export const JANICULUM: [number, number][] = [[-1450, -260], [-1260, 120], [-1180, 520], [-1200, 980], [-1320, 1400]];

export interface Basin { name: string; x: number; z: number; rx: number; rz: number; rot: number; y: number; edge: number }
/** Low ground carved below the plain: the valleys between the hills and the excavated fora.
 *  `y` is the floor's height, `edge` the width of the sloping rim (m). */
export const BASINS: Basin[] = [
  { name: 'Circus Maximus', x: 186, z: 760, rx: 250, rz: 64, rot: 0.49, y: 10, edge: 26 },
  { name: 'Forum Romanum', x: 205, z: 330, rx: 150, rz: 56, rot: 0.56, y: 8.5, edge: 10 },
  { name: "Trajan's Forum", x: 175, z: 35, rx: 70, rz: 42, rot: 0.67, y: 9.5, edge: 6 },
  { name: 'Forum of Caesar', x: 214.0, z: 184.6, rx: 60, rz: 18, rot: 0.436, y: 9, edge: 6 },
  { name: 'Fora of Augustus and Nerva', x: 313.8, z: 136.3, rx: 80, rz: 24, rot: 0.436, y: 9.5, edge: 6 },
];
/** The arena's floor inside the great amphitheatre (its base 14.6 less 6), seen from high cameras
 *  and through the broken south side. */
export const ARENA_BASIN: Basin = { name: 'arena', x: 560.8, z: 425.3, rx: 43, rz: 27, rot: 0.4363, y: 8.6, edge: 3 };
/** The gladiator school's half-excavated oval, sunk below the street. */
export const LUDUS_BASIN: Basin = { name: 'ludus', x: 726, z: 495, rx: 38, rz: 25, rot: 0.4363, y: 11.5, edge: 3 };
const ALL_BASINS = [...BASINS, ARENA_BASIN, LUDUS_BASIN];

/** The white monument's base on the piazza (m), and the box its hill cut covers. */
export const VITTORIANO_Y = 15.53;
export const VITTORIANO_CUT = { x0: -70, x1: 70, z0: 94, z1: 230, feather: 6, cz: 162 };

/** The white monument's stepped top above its base (m), local x east and z south of its centre
 *  (LANDMARKS 3.2): the ground is held under it so the hill never pokes through a terrace. */
export function vittorianoTop(lx: number, lz: number): number {
  const ax = Math.abs(lx);
  if (lz < -58) return 1.4;
  if (lz < -28) return ax < 22 ? 1.4 + (9.6 * (lz + 58)) / 30 : 11;
  if (lz < -14) return ax < 30 ? 11 : ax < 42 ? 11 + (11 * (lz + 28)) / 14 : 22;
  if (lz < 24) {
    if (ax < 24) return lz < 14 ? 22 : 43;
    if (ax < 40) return 22 + (21 * (lz + 14)) / 38;
    return 43;
  }
  if (lz < 40) return 43;
  return 62;
}

/** How far (m) (x, z) lies outside the cut's box (0 inside). */
function cutD(x: number, z: number) {
  const c = VITTORIANO_CUT;
  return Math.hypot(Math.max(c.x0 - x, 0, x - c.x1), Math.max(c.z0 - z, 0, z - c.z1));
}

/** Smooth plateau profile: 1 inside `flat` of the radius, 0 beyond it. */
function plateauK(r: number, flat: number) {
  return 1 - smoothstep(flat, 1, r);
}

export function ellR(x: number, z: number, cx: number, cz: number, rx: number, rz: number, rot: number) {
  const dx = x - cx, dz = z - cz;
  const c = Math.cos(rot), s = Math.sin(rot);
  const u = (dx * c + dz * s) / rx, v = (-dx * s + dz * c) / rz;
  return Math.hypot(u, v);
}

/** Distance from (x, z) to a polyline, and the index of its nearest segment. */
export function polyDist(p: [number, number][], x: number, z: number) {
  let best = Infinity, seg = 0, along = 0;
  for (let i = 1; i < p.length; i++) {
    const ax = p[i - 1][0], az = p[i - 1][1], dx = p[i][0] - ax, dz = p[i][1] - az;
    const l2 = dx * dx + dz * dz;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1);
    const d = Math.hypot(x - ax - dx * t, z - az - dz * t);
    if (d < best) { best = d; seg = i - 1; along = t; }
  }
  return { d: best, seg, along };
}

/** Distance from (x, z) to a polyline (no allocation: the height function runs every frame). */
export function polyDistD(p: [number, number][], x: number, z: number): number {
  let best = Infinity;
  for (let i = 1; i < p.length; i++) {
    const ax = p[i - 1][0], az = p[i - 1][1], dx = p[i][0] - ax, dz = p[i][1] - az;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1);
    const ex = x - ax - dx * t, ez = z - az - dz * t;
    const d = ex * ex + ez * ez;
    if (d < best) best = d;
  }
  return Math.sqrt(best);
}

/** Signed distance from (x, z) to the Tiber's water (negative in the water). */
export function waterDist(x: number, z: number) {
  const main = polyDistD(TIBER, x, z) - TIBER_HALF;
  const r = ellR(x, z, POOL.x, POOL.z, POOL.rx, POOL.rz, POOL.rot);
  const dist = Math.hypot(x - POOL.x, z - POOL.z);
  const pool = r > 1e-6 ? dist - dist / r : -Math.min(POOL.rx, POOL.rz);
  return Math.min(main, pool);
}

/** Natural terrain height (before road carving). */
export function naturalHeight(x: number, z: number): number {
  // the plain: old city ground, barely rolling
  let h = PLAIN_Y + 0.9 * noise.fbm(x * 0.006, z * 0.006, 3);
  // the hills: steep tuff plateaus with a little relief on top
  for (const hl of HILLS) {
    const r = ellR(x, z, hl.x, hl.z, hl.rx, hl.rz, hl.rot);
    if (r < 1) h += hl.top * plateauK(r, hl.flat) * (1 + 0.06 * noise.noise(x * 0.02, z * 0.02));
  }
  // the Janiculum ridge west of the river
  const jd = polyDistD(JANICULUM, x, z);
  if (jd < 420) h += 62 * (1 - smoothstep(90, 420, jd));
  // the Campagna swelling towards the Alban Hills, 2-3 km out to the south-east
  const cr = ellR(x, z, 2300, 2400, 1200, 500, -0.75);
  if (cr < 1) h += 45 * (1 - smoothstep(0, 1, cr));
  // valleys and excavations, and the arena's floor
  for (const b of ALL_BASINS) {
    const r = ellR(x, z, b.x, b.z, b.rx, b.rz, b.rot);
    if (r > 1.6) continue;
    const rim = Math.min(b.rx, b.rz);
    const k = 1 - smoothstep(1 - b.edge / rim, 1, r);
    h = lerp(h, b.y, k);
  }
  // the hill cut under the white monument: the ground stays 0.6 m under its terraces
  const cd = cutD(x, z);
  if (cd < VITTORIANO_CUT.feather) {
    const c = VITTORIANO_CUT;
    const lx = clamp(x, c.x0, c.x1), lz = clamp(z, c.z0, c.z1) - c.cz;
    const cap = VITTORIANO_Y + vittorianoTop(lx, lz) - 0.6;
    if (h > cap) h = lerp(cap, h, smoothstep(0, c.feather, cd));
  }
  // the Tiber: water at 0 between vertical quay walls; a paved quay at QUAY_Y along each bank;
  // then the embankment walls straight up to the Lungotevere (the plain)
  const t = waterDist(x, z);
  if (t < QUAY_W + 8) {
    const quay = QUAY_Y + 0.15 * noise.noise(x * 0.05, z * 0.05);
    const wall = smoothstep(QUAY_W, QUAY_W + 3, t); // the embankment wall (muraglione)
    let g = lerp(quay, Math.max(h, PLAIN_Y - 0.5), wall);
    g = lerp(RIVER_BED, g, smoothstep(-1.5, 0.5, t)); // the quay wall into the water
    h = Math.min(h, g);
  }
  // the island rises out of the water
  const ir = ellR(x, z, ISLAND.x, ISLAND.z, ISLAND.rx, ISLAND.rz, ISLAND.rot);
  if (ir < 1.15) h = Math.max(h, lerp(RIVER_BED, ISLAND.top, 1 - smoothstep(0.86, 1.04, ir)));
  return h;
}

/** Where the Tiber's water is: inside the river's outline wherever the ground is below the water,
 *  so the island's shelving shore counts as water too. */
export function inRiver(x: number, z: number) {
  const t = waterDist(x, z);
  return t < 0.5 && naturalHeight(x, z) < 0;
}

/** True inside the white monument's cut (feather included). */
export function inVittorianoCut(x: number, z: number, grow = 0) {
  return cutD(x, z) <= grow;
}

/** The fine terrain mesh: wherever walls are sheer (the quays and embankments, the basins' rims,
 *  the monument's cut, the tunnel's cut). */
export function fineAt(x0: number, z0: number, x1: number, z1: number): boolean {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hr = Math.hypot(x1 - x0, z1 - z0) / 2;
  const wd = waterDist(cx, cz);
  if (wd < QUAY_W + 8 + hr && wd > -12 - hr) return true;
  for (const b of ALL_BASINS) {
    const r = ellR(cx, cz, b.x, b.z, b.rx, b.rz, b.rot);
    const rim = Math.min(b.rx, b.rz);
    if (Math.abs(r - 1) * rim < b.edge + hr + 4) return true;
  }
  if (cutD(cx, cz) < hr + VITTORIANO_CUT.feather) return true;
  // the tunnel's cut under the Capitoline
  if (cx > -170 - hr && cx < -50 + hr && cz > 90 - hr && cz < 280 + hr) return true;
  return false;
}
