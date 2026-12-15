import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RadioLine } from '../src/game/radio';
import { ApiError, ArgError, explain, npmKeptMessage, parseArgs, type ToolLog } from '../scripts/sponsor/common';
import {
  CREDITS_PER_CHAR, FORMAT, ModelRefusedError, OutOfCreditsError, Refused, SENDS, VOICE_ARGS, bakeVoices, describePlan,
  fileOf, lineHash, npmAteOptions, planBake, planVoiceJobs, preflight, readCast, readTakes, resolveOnly, seedFor, seedOf,
  voiceSettings, type PlannedLine, type VoiceCast, type VoiceIO,
} from '../scripts/gen-voice';

// gen-voice spends the owner's ElevenLabs credits. Nothing here may reach the network: fetch throws
// unless a test fakes it, and the command-line runs forbid it in their own process.

const ROOT = path.resolve(import.meta.dirname, '..');
const L = (id: string, who: string, text: string): RadioLine => ({ id, who, text });
/** 16 + 19 ("[excited] ") + 14 ("[laughs] ") = 49 characters sent */
const RADIO_FIXTURE = {
  start: [L('tess_start_1', 'tess', 'Lights out soon.')],
  lead: [L('tess_lead_1', 'tess', 'You lead!')],
  passed_dario: [L('dario_pass_1', 'dario', 'Ciao!')],
};
const CAST: Record<string, VoiceCast> = {
  tess: { voice_id: 'pFZP5JQG7iQjIQuC4Bku', voice_name: 'Lily', how: 'chosen' },
  dario: { voice_id: 'TX3LPaxmHKxFdv7VOQHJ', voice_name: 'Liam', how: 'chosen' },
};
const emptyLog = (): ToolLog => ({ tool: 'voice', service: 'ElevenLabs', updated: '', items: {} });

function fixture(model = 'eleven_v4_turbo', o: { log?: ToolLog; exists?: (rel: string) => boolean; takes?: Record<string, number>; force?: boolean; cast?: Record<string, VoiceCast> } = {}) {
  const { lines, wanted, speakers } = planVoiceJobs({ radio: RADIO_FIXTURE, model });
  const plan = planBake({
    wanted, cast: o.cast ?? CAST, model, log: o.log ?? emptyLog(), takes: o.takes ?? {}, force: o.force ?? false, exists: o.exists ?? (() => false),
  });
  return { lines, wanted, speakers, plan };
}

/** public/ and sponsor-log/ in memory */
function memory(files: Record<string, Uint8Array | string> = {}, log = emptyLog()) {
  const store = new Map<string, Uint8Array | string>(Object.entries(files));
  let saved = structuredClone(log);
  const io: VoiceIO = {
    exists: (rel) => store.has(rel),
    write: (rel, data) => { store.set(rel, data); return data.length; },
    list: (dir) => [...store.keys()].filter((k) => k.startsWith(`${dir}/`)).map((k) => k.slice(dir.length + 1)),
    readLog: () => structuredClone(saved),
    writeLog: (l) => { saved = structuredClone(l); },
  };
  return { store, io, log: () => saved };
}

const mp3 = () => {
  const b = new Uint8Array(1200);
  b[0] = 0xff;
  b[1] = 0xfb;
  return b;
};

interface Call { url: string; method: string; body: Record<string, unknown> | null }
/** A fake fetch: records each call and answers with `answer`. */
function fakeFetch(answer: (call: Call) => Response) {
  const calls: Call[] = [];
  vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit = {}) => {
    const call = { url: String(url), method: init.method ?? 'GET', body: init.body ? JSON.parse(String(init.body)) : null };
    calls.push(call);
    return answer(call);
  }));
  return calls;
}
const tts = (calls: Call[]) => calls.filter((c) => c.url.includes('/v1/text-to-speech/'));

beforeEach(() => {
  // an ApiError: request() rethrows those at once (anything else is retried with long sleeps)
  vi.stubGlobal('fetch', vi.fn(() => { throw new ApiError(0, '', 'network forbidden in tests'); }));
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('gen-voice: options', () => {
  it('reads --name value and --name=value, and refuses what it does not know', () => {
    expect(parseArgs(['--model=eleven_v4_turbo'], VOICE_ARGS).values.get('model')).toBe('eleven_v4_turbo');
    expect(parseArgs(['--model', 'eleven_v4_turbo'], VOICE_ARGS).values.get('model')).toBe('eleven_v4_turbo');
    expect([...parseArgs(['--only=Tess,mags'], VOICE_ARGS).only!]).toEqual(['Tess', 'mags']);
    expect(parseArgs(['--max-credits', '150'], VOICE_ARGS).values.get('max-credits')).toBe('150');
    expect(parseArgs(['--dry-run', '--', '--force'], VOICE_ARGS).flags).toEqual(new Set(['dry-run', 'force']));
    expect(() => parseArgs(['--modle', 'x'], VOICE_ARGS)).toThrow(/Unknown option --modle/);
    expect(() => parseArgs(['--dry-run', '--model'], VOICE_ARGS)).toThrow(/--model needs a value/);
    expect(() => parseArgs(['--model', '--dry-run'], VOICE_ARGS)).toThrow(/--model needs a value/);
    expect(() => parseArgs(['--dry-run=yes'], VOICE_ARGS)).toThrow(/takes no value/);
    expect(() => parseArgs(['eleven_v4'], VOICE_ARGS)).toThrow(ArgError);
    expect(() => parseArgs(['eleven_v4'], VOICE_ARGS)).toThrow(/put -- before the options/);
  });

  it('keeps the other gen-* scripts\' loose parsing, with --name=value too', () => {
    const a = parseArgs(['--concurrency', '3', '--whatever', 'stray', '--dry-run', '--only', 'a,b']);
    expect(a.values.get('concurrency')).toBe('3');
    expect(a.flags.has('whatever')).toBe(true);
    expect(a.dryRun).toBe(true);
    expect([...a.only!]).toEqual(['a', 'b']);
    expect(parseArgs(['--model=x']).values.get('model')).toBe('x');
    expect(parseArgs(['--model']).flags.has('model')).toBe(true);
  });

  it('notices options npm kept for itself, only under npm run gen:…', () => {
    expect(npmAteOptions({ npm_lifecycle_event: 'gen:voice', npm_config_dry_run: 'true' })).toEqual(['dry-run']);
    expect(npmAteOptions({ npm_lifecycle_event: 'gen:voice', npm_config_model: 'true' })).toEqual(['model']);
    expect(npmAteOptions({ npm_lifecycle_event: 'gen:voice', npm_config_max_credits: '150', npm_config_all: 'true' })).toEqual(['all', 'max-credits']);
    expect(npmAteOptions({ npm_lifecycle_event: 'test', npm_config_dry_run: 'true', npm_config_model: 'true' })).toEqual([]);
    expect(npmAteOptions({})).toEqual([]);
    const env = { npm_lifecycle_event: 'gen:voice', npm_config_dry_run: 'true', npm_config_model: 'true', npm_config_max_credits: '150' };
    expect(npmKeptMessage(['dry-run', 'model', 'max-credits'], env)).toContain('npm run gen:voice -- --dry-run --model <value> --max-credits 150');
  });

  it('matches --only names in any letter case, and names the ones that match nothing', () => {
    const lines = planVoiceJobs().lines;
    const r = resolveOnly(new Set(['Tess', 'MAGS', 'TESS_START_1', 'Tes', 'rook']), lines);
    expect(r.only).toEqual(new Set(['tess', 'mags', 'tess_start_1']));
    expect(r.unknown).toEqual(['Tes', 'rook']); // Rook has a brief but no lines
    expect(resolveOnly(null, lines)).toEqual({ only: null, unknown: [] });
    expect(planVoiceJobs({ only: r.only }).wanted.every((l) => l.who === 'tess' || l.who === 'mags')).toBe(true);
  });
});

describe('gen-voice: what a run costs', () => {
  it('counts the characters sent, delivery tags included, at the model\'s rate', () => {
    const turbo = fixture('eleven_v4_turbo').plan;
    expect(turbo.rows.map((r) => r.line.sent)).toEqual(['Lights out soon.', '[excited] You lead!', '[laughs] Ciao!']);
    expect([turbo.chars, turbo.credits, turbo.creditsMax, turbo.toMake]).toEqual([49, 24.5, 25, 3]);
    const v4 = fixture('eleven_v4').plan;
    expect([v4.chars, v4.credits, v4.creditsMax]).toEqual([49, 49, 49]);
    expect(Object.keys(CREDITS_PER_CHAR)).toContain('eleven_v4_turbo');
    expect(() => fixture('eleven_v5')).toThrow(Refused);
    expect(() => fixture('eleven_multilingual_v3')).toThrow(/Unknown model/);
  });

  it('budget guard: the whole radio stays within 14,308 characters sent on eleven_v4_turbo', () => {
    // about 7,150 of the free plan's credits; a text that grows before the bake must cut another
    const { lines, speakers } = planVoiceJobs({ model: 'eleven_v4_turbo' });
    const cast = Object.fromEntries(speakers.map((w) => [w, { voice_id: `v_${w}`, voice_name: w, how: 'chosen' as const }]));
    const plan = planBake({ wanted: lines, cast, model: 'eleven_v4_turbo', log: emptyLog(), takes: {}, force: false, exists: () => false });
    expect(plan.toMake).toBe(lines.length);
    expect(plan.chars).toBeLessThanOrEqual(14_308);
    expect(plan.creditsMax).toBeLessThanOrEqual(7_216);
  });

  it('sends v3 and v4 only stability and similarity; older models keep the brief\'s settings', () => {
    for (const m of ['eleven_v4', 'eleven_v4_turbo', 'eleven_v3']) expect(voiceSettings(m, 'tess')).toEqual({ stability: 0.5, similarity_boost: 0.75 });
    expect(voiceSettings('eleven_multilingual_v2', 'tess')).toEqual({ stability: 0.5, similarity_boost: 0.75, style: 0, use_speaker_boost: true, speed: 1.04 });
    expect(voiceSettings('eleven_flash_v2_5', 'nyx')).toEqual({ stability: 0.5, similarity_boost: 0.75, speed: 0.96 });
  });

  it('keeps today\'s seed for take 1, gives a new take a new seed, and hashes everything that decides the audio', () => {
    expect(seedFor('dario_pass_1')).toBe(seedOf('dario_pass_1'));
    expect(seedFor('dario_pass_1', 1)).toBe(seedOf('dario_pass_1'));
    expect(seedFor('dario_pass_1', 2)).not.toBe(seedFor('dario_pass_1'));
    expect(seedFor('dario_pass_1', 2)).not.toBe(seedFor('dario_pass_1', 3));
    const base = { sent: '[laughs] Ciao!', voiceId: 'v1', model: 'eleven_v4_turbo', settings: { stability: 0.5 }, seed: 7 };
    const h = lineHash(base);
    expect(lineHash({ ...base })).toBe(h);
    for (const change of [{ sent: 'Ciao!' }, { voiceId: 'v2' }, { model: 'eleven_v4' }, { settings: { stability: 0.6 } }, { seed: 8 }]) {
      expect(lineHash({ ...base, ...change }), JSON.stringify(change)).not.toBe(h);
    }
    expect(FORMAT).toBe('mp3_44100_64');
  });
});

describe('gen-voice: the plan', () => {
  /** a log entry exactly as bakeVoices writes it for this row */
  const entry = (r: PlannedLine, over: Record<string, unknown> = {}) => ({
    hash: r.hash!, file: fileOf(r.line.id), bytes: 1200, date: '2026-12-15T00:00:00.000Z', speaker: r.line.who, text: r.line.text,
    sent: r.line.sent, model: 'eleven_v4_turbo', voice: CAST[r.line.who].voice_name, voice_id: CAST[r.line.who].voice_id, cast: 'chosen',
    settings: r.settings, seed: r.seed, take: r.take, format: FORMAT, credits: r.creditsMax, ...over,
  });

  it('marks each line new, up to date, re-billed (with why), kept, forced or uncast; totals count what sends', () => {
    const fresh = fixture().plan;
    expect(fresh.rows.map((r) => r.state)).toEqual(['+', '+', '+']);
    const [start, lead, pass] = fresh.rows;

    const log = emptyLog();
    log.items.tess_start_1 = entry(start);
    const all = () => true;
    const same = fixture('eleven_v4_turbo', { log, exists: all }).plan;
    expect(same.rows.map((r) => r.state)).toEqual(['=', 'k', 'k']);
    expect(same.toMake).toBe(0);
    expect(same.rows[1].why).toMatch(/didn't make/);

    const why = (over: Record<string, unknown>, o: { takes?: Record<string, number> } = {}) => {
      const l = emptyLog();
      l.items.tess_start_1 = entry(start, over);
      const row = fixture('eleven_v4_turbo', { log: l, exists: all, takes: o.takes }).plan.rows[0];
      expect(row.state).toBe('~');
      return row.why;
    };
    expect(why({ sent: '[calm] Lights out soon.', hash: 'old' })).toBe('the text or its tag changed');
    expect(why({ voice_id: 'iP95p4xoKVk53GoZ742B', hash: 'old' })).toBe('another voice');
    expect(why({ model: 'eleven_multilingual_v2', hash: 'old' })).toBe('made with eleven_multilingual_v2');
    expect(why({ settings: { stability: 0.4, similarity_boost: 0.75 }, hash: 'old' })).toBe('other voice settings');
    expect(why({}, { takes: { tess_start_1: 2 } })).toBe('a new take');
    expect(why({ settings: undefined, hash: 'old' })).toBe('made by an older gen-voice');
    // made before, but the file is gone: billed again too
    const gone = fixture('eleven_v4_turbo', { log }).plan.rows[0];
    expect([gone.state, gone.why]).toEqual(['~', 'its file is gone']);

    const forced = fixture('eleven_v4_turbo', { log, exists: all, force: true }).plan;
    expect(forced.rows.map((r) => r.state)).toEqual(['!', '!', '!']);
    expect([forced.toMake, forced.rebilled]).toEqual([3, 1]);

    const uncast = fixture('eleven_v4_turbo', { cast: { tess: CAST.tess } }).plan;
    expect(uncast.rows.map((r) => r.state)).toEqual(['+', '+', '?']);
    expect(uncast.rows[2].hash).toBeNull();
    expect(uncast.toMake).toBe(3); // a ? line is made once its speaker is cast: the worst case counts

    const mixed = emptyLog();
    mixed.items.tess_start_1 = entry(start);
    mixed.items.tess_lead_1 = entry(lead, { sent: 'old words', hash: 'old' });
    const m = fixture('eleven_v4_turbo', { log: mixed, exists: (f) => f !== fileOf('dario_pass_1') }).plan;
    expect(m.rows.map((r) => r.state)).toEqual(['=', '~', '+']);
    expect([m.toMake, m.rebilled, m.chars]).toEqual([2, 1, lead.chars + pass.chars]);
    expect([...SENDS].sort()).toEqual(['!', '+', '?', '~']);
  });

  it('prints the dry run\'s plan with the credits, and what a cap would do', () => {
    const { lines, speakers, plan } = fixture();
    const text = describePlan({ plan, lines, speakers, cast: CAST, model: 'eleven_v4_turbo', cap: 20, strayTakes: ['nobody_1'] });
    expect(text).toContain('Would make 3 files: 49 characters sent = 24.5 credits on eleven_v4_turbo (0.5 a character; at most 25 if each request rounds up).');
    expect(text).toContain('0 of them are re-billed remakes of files already made.');
    expect(text).toContain('+ dario_pass_1');
    expect(text).toContain('voice: Liam (chosen)');
    expect(text).toContain('--max-credits 20: too low');
    expect(text).toContain('voice-takes.json names nobody_1');
    expect(text).toContain('Nothing was sent: this was a dry run.');
    const uncast = fixture('eleven_v4_turbo', { cast: { tess: CAST.tess } });
    expect(describePlan({ ...uncast, cast: { tess: CAST.tess }, model: 'eleven_v4_turbo' })).toContain('A real run refuses: no voice is chosen for Dario Venn');
  });
});

describe('gen-voice: files it reads', () => {
  const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'gen-voice-test-'));

  it('refuses a broken cast instead of quietly casting other voices', () => {
    const d = tmp();
    try {
      expect(readCast(path.join(d, 'none.json'))).toEqual({});
      const f = path.join(d, 'voices.json');
      fs.writeFileSync(f, '{ "tess": { "voice_id": "abc", ');
      expect(() => readCast(f)).toThrow(/isn't valid JSON/);
      fs.writeFileSync(f, JSON.stringify({ tess: { voice_name: 'Lily', how: 'chosen' } }));
      expect(() => readCast(f)).toThrow(/tess needs a voice_id/);
      fs.writeFileSync(f, JSON.stringify({ tess: { voice_id: 'abc', voice_name: 'Lily', how: 'guessed' } }));
      expect(() => readCast(f)).toThrow(Refused);
      fs.writeFileSync(f, JSON.stringify({ tess: { voice_id: 'abc', voice_name: 'Lily' } }));
      expect(readCast(f)).toEqual({ tess: { voice_id: 'abc', voice_name: 'Lily', how: 'chosen' } });
    } finally {
      fs.rmSync(d, { recursive: true, force: true });
    }
  });

  it('reads takes: whole numbers from 1, nothing else', () => {
    const d = tmp();
    try {
      const f = path.join(d, 'voice-takes.json');
      expect(readTakes(f)).toEqual({});
      fs.writeFileSync(f, '{ "dario_pass_1": 2 }');
      expect(readTakes(f)).toEqual({ dario_pass_1: 2 });
      for (const bad of ['{ "dario_pass_1": 0 }', '{ "dario_pass_1": 1.5 }', '{ "dario_pass_1": "2" }', '[2]', '{ nope']) {
        fs.writeFileSync(f, bad);
        expect(() => readTakes(f), bad).toThrow(Refused);
      }
    } finally {
      fs.rmSync(d, { recursive: true, force: true });
    }
    expect(readTakes()).toEqual(JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/sponsor/voice-takes.json'), 'utf8')));
  });
});

describe('gen-voice: a bake, with ElevenLabs faked', () => {
  const run = (plan: PlannedLine[], io: VoiceIO, cast = CAST, maxCredits = 25) =>
    bakeVoices({ lines: fixture().lines, plan, cast, model: 'eleven_v4_turbo', key: 'test-key', maxCredits, concurrency: 1, say: () => {} }, io);

  it('stops at a refused model, never switching to another, and still writes the index', async () => {
    const calls = fakeFetch(() => new Response('{"detail":{"status":"model_not_found","message":"The model eleven_v4_turbo does not exist."}}', { status: 404 }));
    const mem = memory({ 'voice/tess_lead_1.mp3': mp3() });
    await expect(run(fixture().plan.rows, mem.io)).rejects.toThrow(ModelRefusedError);
    expect(tts(calls)).toHaveLength(1);
    expect(calls.every((c) => !c.body || c.body.model_id === 'eleven_v4_turbo')).toBe(true);
    expect(JSON.stringify(calls)).not.toContain('eleven_multilingual_v2');
    expect(mem.store.get('voice/index.json')).toBe('["tess_lead_1"]\n');
  });

  it('stops when the account is out of credits', async () => {
    const calls = fakeFetch(() => new Response(JSON.stringify({ detail: { status: 'quota_exceeded', message: 'This request exceeds your quota of 10000. You have 3 credits remaining, while 8 credits are required for this request.' } }), { status: 401 }));
    const mem = memory();
    await expect(run(fixture().plan.rows, mem.io)).rejects.toThrow(OutOfCreditsError);
    expect(tts(calls)).toHaveLength(1);
    expect(mem.store.get('voice/index.json')).toBe('[]\n');
    expect(explain(401, 'ElevenLabs', '{"detail":{"status":"quota_exceeded"}}')).toMatch(/doesn't have the credits/);
    expect(explain(401, 'ElevenLabs', '{"detail":{"status":"invalid_api_key"}}')).toMatch(/refused the key/);
  });

  it('makes each line with its text, tag, seed and settings, logs it, and lists it', async () => {
    const calls = fakeFetch(() => new Response(mp3(), { status: 200, headers: { 'content-type': 'audio/mpeg' } }));
    const rows = fixture().plan.rows.filter((r) => r.line.id !== 'tess_lead_1');
    const mem = memory();
    const res = await run(rows, mem.io);
    expect([res.made, res.kept, res.bytes, res.credits]).toEqual([2, 0, 2400, 15]);
    const sent = tts(calls);
    expect(sent.map((c) => c.method)).toEqual(['POST', 'POST']);
    for (const [k, r] of rows.entries()) {
      const body = sent[k].body!;
      expect(sent[k].url).toContain(`/v1/text-to-speech/${CAST[r.line.who].voice_id}?output_format=${FORMAT}`);
      expect(body).toEqual({ text: r.line.sent, model_id: 'eleven_v4_turbo', voice_settings: { stability: 0.5, similarity_boost: 0.75 }, seed: seedFor(r.line.id) });
      const e = mem.log().items[r.line.id];
      expect(e).toMatchObject({ hash: r.hash, sent: r.line.sent, text: r.line.text, model: 'eleven_v4_turbo', voice_id: CAST[r.line.who].voice_id, seed: r.seed, take: 1, format: FORMAT, settings: r.settings });
    }
    expect(mem.store.get('voice/index.json')).toBe('["dario_pass_1","tess_start_1"]\n');
    // the same plan read again: both are up to date now
    const again = fixture('eleven_v4_turbo', { log: mem.log(), exists: (f) => mem.store.has(f) }).plan;
    expect(again.rows.map((r) => r.state)).toEqual(['=', '+', '=']);
  });

  it('never starts a line that would pass the cap, and sends nothing for an uncast speaker', async () => {
    const calls = fakeFetch(() => new Response(mp3(), { status: 200 }));
    const mem = memory();
    const res = await run(fixture().plan.rows, mem.io, CAST, 18).catch((e: Error) => e);
    expect(String(res)).toMatch(/past --max-credits 18/);
    expect(tts(calls)).toHaveLength(2); // 8 + 10 credits; the third (7) would make 25
    const uncast = fixture('eleven_v4_turbo', { cast: { tess: CAST.tess } }).plan.rows;
    await expect(run(uncast, memory().io, { tess: CAST.tess })).rejects.toThrow(Refused);
    expect(tts(calls)).toHaveLength(2);
  });

  it('checks the account first: too few credits left refuses before any line is sent', async () => {
    const calls = fakeFetch(() => Response.json({ tier: 'free', character_count: 9990, character_limit: 10000 }));
    await expect(preflight('test-key', 25, () => {})).rejects.toThrow(/10 credits left; this run needs up to 25/);
    expect(await preflight('test-key', 10, () => {})).toBe(10);
    expect(calls.map((c) => [c.method, new URL(c.url).pathname])).toEqual([['GET', '/v1/user/subscription'], ['GET', '/v1/user/subscription']]);
    // an account that can't be read: the run may go on (the cap still holds)
    fakeFetch(() => new Response('forbidden', { status: 403 }));
    expect(await preflight('test-key', 25, () => {})).toBeNull();
  });
});

describe('gen-voice: the command line, with the network forbidden', () => {
  const TSX = path.join(ROOT, 'node_modules', '.bin', 'tsx');
  const PRELOAD = 'data:text/javascript,globalThis.fetch=()=>{throw new Error("Network forbidden in gen-voice tests")};';
  function cli(args: string[], extraEnv: Record<string, string> = {}) {
    const env: NodeJS.ProcessEnv = {};
    for (const [k, v] of Object.entries(process.env)) if (!/^(npm_|ELEVEN)/i.test(k)) env[k] = v;
    const r = spawnSync(TSX, ['--import', PRELOAD, 'scripts/gen-voice.ts', ...args], { cwd: ROOT, env: { ...env, ...extraEnv }, encoding: 'utf8', timeout: 120_000 });
    return { code: r.status, out: `${r.stdout}${r.stderr}` };
  }

  it('dry run: the model, its credits, and nothing sent', () => {
    const r = cli(['--dry-run', '--model=eleven_v4_turbo']);
    expect(r.code, r.out).toBe(0);
    expect(r.out).toContain('eleven_v4_turbo');
    expect(r.out).toContain('credits');
    expect(r.out).toContain('dry run');
  });

  it('refuses unknown options, unknown --only names and unknown models (exit 2)', () => {
    for (const args of [['--bogus'], ['--dry-run', '--only', 'Nobody'], ['--dry-run', '--model', 'eleven_v9'], ['--dry-run', 'eleven_v4']]) {
      const r = cli(args);
      expect(r.code, `${args.join(' ')}\n${r.out}`).toBe(2);
      expect(r.out).toContain('Nothing was sent');
    }
  });

  it('refuses a run npm took the options of', () => {
    const r = cli([], { npm_lifecycle_event: 'gen:voice', npm_config_dry_run: 'true' });
    expect(r.code, r.out).toBe(2);
    expect(r.out).toContain('npm run gen:voice -- --dry-run');
  });

  it('refuses a real run that does not say what to make, or how much it may spend, before asking for a key', () => {
    for (const args of [[], ['--max-credits', '150'], ['--all'], ['--all', '--only', 'tess', '--max-credits', '150']]) {
      const r = cli(args);
      expect(r.code, `${args.join(' ')}\n${r.out}`).toBe(2);
      expect(r.out).not.toMatch(/key found|Using ELEVEN/);
    }
  });
});
