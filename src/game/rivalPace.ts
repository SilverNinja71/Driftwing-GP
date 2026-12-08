// Each rival's pace and manners, decided every step before it drives: the career's rubber band,
// podium guard and difficulty. Package B owns this file.

import { clamp } from '../core/math';
import type { Race, Racer } from './race';

/** On Normal, how far behind the player (m) a rival must be before it may glide. */
export const RIVAL_CATCHUP = 250;

/** Set r.ai.pace and r.tune for this step (r is a rival). Today's rules: a subtle band round the player. */
export function tuneRival(race: Race, r: Racer, dt: number) {
  void dt;
  const ai = r.ai!, tune = r.tune;
  tune.hold = false;
  tune.speedCap = Infinity;
  tune.fair = false;
  tune.boostWill = 1;
  if (r.finished) {
    ai.pace = 0.7;
    return;
  }
  const gap = race.player.progress - r.progress; // positive: the rival is behind the player
  const band = race.difficulty === 'easy' ? 0.06 : race.difficulty === 'hard' ? 0.025 : 0.04;
  const diff = (race.def.pace ?? 1) * (race.difficulty === 'easy' ? 0.94 : race.difficulty === 'hard' ? 1.03 : 1);
  ai.pace = diff * (1 + clamp(gap / 400, -1, 1) * band);
  // a glide saves a rival several seconds: never on Easy, anyone on Hard, and on Normal only a
  // rival well behind the player (which pulls it back into the race)
  tune.airWill = race.difficulty === 'easy' ? 0 : race.difficulty === 'hard' ? 1 : gap > RIVAL_CATCHUP ? 1 : 0;
}
