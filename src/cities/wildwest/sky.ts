// Sundown Mesas' sky, water and sound (CITY.md §7.3-7.4, ATMOSPHERE 5.1). The tints merge with the
// shared time-of-day keys through cityKeys(): a new hour copies the key before it, then takes these
// fields, so the list runs in ascending hour order and blank cells (fields left out) inherit.
// Three new hours: 6.0 (first light), 18.55 (the low sun at the Sundown Run's start) and 19.15
// (the afterglow at its finish). The desert air is dry: fog density 10-20 % under the shared keys.

import type { CityAudio, CitySky, CityWater, KeyTint } from '../types';

/** The night, shared by 0, 20.6 and 24: black mesas under dense stars. */
const NIGHT = {
  zenith: '#050816', horizon: '#1e2450', away: '#111733', ground: '#0b0c14',
  fog: '#11163a', fogSun: '#1a1f46', fogD: 0.0007, stars: 1, lights: 1, tint: '#c8cfff',
};

export const SKY_KEYS: KeyTint[] = [
  { h: 0, ...NIGHT },
  { h: 4.6, fogD: 0.0007, stars: 1 },
  // twilight: a rose band, violet mesas, the lamps still lit
  { h: 5.6, zenith: '#26306a', horizon: '#e6928a', away: '#5a5788', fog: '#625c8a', fogSun: '#d0909a', tint: '#ffe2e6', fogD: 0.0008, stars: 0.3, lights: 0.6 },
  // first light (new): a salmon horizon behind Lone Chimney Butte
  {
    h: 6.0, zenith: '#34407c', horizon: '#f8a684', away: '#8c88ae', ground: '#30282e', sun: '#ff9a6a', fog: '#8e88aa', fogSun: '#eaa490',
    cloudLit: '#ffc8a8', cloudShade: '#5a4a78', tint: '#ffe6e0',
    sunI: 1.4, env: 0.6, fogD: 0.00075, exp: 1.1, stars: 0.08, lights: 0.45, bloom: 0.9, sat: 1.14, con: 1.07, lift: 0.01, glow: 1.1,
  },
  // sunrise: gold on the east faces, blue shade
  { h: 6.4, zenith: '#4462a8', horizon: '#ffc488', away: '#aeb2d2', sun: '#ffb880', fog: '#b0b0c8', fogSun: '#f6c098', cloudLit: '#ffe0bc', fogD: 0.00065, lights: 0.2, glow: 1.15 },
  // morning: blue sky over tan
  { h: 8.5, zenith: '#3576cc', horizon: '#e6e4dc', away: '#bcd2ea', ground: '#4e3e2e', fog: '#c2cfdc', fogSun: '#efe2cc', sunI: 3.8, fogD: 0.0004, exp: 0.98, bloom: 0.5, con: 1.1, glow: 0.45 },
  // noon: deep blue, a white sun, short shadows; the bright ground needs less exposure
  {
    h: 12.5, zenith: '#2468d0', horizon: '#dce6ee', away: '#b6d0ec', ground: '#5a4834', sun: '#fff6e6', fog: '#c6d2dc', fogSun: '#e8e8e2', tint: '#fff6ec',
    sunI: 4.2, fogD: 0.00036, exp: 0.96, bloom: 0.5, sat: 1.06, con: 1.12, glow: 0.35,
  },
  // afternoon: warming walls
  { h: 16.2, zenith: '#2f64b8', horizon: '#f0d6b4', away: '#b0c6e2', ground: '#56402e', sun: '#ffe2b0', fog: '#b4c2d6', fogSun: '#ecd0b0', sunI: 3.8, fogD: 0.0004, sat: 1.15, con: 1.1, glow: 0.8 },
  // golden: gold walls, blue shade
  {
    h: 17.9, zenith: '#2d5ca8', horizon: '#ffb060', away: '#9fb4d4', ground: '#4a3426', sun: '#ffc078', fog: '#a7aec4', fogSun: '#f2b070',
    cloudLit: '#ffd6a0', cloudShade: '#7c7698', tint: '#fff0dc', sunI: 3.5, fogD: 0.00046, bloom: 0.9, sat: 1.18, con: 1.1, glow: 1.35,
  },
  // the low sun (new): amber light, the zenith already deepening, the town glowing. Dry air: the sky
  // between the gold horizon and a dark zenith stays dusty blue, never lilac (M3 review L5)
  {
    h: 18.55, zenith: '#1c2c64', horizon: '#ffa448', away: '#8e94aa', ground: '#3e2a20', sun: '#ffa452', fog: '#a8968a', fogSun: '#ffa65a',
    cloudLit: '#e0965a', cloudShade: '#4a3a44', tint: '#fff0dc',
    sunI: 2.9, env: 0.72, fogD: 0.00052, exp: 1.03, stars: 0, lights: 0.25, bloom: 1.0, sat: 1.1, con: 1.1, lift: 0.004, glow: 1.55,
  },
  // sunset: a dry desert sundown, not a coastal one: a dark navy zenith over an amber-gold horizon, dust
  // (not mauve) in the air so the red rock stays red, a warm neutral tint, the few clouds dim
  {
    h: 18.9, zenith: '#111a40', horizon: '#ff9a3a', away: '#5e6280', ground: '#36261e', sun: '#ff8e3e', fog: '#9a7a62', fogSun: '#ff9446',
    cloudLit: '#b4703e', cloudShade: '#30242c', tint: '#fff0dc', env: 0.62, fogD: 0.00058, lights: 0.5, bloom: 1.12, sat: 1.1, con: 1.09, glow: 1.6,
  },
  // the afterglow (new): the sun just gone, an ember band under a near-night zenith, the walls dark
  {
    h: 19.15, zenith: '#0c1232', horizon: '#e8742e', away: '#3e3e5a', ground: '#2a1e1c', sun: '#ff7436', fog: '#5e4a48', fogSun: '#e07a3e',
    cloudLit: '#9a5232', cloudShade: '#22182a', tint: '#fbe6d2',
    sunI: 1.2, env: 0.55, fogD: 0.0006, exp: 1.12, stars: 0.12, lights: 0.7, bloom: 1.15, sat: 1.16, con: 1.08, lift: 0.008, glow: 1.3,
  },
  // dusk: a magenta band, the first stars, the lamps up
  { h: 19.6, zenith: '#18204e', horizon: '#cc4e6a', away: '#463a70', fog: '#3a3464', fogSun: '#a2445e', cloudLit: '#c85a88', cloudShade: '#2a1f44', fogD: 0.00066, stars: 0.45, lights: 0.9 },
  { h: 20.6, ...NIGHT },
  { h: 24, ...NIGHT },
];

export const SKY: CitySky = { fogScale: 1, keys: SKY_KEYS };

/** Only the river uses it (D11). */
export const WATER: CityWater = { colour: '#2f7c78', wind: 0.25, calm: 0.55 };

/** One place per route (D20): the synth beds play, since no amb_mesas or amb_goldspur is shipped. */
export const AUDIO: CityAudio = {
  places: ['mesas', 'goldspur'],
  place: (r) => (r.theme === 'mesas' ? 'mesas' : 'goldspur'),
  beds: (r) => (r.theme === 'mesas' ? { water: 0, trees: 0.5 } : { water: 0, trees: 0.4 }),
};
