// Venice's sky: its tints of the shared time-of-day keys, the lamp and alpenglow colours, the storm
// colours kept for the engine's later storm field, and the event recipes (sky sweeps).
// ATMOSPHERE §5.1 and §6.1 via CITY.md §11.1 and §11.3, verbatim. Pure data (no three.js).

import type { CitySky } from '../types';
import type { SkySweep } from '../../render/tod';

/** lamp heads, glows and water streaks */
export const VENICE_LAMP = '#ffcf87';
/** the Alps' snow while the sun is within 6 degrees of the horizon */
export const VENICE_ALPENGLOW = '#f2a7a0';
/** ATMOSPHERE §5.1's storm colours, for the engine's storm field (R5) when it lands */
export const VENICE_STORM = {
  zenith: '#4a5560', horizon: '#8a9496', away: '#7e888c', fog: '#76807f',
  cloud: '#9ea6a8', cloudShade: '#3a4248', tint: '#d8e2e4',
} as const;

export const SKY: CitySky = {
  lamp: '#ffcf87', // VENICE_LAMP: the road lamps' pools (W23)
  fogScale: 1,
  keys: [ // ATMOSPHERE 5.1; the full rows (every field) are VENICE_KEYS in atmo/tints.ts
    { h: 0, zenith: '#040817', horizon: '#2a2c55', away: '#161c3e', ground: '#0b0d18', sun: '#9fb2ff', sunI: 0.2, env: 0.4, fog: '#17193c', fogSun: '#262650', fogD: 0.00085, exp: 1.24, cloudLit: '#3a3d70', cloudShade: '#0c0e22', stars: 0.8, bloom: 1.14, tint: '#c8cdfa', lift: 0.012, glow: 0.22 },
    { h: 4.6, zenith: '#070b22', horizon: '#343463', away: '#1a1f44', ground: '#0e1020', sun: '#9fb2ff', sunI: 0.22, env: 0.42, fog: '#1c2046', fogSun: '#2c2d5a', fogD: 0.00095, cloudLit: '#45457e', cloudShade: '#0f1228', stars: 0.75, bloom: 1.08, tint: '#ccd0ff', lift: 0.012, glow: 0.22 },
    { h: 5.6, zenith: '#2c3672', horizon: '#eaa09a', away: '#6c6a96', ground: '#2e2838', sun: '#ffa688', sunI: 0.85, env: 0.6, fog: '#7a7698', fogSun: '#dca4a4', fogD: 0.0011, cloudLit: '#ffbcaa', cloudShade: '#4e4374', stars: 0.2, bloom: 1, tint: '#ffe4e6', sat: 1.08, con: 1.04, lift: 0.016, glow: 1.1 },
    { h: 6.4, zenith: '#4a68ac', horizon: '#ffc89a', away: '#b6b8d6', ground: '#3c3430', sun: '#ffc492', sunI: 2.3, env: 0.8, fog: '#b9b8d0', fogSun: '#f6c6a2', fogD: 0.0009, cloudLit: '#ffe4c6', cloudShade: '#82769e', bloom: 0.85, tint: '#fff0e8', sat: 1.08, con: 1.05, lift: 0.008, glow: 1.1 },
    { h: 8.5, zenith: '#3f7cc8', horizon: '#e4eaee', away: '#c6d8ea', ground: '#3c3c38', sun: '#fff0da', sunI: 3.5, env: 0.88, fog: '#c4d4e2', fogSun: '#ece8e0', fogD: 0.0005, cloudShade: '#a0acc2', sat: 1.04, con: 1.07, lift: 0.002, glow: 0.55 },
    { h: 12.5, zenith: '#3474c8', horizon: '#dae6ee', away: '#c2d8ec', ground: '#403f3a', sun: '#fff6ea', sunI: 3.9, env: 0.92, fog: '#bfd2e2', fogSun: '#e0e8ee', fogD: 0.00045, cloudShade: '#a8b6ca', sat: 1.04, con: 1.07, lift: 0.002, glow: 0.45 },
    { h: 16.2, zenith: '#3a6cbc', horizon: '#f2dec4', away: '#b8cce4', ground: '#403a32', sun: '#ffe6bc', sunI: 3.6, env: 0.86, fog: '#b8c8dc', fogSun: '#eed8c0', fogD: 0.0005, cloudLit: '#fff2de', cloudShade: '#a89eb4', bloom: 0.66, sat: 1.12, con: 1.07, glow: 0.75 },
    { h: 17.9, zenith: '#3462ae', horizon: '#ffbe74', away: '#bcb4d0', ground: '#34302a', sun: '#ffd28a', env: 0.82, fog: '#a8b2cc', fogSun: '#f8bc84', fogD: 0.0006, cloudLit: '#ffd8a8', cloudShade: '#8a7ea4', bloom: 0.92, tint: '#fff2e0', con: 1.08, glow: 1.4 },
    { h: 18.9, zenith: '#4a5c9c', horizon: '#ff9a5c', away: '#d6a2b8', ground: '#3a2a2c', sun: '#ff9456', env: 0.68, fog: '#b48aa4', fogSun: '#ff9864', fogD: 0.00075, cloudLit: '#ffa474', cloudShade: '#66406c', stars: 0.04, bloom: 1.12, tint: '#ffe6d6', con: 1.07, glow: 1.6 },
    { h: 19.6, zenith: '#1c2558', horizon: '#d86478', away: '#50467c', ground: '#2a2032', sun: '#ff6656', env: 0.52, fog: '#463e70', fogSun: '#b4566e', fogD: 0.00085, cloudLit: '#d66a96', cloudShade: '#30244c', stars: 0.3, bloom: 1.18, tint: '#eed2ec', sat: 1.12, con: 1.06, lift: 0.012, glow: 1.05 },
    { h: 20.6, zenith: '#070b20', horizon: '#2c2c58', away: '#181d40', ground: '#0d0f1c', sun: '#9fb2ff', env: 0.4, fog: '#181c40', fogSun: '#22244c', fogD: 0.00085, exp: 1.24, cloudLit: '#3e4278', cloudShade: '#0d1024', stars: 0.8, bloom: 1.14, tint: '#c8cdfa', lift: 0.012, glow: 0.22 },
    { h: 24, zenith: '#040817', horizon: '#2a2c55', away: '#161c3e', ground: '#0b0d18', sun: '#9fb2ff', sunI: 0.2, env: 0.4, fog: '#17193c', fogSun: '#262650', fogD: 0.00085, exp: 1.24, cloudLit: '#3a3d70', cloudShade: '#0c0e22', stars: 0.8, bloom: 1.14, tint: '#c8cdfa', lift: 0.012, glow: 0.22 },
  ],
};

// ---- the event recipes (ATMOSPHERE §6.1) ----

// A. sunset (LAYOUT 2.10), Laguna d'Oro, 3 laps. Ends at 19.0, before the engine's moon swap (5.2)
export const A: SkySweep = { from: 18.55, to: 19.0, sunYaw: -0.35, baseCloud: 0.22, weather: [{ t: 0, wet: 0, rain: 0, cloud: 0, fog: 0.05 }] };

// B. golden sprint, Ponte Lungo: the skyline grows ahead, lit gold, the sun behind the car
export const B: SkySweep = { from: 17.6, to: 18.6, sunYaw: -0.35, baseCloud: 0.2 };

// C. golden circuit, Laguna d'Oro, 2 laps
export const C: SkySweep = { from: 17.9, to: 18.7, sunYaw: -0.35, baseCloud: 0.28 };

// D. dawn mist (caligo), Ponte Lungo: the sun on the Campanile's spire at s 800, the mist lifting by the city
export const D: SkySweep = { from: 6.3, to: 7.1, sunYaw: 0.3, baseCloud: 0.15, weather: [
  { t: 0, wet: 0.2, rain: 0, cloud: 0, fog: 0.55 }, { t: 0.3, wet: 0.15, rain: 0, cloud: 0, fog: 0.35 },
  { t: 0.6, wet: 0.05, rain: 0, cloud: 0, fog: 0.08 }, { t: 1, wet: 0, rain: 0, cloud: 0, fog: 0 }] };

// E. storm clearing (temporale), Laguna d'Oro, 3 laps: rain on laps 1-2, the rainbow on lap 3
export const E: SkySweep = { from: 16.4, to: 17.8, sunYaw: -0.35, baseCloud: 0.3, weather: [
  { t: 0, wet: 0.3, rain: 0.2, cloud: 0.7, fog: 0.1 }, { t: 0.15, wet: 1, rain: 0.95, cloud: 1, fog: 0.3 }, // rain 0.95, not 0.9: the card reads Storm (12.1)
  { t: 0.45, wet: 1, rain: 0.8, cloud: 0.95, fog: 0.25 }, { t: 0.62, wet: 0.9, rain: 0.25, cloud: 0.6, fog: 0.1 },
  { t: 0.75, wet: 0.6, rain: 0, cloud: 0.4, fog: 0 }, { t: 1, wet: 0.3, rain: 0, cloud: 0.3, fog: 0 }] };

// F. bora noon (time attack), Laguna d'Oro: crystal air, the Alps sharp, chop on the Bacino
export const F: SkySweep = { from: 11.6, to: 12.1, sunYaw: -0.35, baseCloud: 0.12, weather: [{ t: 0, wet: 0, rain: 0, cloud: 0.15, fog: -0.25 }] };

// G. dusk (blu veneziano), Laguna d'Oro, 3 laps: the lamps come on, the moon ahead on the Piazza and R2
export const G: SkySweep = { from: 19.2, to: 20.4, sunYaw: -0.35, baseCloud: 0.18 };

// H. acqua alta (drift), Laguna d'Oro: sirocco, a pearl sky, water in the Piazza
export const H: SkySweep = { from: 10.0, to: 10.6, sunYaw: -0.35, baseCloud: 0.55, weather: [
  { t: 0, wet: 0.85, rain: 0.12, cloud: 0.7, fog: 0.25 }, { t: 1, wet: 0.8, rain: 0.05, cloud: 0.62, fog: 0.2 }] };

// N. Notte dei Fuochi (night), Laguna d'Oro, 3 laps: fireworks, the moon over the Lido ahead on the start straight
export const N: SkySweep = { from: 21.6, to: 22.4, sunYaw: 2.74, baseCloud: 0.12, weather: [{ t: 0, wet: 0.1, rain: 0, cloud: 0, fog: 0.08 }] };

export const RECIPES: Record<string, SkySweep> = { A, B, C, D, E, F, G, H, N };
