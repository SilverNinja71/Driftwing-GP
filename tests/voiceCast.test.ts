import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { planVoiceJobs, readCast } from '../scripts/gen-voice';

// scripts/sponsor/voices.json is the cast the radio is baked with: ElevenLabs' premade voices,
// picked by ear. A bake reads it as it is, so it must cover every speaker and hold nothing else.

const FILE = path.resolve(import.meta.dirname, '..', 'scripts', 'sponsor', 'voices.json');
const raw = fs.readFileSync(FILE, 'utf8');
const cast = JSON.parse(raw) as Record<string, Record<string, unknown>>;

describe('the radio cast', () => {
  it('casts every speaker with a chosen voice', () => {
    const { speakers } = planVoiceJobs();
    expect(speakers.length).toBeGreaterThan(0);
    for (const who of speakers) {
      const c = cast[who];
      expect(c, `${who} has no voice in scripts/sponsor/voices.json`).toBeDefined();
      expect(Object.keys(c).sort(), who).toEqual(['how', 'voice_id', 'voice_name']);
      expect(c.how, who).toBe('chosen');
      expect(c.voice_id, who).toMatch(/^[A-Za-z0-9]{20}$/);
      expect(typeof c.voice_name === 'string' && c.voice_name.trim().length > 0, who).toBe(true);
    }
    // nobody without lines (a voice for them would be read and never used)
    expect(Object.keys(cast).sort()).toEqual([...speakers].sort());
  });

  it('gives each speaker their own voice, and Dario the one picked for him', () => {
    const ids = Object.values(cast).map((c) => c.voice_id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(cast.dario.voice_id).toBe('TX3LPaxmHKxFdv7VOQHJ');
    expect(String(cast.dario.voice_name)).toMatch(/^Liam\b/);
  });

  it('holds voice ids, not keys', () => {
    expect(raw).not.toMatch(/sk_[A-Za-z0-9]/);
    expect(raw).not.toMatch(/[0-9a-f]{32,}/i);
    expect(raw).not.toMatch(/api[_-]?key|secret|token/i);
  });

  it('is read by gen-voice as it is', () => {
    expect(readCast()).toEqual(cast);
  });
});
