// New York's sky keys (full values), its storm palette, the LAYOUT weather presets, and a copy of
// tod.ts's evaluate() that takes the keys and the storm palette as arguments (the framework's
// `evaluate(..., keys = KEYS)` plus the proposed `CitySky.storm`). Pure numbers, for the scratch scripts.
import * as THREE from 'three';
import { readFileSync } from 'node:fs';

export type Key = Record<string, number | string> & { h: number };
const grab = (text: string, start: string) => {
  const i = text.indexOf(start), a = text.indexOf('[', i), b = text.indexOf('];', a);
  return (0, eval)(text.slice(a, b + 1)) as Key[];
};
export const SHARED: Key[] = grab(readFileSync('/home/user/driftwing-gp/src/render/tod.ts', 'utf8'), 'const KEYS: Key[]');

const night = { zenith: '#0a0a16', horizon: '#3e2d3e', away: '#251f33', ground: '#0c0b12', sun: '#8fa6ff', sunI: 0.18, env: 0.4, fog: '#262230', fogSun: '#2c2636', fogD: 0.0004, exp: 1.25, cloudLit: '#5a4558', cloudShade: '#18141f', stars: 0.3, lights: 1, bloom: 1.18, tint: '#d6d0ee', sat: 1.12, con: 1.08, lift: 0.012, glow: 0.2 };
export const NY_KEYS: Key[] = [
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
/** proposed CitySky.storm: the colours the weather blend moves towards (shared STORM is blue-grey) */
export const NY_STORM = { zenith: '#3a3a48', horizon: '#7a6c74', away: '#5e5866', fog: '#5e5662', cloud: '#8a7e88', cloudShade: '#2c2630', tint: '#dcd6e6' };
export const SHARED_STORM = { zenith: '#3a4350', horizon: '#6d7880', away: '#646f78', fog: '#5a6670', cloud: '#8a949c', cloudShade: '#2a3038', tint: '#cfdce6' };

export interface WeatherKey { t: number; wet: number; rain: number; cloud: number; fog: number }
export const RAINLIGHT: WeatherKey[] = [{ t: 0, wet: 0.7, rain: 0.35, cloud: 0.8, fog: 0.12 }, { t: 1, wet: 0.7, rain: 0.3, cloud: 0.75, fog: 0.1 }];
export const RAIN_EASING: WeatherKey[] = [{ t: 0, wet: 0.75, rain: 0.35, cloud: 0.8, fog: 0.12 }, { t: 0.6, wet: 0.7, rain: 0.15, cloud: 0.6, fog: 0.08 }, { t: 1, wet: 0.6, rain: 0, cloud: 0.4, fog: 0.05 }];
export const CLEARING: WeatherKey[] = [{ t: 0, wet: 0.55, rain: 0.1, cloud: 0.55, fog: 0.08 }, { t: 0.5, wet: 0.45, rain: 0, cloud: 0.3, fog: 0.05 }, { t: 1, wet: 0.4, rain: 0, cloud: 0.2, fog: 0.04 }];
/** proposed optional dawn event: river mist burning off over wet streets */
export const MORNING_MIST: WeatherKey[] = [{ t: 0, wet: 0.5, rain: 0, cloud: 0.35, fog: 0.4 }, { t: 0.6, wet: 0.45, rain: 0, cloud: 0.3, fog: 0.22 }, { t: 1, wet: 0.4, rain: 0, cloud: 0.25, fog: 0.12 }];
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export function sweepWeather(keys: WeatherKey[], t: number): WeatherKey {
  if (t <= keys[0].t) return { ...keys[0], t };
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (t <= b.t) { const f = (t - a.t) / (b.t - a.t); return { t, wet: lerp(a.wet, b.wet, f), rain: lerp(a.rain, b.rain, f), cloud: lerp(a.cloud, b.cloud, f), fog: lerp(a.fog, b.fog, f) }; }
  }
  return { ...keys[keys.length - 1], t };
}

export interface Atm { [k: string]: any }
const C = (h: string) => new THREE.Color(h);
export function evaluate(keys: Key[], hourIn: number, w: WeatherKey, sunYaw = 0, baseCloud = 0.3, storm = SHARED_STORM): Atm {
  const hour = ((hourIn % 24) + 24) % 24;
  let i = 0;
  while (i < keys.length - 2 && keys[i + 1].h <= hour) i++;
  const a = keys[i], b = keys[i + 1];
  const f = smooth(0, 1, clamp((hour - a.h) / (b.h - a.h), 0, 1));
  const o: Atm = { hour };
  for (const k of ['zenith', 'horizon', 'away', 'ground', 'sun', 'fog', 'fogSun', 'cloudLit', 'cloudShade', 'tint']) o[k] = C(a[k] as string).lerp(C(b[k] as string), f);
  for (const k of ['sunI', 'env', 'fogD', 'exp', 'stars', 'lights', 'bloom', 'sat', 'con', 'lift', 'glow']) o[k] = lerp(a[k] as number, b[k] as number, f);
  const dayT = (hour - 6.2) / 12.9, elev = Math.sin(dayT * Math.PI) * 0.95, az = dayT * Math.PI + sunYaw;
  o.sunDir = new THREE.Vector3(Math.cos(az) * Math.cos(elev), Math.sin(elev), Math.sin(az) * Math.cos(elev)).normalize();
  const mt = (hour + 12 - 6.2) / 12.9, melev = Math.max(0.35, Math.sin(clamp(mt, 0, 1) * Math.PI) * 0.9), maz = clamp(mt, 0, 1) * Math.PI + sunYaw + 0.4;
  o.moonDir = new THREE.Vector3(Math.cos(maz) * Math.cos(melev), Math.sin(melev), Math.sin(maz) * Math.cos(melev)).normalize();
  const s = clamp(w.cloud, 0, 1);
  o.cloudCover = clamp(baseCloud + s * (1 - baseCloud), 0, 1);
  const dayness = clamp(o.sunI / 3.5, 0, 1);
  if (s > 0) {
    const k = s * (0.35 + 0.55 * dayness);
    const sc = (h: string, m: number) => C(h).multiplyScalar(m);
    o.zenith.lerp(sc(storm.zenith, 0.3 + 0.7 * dayness), k);
    o.horizon.lerp(sc(storm.horizon, 0.3 + 0.7 * dayness), k);
    o.away.lerp(sc(storm.away, 0.3 + 0.7 * dayness), k);
    o.fog.lerp(sc(storm.fog, 0.25 + 0.75 * dayness), k);
    o.fogSun.lerp(sc(storm.fog, 0.25 + 0.75 * dayness), k);
    o.cloudLit.lerp(sc(storm.cloud, 0.3 + 0.7 * dayness), k);
    o.cloudShade.lerp(sc(storm.cloudShade, 0.3 + 0.7 * dayness), k);
    o.tint.lerp(C(storm.tint), k * 0.7);
    o.sunI *= 1 - 0.8 * s; o.env *= 1 - 0.25 * s; o.sat *= 1 - 0.25 * s; o.glow *= 1 - s; o.lights = Math.max(o.lights, s * 0.6);
    o.k = k;
  }
  o.fogD *= 1 + w.fog * 2.5 + w.rain * 1.6;
  o.wet = w.wet; o.rain = w.rain; o.cloud = w.cloud;
  return o;
}
export const hex = (c: THREE.Color) => '#' + c.getHexString();
/** the shared height fog: depth d (m, view space), world height y of the fragment */
export const fogAt = (rho: number, d: number, y: number) => 1 - Math.exp(-rho * rho * d * d * (0.3 + 0.95 * Math.exp(-Math.max(y - 2, 0) * 0.012)));
/** proposed cloud-base layer, from the weather alone */
export function cloudBase(w: { cloud: number }) {
  const y = 250 + 450 * (1 - w.cloud), k = 0.9 * smooth(0.3, 0.8, w.cloud);
  return { y, depth: 90, k };
}
export const cloudFog = (cb: { y: number; depth: number; k: number }, d: number, y: number) => cb.k * smooth(cb.y, cb.y + cb.depth, y) * (1 - Math.exp(-d / 300));
