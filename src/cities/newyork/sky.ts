// New York's sky: ATMOSPHERE 5.1's keys (full values, from docs/cities/newyork/atmo/nyKeys.ts): a
// violet-grey city dusk, amber lamp-lit nights, rose dawns. The water and the street lamps' colour.

import type { CitySky, CityWater, KeyTint } from '../types';

const night = { zenith: '#0a0a16', horizon: '#3e2d3e', away: '#251f33', ground: '#0c0b12', sun: '#8fa6ff', sunI: 0.18, env: 0.4, fog: '#262230', fogSun: '#2c2636', fogD: 0.0004, exp: 1.25, cloudLit: '#5a4558', cloudShade: '#18141f', stars: 0.3, lights: 1, bloom: 1.18, tint: '#d6d0ee', sat: 1.12, con: 1.08, lift: 0.012, glow: 0.2 };

export const NY_KEYS: KeyTint[] = [
  { h: 0, ...night },
  { h: 4.6, zenith: '#0c0e22', horizon: '#3a3050', away: '#22203c', ground: '#0d0d17', sun: '#8fa6ff', sunI: 0.2, env: 0.42, fog: '#25233a', fogSun: '#2e2a44', fogD: 0.00042, exp: 1.2, cloudLit: '#4e4460', cloudShade: '#151424', stars: 0.3, lights: 1, bloom: 1.12, tint: '#d2d0f2', sat: 1.08, con: 1.07, lift: 0.012, glow: 0.2 },
  { h: 5.6, zenith: '#2b3166', horizon: '#d98c8a', away: '#5e5c86', ground: '#2a2532', sun: '#ff9e7e', sunI: 0.9, env: 0.55, fog: '#6a6488', fogSun: '#c99098', fogD: 0.0008, exp: 1.15, cloudLit: '#f0aaa0', cloudShade: '#4c4270', stars: 0.15, lights: 0.75, bloom: 1.0, tint: '#ffe2e6', sat: 1.08, con: 1.06, lift: 0.014, glow: 1.0 },
  { h: 6.4, zenith: '#4a64a6', horizon: '#f6c29a', away: '#a8aecc', ground: '#3a322e', sun: '#ffc090', sunI: 2.3, env: 0.75, fog: '#aeb0c8', fogSun: '#f0c0a0', fogD: 0.0006, exp: 1.05, cloudLit: '#ffdcc0', cloudShade: '#76699a', stars: 0, lights: 0.35, bloom: 0.85, tint: '#fff0e8', sat: 1.08, con: 1.07, lift: 0.006, glow: 1.0 },
  { h: 8.5, zenith: '#4a7cc4', horizon: '#e2e6ea', away: '#c0cfe0', ground: '#3a3a38', sun: '#fff2de', sunI: 3.4, env: 0.88, fog: '#c2cdd8', fogSun: '#eae4da', fogD: 0.0004, exp: 1.0, cloudLit: '#ffffff', cloudShade: '#98a2b4', stars: 0, lights: 0, bloom: 0.6, tint: '#fff9f4', sat: 1.03, con: 1.08, lift: 0, glow: 0.5 },
  { h: 12.5, zenith: '#3a72c6', horizon: '#d8e2ec', away: '#b8cce2', ground: '#3c3c3a', sun: '#fff7ec', sunI: 3.8, env: 0.92, fog: '#bccadb', fogSun: '#dde6ee', fogD: 0.00038, exp: 1.0, cloudLit: '#ffffff', cloudShade: '#a0abbd', stars: 0, lights: 0, bloom: 0.55, tint: '#fdfaf7', sat: 1.04, con: 1.09, lift: 0, glow: 0.4 },
  { h: 16.2, zenith: '#3a68b8', horizon: '#ecd8c0', away: '#b0c2da', ground: '#3c3730', sun: '#ffe2b6', sunI: 3.5, env: 0.86, fog: '#b0bfd2', fogSun: '#e8d2b8', fogD: 0.0004, exp: 1.0, cloudLit: '#fff0da', cloudShade: '#a198ae', stars: 0, lights: 0.05, bloom: 0.68, tint: '#fff7ee', sat: 1.1, con: 1.08, lift: 0, glow: 0.75 },
  { h: 17.9, zenith: '#30589e', horizon: '#ffae62', away: '#a4b0cc', ground: '#2c2824', sun: '#ffbe74', sunI: 3.3, env: 0.8, fog: '#9aa6c0', fogSun: '#f2a870', fogD: 0.0004, exp: 1.0, cloudLit: '#ffcc98', cloudShade: '#76729a', stars: 0, lights: 0.35, bloom: 0.95, tint: '#fff0de', sat: 1.16, con: 1.09, lift: 0, glow: 1.4 },
  { h: 18.9, zenith: '#27397a', horizon: '#ff7c48', away: '#b88cae', ground: '#33262a', sun: '#ff8a4c', sunI: 2.2, env: 0.66, fog: '#93748f', fogSun: '#ff8656', fogD: 0.00042, exp: 1.08, cloudLit: '#ff9a68', cloudShade: '#523a62', stars: 0.03, lights: 0.7, bloom: 1.12, tint: '#ffe4d6', sat: 1.16, con: 1.08, lift: 0.008, glow: 1.55 },
  { h: 19.6, zenith: '#161d4a', horizon: '#9a5a78', away: '#2e3266', ground: '#201c2c', sun: '#ff5a50', sunI: 0.6, env: 0.52, fog: '#363660', fogSun: '#8a4c6c', fogD: 0.0004, exp: 1.2, cloudLit: '#8a5c84', cloudShade: '#252448', stars: 0.15, lights: 1, bloom: 1.18, tint: '#e4dcf4', sat: 1.14, con: 1.08, lift: 0.01, glow: 0.9 },
  { h: 20.6, zenith: '#0a0a18', horizon: '#3c2c40', away: '#242034', ground: '#0c0b13', sun: '#8fa6ff', sunI: 0.2, env: 0.42, fog: '#272333', fogSun: '#2e2838', fogD: 0.0004, exp: 1.25, cloudLit: '#5c4659', cloudShade: '#1a1521', stars: 0.3, lights: 1, bloom: 1.18, tint: '#d6d0ee', sat: 1.12, con: 1.08, lift: 0.012, glow: 0.2 },
  { h: 24, ...night },
];

export const SKY: CitySky = { keys: NY_KEYS, fogScale: 1 };
export const WATER: CityWater = { colour: '#1e3236', wind: 0.42, calm: 0.04 };
/** The street lamps' sodium-warm colour (P6's glows). */
export const NY_LAMP = '#ffb866';
