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

  it('a strong driver wins every time, and an average one loses more often than not', () => {
    // (a rival that glides a gate gains several seconds, and whether one does depends on the race, so
    // the average driver's results are counted, not each one demanded)
    const def = careerRaces()[0];
    for (const seed of [7, 11, 18]) {
      const r = careerRun(def, P.pilot, { careerIndex: 3, seed, gates: true });
      const best = Math.min(...r.race.racers.filter((o) => o.ai && o.finished).map((o) => o.finishMs));
      expect(r.position, `pilot, seed ${seed}`).toBe(1);
      expect(best / r.times.player - 1, `pilot, seed ${seed}: margin`).toBeGreaterThanOrEqual(0.01);
    }
    let lost = 0;
    for (const seed of [7, 11, 18, 25, 32]) if (careerRun(def, P.avg, { careerIndex: 3, seed, gates: true }).position > 1) lost++;
    expect(lost, 'average driver: races lost of 5').toBeGreaterThanOrEqual(3);
  }, SLOW);
});
