// Sumaúma Falls' sky: humid air, a hazy green-white day, a deep amber golden hour, a red-orange
// sunset under violet anvils, a teal-violet dusk and a teal-black night (ATMOSPHERE.md 6.2), the
// weather keys of the five events (ATMOSPHERE.md 7, GAMEPLAY.md 1.2) and the lamps' colours. Pure
// data (no three.js).

import type { CitySky, KeyTint } from '../types';
import type { WeatherKey } from '../../render/tod';

const NIGHT: Omit<KeyTint, 'h'> = {
  zenith: '#02060c', horizon: '#14262e', away: '#0c1820', ground: '#060a08', fog: '#0e1c20', fogSun: '#16262c',
  cloudLit: '#25343c', cloudShade: '#070c10', sun: '#9fb8d8', sunI: 0.16, stars: 0.85, tint: '#c4d8e0',
};

/** ATMOSPHERE 6.2's KeyTints on the shared keys (fields not listed keep tod.ts's values). The
 *  forest is darker than the coast, so `lift` rises by 0.004 at the 12.5, 16.2 and 17.9 h keys. */
export const SKY_KEYS: KeyTint[] = [
  { h: 0, ...NIGHT },
  { h: 4.6, zenith: '#060c1c', horizon: '#26364a', away: '#141e30', ground: '#0a0e0c', fog: '#1a2634', fogSun: '#2a3442', cloudLit: '#34405a', cloudShade: '#0c1220', stars: 0.7 },
  { h: 5.6, zenith: '#2a3a68', horizon: '#e8a07a', away: '#6a7088', ground: '#22261e', fog: '#7a8084', fogSun: '#d8a088', cloudLit: '#ffc0a0', cloudShade: '#4a4a6a', sun: '#ff9a74', sunI: 0.9, tint: '#ffe8e0' },
  { h: 6.4, zenith: '#4a6aa8', horizon: '#ffc890', away: '#b0bcc8', ground: '#2e3024', fog: '#b8bcb4', fogSun: '#f2c69a', cloudLit: '#ffe2c0', cloudShade: '#7e7a90', sun: '#ffc488', sunI: 2.3, glow: 1.1 },
  { h: 8.5, zenith: '#4080c4', horizon: '#e4ecdc', away: '#c4d4dc', ground: '#2e3426', fog: '#c4d0c4', fogSun: '#ecead4', cloudLit: '#ffffff', cloudShade: '#9caab0', sun: '#fff2d8', sunI: 3.5, sat: 1.08 },
  { h: 12.5, zenith: '#2c74c8', horizon: '#dce8dc', away: '#bcd2e0', ground: '#2f3526', fog: '#c2d0c6', fogSun: '#e2e8d8', cloudLit: '#ffffff', cloudShade: '#94a4b4', sun: '#fff6e4', sunI: 3.8, sat: 1.1, glow: 0.45, lift: 0.004 },
  { h: 16.2, zenith: '#2e66b4', horizon: '#eadcbc', away: '#acc0d4', ground: '#2f3024', fog: '#b6c2bc', fogSun: '#e6d6b4', cloudLit: '#fff0d6', cloudShade: '#8e8aa4', sun: '#ffe2b0', sunI: 3.6, sat: 1.14, lift: 0.004 },
  { h: 17.9, zenith: '#2c58a4', horizon: '#ffa850', away: '#9cb0c8', ground: '#2a261e', fog: '#98a8b8', fogSun: '#f0a462', cloudLit: '#ffc488', cloudShade: '#706c94', sun: '#ffb866', sunI: 3.5, glow: 1.45, sat: 1.2, tint: '#fff0dc', lift: 0.004 },
  { h: 18.9, zenith: '#22346e', horizon: '#ff6a32', away: '#b8849e', ground: '#2a1e1c', fog: '#94708a', fogSun: '#ff7a44', cloudLit: '#ff8450', cloudShade: '#4e3058', sun: '#ff7c3c', sunI: 2.2, glow: 1.6, sat: 1.2, lights: 0.5 },
  { h: 19.6, zenith: '#141e48', horizon: '#c8505a', away: '#3a3c66', ground: '#1c1a22', fog: '#323a5a', fogSun: '#a04456', cloudLit: '#c05a78', cloudShade: '#261c3c', lights: 0.9, stars: 0.25 },
  { h: 20.6, zenith: '#04080f', horizon: '#1a2c34', away: '#0e1a22', ground: '#070b09', fog: '#0f1d22', fogSun: '#182830', cloudLit: '#2a3a44', cloudShade: '#080d12', stars: 0.8 },
  { h: 24, ...NIGHT },
];

export const SKY: CitySky = { keys: SKY_KEYS, fogScale: 1.35 };

/** A clear sky with this much cloud. */
export const clear = (cloud = 0.25): WeatherKey[] => [{ t: 0, wet: 0, rain: 0, cloud, fog: 0 }];

/** The golden sprint: light haze, evening mist rising at the end (Golden Canopy, the canopy trial). */
export const HUMID_HAZE: WeatherKey[] = [
  { t: 0, wet: 0, rain: 0, cloud: 0.35, fog: 0.12 },
  { t: 0.7, wet: 0, rain: 0, cloud: 0.4, fog: 0.18 },
  { t: 1, wet: 0.05, rain: 0, cloud: 0.45, fog: 0.3 },
];

/** Buttress Ballet's morning steam, lifting. */
export const MORNING_STEAM: WeatherKey[] = [
  { t: 0, wet: 0.25, rain: 0, cloud: 0.3, fog: 0.3 },
  { t: 0.5, wet: 0.15, rain: 0, cloud: 0.3, fog: 0.15 },
  { t: 1, wet: 0.05, rain: 0, cloud: 0.35, fog: 0.08 },
];

/** Cloudburst: it bursts at the Turnstile hairpin (t 0.30), peaks on the Canopy Stair, and is clear
 *  at the Leap's landing (t 0.58). Race fraction = (road m − 36) / 3,804. */
export const CLOUDBURST: WeatherKey[] = [
  { t: 0, wet: 0.05, rain: 0, cloud: 0.65, fog: 0.06 },
  { t: 0.24, wet: 0.2, rain: 0.35, cloud: 0.95, fog: 0.15 },
  { t: 0.3, wet: 0.65, rain: 1, cloud: 1, fog: 0.32 },
  { t: 0.46, wet: 1, rain: 1, cloud: 1, fog: 0.35 },
  { t: 0.5, wet: 1, rain: 0.35, cloud: 0.85, fog: 0.3 },
  { t: 0.58, wet: 0.9, rain: 0, cloud: 0.55, fog: 0.22 },
  { t: 0.8, wet: 0.7, rain: 0, cloud: 0.45, fog: 0.2 },
  { t: 1, wet: 0.5, rain: 0, cloud: 0.4, fog: 0.15 },
];

/** Firefly Night: the last light on lap 1, then mist rising to fog 0.4. */
export const FIREFLY_NIGHT: WeatherKey[] = [
  { t: 0, wet: 0, rain: 0, cloud: 0.3, fog: 0.08 },
  { t: 0.55, wet: 0.05, rain: 0, cloud: 0.25, fog: 0.2 },
  { t: 1, wet: 0.15, rain: 0, cloud: 0.2, fog: 0.4 },
];

/** Dawn mist on the river and in the flooded forest, lifting (no event uses it yet; a dawn circuit
 *  would take sunYaw +0.5). */
export const RIVER_MIST: WeatherKey[] = [
  { t: 0, wet: 0.3, rain: 0, cloud: 0.5, fog: 0.8 },
  { t: 0.55, wet: 0.2, rain: 0, cloud: 0.4, fog: 0.35 },
  { t: 1, wet: 0.1, rain: 0, cloud: 0.3, fog: 0.1 },
];

/** The three kinds of firelight (sRGB): the causeway's fire bowls, the beach torches and the
 *  boardwalk's lanterns. The city's own lamps use them (E7 would give the road shader them too). */
export const AMZ_LAMPS = { fireBowl: '#ff8a3a', torch: '#ff9a48', lantern: '#ffc070' } as const;
