// Roma, the Eternal City: one height function for the Rome track (a draft for the city framework).
// +x is east, +z is south, y is up. The Tiber's water is the global water plane at y = 0; every
// other bit of ground stays above it. Distances between the hills are squeezed to about 70% of the
// real city so a lap stays near 3 km; monuments keep their real sizes. Pure TS, runs in Node.

import { Simplex } from '/home/user/driftwing-gp/src/core/rng';
import { clamp, lerp, smoothstep } from '/home/user/driftwing-gp/src/core/math';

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

/** The river widens west round Isola Tiberina: a pool of water, and the boat-shaped island in it.
 *  The east bank (the quay the road runs along) stays straight. */
export const POOL = { x: -268, z: 445, rx: 66, rz: 118, rot: 0.08 };
export const ISLAND = { x: -272, z: 445, rx: 27, rz: 92, rot: 0.08, top: 9 };

export interface Hill { name: string; x: number; z: number; rx: number; rz: number; rot: number; top: number; flat: number }
/** The hills, as tuff plateaus: flat on top (inside `flat` of the radius) with steep sides. `top`
 *  is the height above the plain. */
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
  // the Circus Maximus: the long grass valley between the Palatine and the Aventine
  { name: 'Circus Maximus', x: 186, z: 760, rx: 250, rz: 64, rot: 0.49, y: 10, edge: 26 },
  // the Roman Forum, dug out below the street
  { name: 'Forum Romanum', x: 205, z: 330, rx: 150, rz: 56, rot: 0.56, y: 8.5, edge: 10 },
  // Trajan's Forum, beside Piazza Venezia
  { name: "Trajan's Forum", x: 175, z: 35, rx: 70, rz: 42, rot: 0.67, y: 9.5, edge: 6 },
  // the Imperial Fora either side of Via dei Fori Imperiali: the avenue runs on its old embankment
  // between them, 6 m above the excavations (their rims start 13 m beyond the corridor's edge)
  { name: 'Forum of Caesar', x: 214.0, z: 184.6, rx: 60, rz: 18, rot: 0.436, y: 9, edge: 6 },
  { name: 'Fora of Augustus and Nerva', x: 313.8, z: 136.3, rx: 80, rz: 24, rot: 0.436, y: 9.5, edge: 6 },
];

/** Smooth plateau profile: 1 inside `flat` of the radius, 0 beyond it. */
function plateauK(r: number, flat: number) {
  return 1 - smoothstep(flat, 1, r);
}

function ellR(x: number, z: number, cx: number, cz: number, rx: number, rz: number, rot: number) {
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

/** Signed distance from (x, z) to the Tiber's water (negative in the water). */
export function waterDist(x: number, z: number) {
  const main = polyDist(TIBER, x, z).d - TIBER_HALF;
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
  const jd = polyDist(JANICULUM, x, z).d;
  h += 62 * (1 - smoothstep(90, 420, jd));
  // the Campagna swelling towards the Alban Hills, 2-3 km out to the south-east: low enough to hide
  // only the foot of the hills themselves, which are the backdrop ridge 17 km away
  h += 45 * (1 - smoothstep(0, 1, ellR(x, z, 2300, 2400, 1200, 500, -0.75)));
  // valleys and excavations
  for (const b of BASINS) {
    const r = ellR(x, z, b.x, b.z, b.rx, b.rz, b.rot);
    if (r > 1.6) continue;
    const rim = Math.min(b.rx, b.rz);
    const k = 1 - smoothstep(1 - b.edge / rim, 1, r);
    h = lerp(h, b.y, k);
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
  // Isola Tiberina rises out of the water
  const ir = ellR(x, z, ISLAND.x, ISLAND.z, ISLAND.rx, ISLAND.rz, ISLAND.rot);
  if (ir < 1.15) h = Math.max(h, lerp(RIVER_BED, ISLAND.top, 1 - smoothstep(0.86, 1.04, ir)));
  return h;
}

/** Where the Tiber's water is (land.waterAt, the map and the checks): inside the river's outline
 *  wherever the ground is below the water, so the island's shelving shore counts as water too. */
export function inRiver(x: number, z: number) {
  return waterDist(x, z) < 0.5 && naturalHeight(x, z) < 0;
}
