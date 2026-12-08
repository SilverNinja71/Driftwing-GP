// Rome's sky: its tints of the shared time-of-day keys (ATMOSPHERE 6.1), the weather keys its
// events use, the lamp colour, the far backdrop (the Alban Hills, a volcanic caldera) and the look
// of the hidden big water plane. Pure data.

import type { BackdropDef, CityWater, KeyTint, WeatherKey } from '../types';

export const clear = (cloud = 0.25): WeatherKey[] => [{ t: 0, wet: 0, rain: 0, cloud, fog: 0 }];
/** The cobbles still wet from the night's rain, mist lifting off the Tiber. */
export const AFTER_RAIN: WeatherKey[] = [
  { t: 0, wet: 0.6, rain: 0, cloud: 0.7, fog: 0.35 },
  { t: 0.55, wet: 0.42, rain: 0, cloud: 0.45, fog: 0.15 },
  { t: 1, wet: 0.3, rain: 0, cloud: 0.3, fog: 0.05 },
];

export const ROME_LAMP = '#ffc27a';

const NIGHT = {
  zenith: '#05081a', horizon: '#2a2644', away: '#141a36', ground: '#0e0d15', fog: '#1a1a34', fogSun: '#262240', fogD: 0.00075,
  cloudLit: '#3a3456', cloudShade: '#0c0c1c', stars: 0.55, tint: '#d4d0f2', exp: 1.22,
};

/** ATMOSPHERE 6.1, verbatim. */
export const ROME_TINTS: KeyTint[] = [
  { h: 0, ...NIGHT },
  { h: 4.6, horizon: '#2c2a52', stars: 0.5 },
  { h: 5.6, zenith: '#2c3470', horizon: '#e8988a', away: '#6a6290', fog: '#6e6688', fogSun: '#d49a90', cloudLit: '#ffb8a0' },
  { h: 6.4, horizon: '#ffc896', sun: '#ffc08a', fog: '#b4b2c8', fogSun: '#f6c4a0', fogD: 0.0008 },
  {
    h: 7.4, zenith: '#4a7cc4', horizon: '#f0e2cc', away: '#b8c6dc', ground: '#3a3632', sun: '#ffe2b8', sunI: 3.0, env: 0.82,
    fog: '#c4ccd8', fogSun: '#f2dcc0', fogD: 0.00062, exp: 1.02, cloudLit: '#fff4e4', cloudShade: '#8e98b0', stars: 0, lights: 0.05,
    bloom: 0.7, tint: '#fff6ec', sat: 1.08, con: 1.07, lift: 0.004, glow: 0.8,
  },
  { h: 8.5, horizon: '#ece6dc', fog: '#c6d2e0', fogSun: '#f0e4d2', fogD: 0.0005 },
  { h: 12.5, zenith: '#3270c4', horizon: '#e4e4dc', away: '#c4d4e6', sun: '#fff4e0', fog: '#c8d2dc', fogSun: '#ece6d8', fogD: 0.00042, tint: '#fff8f0', sat: 1.07 },
  { h: 16.2, horizon: '#f4d8b4', sun: '#ffe0b0', fog: '#c4c6cc', fogSun: '#eed4b4', fogD: 0.00048 },
  {
    h: 17.9, zenith: '#3e6fb0', horizon: '#f2a66b', away: '#b4b8cc', sun: '#ffb35c', sunI: 3.5, fog: '#a8aec4', fogSun: '#f0b884', fogD: 0.00052,
    cloudLit: '#ffcf94', cloudShade: '#8a7c9c', tint: '#fff0dc', sat: 1.18, glow: 1.4,
  },
  {
    h: 18.4, zenith: '#35609e', horizon: '#f8a060', away: '#b8a8c0', ground: '#33292a', sun: '#ffa850', sunI: 3.0, env: 0.74,
    fog: '#a898ac', fogSun: '#f8a874', fogD: 0.00055, exp: 1.03, cloudLit: '#ffb880', cloudShade: '#6e5a84', stars: 0, lights: 0.2,
    bloom: 1.0, tint: '#ffead6', sat: 1.18, con: 1.09, lift: 0.004, glow: 1.5,
  },
  { h: 18.9, zenith: '#2a3676', away: '#c494b0', sun: '#ff8448', fog: '#9c7896', fogSun: '#ff8656', fogD: 0.00064, lights: 0.5 },
  { h: 19.6, zenith: '#2a2f66', horizon: '#d9708a', away: '#4e4478', fog: '#423c6c', fogSun: '#b45a72', cloudLit: '#d87098', fogD: 0.00078, lights: 0.9 },
  { h: 20.6, zenith: '#070a1f', horizon: '#2e2848', fog: '#1a1a34', fogSun: '#262240', fogD: 0.00075, cloudLit: '#3a3456', stars: 0.5, tint: '#d4d0f2' },
  { h: 24, ...NIGHT },
];

/** The Alban Hills: a low volcanic caldera far to the south-east (the crater is a diameter). */
export const BACKDROP: BackdropDef = {
  kind: 'volcano', x: 12000, z: 12500, height: 1350, radius: 9000, profile: 1.3, crater: 4800,
  snowline: 2, segments: [[48, 16], [96, 24], [128, 32]],
};

/** The hidden big water plane's look (Rome is dry: seaLevel is null). */
export const WATER: CityWater = { colour: '#4f6e52', wind: 0.3, calm: 0.1 };
