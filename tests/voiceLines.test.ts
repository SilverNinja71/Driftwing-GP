import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { RADIO, SPEAKERS } from '../src/game/radio';
import { RIVALS } from '../src/game/roster';

// The radio lines for nitro, flights, the career and time trials: each has a line, a voice that
// can speak it, and a row in VOICE_LINES.md, the list to generate them from.

const NEW_KEYS = [
  'boostFull', 'gateAhead', 'rampAhead', 'launch', 'landPerfect', 'ring', 'careerWin', 'careerRetry', 'demoOffer',
  'unlockCar', 'ttStart', 'ttBest', ...RIVALS.filter((r) => r.voiced).map((r) => `flight_${r.id}`),
];
/** lines rewritten in groups that were already there */
const CHANGED = ['tess_start_1', 'tess_podium_1'];

const md = fs.readFileSync(new URL('../VOICE_LINES.md', import.meta.url), 'utf8');
const gen = fs.readFileSync(new URL('../scripts/gen-voice.ts', import.meta.url), 'utf8');
const lines = Object.values(RADIO).flat();
const listed = [...NEW_KEYS.flatMap((k) => RADIO[k] ?? []), ...lines.filter((l) => CHANGED.includes(l.id))];

/** VOICE_LINES.md's table rows: id, speaker, line, delivery, characters. */
function rows() {
  const out = new Map<string, { speaker: string; text: string; delivery: string; chars: number }>();
  for (const m of md.matchAll(/^\| `([a-z0-9_]+)` \| ([^|]+) \| ([^|]+) \| ([^|]+) \| (\d+) \|$/gm)) {
    out.set(m[1], { speaker: m[2].trim(), text: m[3].trim(), delivery: m[4].trim(), chars: Number(m[5]) });
  }
  return out;
}

describe('voice lines', () => {
  it('every new group has lines, and the voiced rivals each have a flight line', () => {
    for (const k of NEW_KEYS) expect(RADIO[k]?.length, k).toBeGreaterThan(0);
    expect(NEW_KEYS.filter((k) => k.startsWith('flight_'))).toEqual(['flight_mags', 'flight_nyx', 'flight_dario', 'flight_celeste']);
    // the full meter's old group is gone, plain or scoped: nothing says it any more
    expect(Object.keys(RADIO).filter((k) => /^wing/.test(k))).toEqual([]);
  });

  it('every speaker has a casting brief in the voice script', () => {
    const block = gen.slice(gen.indexOf('const BRIEFS'), gen.indexOf('\n};', gen.indexOf('const BRIEFS')));
    const briefs = new Set([...block.matchAll(/^ {2}([a-z]+): \{$/gm)].map((m) => m[1]));
    for (const l of lines) {
      expect(briefs.has(l.who), `${l.id}: ${l.who}`).toBe(true);
      expect(SPEAKERS[l.who], l.id).toBeDefined();
    }
  });

  it('ids are unique', () => {
    expect(new Set(lines.map((l) => l.id)).size).toBe(lines.length);
  });

  it('VOICE_LINES.md lists every new or changed line word for word, with its length and the total', () => {
    const table = rows();
    expect(table.size).toBe(listed.length);
    let total = 0;
    for (const l of listed) {
      const row = table.get(l.id);
      expect(row, l.id).toBeDefined();
      expect(row!.text, l.id).toBe(l.text);
      expect(row!.speaker, l.id).toBe(SPEAKERS[l.who]);
      expect(row!.chars, l.id).toBe(l.text.length);
      expect(row!.delivery.length, l.id).toBeGreaterThan(2);
      total += l.text.length;
    }
    expect(md).toContain(`**Total: ${listed.length} lines, ${total} characters.**`);
  });
});
