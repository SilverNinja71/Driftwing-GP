import { describe, it, expect } from 'vitest';
import { TipQueue, TIP_READ, type Tip, type TipLine } from '../src/ui/tipQueue';

// The race's tips (A8): one on screen at a time, urgent ones first, lapsed ones dropped or taken
// off the screen, and no long tip just before a ramp or a gate.

/** A HUD tip line on a clock the test moves; `shown` lists every tip it put up. */
function harness() {
  const seen = new Set<string>();
  const line = {
    tipLeft: 0,
    shown: [] as string[],
    showTip(html: string, seconds: number) { this.shown.push(html); this.tipLeft = seconds; },
    hideTip() { this.tipLeft = 0; },
  };
  const tips = new TipQueue(line as TipLine, (k) => seen.has(k), (k) => seen.add(k));
  let clock = 0, clear = Infinity;
  /** `seconds` of frames at 60 Hz, pumping the queue with `clearFor` s to the next ramp or gate
   *  (which stays the road ahead until the next run) */
  const run = (seconds: number, clearFor = Infinity) => {
    clear = clearFor;
    for (let n = 0; n < Math.round(seconds * 60); n++) {
      clock += 1 / 60;
      line.tipLeft = Math.max(0, line.tipLeft - 1 / 60);
      tips.pump(clock, clear);
    }
  };
  /** queue a tip, then pump once (as main.ts does) */
  const add = (key: string, seconds: number, opts: Partial<Tip> = {}) => {
    tips.add({ key, html: key, seconds, first: false, expired: () => false, ...opts }, clock);
    tips.pump(clock, clear);
  };
  return { tips, line, seen, run, add, get clock() { return clock; } };
}

describe('the tip queue', () => {
  it('shows one tip at a time, in the order they came, each once per save', () => {
    const h = harness();
    h.add('a', 2);
    h.add('b', 2);
    h.add('a', 2); // showing already
    expect(h.line.shown).toEqual(['a']);
    h.run(2.1);
    expect(h.line.shown).toEqual(['a', 'b']);
    h.run(2.1);
    h.add('a', 2); // seen
    h.add('b', 2);
    h.run(3);
    expect(h.line.shown).toEqual(['a', 'b']);
    expect([...h.seen]).toEqual(['a', 'b']);
  });

  it('drops a queued tip whose moment passed, unseen', () => {
    const h = harness();
    let gone = false;
    h.add('a', 2);
    h.add('late', 2, { expired: () => gone });
    h.run(1);
    gone = true;
    h.run(3);
    expect(h.line.shown).toEqual(['a']);
    expect(h.seen.has('late')).toBe(false);
  });

  it('an urgent tip takes the screen; the one it replaced comes back after the rest unless it was read', () => {
    const h = harness();
    h.add('boost', 3.5);
    h.add('drift', 2);
    h.run(TIP_READ - 0.5); // boost barely up
    h.add('ramp', 3, { first: true });
    expect(h.line.shown).toEqual(['boost', 'ramp']);
    h.run(3.1);
    expect(h.line.shown).toEqual(['boost', 'ramp', 'drift']);
    h.run(2.1);
    expect(h.line.shown).toEqual(['boost', 'ramp', 'drift', 'boost']);

    const r = harness();
    r.add('boost', 3.5);
    r.add('drift', 2);
    r.run(TIP_READ + 0.5); // read
    r.add('gate', 3, { first: true });
    r.run(10);
    expect(r.line.shown).toEqual(['boost', 'gate', 'drift']);
  });

  it('takes a tip off the screen when its moment passes (the flight tip, on landing)', () => {
    const h = harness();
    let flying = true;
    h.add('fly', 2.5, { first: true, expired: () => !flying });
    h.run(0.5);
    expect(h.line.tipLeft).toBeGreaterThan(1.5);
    flying = false;
    h.run(1 / 60);
    expect(h.line.tipLeft).toBe(0);
    expect(h.tips.now).toBe(null);
  });

  it('a long tip waits while a ramp or a gate is under 4 s away; short and urgent ones don\'t', () => {
    const h = harness();
    h.run(0.1, 3);
    h.add('drift', 5);
    h.add('short', 2);
    h.run(1, 3);
    expect(h.line.shown).toEqual(['short']);
    h.run(2, 3);
    expect(h.line.shown).toEqual(['short']); // still waiting
    h.add('gate', 3, { first: true });
    h.run(0.1, 3);
    expect(h.line.shown).toEqual(['short', 'gate']);
    h.run(3.1, 10); // past it: clear road
    expect(h.line.shown).toEqual(['short', 'gate', 'drift']);
  });
});
