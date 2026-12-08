// Each rival's pace and manners, decided every step before it drives: the career's rubber band,
// podium guard and difficulty. Package B owns this file.
//
// Career races 1–3 rubber-band round the player and guarantee a podium: the two rivals furthest
// along race freely, and the rest are guarded near the end (held back on a leash, stopped at the
// roadside short of the line until the player is past, kept from catching up from behind). From
// race 4 the band is gone: a fixed, harder pace that a strong player can beat, raced fairly.

import { clamp, lerp } from '../core/math';
import type { Race, Racer } from './race';
import type { AIDriver } from './ai';
import type { WingGate } from '../world/track';
import { markRival } from './fairPlay';

/** Outside the career, on Normal, how far behind the player (m) a rival must be before it may glide. */
export const RIVAL_CATCHUP = 250;

/** Career races 1–3: the band's centre pace and its width. */
export const BAND_BASE = [0.86, 0.89, 0.92];
export const BAND_WIDTH = [0.1, 0.08, 0.07];
/** the gap (m) at which the band is at full stretch */
const BAND_GAP = 150;
/** a rival ahead of the player stretches the band this many times as far: it waits for a slow
 *  player more than it chases a fast one, so the leaders stay in sight of a beginner */
const BAND_WAIT = 2;
export const DIFFICULTY = { easy: 0.97, normal: 1, hard: 1.02 } as const;

/** Career race 4 on: the rivals' effective pace (after skill), rising by race to a ceiling. */
export const TIER_START = 0.91, TIER_STEP = 0.005, TIER_MAX = 0.935;
/** the perfect run's rivals, as a share of the tier */
export const DEMO_TIER = 0.97;
/** a finished rival's cool-down pace */
const COOL_PACE = 0.7;

/** The podium guard works within this far of the line (m), or the last half of a long race. */
const GUARD_FROM = 700;
/** the player counts as away from the keyboard after this long (s) without gaining AFK_GAIN m */
const AFK_S = 60, AFK_GAIN = 10;
/** guarded rivals glide no gate that lands within this far of the line (m) */
const LATE_LAND = 500;
/** the player closing on a held rival: centre-to-bumper allowance, how far ahead it looks, and how
 *  far across (m) still counts as in line */
const BUMPER = 4.6, LET_THROUGH = 40, IN_LINE = 2.6;

/** The effective pace of a career race from race 4 (n = 4, 5, …). */
export function tierPace(n: number) {
  return Math.min(TIER_MAX, TIER_START + TIER_STEP * (n - 4));
}

interface Guard {
  /** race time the state below belongs to */
  time: number;
  /** the two rivals furthest along: never guarded */
  keep1: Racer | null;
  keep2: Racer | null;
  /** the player's progress per second, smoothed over about a second */
  pRate: number;
  pLast: number;
  afkMark: number;
  afkClock: number;
}

const guards = new WeakMap<Race, Guard>();
/** drivers already given the tier's steadier style */
const steadied = new WeakSet<AIDriver>();

/** Is a further along than b? Finished first (by time), then by progress. */
function furtherAlong(a: Racer, b: Racer) {
  if (a.finished !== b.finished) return a.finished;
  if (a.finished) return a.finishMs < b.finishMs;
  return a.progress > b.progress;
}

/** The guard's state for this step, computed once per step (tuneRival runs once per rival). */
function guardFor(race: Race): Guard {
  const p = race.player;
  let g = guards.get(race);
  if (!g) {
    g = { time: NaN, keep1: null, keep2: null, pRate: p.car.speed, pLast: p.progress, afkMark: p.progress, afkClock: 0 };
    guards.set(race, g);
  } else if (race.time === g.time) return g;
  else if (race.time < g.time) {
    // a rewind: start the rate and the AFK clock again from where the player is now
    g.pRate = p.car.speed; g.pLast = p.progress; g.afkMark = p.progress; g.afkClock = 0;
  } else {
    const dt = race.time - g.time;
    g.pRate += ((p.progress - g.pLast) / dt - g.pRate) * Math.min(1, dt / 1.0);
    g.pLast = p.progress;
    if (p.progress > g.afkMark + AFK_GAIN) { g.afkMark = p.progress; g.afkClock = 0; } else g.afkClock += dt;
  }
  g.time = race.time;
  g.keep1 = g.keep2 = null;
  for (const o of race.racers) {
    if (!o.ai) continue;
    if (!g.keep1 || furtherAlong(o, g.keep1)) { g.keep2 = g.keep1; g.keep1 = o; }
    else if (!g.keep2 || furtherAlong(o, g.keep2)) g.keep2 = o;
  }
  return g;
}

/** Where a gate's landing is, as metres before the finish for this racer. */
function landToLine(race: Race, r: Racer, g: WingGate) {
  const t = race.track;
  return race.totalLength - (r.progress + t.forward(r.lastIndex, g.land) * t.ds);
}

/** Does the next gate ahead of this rival land within LATE_LAND of the line? */
function lateGateAhead(race: Race, r: Racer) {
  const t = race.track;
  let next: WingGate | null = null, best = Infinity;
  for (const g of t.gates) {
    const d = t.forward(r.lastIndex, g.launch);
    if (d <= 0 || r.progress + d * t.ds >= race.totalLength || d >= best) continue;
    best = d;
    next = g;
  }
  return !!next && landToLine(race, r, next) < LATE_LAND;
}

/** Career race 4 on: a steadier driver (no skill bump: the pace divides it out). Once per race. */
function steady(ai: AIDriver) {
  if (steadied.has(ai)) return;
  steadied.add(ai);
  const s = ai.style;
  ai.style = { ...s, consistency: Math.min(1, s.consistency + 0.1), line: Math.min(1, s.line + 0.05) };
}

/** Set r.ai.pace and r.tune for this step (r is a rival). */
export function tuneRival(race: Race, r: Racer, dt: number) {
  void dt;
  if (race.careerIndex < 0 && !race.demo) {
    outsideCareer(race, r);
    return;
  }
  const ai = r.ai!, tune = r.tune;
  tune.boostWill = 1;
  tune.airWill = 1;
  tune.fair = true;
  tune.hold = false;
  tune.speedCap = Infinity;
  const k = race.careerIndex;
  const diff = DIFFICULTY[race.difficulty] ?? 1;
  const band = k >= 0 && k < BAND_BASE.length;
  if (r.finished) {
    ai.pace = COOL_PACE;
  } else if (band && race.demo) {
    ai.pace = BAND_BASE[k] * diff;
  } else if (band) {
    bandAndGuard(race, r, k, diff);
  } else {
    steady(ai);
    const eff = tierPace(k >= 0 ? k + 1 : 4) * diff * (k < 0 ? race.def.pace ?? 1 : 1) * (race.demo ? DEMO_TIER : 1);
    ai.pace = eff / lerp(0.8, 0.975, ai.style.skill);
  }
  markRival(r.car, ai.style.aggression, ai.style.line, tune.hold);
}

/** Is the guard on this rival this step (career races 1–3: every rival but the two leaders, while
 *  the player is racing and not away from the keyboard)? */
export function isGuarded(race: Race, r: Racer): boolean {
  const g = guards.get(race), k = race.careerIndex;
  if (!g || race.demo || k < 0 || k >= BAND_BASE.length || !r.ai) return false;
  return r !== g.keep1 && r !== g.keep2 && !race.player.finished && g.afkClock < AFK_S;
}

/** Career races 1–3: the rubber band, and the podium guard for every rival but the two leaders. */
function bandAndGuard(race: Race, r: Racer, k: number, diff: number) {
  const ai = r.ai!, tune = r.tune, p = race.player;
  const g = guardFor(race);
  const ahead = r.progress - p.progress; // + = the rival is ahead of the player
  const stretch = clamp(-ahead / BAND_GAP, -1, 1);
  let pace = BAND_BASE[k] * diff * (1 + stretch * BAND_WIDTH[k] * (stretch < 0 ? BAND_WAIT : 1));
  if (isGuarded(race, r)) {
    const total = race.totalLength, toLine = total - r.progress;
    if (toLine < Math.max(GUARD_FROM, 0.5 * total)) {
      // the leash: well ahead, ease right off; ahead at all, ease off
      const lead = 15 + 0.3 * toLine;
      if (ahead > lead) pace = Math.min(pace, 0.45);
      else if (ahead > 0) pace = Math.min(pace, 0.75);
      // never cross the line first: stop short of it until the player is 8 m past
      tune.hold = ahead > -8;
      // just behind the player: no catching up
      if (!tune.hold && ahead > -80) tune.speedCap = Math.max(3, g.pRate * (toLine < 80 ? 0.6 : 0.85));
      // the hold brakes it in front of the player: one about to run into it goes through it instead
      // (it is moving aside: fairTraffic), as a held rival does near the line
      if (tune.hold && aboutToHit(race, r)) r.ghostTimer = Math.max(r.ghostTimer, 0.1);
    }
    // a glide can't brake, so none that would carry it over the line first
    if (lateGateAhead(race, r)) {
      tune.airWill = 0;
      dropLateGate(race, r);
    }
  }
  ai.pace = pace;
}

/** Is the player about to run into the back of this rival (under a second away, and in line)? */
function aboutToHit(race: Race, r: Racer) {
  const p = race.player, gap = r.progress - p.progress - BUMPER;
  if (gap < -BUMPER || gap > LET_THROUGH || Math.abs(r.car.lat - p.car.lat) > IN_LINE) return false;
  return gap < 1.5 || gap < (p.car.speed - r.car.speed) * 1.0;
}

/** A guarded rival already cleared for a gate that lands late gives it up, while still well short
 *  of the lip (before the race could raise the kicker for it). */
function dropLateGate(race: Race, r: Racer) {
  if (r.gate < 0 || r.car.glideGate) return;
  const t = race.track, g = t.gates[r.gate];
  if (!g || t.forward(r.car.index, g.launch) * t.ds <= 100 || landToLine(race, r, g) >= LATE_LAND) return;
  r.gate = -1;
  r.car.holoSolid = true;
}

/** A race outside the career (every race the game runs is a career race; tests and tools build bare
 *  ones): the rules from before the career, a subtle band round the player by difficulty. */
function outsideCareer(race: Race, r: Racer) {
  const ai = r.ai!, tune = r.tune;
  tune.hold = false;
  tune.speedCap = Infinity;
  tune.fair = false;
  tune.boostWill = 1;
  if (r.finished) {
    ai.pace = COOL_PACE;
    return;
  }
  const gap = race.player.progress - r.progress; // + = the rival is behind the player
  const band = race.difficulty === 'easy' ? 0.06 : race.difficulty === 'hard' ? 0.025 : 0.04;
  const diff = (race.def.pace ?? 1) * (race.difficulty === 'easy' ? 0.94 : race.difficulty === 'hard' ? 1.03 : 1);
  ai.pace = diff * (1 + clamp(gap / 400, -1, 1) * band);
  // a glide saves a rival several seconds: never on Easy, anyone on Hard, and on Normal only a
  // rival well behind the player (which pulls it back into the race)
  tune.airWill = race.difficulty === 'easy' ? 0 : race.difficulty === 'hard' ? 1 : gap > RIVAL_CATCHUP ? 1 : 0;
}
