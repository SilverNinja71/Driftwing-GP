// The bay city's sky: its time-of-day tints (a marine haze by day, rose and violet dusks, a warm
// purple night under the fog), the weather keys, the sunset between the bridge's towers, the
// marine layer's cover through the day, the far coastal mountain and how many windows are lit.
// Pure data (no three.js).

import type { BackdropDef, CitySky, WeatherKey } from '../types';
import { smoothstep } from '../../core/math';

export const SKY: CitySky = {
  fogScale: 1,
  keys: [
    { h: 0, zenith: '#060a1c', horizon: '#35283e', away: '#1a1c36', fog: '#1c1a30', fogSun: '#24203a', fogD: 0.00095, cloudLit: '#4a3c58', stars: 0.55, tint: '#d2d0ee' },
    { h: 4.6, horizon: '#2c2a46', away: '#1c1e3c', fog: '#1e1c38', fogSun: '#2a2646', fogD: 0.00095, cloudLit: '#463e60', stars: 0.5, tint: '#d0d0f4' },
    { h: 5.6, zenith: '#2a3266', horizon: '#d8a0a0', away: '#646288', sun: '#ffa888', fog: '#6c6a8c', fogSun: '#c8999e', fogD: 0.001, cloudLit: '#f0b8a8', cloudShade: '#4c4670', stars: 0.2, tint: '#f6e2e6', sat: 1.08, glow: 0.9 },
    { h: 6.4, zenith: '#4a64a8', horizon: '#f2c4a0', sun: '#ffc898', sunI: 2.2, fog: '#b0b4c8', fogSun: '#f0c4a4', fogD: 0.0008, cloudShade: '#7a7494', lights: 0.3, sat: 1.08, glow: 0.9 },
    { h: 8.5, zenith: '#3270c8', horizon: '#d6e0ea', away: '#b4c8e0', fog: '#bccad8', fogSun: '#e8e4dc', fogD: 0.0005, cloudShade: '#98a6bc', tint: '#f8f8f8', sat: 1.04, con: 1.07 },
    { h: 12.5, zenith: '#2d6cc8', horizon: '#d4e0ea', away: '#b8cfe4', sun: '#fff4e4', sunI: 3.9, fog: '#bfcdd8', fogSun: '#e2e6ea', fogD: 0.00045, cloudShade: '#9aa6b4', tint: '#f6f8fa', sat: 1.02, con: 1.07 },
    { h: 16.2, horizon: '#e6dcc8', away: '#aac0dc', fog: '#b4c2d4', fogSun: '#e8d6bc', fogD: 0.0005, cloudShade: '#9c9cb0', sat: 1.1 },
    { h: 17.9, away: '#9fb2cc', fog: '#a6b2c6', fogD: 0.0006 },
    { h: 18.9, away: '#b99ab8', fogD: 0.00075, cloudShade: '#583c66' },
    { h: 19.6, horizon: '#c85a78', away: '#4a4472', fogSun: '#9c4c6c', fogD: 0.00085, cloudLit: '#c96690', stars: 0.25 },
    { h: 20.6, horizon: '#33283f', away: '#181b36', fog: '#1c1a32', fogSun: '#24203c', fogD: 0.00095, cloudLit: '#463a56', stars: 0.5, tint: '#d2d0ee' },
    { h: 24, zenith: '#060a1c', horizon: '#35283e', away: '#1a1c36', fog: '#1c1a30', fogSun: '#24203a', fogD: 0.00095, cloudLit: '#4a3c58', stars: 0.55, tint: '#d2d0ee' },
  ],
};

/** A clear sky with a little cloud. */
export const clear = (cloud = 0.2): WeatherKey[] => [{ t: 0, wet: 0, rain: 0, cloud, fog: 0 }];
/** Marine Layer: the keys run on the player's distance, so the fog lifts by the end of lap 2. */
export const MARINE_LAYER: WeatherKey[] = [
  { t: 0, wet: 0.25, rain: 0, cloud: 0.5, fog: 0.45 },
  { t: 0.55, wet: 0.15, rain: 0, cloud: 0.3, fog: 0.25 },
  { t: 1, wet: 0.05, rain: 0, cloud: 0.15, fog: 0.1 },
];
/** Squall Line: the squall hits on the deck (t 0.18-0.5), eases over the bluff, stops on Fort Hill. */
export const SQUALL: WeatherKey[] = [
  { t: 0, wet: 0.1, rain: 0.1, cloud: 0.55, fog: 0.1 },
  { t: 0.18, wet: 0.6, rain: 0.6, cloud: 0.85, fog: 0.2 },
  { t: 0.5, wet: 0.7, rain: 0.45, cloud: 0.75, fog: 0.15 },
  { t: 0.72, wet: 0.55, rain: 0.08, cloud: 0.45, fog: 0.05 },
  { t: 1, wet: 0.4, rain: 0.03, cloud: 0.3, fog: 0 },
];

/** The sun goes down between the bridge's two towers, seen from the circuit's chase eye on the
 *  line: GAP_SIGHT (places.ts). tod.ts sunToward gives this hour and yaw for it; a test checks they
 *  still agree. */
export const SUNSET_GAP = { hour: 18.801, yaw: 0.401 };

/** The marine layer: how much of the strait the fog bank covers through the day (0..1), where its
 *  east edge stands, and how high its top is. */
const COVER_KEYS: [number, number][] = [[0, 1], [9.5, 1], [12.0, 0.15], [16.0, 0.15], [17.8, 0.4], [18.9, 1], [24, 1]];
export const FOG = {
  cover(hour: number, rain = 0): number {
    const h = ((hour % 24) + 24) % 24;
    let c = 1;
    for (let i = 1; i < COVER_KEYS.length; i++) {
      const [h0, c0] = COVER_KEYS[i - 1], [h1, c1] = COVER_KEYS[i];
      if (h <= h1) { c = c0 + (c1 - c0) * smoothstep(h0, h1, h); break; }
    }
    return c * (1 - rain);
  },
  /** the bank's east edge (x), soft over ±200 m */
  edge: (cover: number) => -1900 + 800 * cover,
  edgeSoft: 200,
  /** the strait band it fills (z), soft over 60 m at both sides */
  band: { z0: -1800, z1: -760, soft: 60 },
  /** the bank's top (m), rippled ±3 m by noise */
  top: (cover: number) => 32 + 10 * cover,
  ripple: 3,
};

/** The broad coastal mountain north across the strait (no snow; a rounded summit). */
export const BACKDROP: BackdropDef = {
  kind: 'volcano', x: -2600, z: -9500, height: 780, radius: 6000, profile: 1.4, crater: 240, snowline: 2,
  segments: [[32, 8], [64, 12], [96, 16]],
};

/** The share of windows lit at an hour: 0.55 from 19.0 to 23.0, 0.3 from 1.0 to 5.0, 0 after 8.0. */
const LIT_KEYS: [number, number][] = [[0, 0.42], [1, 0.3], [5, 0.3], [8, 0], [17, 0], [19, 0.55], [23, 0.55], [24, 0.42]];
export function litFrac(hour: number): number {
  const h = ((hour % 24) + 24) % 24;
  for (let i = 1; i < LIT_KEYS.length; i++) {
    const [h0, v0] = LIT_KEYS[i - 1], [h1, v1] = LIT_KEYS[i];
    if (h <= h1) return v0 + (v1 - v0) * smoothstep(h0, h1, h);
  }
  return LIT_KEYS[LIT_KEYS.length - 1][1];
}
