import { describe, it, expect } from 'vitest';
import { careerRun, proxies, trackFor } from './careerFixture';
import { careerRaces } from '../src/game/careerRules';
import { Race } from '../src/game/race';
import { tuneRival } from '../src/game/rivalPace';
import { RIVALS } from '../src/game/roster';
import { addGrid } from '../src/game/demo';
import { defaultCarSetup } from '../src/core/save';
import { DT } from '../src/car/physics';
import { lerp } from '../src/core/math';

// Career race 4 on: no band, a fixed harder pace that a strong player still beats.

const P = proxies();
const SLOW = 120_000;

/** A rival's effective pace (what it drives at, skill included) level with the player, early on. */
function effective(id: string, careerIndex: number, difficulty: Race['difficulty'] = 'normal') {
  const def = careerRaces()[0];
  const race = new Race(def, trackFor(def.route));
  race.careerIndex = careerIndex;
  race.difficulty = difficulty;
  addGrid(race, [id], 'albatross', defaultCarSetup());
  const r = race.racers[0];
  r.progress = race.player.progress = 100;
  tuneRival(race, r, DT);
  return r.ai!.pace * lerp(0.8, 0.975, r.ai!.style.skill);
}

describe('career race 4 on', () => {
  it('is at least 3 % quicker than race 3 for every rival, and follows the difficulty', () => {
    for (const { id } of RIVALS) {
      expect(effective(id, 3) / effective(id, 2), id).toBeGreaterThanOrEqual(1.03);
      expect(effective(id, 3, 'easy'), id).toBeLessThan(effective(id, 3, 'normal'));
      expect(effective(id, 3, 'normal'), id).toBeLessThan(effective(id, 3, 'hard'));
      expect(effective(id, 1, 'easy'), id).toBeLessThan(effective(id, 1, 'hard'));
    }
  });

  // Each race is paced for its own route (RACE_PACE, fitted with scripts/career-sim.ts --fit): a
  // strong driver wins it by a clear margin, and an average one loses most of them. (A rival that
  // glides a gate gains several seconds, and whether one does depends on the race, so the average
  // driver's results are counted, not each one demanded.) Race 4, race 5 and the last.
  const from4 = careerRaces().map((_, k) => k).filter((k) => k >= 3);
  const races = [...new Set([from4[0], from4[1], from4[from4.length - 1]])].filter((k) => k !== undefined), seeds = [7, 18];
  for (const k of races) {
    it(`race ${k + 1}: a strong driver wins on every seed by at least 1 %`, () => {
      const def = careerRaces()[k];
      for (const seed of seeds) {
        const r = careerRun(def, P.pilot, { careerIndex: k, seed, gates: true });
        const best = Math.min(...r.race.racers.filter((o) => o.ai && o.finished).map((o) => o.finishMs));
        expect(r.position, `${def.id}, seed ${seed}`).toBe(1);
        expect(best / r.times.player - 1, `${def.id}, seed ${seed}: margin`).toBeGreaterThanOrEqual(0.01);
      }
    }, SLOW);
  }

  // the step from the banded races to race 4, race by race: an average driver wins each of races
  // 1–3 and loses race 4 itself
  it('an average driver wins each of races 1–3', () => {
    for (const k of [0, 1, 2]) {
      const def = careerRaces()[k];
      for (const seed of seeds) expect(careerRun(def, P.avg, { careerIndex: k, seed, gates: true }).position, `race ${k + 1} ${def.id}, seed ${seed}`).toBe(1);
    }
  }, 3 * SLOW);

  it('an average driver loses race 4', () => {
    const def = careerRaces()[3];
    for (const seed of seeds) expect(careerRun(def, P.avg, { careerIndex: 3, seed, gates: true }).position, `${def.id}, seed ${seed}`).toBeGreaterThan(1);
  }, SLOW);

  it('an average driver loses most of those races', () => {
    let lost = 0;
    for (const k of races) for (const seed of seeds) if (careerRun(careerRaces()[k], P.avg, { careerIndex: k, seed, gates: true }).position > 1) lost++;
    expect(lost, `average driver: races lost of ${races.length * seeds.length}`).toBeGreaterThan(races.length * seeds.length / 2);
  }, 3 * SLOW);
});
