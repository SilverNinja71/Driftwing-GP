import { describe, expect, it } from 'vitest';
import { CITIES } from '../src/cities';
import { RADIO, Radio, cityVoiceIds } from '../src/game/radio';

// The start line waits (up to its `wait`) for its voice, so the subtitle and the voice start
// together; and a race only ever needs the shared voice files and its own city's.

type Status = 'ready' | 'loading' | 'none';

/** A radio whose voices are `voice.status`; play() answers `voiced` seconds. */
function rig(status: Status, voiced = 0) {
  const voice = { status };
  const shown: { text: string; seconds: number }[] = [];
  const played: string[] = [];
  const radio = new Radio(
    (_who, text, seconds) => shown.push({ text, seconds }),
    (id) => (played.push(id), voice.status === 'ready' ? voiced : 0),
    () => voice.status,
  );
  return { radio, voice, shown, played };
}

const subtitleSeconds = (text: string) => Math.max(2.6, 1.2 + text.length * 0.055) + 0.4;

describe('the start line waits for its voice', () => {
  it('holds while the voice loads, then starts the voice and its subtitle together', () => {
    const { radio, voice, shown, played } = rig('loading', 3.5);
    expect(radio.say('start', 0, { force: true, wait: 1.2 })).toBe(true);
    radio.update(0.1);
    expect(shown).toEqual([]);
    expect(played).toEqual([]);
    voice.status = 'ready';
    radio.update(0.3);
    expect(played).toHaveLength(1);
    const line = RADIO.start.find((l) => l.id === played[0])!;
    expect(shown).toEqual([{ text: line.text, seconds: 3.5 + 0.4 }]);
    radio.update(0.4);
    expect(shown).toHaveLength(1);
    // busy for the voice's length from when it started
    expect(radio.say('boostFull', 3.7)).toBe(false);
    expect(radio.say('boostFull', 3.9)).toBe(true);
  });

  it('gives up at its deadline and shows the subtitle alone', () => {
    const { radio, shown, played } = rig('loading');
    radio.say('start', 10, { force: true, wait: 1.2 });
    radio.update(11);
    expect(shown).toEqual([]);
    radio.update(11.25);
    expect(played).toHaveLength(1);
    const line = RADIO.start.find((l) => l.id === played[0])!;
    expect(shown).toEqual([{ text: line.text, seconds: subtitleSeconds(line.text) }]);
    const busy = 11.25 + subtitleSeconds(line.text) - 0.4;
    expect(radio.say('boostFull', busy - 0.05)).toBe(false);
    expect(radio.say('boostFull', busy + 0.05)).toBe(true);
  });

  it('starts at once with no voice to wait for, or without wait', () => {
    for (const [status, wait] of [['none', 1.2], ['ready', 1.2], ['loading', undefined]] as const) {
      const { radio, shown } = rig(status, 3);
      expect(radio.say('start', 0, { force: true, wait })).toBe(true);
      expect(shown, `${status}, wait ${wait}`).toHaveLength(1);
    }
  });

  it('keeps other lines back while it waits; a forced line replaces it', () => {
    const { radio, voice, shown } = rig('loading');
    radio.say('start', 0, { force: true, wait: 1.2 });
    expect(radio.say('boostFull', 0.5)).toBe(false);
    expect(radio.say('finalLap', 0.6, { force: true })).toBe(true);
    expect(shown.map((s) => s.text)).toEqual([expect.any(String)]);
    expect(RADIO.finalLap.map((l) => l.text)).toContain(shown[0].text);
    voice.status = 'ready';
    radio.update(0.7);
    radio.update(5);
    expect(shown).toHaveLength(1);
  });

  it('is dropped by reset(): a new race starts clean', () => {
    const { radio, voice, shown } = rig('loading');
    radio.say('start', 0, { force: true, wait: 1.2 });
    radio.reset();
    voice.status = 'ready';
    radio.update(0.5);
    radio.update(5);
    expect(shown).toEqual([]);
    expect(radio.say('boostFull', 0.5)).toBe(true);
  });

  it('works as before with the old constructors: lines start at once', () => {
    const shown: string[] = [];
    const ids: string[] = [];
    const two = new Radio((_who, text) => shown.push(text), (id) => (ids.push(id), 0));
    expect(two.say('start', 0, { force: true, wait: 1.2 })).toBe(true);
    expect(shown).toHaveLength(1);
    expect(ids).toHaveLength(1);
    const one = new Radio((_who, text) => shown.push(text));
    expect(one.say('start', 0, { force: true, wait: 1.2 })).toBe(true);
    expect(shown).toHaveLength(2);
  });
});

describe('lines(): what a race loads first', () => {
  it('follows the swap and the scope, as say() picks', () => {
    const radio = new Radio(() => {});
    expect(radio.lines('start')).toBe(RADIO.start);
    radio.swap = { start: 'ttStart' };
    expect(radio.lines('start')).toBe(RADIO.ttStart);
    radio.swap = {};
    expect(radio.lines('nothing like this')).toEqual([]);
    // an event's own start lines win over the shared ones, as main.ts scopes a race
    const city = CITIES.find((c) => c.events.some((e) => RADIO[`start_${e.id}`]))!;
    const event = city.events.find((e) => RADIO[`start_${e.id}`])!;
    radio.scope = [event.id, event.route, city.id];
    expect(radio.lines('start')).toBe(RADIO[`start_${event.id}`]);
    // a time trial's start lines replace it, scoped ones first
    radio.swap = { start: 'ttStart' };
    expect(radio.lines('start')).toBe(
      RADIO[`ttStart_${event.id}`] ?? RADIO[`ttStart_${event.route}`] ?? RADIO[`ttStart_${city.id}`] ?? RADIO.ttStart,
    );
  });
});

describe('voice files a race needs', () => {
  const shared = Object.keys(RADIO).filter((k) => !CITIES.some((c) => k in c.radio));

  it('every city group is scoped by its own city, event or route id, and no two cities share one', () => {
    const owner = new Map<string, string>();
    const bad: string[] = [];
    for (const c of CITIES) {
      const scopes = new Set([c.id, ...Object.keys(c.routes), ...c.events.map((e) => e.id)]);
      for (const s of scopes) {
        if (owner.has(s)) bad.push(`${s}: a scope of ${owner.get(s)} and ${c.id}`);
        owner.set(s, c.id);
      }
      for (const key of Object.keys(c.radio)) {
        if (![...scopes].some((s) => key.endsWith(`_${s}`))) bad.push(`${c.id}: ${key} isn't scoped by the city`);
      }
    }
    expect(bad).toEqual([]);
  });

  it("a race in a city only says shared lines and that city's own (cityVoiceIds)", () => {
    const bad: string[] = [];
    for (const c of CITIES) {
      const ids = new Set(cityVoiceIds(c));
      for (const id of Object.values(RADIO).flat().map((l) => l.id)) {
        if (shared.some((k) => RADIO[k].some((l) => l.id === id)) && !ids.has(id)) bad.push(`${c.id}: shared ${id} missing`);
      }
      const keys = [...shared, ...Object.keys(c.radio)];
      for (const e of c.events) {
        // main.ts's scopes: [event, route, city], with 'sunset' for some finishes and 'angle' for a
        // gate refused for its angle; a time trial swaps its start line
        for (const extra of [[], ['sunset'], ['angle']]) {
          for (const swap of [{}, { start: 'ttStart' }] as Record<string, string>[]) {
            const radio = new Radio(() => {});
            radio.scope = [e.id, e.route, c.id, ...extra];
            radio.swap = swap;
            for (const k of keys) {
              for (const l of radio.lines(k)) if (!ids.has(l.id)) bad.push(`${c.id} ${e.id}: ${k} picks ${l.id}`);
            }
          }
        }
      }
    }
    expect([...new Set(bad)]).toEqual([]);
  });
});
