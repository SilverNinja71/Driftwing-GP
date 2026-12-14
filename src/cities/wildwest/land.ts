// Sundown Mesas' land (CITY.md §5.2-5.3): the height function from terrain.ts, eleven biomes
// (ATMOSPHERE 2.2), the ground's colours with the red-rock strata, desert varnish and the painted
// badlands (ATMOSPHERE 2.3), the river in the gorge, and the fine-mesh boxes over the sheer walls.
// Pure TS (no three.js).

import type { Land, GroundSample, WaterBody } from '../types';
import { Simplex, hash2 } from '../../core/rng';
import { clamp, lerp, smoothstep } from '../../core/math';
import { naturalHeight, gorgeAt, polyDist, TOWN, PLAYA, BADLANDS, WASH, GULLY } from './terrain';

/** How strongly the engine's terrain shader mixes its own stone into the vertex colour on steep
 *  ground: `stone = mix(S, own, ROCK_MIX * rock)`. The engine's default is 0.45; this city sets 0.9
 *  through engine change E1 (`CityDef.terrain.rockMix`), so the pre-compensation in ground() is
 *  almost the identity (§5.3). Without E1 it goes back to 0.45 and the fallback does real work. */
export const ROCK_MIX = 0.9; // PE: E1 (CityDef.terrain.rockMix); set back to 0.45 if the lead takes E1 out
/** The shader's mid stone (linear), which steep ground is mixed toward. */
export const SHADER_STONE: [number, number, number] = [0.49, 0.455, 0.405];

const nA = new Simplex(18490124);
/** Shared smooth noise, -1..1 (seed nA, as terrain.ts). */
export const regionNoise = (x: number, z: number, f = 1) => nA.noise(x * f, z * f);

/** sRGB hex to linear RGB. */
export function lin(hex: string): [number, number, number] {
  const v = parseInt(hex.slice(1), 16);
  const f = (c: number) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return [f((v >> 16) & 255), f((v >> 8) & 255), f(v & 255)];
}

type RGB = [number, number, number];

// ---------------------------------------------------------------- biomes (ATMOSPHERE 2.2)

export type Biome = 'town' | 'townrim' | 'desert' | 'bench' | 'bank' | 'wash' | 'slickrock' | 'riparian' | 'mine' | 'playa' | 'badlands';

const ell = (e: { x: number; z: number; rx: number; rz: number }, x: number, z: number) =>
  ((x - e.x) / e.rx) ** 2 + ((z - e.z) / e.rz) ** 2;

/** The mine yard's box: headframe, mill, tailings. */
export const MINE_BOX = { x0: -1230, x1: -1070, z0: -690, z1: -480 };

/** Long Wash and Rattlesnake Gully with the box their banks fit in (the widest half width x 0.55
 *  plus 14 m, padded to 60 m). */
const WASHES = [WASH, GULLY].map((W) => {
  const pad = 60, xs = W.pts.map((p) => p[0]), zs = W.pts.map((p) => p[1]);
  if (Math.max(...W.w) * 0.55 + 14 > pad) throw new Error('wash box too small');
  return { ...W, box: { x0: Math.min(...xs) - pad, x1: Math.max(...xs) + pad, z0: Math.min(...zs) - pad, z1: Math.max(...zs) + pad } };
});

/** The biome from a known height and slope (rise over run). */
export function biomeFrom(x: number, z: number, h: number, slope: number): Biome {
  const t = ell(TOWN, x, z);
  if (t < 0.72) return 'town';
  if (ell(PLAYA, x, z) < 1) return 'playa';
  if (ell(BADLANDS, x, z) < 1) return 'badlands';
  if (x > MINE_BOX.x0 && x < MINE_BOX.x1 && z > MINE_BOX.z0 && z < MINE_BOX.z1) return 'mine';
  const g = gorgeAt(x, z);
  if (g && h < 86) return 'riparian'; // the river is at 78
  if (slope > 0.3) return 'slickrock';
  for (const W of WASHES) {
    // the floor is 0.55 x the wash's half width (a bank reaches 14 m past it: under the box's pad)
    if (x < W.box.x0 || x > W.box.x1 || z < W.box.z0 || z > W.box.z1) continue;
    const q = polyDist(W.pts, x, z), w = lerp(W.w[q.seg], W.w[q.seg + 1], q.t) * 0.55;
    if (q.d < w) return 'wash';
    if (q.d < w + 14) return 'bank';
  }
  if (t < 1) return 'townrim';
  return x < -1700 ? 'bench' : 'desert';
}

export function biome(x: number, z: number): Biome {
  const h = naturalHeight(x, z);
  const e = 1.6;
  const slope = Math.hypot(naturalHeight(x + e, z) - h, naturalHeight(x, z + e) - h) / e;
  return biomeFrom(x, z, h, slope);
}

/** Tree cover: the cottonwoods by the river, and a little round the windmill's tank. */
export function trees(x: number, z: number): number {
  if (Math.hypot(x + 120, z - 60) < 12) return 0.3;
  const g = gorgeAt(x, z);
  if (g && naturalHeight(x, z) < 86) return 0.6;
  return 0;
}

// ---------------------------------------------------------------- water

export const WATERS: WaterBody[] = [{ id: 'sundown-river', kind: 'river', level: 78, colour: '#2f7c78', calm: 0.55 }];

/** The river's level across the gorge's floor (78 m), or null. */
export function waterAt(x: number, z: number): number | null {
  const g = gorgeAt(x, z);
  return g && g.d < g.w ? 78 : null;
}

// ---------------------------------------------------------------- fine terrain (§5.2)

const FINE: [x0: number, x1: number, z0: number, z1: number][] = [
  [-1720, -1570, -1000, -380], // the gorge
  [-680, -540, -480, -180], // Long Wash
  [-300, -80, 120, 320], // Rattlesnake Gully
  [-1270, -1205, -610, -515], // the Reef at the gallery, east
  [-1470, -1415, -610, -515], // the Reef at the gallery, west
  [-1890, -1830, -610, -510], // the arch site
  [-80, 0, 150, 235], // Boot Hill
];

export function fine(x0: number, z0: number, x1: number, z1: number): boolean {
  for (const [a0, a1, b0, b1] of FINE) if (x1 > a0 && x0 < a1 && z1 > b0 && z0 < b1) return true;
  return false;
}

// ---------------------------------------------------------------- ground styles (ATMOSPHERE 2.2)

interface Style { base: RGB; alt: RGB; mix: number; veg: number; rock: RGB }
const S = (base: string, alt: string, mix: number, veg: number, rock: string): Style => ({ base: lin(base), alt: lin(alt), mix, veg, rock: lin(rock) });

export const STYLES: Record<Biome, Style> = {
  town: S('#b08a5e', '#9e7a52', 0.5, 0.15, '#98553a'),
  townrim: S('#c49a66', '#b08a5e', 0.6, 0.45, '#98553a'),
  desert: S('#d2a26a', '#b9a275', 0.6, 0.75, '#a65e3e'),
  bench: S('#c98f5e', '#b98256', 0.6, 0.7, '#a65e3e'),
  bank: S('#d8b47e', '#b9a275', 0.5, 0.6, '#c98a5e'),
  wash: S('#e3c99a', '#d8b884', 0.5, 0.15, '#c98a5e'),
  slickrock: S('#ad6440', '#98553a', 0.4, 0.1, '#ad6440'),
  riparian: S('#8a7a5a', '#6f6a48', 0.5, 1.0, '#7d3b2a'),
  mine: S('#d8c37a', '#c9b06a', 0.4, 0, '#a89060'),
  playa: S('#e8d8bc', '#dccaa8', 0.35, 0, '#d8c4a0'),
  badlands: S('#c98a7a', '#8f8096', 0.5, 0.05, '#8f8096'),
};
const BEACH = lin('#5e5040');
const BEACH_BELOW = 79.5;

// ---------------------------------------------------------------- paint (ATMOSPHERE 2.3)

/** The strata by world height: [top of the band, colour]. */
export const STRATA: [top: number, colour: RGB][] = [
  [100, lin('#74412f')], [150, lin('#98553a')], [170, lin('#e9c89a')], [200, lin('#ad6440')], [215, lin('#cf9670')], [1e9, lin('#e8d7b2')],
];
const STRIPES = ['#8f8096', '#c98a7a', '#e6d3b3', '#b07868', '#a89aa6'].map(lin);
/** Badlands bands from y 90 to 300, 3-5 m thick, never the same colour twice running. */
const BANDS: [top: number, colour: RGB][] = (() => {
  const b: [number, RGB][] = [];
  let y = 90, last = -1;
  for (let i = 0; y < 300; i++) {
    y += 3 + 2 * hash2(i, 77);
    let k = Math.floor(hash2(i, 91) * 5);
    if (k === last) k = (k + 2) % 5;
    last = k;
    b.push([y, STRIPES[k]]);
  }
  return b;
})();
const VARNISH = lin('#4a2e24');
const BLEACH = lin('#f4e6c8');

/** The slope ramp shared by the paint and `rock` (ATMOSPHERE 2.3). */
export const rockRamp = (ny: number) => smoothstep(0.22, 0.42, 1 - ny);

const col: RGB = [0, 0, 0];
const lerpRGB = (o: RGB, c: RGB, k: number) => { o[0] += (c[0] - o[0]) * k; o[1] += (c[1] - o[1]) * k; o[2] += (c[2] - o[2]) * k; };

/** The colour the strata or the badlands' stripes give at (x, z, h), into `out` (linear). */
function band(x: number, z: number, h: number, badlands: boolean, out: RGB) {
  const hw = h + 1.5 * regionNoise(x, z, 0.02); // band edges wander +-1.5 m
  const table = badlands ? BANDS : STRATA;
  let i = 0;
  while (i < table.length - 1 && hw > table[i][0]) i++;
  const c = table[i][1];
  out[0] = c[0]; out[1] = c[1]; out[2] = c[2];
  const top = table[i][0];
  if (top - hw < 1.2) { out[0] *= 0.9; out[1] *= 0.9; out[2] *= 0.9; } // ledges: each band's top 1.2 m is 10 % darker
  if (!badlands) {
    // desert varnish: dark streaks hanging below the cream band (top 170) and the caprock (base 215);
    // the noise reads x and z only, so the streaks run straight down the wall
    for (const edge of [170, 215]) {
      const below = edge - hw;
      if (below > 0 && below < 18) {
        const v = smoothstep(0.55, 0.8, 0.5 + 0.5 * regionNoise(x * 0.35 + 913, z * 0.35));
        lerpRGB(out, VARNISH, 0.33 * v * (1 - below / 18));
      }
    }
    if (i === 2 && top - hw < 0.8) lerpRGB(out, BLEACH, 0.5); // the cream band's bleached lip
  }
}

/** The vertex colour that comes back as `target` once the terrain shader has mixed its stone in at
 *  rock r (§5.3): w = 1 - r (1 - ROCK_MIX r); shader = w own + (1 - w) S; solved for own and clamped. */
export function precompensate(target: RGB, r: number, out: RGB, rockMix = ROCK_MIX) {
  const w = 1 - r * (1 - rockMix * r);
  for (let k = 0; k < 3; k++) out[k] = w > 1e-4 ? clamp((target[k] - (1 - w) * SHADER_STONE[k]) / w, 0, 1) : target[k];
}

/** What the shader shows for vertex colour `own` at rock r (the forward model of precompensate). */
export function shaderMix(own: RGB, r: number, out: RGB, rockMix = ROCK_MIX) {
  const w = 1 - r * (1 - rockMix * r);
  for (let k = 0; k < 3; k++) out[k] = w * own[k] + (1 - w) * SHADER_STONE[k];
}

const base: RGB = [0, 0, 0];
const comp: RGB = [0, 0, 0];

export function ground(x: number, z: number, h: number, ny: number, roadDist: number, _theme: string, out: GroundSample) {
  const yN = Math.max(ny, 0.05);
  const slope = Math.sqrt(Math.max(0, 1 - yN * yN)) / yN;
  const b = biomeFrom(x, z, h, slope);
  const st = STYLES[b];
  const n = regionNoise(x, z, 0.012) * 0.25 + 0.5; // half amplitude: smooth enough for the terrain to build coarser levels (tests/terrainLod)
  base[0] = st.base[0]; base[1] = st.base[1]; base[2] = st.base[2];
  lerpRGB(base, st.alt, clamp(st.mix * (0.4 + 1.2 * n), 0, 1));
  let veg = st.veg;
  // the wet beach band along the river
  if (b === 'riparian' && h < BEACH_BELOW) { lerpRGB(base, BEACH, 1 - smoothstep(BEACH_BELOW - 0.6, BEACH_BELOW, h)); veg = 0; }
  // townrim and bank: blend into the neighbours instead of meeting them at a hard edge (A4)
  if (b === 'townrim') {
    const t = ell(TOWN, x, z);
    lerpRGB(base, STYLES.desert.base, smoothstep(0.72, 1, t) * 0.6);
    veg = lerp(STYLES.town.veg, STYLES.desert.veg, smoothstep(0.72, 1, t));
  }
  const badlands = b === 'badlands';
  const s = rockRamp(yN);
  if (badlands || s > 0) {
    band(x, z, h, badlands, col);
    const k = badlands ? 1 : s;
    lerpRGB(base, col, k);
  }
  // worn verges near the road
  if (roadDist < 8) {
    lerpRGB(base, STYLES.town.alt, (1 - roadDist / 8) * 0.35);
    veg *= 0.4 + 0.6 * (roadDist / 8);
  }
  // pre-compensate the shader's stone mix wherever rock is set (§5.3)
  if (s > 0) {
    precompensate(base, s, comp);
    base[0] = comp[0]; base[1] = comp[1]; base[2] = comp[2];
  }
  out.r = base[0]; out.g = base[1]; out.b = base[2];
  out.veg = veg * (1 - s);
  out.rock = s;
  out.tone = 0; // warm sandstone, never grey granite
}

export const land: Land = {
  height: naturalHeight,
  biome,
  trees,
  noise: regionNoise,
  seaLevel: null,
  waters: WATERS,
  waterAt,
  fine,
  ground,
};
