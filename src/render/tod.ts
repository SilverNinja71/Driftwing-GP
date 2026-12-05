// Time of day and weather: the "Chasing the Sun" hook.
// Each event sweeps between two times (and optionally a storm) as the race progresses.

import * as THREE from 'three';
import { clamp, lerp, smoothstep } from '../core/math';

export interface Atmosphere {
  hour: number;
  sunDir: THREE.Vector3;
  moonDir: THREE.Vector3;
  zenith: THREE.Color;
  horizon: THREE.Color; // horizon on the sun's side
  away: THREE.Color; // horizon on the far side from the sun
  ground: THREE.Color;
  sunColor: THREE.Color;
  sunIntensity: number;
  envIntensity: number;
  fogColor: THREE.Color; // haze looking away from the sun
  fogSun: THREE.Color; // haze looking towards the sun
  fogDensity: number;
  exposure: number;
  cloudLit: THREE.Color;
  cloudShade: THREE.Color;
  cloudCover: number;
  stars: number;
  lights: number; // 0..1 streetlights / headlights / emissive windows
  bloom: number;
  grade: { tint: THREE.Color; saturation: number; contrast: number; lift: number };
  wetness: number; // road wetness 0..1
  rain: number; // rain intensity 0..1
  visibility: number; // 0..1 (1 = clear)
  grip: number; // surface grip multiplier from wetness
  glow: number; // sun glow strength
}

interface Key {
  h: number;
  zenith: string; horizon: string; away: string; ground: string; sun: string;
  sunI: number; env: number; fog: string; fogSun: string; fogD: number; exp: number;
  cloudLit: string; cloudShade: string; stars: number; lights: number; bloom: number;
  tint: string; sat: number; con: number; lift: number; glow: number;
}

// Art-directed palette keys (hour of day). Colours are sRGB hex, converted to linear.
// Warm light on the sun's side and cool sky on the other: the contrast that makes golden hour.
const KEYS: Key[] = [
  { h: 0, zenith: '#03050f', horizon: '#1c2148', away: '#121838', ground: '#0a0c16', sun: '#8fa6ff', sunI: 0.18, env: 0.35, fog: '#10153a', fogSun: '#181d44', fogD: 0.0009, exp: 1.25, cloudLit: '#2b3466', cloudShade: '#0a0d1e', stars: 1, lights: 1, bloom: 1.1, tint: '#c4ccff', sat: 1.08, con: 1.06, lift: 0.01, glow: 0.2 },
  { h: 4.6, zenith: '#060a1f', horizon: '#2a3060', away: '#161c40', ground: '#0d0f1b', sun: '#8fa6ff', sunI: 0.2, env: 0.4, fog: '#161c42', fogSun: '#232a55', fogD: 0.0009, exp: 1.2, cloudLit: '#3a3f78', cloudShade: '#0d1024', stars: 0.9, lights: 1, bloom: 1.05, tint: '#c8cfff', sat: 1.06, con: 1.06, lift: 0.01, glow: 0.2 },
  { h: 5.6, zenith: '#28306c', horizon: '#e08a8e', away: '#5c5a8a', ground: '#2b2234', sun: '#ff9a7a', sunI: 0.9, env: 0.55, fog: '#5e5a88', fogSun: '#c88a96', fogD: 0.0009, exp: 1.15, cloudLit: '#ffb3a0', cloudShade: '#4a3b6e', stars: 0.25, lights: 0.7, bloom: 0.95, tint: '#ffe0e4', sat: 1.12, con: 1.06, lift: 0.012, glow: 1.0 },
  { h: 6.4, zenith: '#4562aa', horizon: '#ffc08e', away: '#a9b0d2', ground: '#3a302c', sun: '#ffbc88', sunI: 2.4, env: 0.75, fog: '#acb0cc', fogSun: '#f4bc98', fogD: 0.0007, exp: 1.05, cloudLit: '#ffe0c0', cloudShade: '#7a6c9a', stars: 0, lights: 0.25, bloom: 0.8, tint: '#fff0e6', sat: 1.12, con: 1.07, lift: 0.006, glow: 1.0 },
  { h: 8.5, zenith: '#3a78cc', horizon: '#e9ebef', away: '#c0d5ec', ground: '#3a3a36', sun: '#fff0d8', sunI: 3.6, env: 0.85, fog: '#bccfe4', fogSun: '#eee6da', fogD: 0.00045, exp: 1.0, cloudLit: '#ffffff', cloudShade: '#9aa8c0', stars: 0, lights: 0, bloom: 0.6, tint: '#fffaf4', sat: 1.06, con: 1.08, lift: 0.0, glow: 0.5 },
  { h: 12.5, zenith: '#2a6fd0', horizon: '#d6e8f6', away: '#bcd6ee', ground: '#3d3d3a', sun: '#fff7ea', sunI: 4.0, env: 0.9, fog: '#b9d0e6', fogSun: '#dce8f2', fogD: 0.0004, exp: 1.0, cloudLit: '#ffffff', cloudShade: '#a3b2c8', stars: 0, lights: 0, bloom: 0.55, tint: '#fffaf6', sat: 1.05, con: 1.08, lift: 0.0, glow: 0.4 },
  { h: 16.2, zenith: '#3068c0', horizon: '#f2dcc0', away: '#b2c9e4', ground: '#3d3830', sun: '#ffe4b8', sunI: 3.7, env: 0.85, fog: '#b2c6de', fogSun: '#ecd6bc', fogD: 0.00045, exp: 1.0, cloudLit: '#fff2dc', cloudShade: '#a49ab0', stars: 0, lights: 0, bloom: 0.65, tint: '#fff8ee', sat: 1.14, con: 1.08, lift: 0.0, glow: 0.7 },
  { h: 17.9, zenith: '#2f5fae', horizon: '#ffb468', away: '#a8b8d4', ground: '#2e2a26', sun: '#ffc27a', sunI: 3.4, env: 0.8, fog: '#9fb0cc', fogSun: '#f4b07a', fogD: 0.00055, exp: 1.0, cloudLit: '#ffd2a0', cloudShade: '#7d7aa0', stars: 0, lights: 0.1, bloom: 0.9, tint: '#fff2e2', sat: 1.16, con: 1.09, lift: 0.0, glow: 1.3 },
  { h: 18.9, zenith: '#25397a', horizon: '#ff7d4a', away: '#c79bb6', ground: '#36272a', sun: '#ff8c50', sunI: 2.2, env: 0.65, fog: '#a07c9a', fogSun: '#ff8a5a', fogD: 0.0007, exp: 1.08, cloudLit: '#ff9a6a', cloudShade: '#5a3a64', stars: 0.05, lights: 0.45, bloom: 1.1, tint: '#ffe6d8', sat: 1.16, con: 1.08, lift: 0.008, glow: 1.5 },
  { h: 19.6, zenith: '#1a2152', horizon: '#d9566e', away: '#4b3f73', ground: '#271e2e', sun: '#ff5a50', sunI: 0.6, env: 0.5, fog: '#3e3866', fogSun: '#b04a66', fogD: 0.0008, exp: 1.18, cloudLit: '#d06090', cloudShade: '#2e2148', stars: 0.35, lights: 0.85, bloom: 1.15, tint: '#f0d0ec', sat: 1.14, con: 1.07, lift: 0.01, glow: 1.0 },
  { h: 20.6, zenith: '#070a1f', horizon: '#262a58', away: '#141a3a', ground: '#0c0e19', sun: '#8fa6ff', sunI: 0.2, env: 0.38, fog: '#141a3a', fogSun: '#1c2148', fogD: 0.0009, exp: 1.25, cloudLit: '#373f7a', cloudShade: '#0b0e22', stars: 0.9, lights: 1, bloom: 1.1, tint: '#c8cfff', sat: 1.08, con: 1.06, lift: 0.01, glow: 0.2 },
  { h: 24, zenith: '#03050f', horizon: '#1c2148', away: '#121838', ground: '#0a0c16', sun: '#8fa6ff', sunI: 0.18, env: 0.35, fog: '#10153a', fogSun: '#181d44', fogD: 0.0009, exp: 1.25, cloudLit: '#2b3466', cloudShade: '#0a0d1e', stars: 1, lights: 1, bloom: 1.1, tint: '#c4ccff', sat: 1.08, con: 1.06, lift: 0.01, glow: 0.2 },
];

const lin = (hex: string) => new THREE.Color(hex);
const tmpA = new THREE.Color(), tmpB = new THREE.Color();
const STORM = { zenith: lin('#3a4350'), horizon: lin('#6d7880'), away: lin('#646f78'), fog: lin('#5a6670'), cloud: lin('#8a949c'), cloudShade: lin('#2a3038'), tint: lin('#cfdce6') };

export interface WeatherKey { t: number; wet: number; rain: number; cloud: number; fog: number }

export interface SkySweep {
  from: number; // start hour
  to: number; // end hour (may exceed 24)
  weather?: WeatherKey[];
  /** turn the sun's path around the world so it sits where the route looks best (radians);
   *  0 = rises in the east, crosses the south, sets in the west */
  sunYaw?: number;
  baseCloud?: number;
}

function sampleWeather(keys: WeatherKey[] | undefined, t: number): WeatherKey {
  if (!keys || keys.length === 0) return { t, wet: 0, rain: 0, cloud: 0, fog: 0 };
  if (t <= keys[0].t) return keys[0];
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (t <= b.t) {
      const f = smoothstep(a.t, b.t, t);
      return { t, wet: lerp(a.wet, b.wet, f), rain: lerp(a.rain, b.rain, f), cloud: lerp(a.cloud, b.cloud, f), fog: lerp(a.fog, b.fog, f) };
    }
  }
  return keys[keys.length - 1];
}

export function createAtmosphere(): Atmosphere {
  return {
    hour: 18, sunDir: new THREE.Vector3(0, 1, 0), moonDir: new THREE.Vector3(0, 1, 0),
    zenith: new THREE.Color(), horizon: new THREE.Color(), away: new THREE.Color(), ground: new THREE.Color(), sunColor: new THREE.Color(),
    sunIntensity: 1, envIntensity: 1, fogColor: new THREE.Color(), fogSun: new THREE.Color(), fogDensity: 0.001, exposure: 1,
    cloudLit: new THREE.Color(), cloudShade: new THREE.Color(), cloudCover: 0.3, stars: 0, lights: 0, bloom: 1,
    grade: { tint: new THREE.Color(1, 1, 1), saturation: 1, contrast: 1, lift: 0 },
    wetness: 0, rain: 0, visibility: 1, grip: 1, glow: 1,
  };
}

/** Fill `out` with the atmosphere at a given hour plus weather. */
export function evaluate(out: Atmosphere, hourIn: number, w: WeatherKey, sunYaw = 0, baseCloud = 0.3) {
  const hour = ((hourIn % 24) + 24) % 24;
  out.hour = hour;
  let i = 0;
  while (i < KEYS.length - 2 && KEYS[i + 1].h <= hour) i++;
  const a = KEYS[i], b = KEYS[i + 1];
  const f = smoothstep(0, 1, clamp((hour - a.h) / (b.h - a.h), 0, 1));
  const mix = (ka: string, kb: string, o: THREE.Color) => o.copy(tmpA.set(ka)).lerp(tmpB.set(kb), f);
  mix(a.zenith, b.zenith, out.zenith);
  mix(a.horizon, b.horizon, out.horizon);
  mix(a.away, b.away, out.away);
  mix(a.ground, b.ground, out.ground);
  mix(a.sun, b.sun, out.sunColor);
  mix(a.fog, b.fog, out.fogColor);
  mix(a.fogSun, b.fogSun, out.fogSun);
  mix(a.cloudLit, b.cloudLit, out.cloudLit);
  mix(a.cloudShade, b.cloudShade, out.cloudShade);
  mix(a.tint, b.tint, out.grade.tint);
  const L = (x: number, y: number) => lerp(x, y, f);
  out.sunIntensity = L(a.sunI, b.sunI);
  out.envIntensity = L(a.env, b.env);
  out.fogDensity = L(a.fogD, b.fogD);
  out.exposure = L(a.exp, b.exp);
  out.stars = L(a.stars, b.stars);
  out.lights = L(a.lights, b.lights);
  out.bloom = L(a.bloom, b.bloom);
  out.grade.saturation = L(a.sat, b.sat);
  out.grade.contrast = L(a.con, b.con);
  out.grade.lift = L(a.lift, b.lift);
  out.glow = L(a.glow, b.glow);

  // sun path: rises in the east (+x), crosses the south (+z, over the sea), sets in the west
  const dayT = (hour - 6.2) / 12.9; // 0 at sunrise, 1 at sunset
  const elev = Math.sin(dayT * Math.PI) * 0.95; // radians, ~54° at noon
  const az = dayT * Math.PI + sunYaw; // x = cos, z = sin
  const ce = Math.cos(elev);
  out.sunDir.set(Math.cos(az) * ce, Math.sin(elev), Math.sin(az) * ce).normalize();
  // the moon rises as the sun sets, a little to one side, and stays up all night
  const mt = (hour + 12 - 6.2) / 12.9;
  const melev = Math.max(0.35, Math.sin(clamp(mt, 0, 1) * Math.PI) * 0.9);
  const maz = clamp(mt, 0, 1) * Math.PI + sunYaw + 0.4;
  out.moonDir.set(Math.cos(maz) * Math.cos(melev), Math.sin(melev), Math.sin(maz) * Math.cos(melev)).normalize();

  // weather blend
  const storm = clamp(w.cloud, 0, 1);
  out.cloudCover = clamp(baseCloud + storm * (1 - baseCloud), 0, 1);
  const dayness = clamp(out.sunIntensity / 3.5, 0, 1);
  if (storm > 0) {
    const k = storm * (0.35 + 0.55 * dayness);
    out.zenith.lerp(tmpA.copy(STORM.zenith).multiplyScalar(0.3 + 0.7 * dayness), k);
    out.horizon.lerp(tmpA.copy(STORM.horizon).multiplyScalar(0.3 + 0.7 * dayness), k);
    out.away.lerp(tmpA.copy(STORM.away).multiplyScalar(0.3 + 0.7 * dayness), k);
    out.fogColor.lerp(tmpA.copy(STORM.fog).multiplyScalar(0.25 + 0.75 * dayness), k);
    out.fogSun.lerp(tmpA.copy(STORM.fog).multiplyScalar(0.25 + 0.75 * dayness), k);
    out.cloudLit.lerp(tmpA.copy(STORM.cloud).multiplyScalar(0.3 + 0.7 * dayness), k);
    out.cloudShade.lerp(tmpA.copy(STORM.cloudShade).multiplyScalar(0.3 + 0.7 * dayness), k);
    out.grade.tint.lerp(STORM.tint, k * 0.7);
    out.sunIntensity *= 1 - 0.8 * storm;
    out.envIntensity *= 1 - 0.25 * storm;
    out.grade.saturation *= 1 - 0.25 * storm;
    out.glow *= 1 - storm;
    out.lights = Math.max(out.lights, storm * 0.6);
  }
  out.fogDensity *= 1 + w.fog * 2.5 + w.rain * 1.6;
  out.wetness = clamp(w.wet, 0, 1);
  out.rain = clamp(w.rain, 0, 1);
  out.visibility = clamp(1 - out.fogDensity / 0.004, 0.2, 1);
  out.grip = lerp(1, 0.72, out.wetness);
  return out;
}

export function sweepHour(s: SkySweep, progress: number) {
  return lerp(s.from, s.to, clamp(progress, 0, 1));
}

export function sweepWeather(s: SkySweep, progress: number) {
  return sampleWeather(s.weather, clamp(progress, 0, 1));
}

export function hourLabel(hour: number) {
  const h = ((hour % 24) + 24) % 24;
  const hh = Math.floor(h), mm = Math.floor((h - hh) * 60);
  return `${hh.toString().padStart(2, '0')}:${mm.toString().padStart(2, '0')}`;
}
