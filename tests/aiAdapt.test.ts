import { describe, it, expect } from 'vitest';
import {
  ADAPT_MAX, ADAPT_MIN, ADAPT_STEP, ADAPT_TARGET, LIVE_BAND, adaptLabel, cleanAdapt, liveFactor, nextAdapt, raceMargin,
} from '../src/game/aiAdapt';
import { defaultProgress, defaultSave } from '../src/core/save';
import { EVENTS, CHAMPIONSHIPS, EVENT_BY_ID, isRace } from '../src/game/events';
import { careerRaces } from '../src/game/careerRules';
import type { Race, Racer } from '../src/game/race';

/** a finished race's racers, just what raceMargin reads */
function fakeRace(player: Partial<Racer>, rivals: Partial<Racer>[]): Race {
  const p = { ai: null, finished: true, finishMs: 100000, progress: 3000, ...player } as Racer;
  const rs = rivals.map((r) => ({ ai: {}, finished: false, finishMs: 0, progress: 0, ...r }) as Racer);
  return { player: p, racers: [p, ...rs] } as unknown as Race;
}

describe('rivals that learn the player (aiAdapt)', () => {
  it('starts every save at 1 and cleans whatever an old or broken save holds', () => {
    expect(defaultProgress().aiAdapt).toBe(1);
    expect(defaultSave().progress.aiAdapt).toBe(1);
    expect(cleanAdapt(undefined)).toBe(1);
    expect(cleanAdapt('fast')).toBe(1);
    expect(cleanAdapt(NaN)).toBe(1);
    expect(cleanAdapt(5)).toBe(ADAPT_MAX);
    expect(cleanAdapt(0.2)).toBe(ADAPT_MIN);
    expect(cleanAdapt(1.03)).toBe(1.03);
  });

  it('measures a win by how far short of the line the best rival is, and a loss by the winner', () => {
    // won: the best rival is 150 m short of a 3000 m race
    expect(raceMargin(fakeRace({}, [{ progress: 2850 }, { progress: 2500 }]))).toBeCloseTo(0.05, 6);
    // lost by 2 s of 100 s to the winner
    expect(raceMargin(fakeRace({}, [{ finished: true, finishMs: 98000, progress: 3000 }, { progress: 2900 }]))).toBeCloseTo(-0.02, 6);
    // no rivals, or not finished: nothing to learn
    expect(raceMargin(fakeRace({}, []))).toBeNull();
    expect(raceMargin(fakeRace({ finished: false }, [{ progress: 10 }]))).toBeNull();
  });

  it('quickens the field after a big win, eases it after a loss, a step at a time and in range', () => {
    expect(nextAdapt(1, ADAPT_TARGET)).toBeCloseTo(1, 9); // a close win: as it was
    expect(nextAdapt(1, 0.2)).toBeCloseTo(1 + ADAPT_STEP, 9); // a rout: one full step
    expect(nextAdapt(1, -0.2)).toBeCloseTo(1 - ADAPT_STEP, 9);
    expect(nextAdapt(1, 0.03)).toBeGreaterThan(1);
    expect(nextAdapt(1, 0.03)).toBeLessThan(1 + ADAPT_STEP);
    expect(nextAdapt(1, null)).toBe(1);
    // a long run of wins or losses stops at the ends of the range
    let a = 1;
    for (let i = 0; i < 40; i++) a = nextAdapt(a, 0.15);
    expect(a).toBe(ADAPT_MAX);
    for (let i = 0; i < 40; i++) a = nextAdapt(a, -0.15);
    expect(a).toBe(ADAPT_MIN);
  });

  it('settles where the player wins narrowly: a player who wins by 5 % every race meets a quicker field', () => {
    // a toy model: the player's margin falls by the factor's rise
    let a = 1;
    for (let i = 0; i < 20; i++) a = nextAdapt(a, 0.05 - (a - 1));
    expect(0.05 - (a - 1)).toBeCloseTo(ADAPT_TARGET, 2);
  });

  it('keeps the field together within a race: a trailing rival a little quicker, a leader a little slower', () => {
    expect(liveFactor(0)).toBe(1);
    expect(liveFactor(1000)).toBeCloseTo(1 + LIVE_BAND, 9);
    expect(liveFactor(-1000)).toBeCloseTo(1 - LIVE_BAND, 9);
    expect(liveFactor(100)).toBeGreaterThan(1);
    expect(liveFactor(-100)).toBeLessThan(1);
  });

  it('labels a field that has moved for the results screen', () => {
    expect(adaptLabel(1)).toBe('');
    expect(adaptLabel(1.04)).toContain('+4%');
    expect(adaptLabel(0.95)).toContain('-5%');
  });
});

describe('three races a cup, every one against rivals', () => {
  it('lists three races in every cup, and only races, each with a full field', () => {
    for (const c of CHAMPIONSHIPS) {
      expect(c.events.length, c.id).toBe(3);
      for (const id of c.events) {
        const e = EVENT_BY_ID[id];
        expect(isRace(e.type), id).toBe(true);
        expect(e.rivals.length, id).toBe(5);
      }
    }
    expect(EVENTS.every((e) => !e.hidden && e.rivals.length === 5)).toBe(true);
    expect(careerRaces().length).toBe(EVENTS.length);
  });

  it('keeps the hidden events in the code, found by id', () => {
    for (const id of ['japan-plum-rain', 'japan-diamond', 'rome-sampietrini', 'rome-carosello', 'venice-acqua-alta']) {
      expect(EVENT_BY_ID[id]?.hidden, id).toBe(true);
      expect(EVENTS.some((e) => e.id === id)).toBe(false);
    }
  });
});
