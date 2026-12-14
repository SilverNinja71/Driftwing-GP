// Madrid's sky: the time-of-day tints (ATMOSPHERE 5.1, verbatim), the lamp and alpenglow colours
// the built CitySky has no fields for yet (E6), the far backdrop and horizon numbers (E3), and the
// weather keys the events use (CITY.md 10.4). Pure data.

import type { CitySky, KeyTint } from '../types';
import type { SkySweep, WeatherKey } from '../../render/tod';

/** Madrid's key tints: a deeper noon cobalt, an ochre ground bounce, a more orange sunset with a
 *  pinker away side, a lilac dusk and a warm purple night horizon. */
export const SKY_KEYS: KeyTint[] = [
  { h: 0, zenith: '#050816', horizon: '#2e2542', away: '#251f3a', ground: '#0c0b14', sun: '#9aacff', sunI: 0.2, env: 0.38, fog: '#1b1830', fogSun: '#231d38', fogD: 0.0008, exp: 1.22, cloudLit: '#4e3e56', cloudShade: '#120f20', stars: 0.75, bloom: 1.12, tint: '#d0caf2', lift: 0.012, glow: 0.25 },
  { h: 4.6, zenith: '#070b22', horizon: '#33294a', away: '#1e1d3e', ground: '#0e0d18', sun: '#9aacff', sunI: 0.22, env: 0.42, fog: '#1f1d3c', fogSun: '#2c2648', fogD: 0.0008, cloudLit: '#544466', cloudShade: '#131226', stars: 0.7, bloom: 1.08, tint: '#d0cef6', lift: 0.012, glow: 0.25 },
  { h: 5.6, zenith: '#2a3270', horizon: '#e89a8a', away: '#6a6492', ground: '#2e2430', sun: '#ffa27e', fog: '#6c6690', fogSun: '#d6a0a0', fogD: 0.00085, cloudLit: '#ffbaa2', cloudShade: '#4e3f72', stars: 0.2, tint: '#ffe2e2' },
  { h: 6.4, zenith: '#4766b0', horizon: '#ffc48c', away: '#b0b4d6', ground: '#3e3228', sun: '#ffbe86', sunI: 2.5, fog: '#b6b4cc', fogSun: '#f6c09a', fogD: 0.0006, cloudLit: '#ffe2c0', cloudShade: '#7e6e9a', tint: '#fff0e4' },
  { h: 8.5, zenith: '#2f6fd0', horizon: '#dfe6ee', away: '#b4cdea', ground: '#403a32', sun: '#fff0d6', sunI: 3.7, fog: '#b6c8e0', fogSun: '#ece2d4', fogD: 0.0004, cloudShade: '#98a6c0', tint: '#fffaf2', sat: 1.07, con: 1.09 },
  { h: 12.5, zenith: '#1f5fca', horizon: '#cfe0f2', away: '#a9c8ea', ground: '#433d34', sun: '#fff6e6', sunI: 4.1, fog: '#b0c8e4', fogSun: '#d8e4f0', fogD: 0.00038, cloudShade: '#a0b0c8', tint: '#fffaf4', sat: 1.07, con: 1.09 },
  { h: 16.2, zenith: '#2a62c0', horizon: '#f0d8b8', away: '#aac4e4', ground: '#433a2e', sun: '#ffe2b2', sunI: 3.8, fog: '#b0c2dc', fogSun: '#ecd2b2', fogD: 0.00042, cloudLit: '#fff0d6', cloudShade: '#a296ae', tint: '#fff6ea', con: 1.09 },
  { h: 17.9, zenith: '#2c5aac', horizon: '#ffae5c', away: '#a6b4d2', ground: '#34291f', sun: '#ffbe70', sunI: 3.5, fog: '#a6b0c8', fogSun: '#f6aa70', fogD: 0.0005, cloudLit: '#ffcc96', cloudShade: '#7c76a0', tint: '#fff0dc', sat: 1.18, glow: 1.35 },
  { h: 18.9, zenith: '#283a7e', horizon: '#ff7444', away: '#cc96b8', ground: '#3a2726', sun: '#ff8648', fog: '#a87a96', fogSun: '#ff8656', fogD: 0.00065, cloudLit: '#ff9466', cloudShade: '#5c3a66', stars: 0.04, tint: '#ffe4d4', sat: 1.18, glow: 1.55 },
  { h: 19.6, zenith: '#1b2256', horizon: '#e0567a', away: '#544478', ground: '#2a1f30', sun: '#ff5a52', fog: '#46396a', fogSun: '#b84c6c', fogD: 0.00075, cloudLit: '#d66094', cloudShade: '#30224a', stars: 0.3, tint: '#f2d0e8', sat: 1.15 },
  { h: 20.6, zenith: '#080b20', horizon: '#30264a', away: '#1e1c3c', ground: '#0e0c18', sun: '#9aacff', env: 0.4, fog: '#1d1a36', fogSun: '#28204a', fogD: 0.0008, exp: 1.22, cloudLit: '#544262', cloudShade: '#140f24', stars: 0.7, bloom: 1.12, tint: '#d0caf2', lift: 0.012, glow: 0.25 },
  { h: 24, zenith: '#050816', horizon: '#2e2542', away: '#251f3a', ground: '#0c0b14', sun: '#9aacff', sunI: 0.2, env: 0.38, fog: '#1b1830', fogSun: '#231d38', fogD: 0.0008, exp: 1.22, cloudLit: '#4e3e56', cloudShade: '#120f20', stars: 0.75, bloom: 1.12, tint: '#d0caf2', lift: 0.012, glow: 0.25 },
];

/** Sodium amber: road pools and lamp heads (CitySky.lamp). */
export const MADRID_LAMP = '#ffc070';

export const SKY: CitySky = { fogScale: 1, keys: SKY_KEYS, lamp: MADRID_LAMP };
/** The snow's colour while the sun is within 6 deg of the horizon (CitySky.alpenglow once E6 lands). */
export const MADRID_ALPENGLOW = '#ffb4a0';

/** The snowy Sierra 12.9-19 km out (CITY.md 10.2): the backdrop once E3 adds the 'ridge' kind. */
export const BACKDROP = {
  kind: 'ridge' as const, x: -3000, z: -12500, height: 2000, radius: 14000, profile: 1.5, snowline: 0.74,
  segments: [[48, 16], [96, 24], [128, 32]] as [number, number][],
};

/** The horizon ring's crest (CITY.md 10.3): bearing segments from north clockwise (deg), the crest
 *  rising linearly from `a` to `b` deg across each (the last one wraps past 360), with a hill. */
export const RING_CREST = {
  segments: [
    { from: 34, to: 150, a: 1.2, b: 2.2 },
    { from: 150, to: 240, a: 0.4, b: 1.0, hill: { at: 200, deg: 1.6 } },
    { from: 240, to: 299, a: 1.5, b: 3 },
    { from: 299, to: 394, a: 2.5, b: 2.5 },
  ] as { from: number; to: number; a: number; b: number; hill?: { at: number; deg: number } }[],
  /** without E3: the Sierra on the ring, crest 5.5 to 9 deg, snow on its top quarter */
  sierra: { from: 299, to: 34, crest: [5.5, 9] as [number, number], snow: 0.25 },
  /** above the crest and below the horizon (deg) */
  over: 2.5, under: -3,
  /** the ring's colour mixes with the fog in its direction */
  day: ['#8a8070', 0.25] as [string, number], dusk: ['#4a3e5e', 0.35] as [string, number], night: ['#141428', 0.35] as [string, number],
};

/** Golden events' sun yaw: 8.3 deg up at bearing 227 at R2 (18.47 h), setting at 19.1 h. */
export const GOLDEN_YAW = -0.6;
/** The night circuit's yaw: the moon at bearing 190 over La Caldera. */
export const NIGHT_YAW = -1.8;
/** Base cloud unless an event sets it. */
export const BASE_CLOUD = 0.2;

// Weather keys (CITY.md 10.4). WeatherKey has no `dust` until E4: k() keeps it in DUST instead.
const k = (t: number, wet: number, rain: number, cloud: number, fog: number): WeatherKey => ({ t, wet, rain, cloud, fog });

export const GOLDEN_DUST: WeatherKey[] = [k(0, 0, 0, 0.25, 0), k(1, 0, 0, 0.3, 0.05)];
/** without E4: fog 0.3 at both keys */
export const CALIMA: WeatherKey[] = [k(0, 0, 0, 0.15, 0.3), k(1, 0, 0, 0.2, 0.3)];
export const TORMENTA: WeatherKey[] = [k(0, 0, 0, 0.55, 0.02), k(0.12, 0.05, 0.3, 0.8, 0.06), k(0.17, 0.15, 0.6, 0.9, 0.10),
  k(0.30, 0.50, 1.0, 0.95, 0.18), k(0.62, 0.70, 0.7, 0.9, 0.14), k(0.70, 0.65, 0.2, 0.75, 0.08),
  k(0.78, 0.55, 0, 0.5, 0.05), k(1, 0.40, 0, 0.35, 0.03)];
export const SUNSET_DUST: WeatherKey[] = [k(0, 0, 0, 0.35, 0), k(1, 0, 0, 0.4, 0.1)];
export const BALDEO: WeatherKey[] = [k(0, 0.3, 0, 0.2, 0.05), k(1, 0.25, 0, 0.2, 0.1)];

/** The dust each key carries once E4 lands (per key, in order), and Calima's fog with dust. */
export const DUST = {
  GOLDEN_DUST: [0.10, 0.12], CALIMA: [0.6, 0.8], SUNSET_DUST: [0.2, 0.2],
  calimaFog: [0, 0.05],
};

/** Hora Dorada's sky (the cup's opener); the circuit's time trial uses it too (RouteDef.ttSweep). */
export const HORA_DORADA_SWEEP: SkySweep = { from: 17.9, to: 18.7, weather: GOLDEN_DUST, sunYaw: GOLDEN_YAW, baseCloud: 0.25 };
