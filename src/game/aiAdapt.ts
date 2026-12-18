// The rivals learn how the player drives. Two layers, both on top of the career's own pacing
// (rivalPace.ts):
//
// - Between races: a pace factor kept in the save (Progress.aiAdapt). After every race the player
//   finishes, it moves toward the field that would leave the player a narrow win: a big win makes
//   the next races quicker, a loss makes them easier. It changes a little each race, so one
//   lucky or bad race doesn't swing it, and it stays inside a range that keeps every race fair.
// - Within a race (career race 4 on; races 1–3 have their own band and podium guard): a rival well
//   behind the player drives a little harder and one far ahead eases off, so the field stays in a
//   race with the player instead of spreading out.
//
// Pure, so it is unit-tested.

import { clamp } from '../core/math';
import type { Race } from './race';

/** The saved factor's range: up to 10 % easier (a player who keeps losing gets real help) and 7 %
 *  quicker than the fitted pace. */
export const ADAPT_MIN = 0.9, ADAPT_MAX = 1.07;
/** The winning margin the factor aims for (a fraction of the player's time): a close win. */
export const ADAPT_TARGET = 0.012;
/** How much of the gap to the target one race moves the factor, and the most it moves. */
export const ADAPT_GAIN = 0.6, ADAPT_STEP = 0.025;

/** Within a race: the gap (m) at which the band is at full stretch, and its strength either way. */
export const LIVE_GAP = 250, LIVE_BAND = 0.035;

/** A saved factor made safe: a number in range, 1 for anything else. */
export function cleanAdapt(v: unknown): number {
  return typeof v === 'number' && Number.isFinite(v) ? clamp(v, ADAPT_MIN, ADAPT_MAX) : 1;
}

/** How the player's race went against the rivals, the moment the player finishes, as a fraction of
 *  the player's time: + the player won by that much (the best rival still to finish is that far
 *  short of the line), − the player lost by that much (to the winner). null without rivals. */
export function raceMargin(race: Race): number | null {
  const p = race.player;
  const rivals = race.racers.filter((r) => r.ai);
  if (!rivals.length || !p.finished || !(p.finishMs > 0)) return null;
  const ahead = rivals.filter((r) => r.finished && r.finishMs <= p.finishMs);
  if (ahead.length) {
    const winner = Math.min(...ahead.map((r) => r.finishMs));
    return -(p.finishMs - winner) / p.finishMs;
  }
  // the player won: how far short of the line the best rival is, as a share of the race
  const total = p.progress;
  if (!(total > 0)) return null;
  const best = Math.max(...rivals.map((r) => (r.finished ? total : r.progress)));
  return clamp((total - best) / total, 0, 1);
}

/** The saved factor after a race with this margin. */
export function nextAdapt(prev: number, margin: number | null): number {
  const a = cleanAdapt(prev);
  if (margin === null || !Number.isFinite(margin)) return a;
  const step = clamp(ADAPT_GAIN * (margin - ADAPT_TARGET), -ADAPT_STEP, ADAPT_STEP);
  return clamp(a + step, ADAPT_MIN, ADAPT_MAX);
}

/** Within a race: the factor on a rival's pace from the gap to the player (m, + = the rival is
 *  behind). Slower a little when it leads by a lot, quicker a little when it trails by a lot. */
export function liveFactor(gap: number): number {
  return 1 + clamp(gap / LIVE_GAP, -1, 1) * LIVE_BAND;
}

/** How the field compares with a fresh start, for the results screen: a short label, or ''. */
export function adaptLabel(a: number): string {
  const d = Math.round((cleanAdapt(a) - 1) * 100);
  if (d >= 2) return `Rivals +${d}% (they've learned your pace)`;
  if (d <= -2) return `Rivals ${d}% (they're giving you room)`;
  return '';
}
