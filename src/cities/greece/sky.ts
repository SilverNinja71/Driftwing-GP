// Helionisos' sky (CITY.md 10.1-10.2): full time-of-day keys (ATMOSPHERE 5.1, verbatim), the clear
// Aegean weathers and the lamp colour. Every event is labelled "Clear". Pure TS (no three.js).

import type { KeyTint } from '../types';
import type { WeatherKey } from '../../render/tod';

export const clear = (cloud = 0.25): WeatherKey[] => [{ t: 0, wet: 0, rain: 0, cloud, fog: 0 }];
/** A clear Aegean sunrise: a breath of dawn haze over the sea, thinning as the sun climbs. Labelled "Clear". */
export const AEGEAN_SUNRISE: WeatherKey[] = [
  { t: 0, wet: 0.05, rain: 0, cloud: 0.25, fog: 0.08 },
  { t: 0.5, wet: 0, rain: 0, cloud: 0.2, fog: 0.05 },
  { t: 1, wet: 0, rain: 0, cloud: 0.15, fog: 0.03 },
];
/** A dry, bright Aegean morning: thin cloud, a little haze. */
export const AEGEAN_HAZE: WeatherKey[] = [
  { t: 0, wet: 0, rain: 0, cloud: 0.1, fog: 0.05 },
  { t: 1, wet: 0, rain: 0, cloud: 0.1, fog: 0.05 },
];
export const GREECE_LAMP = '#ffb35c';

/** Clear meltemi air, a deep noon blue, a honey-gold golden hour, an orange-gold sunset, a violet
 *  dusk and a deep-blue starry night. */
export const SKY: KeyTint[] = [
  { h: 0, zenith: '#03061a', horizon: '#1a2450', away: '#111a3e', ground: '#090c18', sun: '#8fa6ff', sunI: 0.2, env: 0.36, fog: '#0f1738', fogSun: '#16204a', fogD: 0.00062, exp: 1.25, cloudLit: '#2c3870', cloudShade: '#090d20', stars: 1, lights: 1, bloom: 1.1, tint: '#c2ccff', sat: 1.1, con: 1.06, lift: 0.01, glow: 0.2 },
  { h: 4.6, zenith: '#060b24', horizon: '#28336a', away: '#151d44', ground: '#0c0f1c', sun: '#8fa6ff', sunI: 0.2, env: 0.4, fog: '#151d46', fogSun: '#222b5c', fogD: 0.00062, exp: 1.2, cloudLit: '#3a4280', cloudShade: '#0c1026', stars: 0.9, lights: 1, bloom: 1.05, tint: '#c6cfff', sat: 1.08, con: 1.06, lift: 0.01, glow: 0.2 },
  { h: 5.6, zenith: '#2a3474', horizon: '#f0a088', away: '#7a6c9e', ground: '#2c2436', sun: '#ffa080', sunI: 0.9, env: 0.55, fog: '#6e6a98', fogSun: '#dc9c96', fogD: 0.0007, exp: 1.15, cloudLit: '#ffbca4', cloudShade: '#4c3e72', stars: 0.22, lights: 0.7, bloom: 0.95, tint: '#ffe4e2', sat: 1.14, con: 1.06, lift: 0.012, glow: 1.05 },
  { h: 6.4, zenith: '#4868b4', horizon: '#ffcc96', away: '#b2b8da', ground: '#3c322c', sun: '#ffc08a', sunI: 2.5, env: 0.75, fog: '#b2b6d2', fogSun: '#f6c49e', fogD: 0.0005, exp: 1.05, cloudLit: '#ffe4c4', cloudShade: '#7a6e9e', stars: 0, lights: 0.2, bloom: 0.8, tint: '#fff2e6', sat: 1.14, con: 1.07, lift: 0.006, glow: 1.05 },
  { h: 8.5, zenith: '#2d72d4', horizon: '#e4eef6', away: '#bed8f0', ground: '#403c34', sun: '#fff2dc', sunI: 3.8, env: 0.88, fog: '#c0d6ec', fogSun: '#f0ebe0', fogD: 0.00032, exp: 1.0, cloudLit: '#ffffff', cloudShade: '#9cacc4', stars: 0, lights: 0, bloom: 0.62, tint: '#fffaf4', sat: 1.08, con: 1.09, lift: 0.0, glow: 0.5 },
  { h: 12.5, zenith: '#1d62cc', horizon: '#dbe9f6', away: '#b8d6f2', ground: '#454036', sun: '#fff8ee', sunI: 4.2, env: 0.92, fog: '#c2d8ee', fogSun: '#e2ecf6', fogD: 0.0003, exp: 0.98, cloudLit: '#ffffff', cloudShade: '#a6b6cc', stars: 0, lights: 0, bloom: 0.62, tint: '#fffbf6', sat: 1.07, con: 1.1, lift: 0.0, glow: 0.42 },
  { h: 16.2, zenith: '#2866c6', horizon: '#f4e2c6', away: '#b4cdea', ground: '#423b30', sun: '#ffe6bc', sunI: 3.8, env: 0.86, fog: '#b6cae2', fogSun: '#efd8bc', fogD: 0.00034, exp: 1.0, cloudLit: '#fff2de', cloudShade: '#a69cb2', stars: 0, lights: 0, bloom: 0.66, tint: '#fff8ee', sat: 1.14, con: 1.09, lift: 0.0, glow: 0.75 },
  { h: 17.9, zenith: '#2a5cb0', horizon: '#ffb862', away: '#a4b8d8', ground: '#33291f', sun: '#ffc476', sunI: 3.5, env: 0.8, fog: '#a2b2ca', fogSun: '#f6b276', fogD: 0.0004, exp: 1.0, cloudLit: '#ffd6a0', cloudShade: '#7c78a2', stars: 0, lights: 0.05, bloom: 0.92, tint: '#fff2e0', sat: 1.2, con: 1.09, lift: 0.0, glow: 1.4 },
  { h: 18.9, zenith: '#28397c', horizon: '#ff8640', away: '#c494be', ground: '#3a2828', sun: '#ff8e4c', sunI: 2.3, env: 0.66, fog: '#a47e9e', fogSun: '#ff9058', fogD: 0.00048, exp: 1.08, cloudLit: '#ffa06a', cloudShade: '#5a3b66', stars: 0.04, lights: 0.35, bloom: 1.12, tint: '#ffe8d8', sat: 1.2, con: 1.08, lift: 0.008, glow: 1.6 },
  { h: 19.6, zenith: '#1a2056', horizon: '#dc5c78', away: '#5a4284', ground: '#281e32', sun: '#ff5c52', sunI: 0.6, env: 0.5, fog: '#423870', fogSun: '#b24e6a', fogD: 0.00058, exp: 1.18, cloudLit: '#d466a0', cloudShade: '#2e224e', stars: 0.35, lights: 0.85, bloom: 1.15, tint: '#eed0ee', sat: 1.16, con: 1.07, lift: 0.01, glow: 1.05 },
  { h: 20.6, zenith: '#060a22', horizon: '#22295c', away: '#121a3e', ground: '#0b0d1a', sun: '#8fa6ff', sunI: 0.2, env: 0.38, fog: '#121a3e', fogSun: '#1a224c', fogD: 0.00062, exp: 1.25, cloudLit: '#343e7c', cloudShade: '#0a0e24', stars: 0.95, lights: 1, bloom: 1.1, tint: '#c6cfff', sat: 1.1, con: 1.06, lift: 0.01, glow: 0.2 },
  { h: 24, zenith: '#03061a', horizon: '#1a2450', away: '#111a3e', ground: '#090c18', sun: '#8fa6ff', sunI: 0.2, env: 0.36, fog: '#0f1738', fogSun: '#16204a', fogD: 0.00062, exp: 1.25, cloudLit: '#2c3870', cloudShade: '#090d20', stars: 1, lights: 1, bloom: 1.1, tint: '#c2ccff', sat: 1.1, con: 1.06, lift: 0.01, glow: 0.2 },
];
