// Each rival's pace and manners, decided every step before it drives: the career's rubber band,
// podium guard and difficulty. Package B owns this file.
//
// Career races 1–3 rubber-band round the player and guarantee a podium: the two rivals furthest
// along race freely, and the rest are guarded near the end: each drives so as to finish a little
// after the player (1.5, 3 and 4.5 s), at a believable speed, and one too far ahead to manage that
// waits at the roadside out of view of the finish. From race 4 the band is gone: a fixed, harder
// pace that a strong player can beat, raced fairly.

import { clamp, lerp } from '../core/math';
import type { Race, Racer } from './race';
import type { AIDriver } from './ai';
import type { Track, WingGate } from '../world/track';
import { markRival } from './fairPlay';
import { HOLD_DECEL } from './gameplay';
import { liveFactor } from './aiAdapt';

/** Outside the career, on Normal, how far behind the player (m) a rival must be before it may glide. */
export const RIVAL_CATCHUP = 250;

/** Career races 1–3: the band's centre pace and its width. */
export const BAND_BASE = [0.86, 0.89, 0.92];
export const BAND_WIDTH = [0.1, 0.08, 0.07];
/** the gap (m) at which the band is at full stretch */
const BAND_GAP = 150;
/** a rival ahead of the player eases off as far as this pace: it waits for a slow player more than
 *  it chases a fast one, so the leaders stay in sight of a beginner */
export const BAND_FLOOR = [0.56, 0.57, 0.58];
/** The first two races' rivals on top of their beginner's pace (1.05 = a twentieth quicker): closer
 *  fights from the very first race, while an average driver still wins race 1 and race 3 stays
 *  below race 4's field. From race 4 the fitted tier pace already runs at a good player's speed,
 *  and the rivals' learning (aiAdapt.ts) takes it from there; Fierce (hard) adds 12 % throughout. */
export const RIVAL_SPEED = 1.05;

export const DIFFICULTY = { easy: 0.97, normal: 1, hard: 1.12 } as const;

/** Career race 4 on: the rivals' effective pace (after skill), rising by race to a ceiling. */
export const TIER_START = 0.91, TIER_STEP = 0.005, TIER_MAX = 0.935;
/** Career race 4 on, by event: a factor on the tier's pace for that route. One tier suits one road
 *  and not the next (gates, ramps and corners favour the player or the rivals), so each race is
 *  fitted on its own route with scripts/career-sim.ts --fit: the quickest pace at which the test
 *  pilot still wins every seed by 1.5 % or more. A rival that glides a gate gains seconds, so the
 *  fit hangs on the gates and flights: fit again whenever they change. An event not listed races
 *  at the tier: fit it when it joins the career. */
export const RACE_PACE: Record<string, number> = {
  // fitted on all ten cities with the owner's flight law, the F1 ground model and the rivals'
  // landing cap (4 seeds: 7, 18, 29, 40); after each pace, the pilot's smallest winning margin over
  // those seeds
  'japan-lanterns': 0.98,          // 8.2 %
  'amazon-golden-canopy': 0.98,    // 4.4 %
  'amazon-cloudburst': 0.98,       // 5.0 %
  'amazon-firefly-night': 0.96,    // 3.0 %
  'rome-oro': 1.02,                // 1.6 %
  'rome-trionfo': 0.94,            // 5.0 %
  'rome-cupolone': 0.94,           // 2.2 % (a race since the cups went to three races each)
  'everest-basecamp-dawn': 0.94,   // 13.2 %
  'everest-ascent': 0.96,          // 4.8 %
  'everest-starlight': 0.96,       // 4.7 %
  'newyork-rainlight-run': 0.96,   // 17.9 %
  'newyork-steam-sunrise': 0.96,   // 3.0 %
  'newyork-lumen-nights': 0.96,    // 1.8 %
  'baycity-lamplighter': 0.96,     // 1.7 %
  'baycity-squall': 1.02,          // 8.6 %
  'baycity-above-the-fog': 0.98,   // 9.2 %
  'wildwest-sundown-run': 0.96,    // 4.6 %
  'wildwest-first-light': 1.04,    // 2.2 %
  'wildwest-lantern-night': 1.04,  // 5.2 %
  'madrid-hora-dorada': 0.92,      // 2.7 %
  'madrid-tormenta': 0.94,         // 2.1 %
  'madrid-noche-caldera': 0.98,    // 5.1 %
  'greece-skala-dawn': 0.94,       // 3.8 %
  'greece-akropolis-ring': 0.96,   // 9.1 %
  'greece-helios-run': 0.94,       // 3.4 %
  'venice-arrivo': 0.98,           // 3.9 %
  'venice-temporale': 0.98,        // 4.1 %
  'venice-notte-dei-fuochi': 0.98, // 4.8 %
};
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
/** Guarded rivals aim to finish this long after the player (s), the one furthest along first: far
 *  enough apart to look like a race. Any more are another FINISH_GAPS[0] apart. */
export const FINISH_GAPS = [1.5, 3, 4.5];
/** the slowest a guarded rival ahead of the player drives to stay behind them (m/s); any slower
 *  would look staged, so one that would need to waits instead */
export const CRAWL = 12;
/** a waiting rival stops at least this far before the line (m), and before the last bend */
export const WAIT_MIN = 260;
/** "the last bend": looking back from the line, where the road has turned this far (rad) */
const BEND_TURN = 0.35;
/** it moves over to the roadside within this far (m) of where it waits */
const PARK_RUN = 200;
/** the player this close behind (m) and to be let by: it eases off without braking and moves aside */
const YIELD_BEHIND = 40;
/** the player's progress rate for the predictions: smoothed over this long (s), and at least
 *  this (m/s) */
const P_SMOOTH = 4, P_FLOOR = 4;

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
  /** the player's progress per second, smoothed over about a second, and over P_SMOOTH */
  pRate: number;
  pAvg: number;
  pLast: number;
  /** each guarded rival's place in the finishing order it aims for (0 = straight after the player) */
  slot: Map<Racer, number>;
  /** where a rival waits (m before the line) */
  waitAt: number;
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
    g = {
      time: NaN, keep1: null, keep2: null, pRate: p.car.speed, pAvg: p.car.speed, pLast: p.progress,
      afkMark: p.progress, afkClock: 0, slot: new Map(), waitAt: waitPoint(race),
    };
    guards.set(race, g);
  } else if (race.time === g.time) return g;
  else if (race.time < g.time) {
    // a rewind: start the rates and the AFK clock again from where the player is now
    g.pRate = g.pAvg = p.car.speed; g.pLast = p.progress; g.afkMark = p.progress; g.afkClock = 0;
  } else {
    const dt = race.time - g.time;
    const rate = (p.progress - g.pLast) / dt;
    g.pRate += (rate - g.pRate) * Math.min(1, dt / 1.0);
    g.pAvg += (rate - g.pAvg) * Math.min(1, dt / P_SMOOTH);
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
  // (kept as they were once the player is over the line: each rival still aims for its gap)
  if (!p.finished) {
    g.slot.clear();
    const rest = race.racers.filter((o) => o.ai && !o.finished && o !== g!.keep1 && o !== g!.keep2);
    rest.sort((a, b) => b.progress - a.progress).forEach((o, i) => g!.slot.set(o, i));
  }
  return g;
}

/** Metres before the line a rival waits: at least WAIT_MIN, and short of the last bend before the
 *  line (where the road has turned BEND_TURN, looking back from it), so the finish straight never
 *  shows a car standing at the roadside. Within the guard's reach. */
function waitPoint(race: Race) {
  const t: Track = race.track;
  const line = t.finishIndex;
  const most = Math.max(WAIT_MIN, Math.min(race.totalLength, Math.max(GUARD_FROM, 0.5 * race.totalLength)) - 150);
  let turn = 0, m = 0;
  for (let j = 1; m < most && turn < BEND_TURN; j++) {
    turn += Math.abs(t.curv[t.idx(line - j)]) * t.ds;
    m = j * t.ds;
  }
  return Math.min(most, Math.max(WAIT_MIN, m + 40));
}

/** The finish gap (s) a guarded rival in this slot aims for. */
export function finishGap(slot: number) {
  const n = FINISH_GAPS.length;
  return slot < n ? FINISH_GAPS[slot] : FINISH_GAPS[n - 1] + FINISH_GAPS[0] * (slot - n + 1);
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
  tune.flock = false;
  const k = race.careerIndex;
  // the difficulty, and what the rivals have learned of the player over the career (aiAdapt.ts)
  const band = k >= 0 && k < BAND_BASE.length;
  const diff = (DIFFICULTY[race.difficulty] ?? 1) * (race.demo ? 1 : race.adapt) * (band && k < 2 ? RIVAL_SPEED : 1);
  guardPark = guardYield = false;
  if (r.finished) {
    ai.pace = COOL_PACE;
  } else if (band && race.demo) {
    ai.pace = BAND_BASE[k] * diff;
  } else if (band) {
    bandAndGuard(race, r, k, diff);
    tune.flock = true;
  } else {
    steady(ai);
    const eff = tierPace(k >= 0 ? k + 1 : 4) * diff * (k < 0 ? race.def.pace ?? 1 : RACE_PACE[race.def.id] ?? 1);
    ai.pace = eff / lerp(0.8, 0.975, ai.style.skill);
    // within the race: a rival far behind the player pushes a little harder, one far ahead eases a
    // little, so the field races the player rather than spreading out (not in the perfect run)
    if (!race.demo) ai.pace *= liveFactor(race.player.progress - r.progress);
  }
  markRival(r.car, ai.style.aggression, ai.style.line, tune.hold || guardYield, guardPark);
}

/** Is the guard on this rival this step (career races 1–3: every rival but the two leaders, while
 *  the player is racing and not away from the keyboard)? */
export function isGuarded(race: Race, r: Racer): boolean {
  const g = guards.get(race), k = race.careerIndex;
  if (!g || race.demo || k < 0 || k >= BAND_BASE.length || !r.ai) return false;
  return r !== g.keep1 && r !== g.keep2 && !race.player.finished && g.afkClock < AFK_S;
}

/** set by bandAndGuard for markRival: the rival is moving over to wait, or to let the player by */
let guardPark = false, guardYield = false;

/** Career races 1–3: the rubber band, and the podium guard for every rival but the two leaders. */
function bandAndGuard(race: Race, r: Racer, k: number, diff: number) {
  const ai = r.ai!, tune = r.tune, p = race.player;
  const g = guardFor(race);
  const ahead = r.progress - p.progress; // + = the rival is ahead of the player
  const stretch = clamp(-ahead / BAND_GAP, -1, 1);
  const pace = diff * (stretch < 0 ? lerp(BAND_BASE[k], BAND_FLOOR[k], -stretch) : BAND_BASE[k] * (1 + stretch * BAND_WIDTH[k]));
  guardPark = guardYield = false;
  const slot = g.slot.get(r);
  if (p.finished && slot !== undefined && race.careerIndex >= 0 && g.afkClock < AFK_S) {
    // the player is over the line: still aim for its gap, so the guard's rivals don't all arrive
    // together the moment it lets go
    const left = p.finishMs / 1000 + finishGap(slot) - race.time;
    if (left > 0.2) r.tune.speedCap = Math.max(CRAWL, (race.totalLength - r.progress) / left);
  }
  if (isGuarded(race, r)) {
    const total = race.totalLength, toLine = total - r.progress, pToLine = total - p.progress;
    if (toLine < Math.max(GUARD_FROM, 0.5 * total)) {
      // aim to finish a little after the player: the average speed that gets it there then, from
      // the player's recent pace (recomputed every step, so it corrects itself)
      const pT = pToLine / Math.max(g.pAvg, P_FLOOR);
      const need = toLine / (pT + finishGap(slot ?? 0));
      // never slower than CRAWL ahead of the player (behind them it may slow right down)
      let cap = Math.max(need, ahead > 0 ? CRAWL : 3);
      // too far ahead to stay behind at CRAWL: it waits at the roadside short of the last bend
      // (and stays waiting if it rolls a little past the spot)
      const wait = ahead > 0 && need < CRAWL && toLine > g.waitAt - 30;
      if (wait) {
        cap = Math.min(cap, Math.sqrt(2 * HOLD_DECEL * Math.max(0, toLine - g.waitAt)));
        guardPark = toLine - g.waitAt < PARK_RUN;
      } else if (ahead > 0 && ahead < YIELD_BEHIND && need < p.car.speed) {
        // the player close behind, to be let by: ease off (no brake test) and move aside
        cap = Math.max(cap, r.car.speed - 1);
        guardYield = true;
      }
      tune.speedCap = cap;
      // never cross the line first: a rival ahead that would get there before the player, as both
      // are going now, stops short of it (as does one waiting: the hold keeps it standing)
      const rT = toLine / Math.max(1, r.car.speed), pNow = pToLine / Math.max(1, Math.min(p.car.speed, g.pRate + 2));
      tune.hold = wait || (ahead > -8 && rT < pNow + 1);
      // the guard slows it in front of the player: one about to run into it goes through it instead
      // (it is moving aside: fairTraffic)
      if (aboutToHit(race, r)) r.ghostTimer = Math.max(r.ghostTimer, 0.1);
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
  tune.flock = false;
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
