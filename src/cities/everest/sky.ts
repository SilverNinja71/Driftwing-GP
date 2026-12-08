// Everest's sky (CITY.md 7.1 and 3.5): its tints of the shared time-of-day keys (ATMOSPHERE 5.1
// verbatim, with the two new hours 6.05, first light, and 19.25, afterglow, as complete rows), the
// city's lamp and alpenglow colours, the cave's light, and the one wind every flag, flake and plume
// follows. Pure TS.

import type { KeyTint } from '../types';

/** The night: a black-blue sky thick with stars over a cloud sea that holds a little moonlight. */
const NIGHT = { zenith: '#01030b', horizon: '#121a3e', away: '#0b1230', ground: '#111830', env: 0.42, fog: '#0d1434', fogSun: '#141c44', fogD: 0.00022, exp: 1.3, cloudLit: '#34407a', cloudShade: '#070a1a', bloom: 1.0, tint: '#c2ceff', sat: 1.04, con: 1.08, lift: 0.012, glow: 0.15 };
export const SKY_KEYS: KeyTint[] = [
  { h: 0, ...NIGHT },
  { h: 4.6, zenith: '#040820', horizon: '#26305e', away: '#121a3c', ground: '#141a30', fog: '#121a40', fogSun: '#1e2650', fogD: 0.00022, cloudLit: '#3a4278', cloudShade: '#0a0e22', stars: 0.95, exp: 1.25, env: 0.42, bloom: 1.0 },
  { h: 5.6, zenith: '#1b2560', horizon: '#ef8f86', away: '#4c4a86', ground: '#2a2a44', sun: '#ff9f8a', sunI: 0.7, env: 0.5, fog: '#575a8a', fogSun: '#d98e98', fogD: 0.0002, exp: 1.15, cloudLit: '#ffb0a4', cloudShade: '#3e3666', stars: 0.3, lights: 0.75, bloom: 0.9, tint: '#ffe2e6', sat: 1.14, con: 1.08, lift: 0.012, glow: 1.0 },
  { h: 6.05, zenith: '#26357a', horizon: '#ffa070', away: '#8a6aa0', ground: '#34304a', sun: '#ff8f6e', sunI: 1.1, env: 0.55, fog: '#7e74a2', fogSun: '#f2a08a', fogD: 0.0002, exp: 1.1, cloudLit: '#ffc0a0', cloudShade: '#5a4a78', stars: 0.08, lights: 0.55, bloom: 0.8, tint: '#ffe8e2', sat: 1.16, con: 1.08, lift: 0.01, glow: 1.3 },
  { h: 6.4, zenith: '#3557a8', horizon: '#ffbe86', away: '#a7a8d4', ground: '#4a4658', sun: '#ffb47e', sunI: 2.2, env: 0.6, fog: '#a6abcc', fogSun: '#f6b994', fogD: 0.00018, exp: 1.02, cloudLit: '#ffdcbc', cloudShade: '#6e6898', lights: 0.3, bloom: 0.6, sat: 1.12, con: 1.08, lift: 0.004, glow: 1.1 },
  { h: 8.5, zenith: '#1d5ac6', horizon: '#d9e8f5', away: '#a6c4ea', ground: '#5c6474', sun: '#fff3e0', sunI: 3.8, env: 0.7, fog: '#b3c9e4', fogSun: '#eee8de', fogD: 0.00015, exp: 0.95, cloudShade: '#93a5c4', bloom: 0.42, tint: '#fafbff', sat: 1.08, con: 1.1, glow: 0.45 },
  { h: 12.5, zenith: '#1149c4', horizon: '#cde2f5', away: '#9fc0ea', ground: '#626b7a', sun: '#fff9f0', env: 0.7, fog: '#b0c8e6', fogSun: '#d9e7f4', fogD: 0.00013, exp: 0.92, cloudShade: '#98aaca', bloom: 0.38, tint: '#f6f9ff', sat: 1.07, con: 1.12, glow: 0.3 },
  { h: 16.2, zenith: '#1752be', horizon: '#e6dccb', away: '#a3bee4', ground: '#5e626e', sun: '#ffe8c6', env: 0.68, fog: '#acc2de', fogSun: '#ecdcc6', fogD: 0.00015, exp: 0.95, cloudLit: '#fff4e4', cloudShade: '#9698b6', bloom: 0.45, tint: '#fffaf2', sat: 1.1, con: 1.1, glow: 0.6 },
  { h: 17.9, zenith: '#1d4ca6', horizon: '#ffbb74', away: '#9db2d8', ground: '#4e4c58', sun: '#ffc47e', env: 0.62, fog: '#9aaed0', fogSun: '#f7b57e', fogD: 0.00018, exp: 0.98, cloudLit: '#ffd6a4', cloudShade: '#7a78a2', lights: 0.15, bloom: 0.7, tint: '#fff0de', con: 1.1 },
  { h: 18.9, zenith: '#1c2c70', horizon: '#ff7c46', away: '#b68fb8', ground: '#3e3040', sun: '#ff8a4e', sunI: 2.3, stars: 0, env: 0.55, fog: '#977aa0', fogSun: '#ff8e5c', fogD: 0.00022, exp: 1.06, cloudLit: '#ffa070', cloudShade: '#573a62', lights: 0.5, bloom: 0.95, tint: '#ffe4d6', sat: 1.18, lift: 0.006, glow: 1.6 },
  { h: 19.25, zenith: '#18225e', horizon: '#f06a62', away: '#7a5a92', ground: '#2e2638', sun: '#ff6c5a', sunI: 1.0, env: 0.5, fog: '#5e4c7e', fogSun: '#d0607a', fogD: 0.00024, exp: 1.12, cloudLit: '#e87a8e', cloudShade: '#3a2852', stars: 0, lights: 0.75, bloom: 1.0, tint: '#f6dae6', sat: 1.16, con: 1.08, lift: 0.008, glow: 1.3 },
  { h: 19.6, zenith: '#121a4a', horizon: '#c25270', away: '#3c3a72', ground: '#1c1a30', sun: '#ff6a5a', sunI: 0.5, env: 0.45, fog: '#30325e', fogSun: '#974866', fogD: 0.00025, exp: 1.2, cloudLit: '#c45e8c', cloudShade: '#221a3e', stars: 0.45, lights: 0.9, bloom: 1.05, tint: '#ead2ee', sat: 1.12, con: 1.08, glow: 0.9 },
  { h: 20.6, ...NIGHT, horizon: '#141c42', stars: 0.95 },
  { h: 24, ...NIGHT },
];

/** Butter lamps, lanterns and tent glow at night (sRGB). */
export const LAMP = '#ffb24a';
/** The summit's pink at the first and last light (sRGB). */
export const ALPENGLOW = '#ff8a7a';

/** The Blue Cathedral's own light (ATMOSPHERE 7.4; CITY.md 6.7): the sun off, turquoise fog and
 *  ambient, a brighter exposure and bloom. `fade` is metres at each end; the bore has its own fog. */
export const CAVE_LIGHT = {
  sun: 0, env: 0.3, ambient: '#5fd0e0', ambientGround: '#0f5866', ambientI: 0.6,
  fog: '#0f5866', fogD: 0.0055, exp: 1.12, bloom: 1.25, tint: '#d6f8ff', sat: 1.15, fade: 18,
  bore: { fog: '#10181c', ambientI: 0.25 },
} as const;

/** The city's base wind, 0..1 (CITY.md 3.5): constant until weather keys carry a wind. */
export const WIND_BASE = 0.5;

/** The gusts on top of it at time t (s): 0.1..1, slow and irregular. */
export function gust(t: number) {
  return 0.55 + 0.45 * Math.sin(t * 0.37) * Math.sin(t * 0.13 + 1.9);
}
