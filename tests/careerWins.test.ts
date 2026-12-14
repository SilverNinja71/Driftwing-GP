import { describe, it, expect } from 'vitest';
import { careerRun, proxies } from './careerFixture';
import { careerRaces } from '../src/game/careerRules';

// Career races 1–3 are winnable: the band lets a good player win every time and an average one
// nearly always. The proxies take the wing gates, as the game's test pilot does.

const P = proxies();
const SLOW = 120_000;

describe('career races 1–3 can be won', () => {
  careerRaces().slice(0, 3).forEach((def, k) => {
    it(`race ${k + 1}: the pilot wins every run`, () => {
      for (const seed of [11, 18]) {
        const r = careerRun(def, P.pilot, { careerIndex: k, seed, gates: true });
        expect(r.position, `seed ${seed}`).toBe(1);
      }
    }, SLOW);
  });

  it('race 1: an average driver wins at least 4 of 5', () => {
    const places = [11, 18, 25, 32, 39].map((seed) => careerRun(careerRaces()[0], P.avg, { careerIndex: 0, seed, gates: true }).position);
    expect(places.filter((p) => p === 1).length, `places ${places.join(', ')}`).toBeGreaterThanOrEqual(4);
  }, SLOW);
});
