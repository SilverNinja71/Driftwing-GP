// Madrid: the land. A warm stone plateau 44-58 m up, an escarpment down to the river park, the
// straight walled canal (the city's only water below 0), wooded hills on the west bank, the
// Sierra's foothills in the north, eastern hills and the meseta in the south. La Caldera's bowl,
// the rail cutting and the Columna's underpass are cut into it here. Pure TS (no three.js).
// The height function is LAYOUT 3.1 verbatim (CITY.md 4.1) plus the two pond hollows.

import { Simplex } from '../../core/rng';
import { clamp, lerp, smoothstep } from '../../core/math';
import type { GroundSample, Land, WaterBody } from '../types';
import { MADRID, CUESTA_Z, CALDERA, UNDERPASS } from './places';
import { pavingAt, type PavingSample } from './paving';

const noise = new Simplex(19780604);
const noise2 = new Simplex(1561);

/** x of the escarpment's foot (where the river park begins) at z. */
export function bluffToeX(z: number) {
  return -1330 + 18 * Math.sin(z * 0.0021 + 1.1);
}
/** x of the escarpment's top edge (the old city's western edge) at z. */
export function bluffTopX(z: number) {
  return bluffToeX(z) + MADRID.bluffW + 165 * Math.exp(-(((z - CUESTA_Z) / 200) ** 2));
}

/** The old city's plateau, before the escarpment, the stadium and the cuttings. */
export function cityPlateau(x: number, z: number) {
  let h = MADRID.cityY + 0.009 * Math.max(0, -z) - 0.004 * Math.max(0, z);
  h += 1.6 * noise.fbm(x * 0.0011, z * 0.0011, 2);
  h += 55 * smoothstep(1400, 3600, x) * (0.55 + 0.45 * noise.ridge(x * 0.0007, z * 0.0007, 3));
  h += -10 * smoothstep(900, 2600, z) + 70 * smoothstep(2600, 4800, z) * noise.ridge(x * 0.0006 + 3, z * 0.0006, 3);
  const north = -z - 2600 + 0.35 * x;
  h += 520 * smoothstep(0, 2200, north) * (0.55 + 0.45 * noise.ridge(x * 0.00045 + 7, z * 0.00045, 4));
  return h;
}

/** LAYOUT 3.1's height, without the pond hollows. */
export function baseHeight(x: number, z: number): number {
  const M = MADRID;
  const top = bluffTopX(z), toe = bluffToeX(z), wallE = M.riverEastWall, rc = wallE - M.riverHalfW, wallW = rc - M.riverHalfW;
  let h: number;
  if (x >= top) {
    h = cityPlateau(x, z);
  } else if (x >= toe) {
    // the escarpment: an even slope with rounded top and foot (terraced gardens)
    const t = (x - toe) / (top - toe);
    const s = lerp(t, t * t * (3 - 2 * t), 0.35);
    h = lerp(M.parkY, cityPlateau(top, z), s) + 1.5 * noise2.fbm(x * 0.02, z * 0.02, 2) * Math.sin(Math.PI * t);
  } else if (x >= wallE + 1.5) {
    // the east park terrace: lawns with low mounds, flat along the promenade
    h = M.parkY + 0.6 * Math.max(0, noise2.fbm(x * 0.012, z * 0.012, 2)) * smoothstep(wallE + 8, wallE + 40, x) * smoothstep(toe - 6, toe - 40, x);
  } else if (x > wallW - 1.5) {
    // the canal between vertical stone walls (the wall kit hides the 1.5 m slope cells)
    const d = Math.min(x - (wallW - 1.5), wallE + 1.5 - x);
    h = lerp(M.parkY, M.riverBed, smoothstep(0, 1.5, d));
  } else {
    // west bank: a 110 m terrace, then the wooded hills rising to 90-130 m
    const dw = wallW - 1.5 - x;
    const hills = 95 * smoothstep(110, 1400, dw) * (0.7 + 0.3 * noise.ridge(x * 0.0012, z * 0.0012, 3));
    h = M.parkY + hills + 4 * noise.fbm(x * 0.004, z * 0.004, 2) * smoothstep(110, 300, dw);
    const north = -z - 2600 + 0.35 * x;
    h += 520 * smoothstep(0, 2200, north) * (0.55 + 0.45 * noise.ridge(x * 0.00045 + 7, z * 0.00045, 4));
  }
  // La Caldera: the pitch 14 m below the plaza
  const S = M.stadium;
  const e = Math.hypot((x - S.x) / S.ax, (z - S.z) / S.az);
  if (e < 1.05) h = lerp(h - S.pitchDepth, h, smoothstep(0.72, 1.0, e));
  // the railway cutting
  const R = M.rail;
  const dzr = Math.abs(z - R.z);
  if (dzr < R.halfW + 2 && x > toe) h -= R.depth * (1 - smoothstep(R.halfW, R.halfW + 2, dzr)) * smoothstep(toe, toe + 60, x);
  // the underpass slot under the Plaza de la Columna
  const U = M.underpass;
  if (Math.abs(x) < U.halfW + 2) {
    const along = z < U.z0 ? smoothstep(U.z0 - U.ramp, U.z0, z) : z > U.z1 ? 1 - smoothstep(U.z1, U.z1 + U.ramp, z) : 1;
    h -= U.depth * along * (1 - smoothstep(U.halfW, U.halfW + 2, Math.abs(x)));
  }
  return h;
}

// ---------- water ----------

export const DIOSA = { x: -48, z: 0, level: 43.3, r: 18, floor: 42.4, flat: 17 };
export const ALAMEDA = {
  level: 44.9, dip: 1.6, ease: 4,
  lobes: [{ x: 455, z: -80, rx: 40, rz: 28 }, { x: 520, z: -80, rx: 45, rz: 30 }, { x: 585, z: -80, rx: 40, rz: 28 }],
};
/** The canal between its walls. */
export const CANAL = { x0: MADRID.riverEastWall - 2 * MADRID.riverHalfW, x1: MADRID.riverEastWall, z0: -4200, z1: 4200 };

export const WATERS: WaterBody[] = [
  { id: 'diosa', kind: 'pond', level: DIOSA.level, ellipses: [{ x: DIOSA.x, z: DIOSA.z, rx: DIOSA.r, rz: DIOSA.r }], colour: '#3e6f78', calm: 0.25 },
  { id: 'alameda', kind: 'pond', level: ALAMEDA.level, ellipses: ALAMEDA.lobes, colour: '#2c4a3a', calm: 0.06 },
];

/** The smallest normalized distance to the Alameda lake's lobes (< 1 inside). */
export function alamedaD(x: number, z: number) {
  let d = Infinity;
  for (const l of ALAMEDA.lobes) d = Math.min(d, Math.hypot((x - l.x) / l.rx, (z - l.z) / l.rz));
  return d;
}

/** How deep (0..1 of ALAMEDA.dip) the lake's hollow is at (x, z): full inside, easing out over the lobes' outer 4 m. */
function alamedaHollow(x: number, z: number) {
  let k = 0;
  for (const l of ALAMEDA.lobes) {
    const d = Math.hypot((x - l.x) / l.rx, (z - l.z) / l.rz);
    if (d >= 1) continue;
    k = Math.max(k, 1 - smoothstep(1 - ALAMEDA.ease / Math.min(l.rx, l.rz), 1, d));
  }
  return k;
}

/** Natural height of Madrid's ground (before the roads carve it): LAYOUT 3.1 plus the pond hollows. */
export function madridHeight(x: number, z: number): number {
  let h = baseHeight(x, z);
  const dr = Math.hypot(x - DIOSA.x, z - DIOSA.z);
  if (dr < DIOSA.r) h = lerp(DIOSA.floor, h, smoothstep(DIOSA.flat, DIOSA.r, dr));
  if (x > 400 && x < 640 && z > -120 && z < -40) h -= ALAMEDA.dip * alamedaHollow(x, z);
  return h;
}

export function waterAt(x: number, z: number): number | null {
  if (Math.hypot(x - DIOSA.x, z - DIOSA.z) < DIOSA.r) return DIOSA.level;
  if (alamedaD(x, z) < 1) return ALAMEDA.level;
  if (x > CANAL.x0 && x < CANAL.x1 && z > CANAL.z0 && z < CANAL.z1) return MADRID.riverY;
  return null;
}

// ---------- biomes ----------

export type Biome = 'canal' | 'beach' | 'terrace' | 'garden' | 'escarpment' | 'dehesa' | 'park' | 'avenue' | 'plaza' | 'sierra' | 'meseta';

/** The avenue stretches (30 m either side): the Gran Paseo and the Avenida de las Luces. */
const AVENUES: [number, number][][] = [
  [[0, -1900], [0, 0], [-48, 48], [-130, 48], [-300, 46], [-450, 58], [-600, -14], [-790, -96], [-846, -88]],
  [[0, 0], [0, 240]],
  [[-280, -1660], [-280, -720], [0, -725]],
];
function avenueD(x: number, z: number) {
  let best = Infinity;
  for (const line of AVENUES) {
    for (let i = 0; i + 1 < line.length; i++) {
      const [ax, az] = line[i], [bx, bz] = line[i + 1];
      const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
      const f = clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1);
      best = Math.min(best, Math.hypot(x - ax - dx * f, z - az - dz * f));
    }
  }
  return best;
}

/** Ground slope (rise over run) from the height function. */
function slopeAt(x: number, z: number) {
  const e = 3;
  const gx = (madridHeight(x + e, z) - madridHeight(x - e, z)) / (2 * e);
  const gz = (madridHeight(x, z + e) - madridHeight(x, z - e)) / (2 * e);
  return Math.hypot(gx, gz);
}

function biomeWith(x: number, z: number, h: number, slope: number): Biome {
  if (x >= CANAL.x0 && x <= CANAL.x1) return 'canal';
  if (x >= -1419 && x <= -1325 && z >= 450 && z <= 860) return 'beach';
  if (h < 12 && x > CANAL.x1) return 'terrace';
  if (x >= -1300 && x <= -920 && z >= -130 && z <= 250) return 'garden';
  if (slope > 0.35 || (h > 10 && h < 40 && x < -1000)) return 'escarpment';
  if (x < CANAL.x0) return z < -2500 || h > 120 ? 'sierra' : 'dehesa';
  // La Caldera's bowl: the pitch and its run-off are lawn (the stadium draws the striped pitch over it)
  if (((x - CALDERA.x) / (CALDERA.ax + 6)) ** 2 + ((z - CALDERA.z) / (CALDERA.az + 6)) ** 2 < 1) return 'park';
  if ((x >= 140 && x <= 1100 && z >= -420 && z <= 250) || (x >= -850 && x <= -750 && z >= -55 && z <= 35)) return 'park';
  if (h >= 40 && x >= -1000 && x <= 1600 && z >= -2000 && z <= 900 && avenueD(x, z) < 30) return 'avenue';
  if (h >= 30 && x >= -1000 && x <= 1600 && z >= -2000 && z <= 900) return 'plaza';
  if (z < -2500 || h > 120) return 'sierra';
  return 'meseta';
}

export function biomeAt(x: number, z: number): Biome {
  return biomeWith(x, z, madridHeight(x, z), slopeAt(x, z));
}

export function treeDensity(x: number, z: number) {
  return clamp(0.5 + noise2.fbm(x * 0.003 + 7, z * 0.003 - 3, 2) * 0.6, 0, 1);
}

export function regionNoise(x: number, z: number, f = 0.01) {
  return noise.noise(x * f, z * f);
}

// ---------- ground colours (ATMOSPHERE 2.1, 2.2) ----------

/** sRGB hex to linear RGB (as three.js stores colours). */
function lin(hex: string): [number, number, number] {
  const v = parseInt(hex.slice(1), 16);
  const f = (c: number) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return [f((v >> 16) & 255), f((v >> 8) & 255), f(v & 255)];
}

export const GROUND = {
  paving: lin('#6e6a64'), pavingLight: lin('#8d8981'), lawn: lin('#5d7a34'), lawnDry: lin('#9a9058'), albero: lin('#c9b48c'),
  sand: lin('#e2cfa4'), wetSand: lin('#a89470'), dehesa: lin('#b8a56a'), dehesaAlt: lin('#a8955e'), canopy: lin('#3b4728'),
  scrub: lin('#6b6a40'), arkose: lin('#b89a7a'), escarp: lin('#b88f6a'), wheat: lin('#b9a85c'), barley: lin('#8f9a52'),
  ploughed: lin('#b08a52'), fallow: lin('#c9b37a'), poppy: lin('#c8463a'), oliveRow: lin('#6b6a40'), hillsEast: lin('#a8955e'),
  granite: lin('#7a7670'), pinewood: lin('#33452a'), pinewoodAlt: lin('#3f5230'), alpine: lin('#7c8048'), snow: lin('#eef2f6'),
  geranium: lin('#c84a5a'), marigold: lin('#e8c040'), salvia: lin('#7a5cc8'), bed: lin('#3d3a30'), masonry: lin('#8e8a82'),
  pondBed: lin('#3d5248'), deep: lin('#1b3a40'),
  asphalt: lin('#46443f'), asphaltAlt: lin('#524f4a'), asphaltPatch: lin('#3a3835'),
  flags: lin('#97989a'), flagsAlt: lin('#86878a'), kerb: lin('#cfd0d0'), square: lin('#8a8c8f'), squareAlt: lin('#6f7175'),
  patio: lin('#8e8a84'),
};

const set = (o: GroundSample, c: [number, number, number]) => { o.r = c[0]; o.g = c[1]; o.b = c[2]; };
const mixInto = (o: GroundSample, c: [number, number, number], k: number) => {
  o.r += (c[0] - o.r) * k; o.g += (c[1] - o.g) * k; o.b += (c[2] - o.b) * k;
};
const fract = (v: number) => v - Math.floor(v);
const hash = (a: number, b: number) => fract(Math.sin(a * 127.1 + b * 311.7) * 43758.5453);

/** The meseta's field patchwork on a jittered 180 m grid. */
function meseta(x: number, z: number, f: number, o: GroundSample) {
  const cx = Math.floor((x + 37 * Math.sin(z / 90)) / 180), cz = Math.floor(z / 180);
  const r = hash(cx, cz);
  if (r < 0.4) { set(o, GROUND.wheat); if (f > 0.97) set(o, GROUND.poppy); }
  else if (r < 0.6) set(o, GROUND.barley);
  else if (r < 0.8) set(o, GROUND.fallow);
  else if (r < 0.95) set(o, GROUND.ploughed);
  else {
    set(o, GROUND.arkose);
    if (fract(x / 8) < 0.3 && fract(z / 8) < 0.3) set(o, GROUND.oliveRow);
  }
  if (x > 1600) mixInto(o, GROUND.hillsEast, 0.5);
}

/**
 * The paved city: asphalt streets between the blocks, granite pavements along the buildings and the
 * road (a light kerb where the road's shoulder ends), granite squares where the blocks open out and
 * along the boulevards, and paved patios with a little green in the blocks' courtyards.
 */
const pv: PavingSample = { d: 60, court: 0 };
function city(x: number, z: number, roadDist: number, avenue: boolean, n: number, f: number, o: GroundSample) {
  o.veg = 0;
  // the street plan, read off the building layout (built on the first call)
  const p = pavingAt(x, z, pv);
  const d = p.d;
  // granite flags: the base everywhere, a touch lighter in the open squares
  set(o, GROUND.flags); mixInto(o, GROUND.flagsAlt, 0.5 * n);
  const open = Math.max(smoothstep(24, 34, d), avenue ? 1 : 0);
  if (open > 0) {
    // the squares and boulevards: big granite panels, every other one a shade darker
    mixInto(o, GROUND.square, open);
    const panel = (Math.floor(x / 10) + Math.floor(z / 10)) & 1;
    mixInto(o, GROUND.squareAlt, open * (0.2 * f + 0.45 * panel));
  }
  // asphalt: the streets between the blocks (pavements 4.5 m deep along the buildings, 7 m along the road)
  if (!avenue) {
    const k = smoothstep(4, 6, d) * (1 - open) * smoothstep(6, 8, roadDist);
    if (k > 0) {
      const a = GROUND.asphalt;
      const r = a[0] + (GROUND.asphaltAlt[0] - a[0]) * n, g = a[1] + (GROUND.asphaltAlt[1] - a[1]) * n, b = a[2] + (GROUND.asphaltAlt[2] - a[2]) * n;
      o.r += (r - o.r) * k; o.g += (g - o.g) * k; o.b += (b - o.b) * k;
      // patched and resurfaced stretches
      if (hash(Math.floor(x / 26), Math.floor(z / 26)) > 0.82) mixInto(o, GROUND.asphaltPatch, 0.6 * k);
    }
  }
  // the courtyards: paved patios with gardens
  if (p.court > 0) {
    mixInto(o, GROUND.patio, p.court);
    const green = smoothstep(0.45, 0.62, f) * p.court;
    if (green > 0) { mixInto(o, GROUND.lawn, green * 0.8); o.veg = green * 0.6; }
  }
  // the kerb: the first metre past the road's shoulder
  if (roadDist < 1.6) mixInto(o, GROUND.kerb, 1 - smoothstep(0.6, 1.6, roadDist));
}

export function ground(x: number, z: number, h: number, ny: number, roadDist: number, _theme: string, o: GroundSample) {
  const slope = Math.sqrt(Math.max(0, 1 - ny * ny)) / Math.max(ny, 0.05);
  const biome = biomeWith(x, z, h, slope);
  const n = regionNoise(x, z, 0.012) * 0.5 + 0.5;
  const f = regionNoise(x + 91, z - 37, 0.048) * 0.5 + 0.5;
  o.veg = 0; o.rock = 0; o.tone = 0.6;
  // under water: the canal's bed and the ponds' floors
  const water = waterAt(x, z);
  if (water !== null && h < water - 0.2) {
    set(o, biome === 'canal' ? GROUND.bed : GROUND.pondBed);
    mixInto(o, GROUND.deep, smoothstep(0.3, 4, water - h) * (biome === 'canal' ? 0.3 : 0.6));
    return;
  }
  let rock = GROUND.arkose;
  switch (biome) {
    case 'canal':
      set(o, GROUND.masonry); rock = GROUND.masonry; o.tone = 1;
      break;
    case 'beach':
      set(o, GROUND.sand);
      if (Math.abs(x + 1417) < 3 && z > 558 && z < 684) set(o, GROUND.wetSand);
      break;
    case 'terrace':
      set(o, GROUND.lawn); mixInto(o, GROUND.lawnDry, 0.3 * n); o.veg = 1;
      if (Math.abs(Math.sin(z * 0.035 + n * 2)) < 0.06) { set(o, GROUND.albero); o.veg = 0; }
      break;
    case 'garden':
      set(o, GROUND.lawn); mixInto(o, GROUND.lawnDry, 0.25 * n); o.veg = 1;
      if (fract((h + n) / 4) < 0.18) { set(o, GROUND.albero); o.veg = 0; }
      else if (f > 0.93) { set(o, [GROUND.geranium, GROUND.marigold, GROUND.salvia][Math.floor(hash(Math.floor(x / 6), Math.floor(z / 6)) * 3)]); }
      break;
    case 'escarpment':
      set(o, GROUND.scrub); mixInto(o, GROUND.arkose, 0.4 * n); o.veg = 0.6; rock = GROUND.escarp;
      break;
    case 'dehesa':
      set(o, GROUND.dehesa); mixInto(o, GROUND.dehesaAlt, 0.4 * n);
      mixInto(o, GROUND.canopy, smoothstep(0.55, 0.7, noise2.fbm(x / 9, z / 9, 2) * 0.5 + 0.5));
      o.veg = 1; rock = GROUND.granite; o.tone = 1;
      break;
    case 'park':
      set(o, GROUND.lawn); mixInto(o, GROUND.lawnDry, 0.2 * n); o.veg = 1;
      // albero paths every 60 m, but none across La Caldera's pitch
      const bowl = ((x - CALDERA.x) / (CALDERA.ax + 6)) ** 2 + ((z - CALDERA.z) / (CALDERA.az + 6)) ** 2 < 1;
      if (!bowl && Math.min(fract(x / 60), fract(z / 60)) < 0.05) { set(o, GROUND.albero); o.veg = 0; }
      break;
    case 'avenue':
    case 'plaza':
      city(x, z, roadDist, biome === 'avenue', n, f, o); rock = GROUND.granite; o.tone = 1;
      break;
    case 'sierra':
      set(o, GROUND.pinewood); mixInto(o, GROUND.pinewoodAlt, 0.4 * n); o.veg = 1; rock = GROUND.granite; o.tone = 1;
      mixInto(o, GROUND.alpine, smoothstep(380, 400, h) * (1 - smoothstep(440, 460, h)));
      {
        const s = smoothstep(400, 460, h + (n - 0.5) * 100);
        if (s > 0) { mixInto(o, GROUND.snow, s); o.veg *= 1 - s; }
      }
      break;
    default:
      meseta(x, z, f, o); o.veg = 0.8;
  }
  // rock on steep faces
  const steep = biome === 'sierra' ? smoothstep(0.55, 0.75, slope) : smoothstep(0.6, 1.0, slope);
  if (steep > 0) { mixInto(o, rock, steep); o.rock = steep; o.veg *= 1 - steep; }
  // worn verges by the road
  if (roadDist < 8 && biome !== 'canal' && biome !== 'plaza' && biome !== 'avenue') {
    mixInto(o, GROUND.arkose, (1 - roadDist / 8) * 0.35);
    o.veg *= 0.5 + 0.5 * roadDist / 8;
  }
}

/** Chunks that need the fine terrain mesh (CITY.md 4.3). */
function fine(x0: number, z0: number, x1: number, z1: number) {
  const box = (ax: number, az: number, bx: number, bz: number) => x1 > ax && x0 < bx && z1 > az && z0 < bz;
  if (box(-1500, -Infinity, -1440, Infinity)) return true;
  // the rail cutting's sheer walls: fine only where the routes cross it and look along it (both bridges, x 0 and -280)
  if (box(-700, -1490, 420, -1450)) return true;
  if (box(-20, UNDERPASS.slot[0] - 10, 20, UNDERPASS.slot[1] + 10)) return true;
  if (box(CALDERA.x - CALDERA.ax - 10, CALDERA.z - CALDERA.az - 10, CALDERA.x + CALDERA.ax + 10, CALDERA.z + CALDERA.az + 10)) return true;
  // the escarpment's steepest band: between the toe and 60 m east of it (the toe wanders 18 m)
  const toeMin = Math.min(bluffToeX(z0), bluffToeX(z1)) - 18, toeMax = Math.max(bluffToeX(z0), bluffToeX(z1)) + 60;
  return x1 > toeMin && x0 < toeMax;
}

export const land: Land = {
  height: madridHeight,
  biome: biomeAt,
  trees: treeDensity,
  noise: regionNoise,
  seaLevel: 0,
  waters: WATERS,
  waterAt,
  fine,
  ground,
};
