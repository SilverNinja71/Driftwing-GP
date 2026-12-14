// The sky extras' rules (CITY.md §11, ATMOSPHERE §5–§9): counts per preset, when each extra is on,
// the rainbow's geometry and strength, the fireworks' schedule with its photosensitivity caps.
// No three.js objects: the extras and the tests share these.

import { cityKeys, type Atmosphere } from '../../../../render/tod';
import { SKY } from '../../sky';
import type { Preset } from '../contract';

const DEG = Math.PI / 180;
const sstep = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export const LAGUNA = 'venice-laguna';
export const PONTE = 'venice-ponte';

// ---- counts per preset (CITY.md §11.4, §11.6, §17.4) ----

export const MIST_SHEETS: Record<Preset, number> = { low: 8, medium: 24, high: 32, ultra: 40 };
export const GLOWS: Record<Preset, number> = { low: 120, medium: 250, high: 250, ultra: 250 };
export const SPARKS: Record<Preset, number> = { low: 1000, medium: 2500, high: 4000, ultra: 5000 };

/** Compass bearing (degrees, 0 north = -z, 90 east = +x) of a horizontal direction. */
export function bearing(x: number, z: number): number {
  const b = Math.atan2(x, -z) / DEG;
  return (b + 360) % 360;
}

/** The smallest angle between two bearings (degrees). */
export function bearingGap(a: number, b: number): number {
  const d = Math.abs((((a - b) % 360) + 540) % 360 - 180);
  return d;
}

// ---- the key ramp ----

const KEYS = cityKeys(SKY.keys);

/** The keys' own fog density at an hour (before the weather multiply), as evaluate() blends it. */
export function keyFogDensity(hourIn: number): number {
  const hour = ((hourIn % 24) + 24) % 24;
  let i = 0;
  while (i < KEYS.length - 2 && KEYS[i + 1].h <= hour) i++;
  const a = KEYS[i], b = KEYS[i + 1];
  const f = sstep(0, 1, Math.min(1, Math.max(0, (hour - a.h) / (b.h - a.h))));
  return a.fogD + (b.fogD - a.fogD) * f;
}

/** The weather's fog term, read back from the atmosphere: density = key × (1 + 2.5 fog + 1.6 rain). */
export function weatherFog(atm: Pick<Atmosphere, 'hour' | 'fogDensity' | 'rain'>, fogScale = SKY.fogScale ?? 1): number {
  const k = keyFogDensity(atm.hour) * fogScale;
  if (k <= 0) return 0;
  return (atm.fogDensity / k - 1 - 1.6 * atm.rain) / 2.5;
}

// ---- when each extra is on ----

const inHours = (h: number, a: number, b: number) => h >= a && h <= b;

/** Mist sheets: D (the sprint's dawn), E and H (the circuit), while the weather's fog is up.
 *  Returns the sheets' strength 0..1 (0 = hidden). */
export function mistAmount(atm: Pick<Atmosphere, 'hour' | 'fogDensity' | 'rain'>, route: string): number {
  const h = atm.hour;
  const hours = route === PONTE ? inHours(h, 6.0, 7.3) : route === LAGUNA ? inHours(h, 9.8, 10.8) || inHours(h, 16.2, 18.0) : false;
  if (!hours) return 0;
  const fog = weatherFog(atm);
  return sstep(0.04, 0.2, fog) * Math.min(1, fog / 0.55 + 0.25);
}

/** The acqua alta film: the circuit, 10.0–10.6 h, wetness at least 0.75. */
export function floodOn(atm: Pick<Atmosphere, 'hour' | 'wetness'>, route: string): boolean {
  return route === LAGUNA && inHours(atm.hour, 10.0, 10.6) && atm.wetness >= 0.75;
}

/** The fireworks: the circuit, from 21 h. Their strength 0..1 fades in over the first minutes. */
export function fireworksAmount(atm: Pick<Atmosphere, 'hour'>, route: string): number {
  if (route !== LAGUNA || atm.hour < 21) return 0;
  return sstep(21, 21.15, atm.hour);
}

/** Glows: dusk and night only (lights > 0.05). The engine also raises `lights` under any cloud, so
 *  by day (the sun over 17°) they wait for real rain: no lamp halos in the bora's noon. */
export function glowsOn(atm: Pick<Atmosphere, 'lights' | 'rain'> & { sunDir: { y: number } }): boolean {
  return atm.lights > 0.05 && (atm.sunDir.y < 0.3 || atm.rain > 0.3);
}

// ---- the rainbow (ATMOSPHERE §7.2) ----

export const RAINBOW = {
  primary: [40.5, 42.4] as [number, number],
  secondary: [50, 53] as [number, number],
  /** strength peaks */
  peak: 0.18, second: 0.06, inside: 0.04,
  /** the circuit's hours, and the rain it needs to have seen and to have stopped */
  hours: [17.2, 17.9] as [number, number],
  wasRain: 0.6, rainUnder: 0.3,
} as const;

/** The bow's strength from the weather alone (ATMOSPHERE §7.2's formula). */
export function rainbowStrength(atm: Pick<Atmosphere, 'cloudCover' | 'wetness' | 'rain'> & { sunDir: { y: number } }): number {
  return (1 - sstep(0.55, 0.75, atm.cloudCover)) * sstep(0.1, 0.5, atm.wetness)
    * (1 - sstep(0.2, 0.5, atm.rain)) * (1 - sstep(0.45, 0.67, atm.sunDir.y));
}

/** The rainbow's gate: the circuit, its hours, the rain stopped after a storm (`stormSeen`). */
export function rainbowOn(atm: Pick<Atmosphere, 'hour' | 'rain'>, route: string, stormSeen: boolean): boolean {
  return route === LAGUNA && stormSeen && inHours(atm.hour, RAINBOW.hours[0], RAINBOW.hours[1]) && atm.rain < RAINBOW.rainUnder;
}

/** Where the bow stands for a sun direction: its centre's bearing (the antisolar point) and the
 *  elevation (degrees) of the primary's top (its outer, red edge). */
export function rainbowFrame(sun: { x: number; y: number; z: number }): { centre: number; top: number; sunElev: number } {
  const len = Math.hypot(sun.x, sun.y, sun.z);
  const sunElev = Math.asin(sun.y / len) / DEG;
  return { centre: bearing(-sun.x, -sun.z), top: RAINBOW.primary[1] - sunElev, sunElev };
}

// ---- the fireworks (ATMOSPHERE §8.5, with the photosensitivity caps) ----

export const BARGES: [number, number][] = [[300, 330], [420, 340], [520, 300]];
export const FIREWORK_COLOURS = ['#ffd27a', '#f4f2ff', '#ff4a4a', '#5cff8a', '#6a8cff', '#c07aff'] as const;
/** the silver one: a burst in it counts as a large white flash */
export const WHITE = '#f4f2ff';
export type BurstKind = 'peony' | 'willow' | 'ring' | 'crossette' | 'palm';

export const FIREWORK_CAPS = {
  /** at most this many burst starts (each with its flash) in any one second */
  flashesPerSecond: 3,
  /** white bursts at least this far apart (s) */
  whiteGap: 1.0,
  /** a burst's sparks, its radius (m) and its flash's peak (× the spark colour) */
  sparks: 220, radius: 45, flash: 1.8,
  /** sparks' HDR strength (ATMOSPHERE: 4–8) */
  hdr: 5,
} as const;

export interface Burst {
  /** start time in the cycle (s) */
  t: number;
  x: number; y: number; z: number;
  /** the barge it rose from */
  barge: number;
  radius: number;
  sparks: number;
  kind: BurstKind;
  colour: string;
  life: number;
  drag: number;
}

export interface FireworkShow { bursts: Burst[]; cycle: number; total: number }

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The show for a preset: bursts every 1.6–3.5 s, with a short finale, until the preset's spark
 *  budget is spent; it loops with period `cycle`. Each spark (and each burst's rising shell) is one
 *  of the budget's instances. */
export function fireworkShow(preset: Preset, seed = 7): FireworkShow {
  const r = rng(seed);
  const budget = SPARKS[preset];
  const kinds: BurstKind[] = ['peony', 'willow', 'ring', 'crossette', 'palm'];
  const bursts: Burst[] = [];
  let used = 0, t = 1.5, lastWhite = -99;
  let finale = 0; // bursts left in the finale run
  while (true) {
    const want = Math.round(120 + r() * 100);
    if (used + want + 1 > budget) {
      // a last, smaller burst if at least 60 sparks are left
      const left = budget - used - 1;
      if (left < 60) break;
    }
    const sparks = Math.min(want, FIREWORK_CAPS.sparks, budget - used - 1);
    const b = Math.floor(r() * BARGES.length);
    const kind = kinds[Math.floor(r() * kinds.length)];
    let colour: string = kind === 'willow' ? '#ffd27a' : FIREWORK_COLOURS[Math.floor(r() * FIREWORK_COLOURS.length)];
    if (colour === WHITE && t - lastWhite < FIREWORK_CAPS.whiteGap) colour = '#ffd27a';
    if (colour === WHITE) lastWhite = t;
    bursts.push({
      t, barge: b,
      x: BARGES[b][0] + (r() - 0.5) * 40, z: BARGES[b][1] + (r() - 0.5) * 40, y: 110 + r() * 70,
      radius: Math.min(FIREWORK_CAPS.radius, 25 + r() * 20), sparks, kind, colour,
      life: kind === 'willow' ? 2.6 : 1.8 + r() * 0.6,
      drag: kind === 'willow' ? 0.7 : 1.2,
    });
    used += sparks + 1;
    if (used >= budget) break;
    // the finale: once the show is two thirds spent, a run of bursts 0.4 s apart (2.5 a second)
    if (finale === 0 && used > budget * 0.66 && bursts.length >= 4) finale = 5;
    if (finale > 0) { finale--; t += 0.4; if (finale === 0) finale = -1; } else t += 1.6 + r() * 1.9;
  }
  const last = bursts[bursts.length - 1];
  const cycle = last.t + last.life + 2.0;
  return { bursts, cycle, total: used };
}

/** The most burst starts in any one-second window of the looping show (each start is a flash). */
export function maxFlashesPerSecond(show: FireworkShow, white = false): number {
  const ts = show.bursts.filter((b) => !white || b.colour === WHITE).map((b) => b.t);
  const all = [...ts, ...ts.map((t) => t + show.cycle)].sort((a, b) => a - b);
  let best = 0;
  for (let i = 0; i < all.length; i++) {
    let n = 0;
    for (let j = i; j < all.length && all[j] < all[i] + 1 - 1e-9; j++) n++;
    best = Math.max(best, n);
  }
  return best;
}

/** The most sparks alive at once (a spark lives from its burst's start for the burst's life). */
export function peakLiveSparks(show: FireworkShow): number {
  let best = 0;
  for (const b of show.bursts) {
    let n = 0;
    for (const c of show.bursts) if (c.t <= b.t && c.t + c.life > b.t) n += c.sparks;
    best = Math.max(best, n);
  }
  return best;
}
