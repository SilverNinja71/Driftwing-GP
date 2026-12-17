import { describe, it, expect } from 'vitest';
import { CAR_TRAITS, NEUTRAL_TRAITS, STARTER_CAR, traitsFor, type CarTraits } from '../src/game/gameplay';
import { CARS } from '../src/car/carDefs';

const KEYS = ['boostFill', 'boostThrust', 'wingLift', 'wingSteer'] as const;
/** each trait against the starter's, 1 = the same */
const ratios = (t: CarTraits) => KEYS.map((k) => t[k] / NEUTRAL_TRAITS[k]);

describe('car traits', () => {
  it('covers every car, with pros, and cons for all but the starter', () => {
    for (const c of CARS) {
      const t = CAR_TRAITS[c.id];
      expect(t, c.id).toBeDefined();
      expect(traitsFor(c.id)).toBe(t);
      expect(t.pros.length, c.id).toBeGreaterThan(0);
      if (c.id !== STARTER_CAR) expect(t.cons.length, c.id).toBeGreaterThan(0);
    }
  });

  it('the starter is the balance point: neutral in everything', () => {
    expect(ratios(traitsFor(STARTER_CAR))).toEqual([1, 1, 1, 1]);
    expect(traitsFor('no-such-car')).toBe(NEUTRAL_TRAITS);
  });

  it('every other car is 10 % better at something and 10 % worse at something', () => {
    for (const c of CARS) {
      if (c.id === STARTER_CAR) continue;
      const r = ratios(traitsFor(c.id));
      expect(Math.max(...r), c.id).toBeGreaterThanOrEqual(1.1 - 1e-9);
      expect(Math.min(...r), c.id).toBeLessThanOrEqual(0.9 + 1e-9);
    }
  });
});
