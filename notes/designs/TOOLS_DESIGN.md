# W1 tools design: five pre-bake pieces

Checked read-only against `/home/user/dw-wt/w1t` at 95341359 (branch integrate/w1-tools). Line numbers are from that commit. Nothing in any repo was changed; nothing was sent to ElevenLabs or any other service.

Run per piece: only the named test files, `npx vitest run <files> --maxWorkers=1`, plus `npm run typecheck`. No browser playtests, no full suite.

## 0. Findings that change the plan

1. **`npm run gen:voice --dry-run` (no `--`) runs a REAL bake of all 227 lines today.** Checked with npm 10.9.9 in a scratch package: npm keeps `--dry-run`, `--force`, `--all`, `--design`, `--match`, `--list-voices` for itself (the script sees no argument; npm leaves `npm_config_dry_run=true` etc. in the env). `--model eleven_v4` without `--` reaches the script as a stray `eleven_v4` plus `npm_config_model=true`. **`--only tess` and `--only=tess` vanish without a trace** (no argv, no env var), so the script would bake every line. Piece 1 closes all of these.
2. **`--force` alone can't retake a line.** The seed is `seedOf(id)` (gen-voice.ts:172, :324), so the same text, settings and seed give (nearly) the same audio and bill again. Piece 1 adds a takes file.
3. **check-voice.py has no clipping check** (the task said it had). Piece 3 adds one (ffmpeg `astats` peak level; checked locally: a hard-clipped tone decodes at +0.53 dBFS, a hot clean one at -0.92, a normal one at -24.4; `Flat factor` stays 0 for MP3, so it is useless here).
4. **Why the first race's start line is never voiced:** `startAudio()` (main.ts:629-633) creates the AudioContext and starts a sequential fetch+decode of all 227 ids in the same click that calls `say('start')` (main.ts:591). The context is still `suspended` at that moment (the spec only moves it to `running` in a later task), so `playVoice` returns 0 (audio.ts:815 `if (!this.ready)`), and the event's own `start_<event>` lines sit after the 44 shared lines in the queue anyway.
5. **`playVoice` never stops the line already playing** (audio.ts:814-831; also noted in voice/truth/FIXES.md). Forced lines (finish, perfect landing, final lap) talk over the previous one once voices exist. Piece 4 fixes it.
6. **W1's radio fixes don't touch `Radio.say`**: FIXES.md does gateRefused by reason with the same scope trick as 'sunset' (main.ts:1020, 1085), so piece 4's radio.ts change doesn't collide with them.

## 1. gen-voice: safe for the free-tier bake

Files: `scripts/gen-voice.ts`, `scripts/sponsor/common.ts`, new `scripts/sponsor/voice-takes.json` (`{}`), new `tests/genVoice.test.ts`.

**Do not touch** gen-voice.ts:92-108 (`TAG_MODELS`, `DELIVERY`: W1 adds entries) or :115-140 (`cityScopes`, `baseRadioGroup`, `deliveryTagFor`), and keep the `const BRIEFS` block's `  tess: {` lines (tests/voiceLines.test.ts:39 parses them). `planVoiceJobs` (:142-164) keeps its signature.

### 1a. Model: eleven_v4_turbo by default, credits known, never switched

- gen-voice.ts:28-29: `DEFAULT_MODEL = 'eleven_v4_turbo'`; delete `FALLBACK_MODEL`.
- New, exported:
  ```ts
  /** Credits per character sent: ElevenLabs' character_cost_multiplier (GET /v1/models, read 2026-12-15). */
  export const CREDITS_PER_CHAR: Record<string, number> = {
    eleven_v4_turbo: 0.5, eleven_v4: 1, eleven_v3: 1, eleven_multilingual_v2: 1, eleven_flash_v2_5: 0.5, eleven_turbo_v2_5: 0.5,
  };
  ```
  Any other `--model` is refused (exit 2) with the list, dry run included, so a typo never reaches ElevenLabs.
- Delete the fallback branch at :336-340. A refused model becomes `ModelRefusedError` and the run stops:
  ```ts
  export class ModelRefusedError extends Error {}
  export class OutOfCreditsError extends Error {}
  /** ElevenLabs' refusals in plain words; never a reason to try another model. */
  export function classify(e: unknown, model: string): unknown {
    if (!(e instanceof ApiError)) return e;
    if (e.status === 402 || /quota|credit/i.test(e.body))
      return new OutOfCreditsError(`ElevenLabs says the account doesn't have the credits for this line (${e.status}). Nothing more was sent.`);
    if ([400, 404, 422].includes(e.status) && /model/i.test(e.body))
      return new ModelRefusedError(`ElevenLabs won't take model ${model} (${e.status}). Nothing was switched to another model; check the id with --dry-run.`);
    return e;
  }
  ```
  Quota first: ElevenLabs answers an empty account with 401 `{"detail":{"status":"quota_exceeded",…}}` (believed; unverified, see section 6), which `explain()` (common.ts:128) words as "refused the key". Optional: give `explain(status, service, body = '')` the same quota wording for the other scripts.

### 1b. Options parsed strictly; npm's traps refused

common.ts:78-91 `parseArgs`: add `--name=value` for every option and an optional strict spec. Without a spec (gen-sfx, gen-music, gen-images, gen-models) the old behaviour stays, except `--model=x` / `--only=a,b` now work there too.
```ts
export class ArgError extends Error {}
export interface ArgSpec { flags: string[]; values: string[] }
/** --dry-run, --force, --only a,b, --name value and --name=value. With a spec, an unknown option,
 *  a valued option with no value or a stray word is an ArgError: a script that spends credits
 *  must not guess what was meant. */
export function parseArgs(argv = process.argv.slice(2), spec?: ArgSpec): Args
```
Rules: split `--name=value` at the first `=`; valued names are `['model','concurrency','out','only', ...spec.values]`; a valued option takes its `=value` or the next word not starting with `--`; with a spec: missing value → `ArgError('--model needs a value, e.g. --model=eleven_v4_turbo')`, unknown → `ArgError('Unknown option --modle.')`, `--flag=value` on a plain flag → error, stray word → `ArgError('"eleven_v4" isn\'t an option. With npm run, put -- before the options (npm run gen:voice -- --model eleven_v4), or run npx tsx scripts/gen-voice.ts …')`.

gen-voice: `const SPEC = { flags: ['dry-run','force','all','design','match','list-voices'], values: ['model','only','concurrency','max-credits'] }`.
```ts
/** Options npm kept for itself: `npm run gen:voice --dry-run` hides --dry-run from this script
 *  and leaves npm_config_dry_run=true, so the run would NOT be a dry run. (--only leaves no trace
 *  at all: a real run must say --all or --only, which catches it.) */
export function npmAteOptions(env: NodeJS.ProcessEnv = process.env): string[] {
  if (env.npm_lifecycle_event !== 'gen:voice') return [];
  return ['dry-run','force','all','design','match','list-voices','model','concurrency','max-credits']
    .filter((o) => env[`npm_config_${o.replace(/-/g, '_')}`] !== undefined);
}
```
`main()` checks this first, before the dry run, the key or anything else: print `npm kept --dry-run for itself. Nothing was sent. Run: npm run gen:voice -- --dry-run (note the --) or npx tsx scripts/gen-voice.ts --dry-run`, exit 2. Only under `npm run gen:voice`, so vitest's own `npm test` env never trips it.

**A real run must say what and how much** (catches the vanished `--only`): exactly one of `--all` / `--only …`, and `--max-credits N` (N > 0). Missing → exit 2, "nothing was sent". The dry run needs neither.

### 1c. `--only` matches any letter case; unknown names refused

```ts
/** --only names (line ids, speaker ids or names, any letter case) → what they match, and what
 *  matched nothing. Speakers count only if they have lines (rook and pia have briefs, no lines). */
export function resolveOnly(names: Set<string> | null, lines: RadioLine[]): { only: Set<string> | null; unknown: string[] }
```
Map lower-cased `l.id` → id, lower-cased `l.who` and `SPEAKERS[l.who]` → who. `Tess`, `TESS`, `tess` → `tess`; `TESS_START_1` → `tess_start_1`. Any unknown name → exit 2 listing them, in the dry run too. `planVoiceJobs({ only })` stays as is and receives the resolved set.

### 1d. Settings: only what the model uses

```ts
/** voice_settings sent. Eleven v3/v4 take their delivery from the audio tags and can't use style or
 *  speaker boost (GET /v1/models: can_use_style and can_use_speaker_boost false); speed is left out too,
 *  so the pilot hears each voice at its own pace. Older models keep the brief's full set. */
export function voiceSettings(model: string, who: string): Record<string, number | boolean> {
  return TAG_MODELS.test(model)
    ? { stability: 0.5, similarity_boost: 0.75 }
    : { stability: 0.5, similarity_boost: 0.75, style: 0, use_speaker_boost: true, speed: BRIEFS[who].speed };
}
```
`BRIEFS[*].speed` stays for non-tag models.

### 1e. Takes (retakes that really differ) and the hash

- `scripts/sponsor/voice-takes.json`, committed, starts `{}`. `{ "dario_pass_1": 2 }` gives that line a new seed. Take 1 = the original, so today's seeds stay.
  ```ts
  export function readTakes(file = TAKES_FILE): Record<string, number>   // missing → {}; bad JSON, non-integer or < 1 → throw
  export const seedFor = (id: string, take = 1) => seedOf(take > 1 ? `${id}#${take}` : id);
  ```
  A take for an id with no line: warning in the dry run, refusal in a real run.
- One hash for everything that decides the audio (nothing is baked, so the change is free):
  ```ts
  export function lineHash(p: { sent: string; voiceId: string; model: string; settings: object; seed: number }): string {
    return sha1(JSON.stringify({ text: p.sent, voice: p.voiceId, model: p.model, settings: p.settings, seed: p.seed, format: FORMAT }));
  }
  ```
- Log entry (sponsor-log/voice.json) gains `settings`, `seed`, `take`, `format`, `credits` (that line's rounded-up planned credits) next to today's `hash, file, bytes, date, speaker, text, sent, model, voice, voice_id, cast`.

### 1f. One plan for the dry run and the real run

```ts
export type LineState = '+' | '~' | '=' | 'k' | '!' | '?';
export interface PlannedLine { line: ScopedRadioLine; state: LineState; why: string; hash: string | null;
  seed: number; take: number; settings: Record<string, number | boolean>; chars: number; credits: number; creditsMax: number }
export function planBake(o: { wanted: ScopedRadioLine[]; cast: Record<string, Cast>; model: string; log: ToolLog;
  takes: Record<string, number>; force: boolean; exists: (rel: string) => boolean }):
  { rows: PlannedLine[]; toMake: number; rebilled: number; chars: number; credits: number; creditsMax: number }
```
- `chars = [...sent].length` (what is sent: tag included). `credits = chars × rate`; `creditsMax = Math.ceil(chars × rate)` per line (in case each request rounds up).
- States: `?` speaker not in voices.json (no hash possible); `!` `--force`; `=` file exists and log hash equals the plan's; `~` file exists, log entry with another hash (re-billed); `k` file exists, no log entry (kept, as today :315-318); `+` new.
- `why` for `~`, first match: `e.sent !== sent` "the text or its tag changed", `e.voice_id` "another voice", `e.model` "made with <model>", settings "other voice settings", `e.seed` "a new take", `e.format` "another format", else "made by an older gen-voice".
- Totals count `+`, `~`, `!` only.

Dry run (replaces :175-199) prints, per speaker, lines, characters sent, credits, how many made and the voice, then one row per line (`+ tess_start_1  Here we go…`, `~ dario_pass_1  … (re-billed: a new take)`), then:
```
Would make 227 files: 14,308 characters sent = 7,154 credits on eleven_v4_turbo (0.5 a character; at most 7,216 if each request rounds up).
0 of them are re-billed remakes of files already made.
Nothing was sent: this was a dry run.
```
(keep "dry run": tests/sponsorDryRun.test.ts:304). Reads only voices.json, voice-takes.json, the local log and `public/voice/`.

### 1g. The real run

Split `main()` (:290-355) into argument handling plus a testable core:
```ts
export interface VoiceIO {
  exists(rel: string): boolean; write(rel: string, data: Uint8Array | string): number; list(dir: string): string[];
  readLog(): ToolLog; writeLog(log: ToolLog): void;
}
export async function bakeVoices(o: { lines: ScopedRadioLine[]; plan: PlannedLine[]; cast: Record<string, Cast>; model: string;
  key: string; maxCredits: number; concurrency: number; say?: (s: string) => void }, io: VoiceIO = DISK):
  Promise<{ made: number; kept: number; bytes: number; credits: number }>
```
Order in `main()`:
1. `parseArgs(argv, SPEC)`, then `npmAteOptions` (ArgError or npm trap → exit 2).
2. Model known; `resolveOnly`; takes valid. Dry run → print, exit 0. `--list-voices` → as today.
3. Real: `--all` xor `--only`, `--max-credits` > 0.
4. `readCast()` (:166) throws when voices.json exists but isn't JSON or an entry has no `voice_id`/`voice_name` (today it silently returns `{}` and `castAll` would match other voices). A wanted speaker missing from it is refused unless `--match` (today's silent "best match" moves behind this flag) or `--design`.
5. `planBake`; refuse if `creditsMax > --max-credits` (exit 2, nothing sent).
6. `requireKey`. Preflight `GET /v1/user/subscription` (free, read-only): `left = character_limit - character_count`; refuse if `creditsMax > left`; if it can't be read, say so and go on (the cap still holds).
7. `bakeVoices`: pool of `--concurrency` (2) over the `+ ~ !` rows; POST body `{ text: sent, model_id: model, voice_settings: row.settings, seed: row.seed }`; any error goes through `classify` and stops the pool (pool already stops starting new lines after a fatal error); a running total stops new lines if it would pass `--max-credits` (only reachable through retries). In-flight requests may still finish and are kept.
8. `finally`: write `voice/index.json` (today it is only written on success, :350-351, so a stopped run's files are invisible to the game), print made/kept/stale.
9. If step 6 read the account: read it again and print `This run used N credits (planned up to M).`, with a warning if N > M × 1.05 + 1.

Header comment (:1-14) rewritten: subtitles show while Settings → Audio → Radio subtitles is on (not "either way"); `npx tsx` commands; `--all`/`--only` and `--max-credits` required; `--model` / `--model=`; `--match`/`--design`; voice-takes.json; "with npm run, put -- before the options"; see docs/VOICE_BAKE.md.

### 1h. Tests: `tests/genVoice.test.ts` (new; network stubbed)

`beforeEach`: `vi.stubGlobal('fetch', vi.fn(() => { throw new ApiError(0, '', 'network forbidden in tests') }))`. It must throw an `ApiError`: `request()` rethrows those at once, while any other error is retried with 4-16 s sleeps. `afterEach(vi.unstubAllGlobals)`. Fixture radio for exact numbers: `{ start: [L('tess_start_1','tess','Lights out soon.')], lead: [L('tess_lead_1','tess','You lead!')], passed_dario: [L('dario_pass_1','dario','Ciao!')] }` → sent 16 + 19 (`[excited] `) + 14 (`[laughs] `) = 49 chars, 24.5 credits, 25 rounded up per request.

1. parseArgs with SPEC: `--model=eleven_v4_turbo`, `--model eleven_v4_turbo`, `--only=Tess,mags`, `--max-credits 150`; ArgError for `--modle x`, a trailing `--model`, `--dry-run=yes`, a stray `eleven_v4`. Without a spec: `--concurrency 3` works and unknown flags are still collected (the other gen-* scripts).
2. `npmAteOptions`: `{npm_lifecycle_event:'gen:voice', npm_config_dry_run:'true'}` → `['dry-run']`; `npm_config_model:'true'` → `['model']`; same vars with `npm_lifecycle_event:'test'` → `[]`.
3. `resolveOnly`: `Tess`, `MAGS`, `TESS_START_1` resolve; `Tes`, `rook` come back unknown.
4. Credits: fixture plan with `eleven_v4_turbo` → chars 49, credits 24.5, creditsMax 25; `eleven_v4` → 49 / 49. Unknown model refused. Budget guard: the real plan's sent characters at eleven_v4_turbo are `<= 14_308` (texts must not grow before the bake).
5. `voiceSettings`: v4, v4_turbo, v3 → exactly `{stability, similarity_boost}`; multilingual_v2 → with style, use_speaker_boost and the brief's speed.
6. `seedFor(id)` equals today's `seedOf(id)`; take 2 differs. `lineHash` changes when any of sent, voiceId, model, settings, seed changes.
7. `planBake` states with a fake log/exists: `+`; `=` (matching hash); `~` with each `why` (text, voice, model, settings, take); `k`; `!` with force; `?` with no cast. Totals count only `+ ~ !`.
8. `bakeVoices` with fake fetch and in-memory io (concurrency 1):
   - model refused: 404 body mentioning the model → rejects `ModelRefusedError`; exactly one TTS call, every call's `model_id` is `eleven_v4_turbo` (none `eleven_multilingual_v2`); `voice/index.json` still written.
   - quota: 401 body `{"detail":{"status":"quota_exceeded",…}}` → `OutOfCreditsError`, stops.
   - success: two fake MP3s (`0xff 0xfb`, 1200 bytes) → two writes, log entries with sent/model/settings/seed/voice_id/hash, index lists both; request body has `text === sent`, `seed === seedFor(id)`, no style/use_speaker_boost/speed.
   - preflight: subscription with 10 credits left, plan needs 25 → refused before any TTS call.
9. `readCast` throws on bad JSON; a speaker missing from the cast refuses the run with no request.
10. CLI (spawn `node_modules/.bin/tsx --import <fetch-forbidding data: preload> scripts/gen-voice.ts`, as sponsorDryRun.test.ts:297-304): `--dry-run --model=eleven_v4_turbo` prints `eleven_v4_turbo`, `credits`, `dry run`; `--bogus` exits 2; `--dry-run --only Nobody` exits 2; env `npm_lifecycle_event=gen:voice npm_config_dry_run=true` with no args exits 2 and says `npm run gen:voice -- --dry-run`; no args and no env (a real run that forgot --all/--only) exits 2 without asking for a key.

Run: `npx vitest run tests/genVoice.test.ts tests/sponsorDryRun.test.ts tests/voiceLines.test.ts --maxWorkers=1`, `npm run typecheck`, and `npx tsx scripts/gen-voice.ts --dry-run` (sends nothing).

## 2. Commit the cast

- Copy `/tmp/claude-0/s/739445758018/scratchpad/voice/review/voices-alt-dario-liam.json` to `scripts/sponsor/voices.json` byte for byte. It is the `Cast` shape gen-voice reads (gen-voice.ts:110: `{voice_id, voice_name, how}`, `how: 'chosen'` is allowed): tess Lily `pFZP5JQG7iQjIQuC4Bku`, mags Sarah `EXAVITQu4vr4xnSDxMaL`, nyx Laura `FGY2WhTYpPnrIDTdsKH5`, dario Liam `TX3LPaxmHKxFdv7VOQHJ`, celeste Bella `hpp4J3VqNfWAUOO0d1Us`. Premade voice ids, not secrets; scripts/ never reaches dist. Not `scratchpad/voice/voices.json` (Chris for Dario).
- With all five cast, `castAll` (:266-269) returns before listing voices, so a bake makes no voice-list call.
- Test (new `tests/voiceCast.test.ts`, or a describe in genVoice.test.ts): every speaker of `planVoiceJobs().lines` has an entry, `how === 'chosen'`, `voice_id` matches `/^[A-Za-z0-9]{20}$/`, `voice_name` non-empty; ids unique; `dario.voice_id === 'TX3LPaxmHKxFdv7VOQHJ'` and its name starts `Liam`; entries have exactly those three keys; nothing looks like a key (`/^sk_/`, 32+ hex); `readCast()` returns it unchanged.
- Check: `npx tsx scripts/gen-voice.ts --dry-run` names the five voices "(chosen)".

## 3. Bake helpers into the repo

### 3a. check-voice.py → `scripts/voice/check-voice.py`

Copy `scratchpad/voice/check-voice.py`, then:
- Clipping: add `astats=metadata=0` before `silencedetect` in the single ffmpeg pass (`inspect()`, the `-af` at the `dec = run([...])` call), parse the last `Peak level dB: <x>` (the Overall block) into `info['peak']`, flag `peaks at +0.5 dBFS: may be clipped` when above `--max-peak` (new option, default 0.0), and show the peak with `-v`. MP3 overshoot can push loud clean speech near 0 dBFS: the pilot's `-v` numbers set the threshold.
- Format: flag `channels != 1` or `sample_rate != 44100` ("gen-voice asks for mp3_44100_64: mono, 44.1 kHz"); ffprobe already reads both.
- Docstring: the `--model` paragraph stops saying gen-voice falls back; it is a guard against a log that mixes models. Mention the clipping and format checks.

### 3b. Its tests → `scripts/voice/tests/`

- `test_check_voice.py` from `scratchpad/voice/test/run_tests.py`: `CHECKER = Path(__file__).resolve().parents[1] / 'check-voice.py'`; everything it now writes under `HERE` (`repos/`, `lines.json`, `lines-wrong.tsv`, `tmp/` + `TMPDIR`) goes to `tempfile.mkdtemp(prefix='check-voice-tests-')`, removed at the end unless `--keep`; `NODE_MODULES = Path(__file__).resolve().parents[3] / 'node_modules'` (not `/home/user/driftwing-gp/…`), and the tsx scenarios are skipped with a note when it is missing. No other change: 10 scenarios.
- `test_check_voice_speech.py` from `scratchpad/voice/test2/run_test2.py` (numpy): same temp-dir change (`repo/`, `repo-nolog/`, `lines.tsv`, `lines-notags.tsv`); exits 0 with "skipped: needs numpy" when numpy is missing. Add one clipped case (speech ×4, clipped to ±1, then MP3) that must raise the clipping problem, and one hot case at -1 dBFS that must not.
- Not the `.before.py` copies, results, `repos/`, `tmp/`, `guard/`, `probe/`.
- No vitest wrapper: CI would need ffmpeg and about a minute; VOICE_BAKE.md says to run them before the bake.
- `.gitignore`: add `__pycache__/`.

### 3c. bake-watch.sh: drop it

Its only trigger is gen-voice's "switching to" line (:337), which can't print after piece 1. A plain `set -o pipefail; … 2>&1 | tee voice-bake.log` keeps the log (`*.log` is already ignored).

### 3d. `docs/VOICE_BAKE.md` (draft; replace the numbers if W1's text fixes change them: the dry run prints them)

````markdown
# Baking the team radio

The radio's lines are text in `src/game/radio.ts` and `src/cities/*/radio.ts`. `scripts/gen-voice.ts` turns them into `public/voice/<id>.mp3` once, ahead of time, on ElevenLabs' free plan; the game never calls ElevenLabs. Each line is recorded once: get the texts right first, because a remade line is billed again.

- Cast: `scripts/sponsor/voices.json` (Tess Lily, Mags Sarah, Nyx Laura, Dario Liam, Celeste Bella: ElevenLabs premade voices).
- Model: `eleven_v4_turbo`, 0.5 credits a character, delivery tags such as `[excited]` included. All lines: about 14,300 characters, 7,150 credits (the dry run prints the exact number). The free plan has 10,000 credits a month.
- Format: `mp3_44100_64` (mono, about 8 KB a second). Model, format, voice, settings and seed are in each file's hash: changing any of them re-bills every line.

## The key

Only in the environment, for these commands; never in a file, `.env` or the repo:

    read -rs ELEVENLABS_API_KEY && export ELEVENLABS_API_KEY     # paste, Enter; unset ELEVENLABS_API_KEY afterwards

In a Claude Code cloud session the network proxy adds the key: put `NODE_USE_ENV_PROXY=1 ELEVENLABS_API_KEY=from-proxy` in front of the command instead.

Run the script with `npx tsx scripts/gen-voice.ts …`. With `npm run gen:voice`, every option must come after `--`, or npm keeps it (`npm run gen:voice --dry-run` is not a dry run: the script refuses it).

## 1. Dry run (free, sends nothing)

    npx tsx scripts/gen-voice.ts --dry-run --model eleven_v4_turbo

Check: every line, five speakers with their "(chosen)" voices, about 7,150 credits, no `~` (re-billed) rows. Before the first bake also run the checker's tests:

    python3 -I scripts/voice/tests/test_check_voice.py && python3 -I scripts/voice/tests/test_check_voice_speech.py

## 2. Pilot: five lines, one per voice (about 110 credits)

    set -o pipefail
    npx tsx scripts/gen-voice.ts --model eleven_v4_turbo --only tess_start_1,mags_pass_1,nyx_bump_1,dario_pass_1,celeste_bump_1 --max-credits 150 2>&1 | tee voice-pilot.log
    python3 scripts/voice/check-voice.py . --model eleven_v4_turbo -v

Then listen to all five on headphones: the right voice and accent; `[laughs]` laughs and `[sighs]` sighs, and no tag is read out as a word; nothing cut off. The script prints the credits the account used: about the plan. If a voice or a setting is wrong, stop and fix it now: only these five are re-billed.

## 3. Everything else (about 7,050 credits)

    npx tsx scripts/gen-voice.ts --dry-run --model eleven_v4_turbo        # the pilot's five show as =
    npx tsx scripts/gen-voice.ts --model eleven_v4_turbo --all --max-credits 7300 2>&1 | tee voice-bake.log
    python3 scripts/voice/check-voice.py . --all --model eleven_v4_turbo

Then: listen to a few lines of each speaker and every `[laughs]` and `[sighs]` line; compare the credits used with the plan; `npm run build && npm run check:build` (the voices add about 8 MB to the build).

A stopped run keeps what it made and lists it in `public/voice/index.json`; the same command carries on with only the missing lines.

## Retaking one line

The seed is fixed per line, so the same text gives the same take: `--force` alone just bills it again. Give the line a new take in `scripts/sponsor/voice-takes.json` (`{ "dario_pass_1": 2 }`), then:

    npx tsx scripts/gen-voice.ts --dry-run --model eleven_v4_turbo --only dario_pass_1     # ~ dario_pass_1 (re-billed: a new take)
    npx tsx scripts/gen-voice.ts --model eleven_v4_turbo --only dario_pass_1 --max-credits 40

Changing the text or its delivery tag also makes a new take. Every retake bills the line again (about half its length in credits).

## Commit

`public/voice/*.mp3`, `public/voice/index.json`, `sponsor-log/voice.json` and `scripts/sponsor/voice-takes.json`, together. Not the `.log` files.

## Traps

- npm and options: see "The key". `npx tsx` avoids it.
- Don't use `--design` or `--match`: the cast is chosen, and the free plan has 3 voice slots.
- Requests already sent when a run stops are still billed; a network timeout is retried, so that line can be billed twice (the before/after credits show it).
- ElevenLabs refusing the model stops the run; nothing switches model. Out of credits stops it too.
- The free plan's terms (attribution, non-commercial use) apply to these files: check ElevenLabs' current terms and keep the credit in the game's Credits screen.
````

## 4. Voice playback: load per city, decode early, start line in sync

Files: new `src/audio/voiceBank.ts`; `src/audio/audio.ts`; `src/game/radio.ts`; `src/main.ts`; new `tests/voiceBank.test.ts`, `tests/radioWait.test.ts`.

### 4a. Memory and download (estimates: seconds = characters / 15 + 0.65 s a line; check-voice -v gives the real ones after the bake)

| | lines | audio | decoded, live context 48 kHz | decoded, 22.05 kHz | MP3 download |
|---|---|---|---|---|---|
| Today: all lines, first click | 227 | ~1,001 s | **~192 MB** (176 MB at 44.1 kHz) | | 8.0 MB |
| Shared only | 44 | ~140 s | 26.9 MB | 12.4 MB | 1.1 MB |
| After: shared + Everest (smallest) | 54 | ~182 s | 34.9 MB | **16.1 MB** | ~1.5 MB |
| After: shared + Madrid (largest) | 68 | ~255 s | 49.0 MB | **22.5 MB** | ~2.0 MB |

So 8.5-12x less held; on browsers with no OfflineAudioContext (decoding falls back to the live context) still 4-5.5x less. The old city's buffers are dropped when the city changes (peak = shared + new city). A city change downloads 0.3-0.9 MB (often from the HTTP cache).

### 4b. `src/audio/voiceBank.ts` (new, no three.js, no browser globals until used)

```ts
// The team radio's voice files, decoded ahead of time: the shared lines and the current city's,
// the race's start line first. Decoding uses an OfflineAudioContext at 22.05 kHz, so it can run
// before the first click (no AudioContext needed) and holds under half the live context's samples;
// the radio's 280-4200 Hz band filter (AudioEngine.playVoice) loses nothing. No voice pack (no
// index.json, or an empty one): every line is 'none' and the game shows subtitles only.

export type VoiceStatus = 'ready' | 'loading' | 'none';
type Decode = (bytes: ArrayBuffer) => Promise<AudioBuffer>;
export interface VoiceBankOptions { fetch?: (url: string) => Promise<Response>; decode?: Decode; base?: string; workers?: number }

export class VoiceBank {
  private state: 'idle' | 'loading' | 'ready' | 'none' = 'idle';
  private index = new Set<string>();
  private bufs = new Map<string, AudioBuffer>();
  private failed = new Set<string>();      // a 404 or a decode error: that line stays a subtitle this session
  private wanted = new Set<string>();
  private queue: string[] = [];
  private busy = new Set<string>();
  private decoder: Decode | null | undefined; // undefined: not tried yet
  private live: BaseAudioContext | null = null;
  constructor(private opts: VoiceBankOptions = {}) {}

  /** Read the index, then decode what is wanted. Once; later calls do nothing. */
  begin(): void                       // idle → loading; readIndex(): fetch `${base}index.json`; keep strings matching /^[\w-]+$/; ready if any, else none; pump()
  /** The live context once audio is on: decodes there if no OfflineAudioContext can. */
  useLive(ctx: BaseAudioContext): void  // this.live = ctx; pump()
  /** Lines to hold: `first` jump the queue; held buffers in neither list are let go. */
  want(first: string[], rest: string[]): void
  status(id: string): VoiceStatus
  get(id: string): AudioBuffer | null
  /** decoded bytes held (32-bit samples) */
  get bytes(): number
}
```
Logic:
- `want`: `wanted = new Set([...first, ...rest])`; delete every `bufs` key not wanted; `queue` = first then rest, de-duplicated, minus held, busy and failed ids; `pump()`. Same set again (the garage preview re-runs prepareRace, main.ts:309) only reorders.
- `pump`: returns unless `state === 'ready'` and a decoder exists (`opts.decode`, else `offlineDecoder()` tried once, else `live`); while `busy.size < (workers ?? 2)`: shift; skip ids not in the index, not wanted, held, busy or failed; `load(id)`, and `finally` → `busy.delete(id); pump()`.
- `load`: fetch `${base}${id}.mp3` (default base `'./voice/'`, the path audio.ts uses today); not ok → failed; decode; **store only if still wanted** (a city change while it loaded drops it); any error → failed. An id wanted again while still busy isn't queued twice; its result is kept.
- `status`: held → `'ready'`; state idle or none → `'none'`; state loading → `'loading'` if wanted, else `'none'`; ready → `'loading'` if indexed, wanted and not failed, else `'none'`.
- Decoder:
  ```ts
  /** An OfflineAudioContext that only decodes: 22.05 kHz (old WebKit's floor), else 44.1 kHz; null if none. */
  export function offlineDecoder(): Decode | null {
    const g = globalThis as { OfflineAudioContext?: typeof OfflineAudioContext; webkitOfflineAudioContext?: typeof OfflineAudioContext };
    const OAC = g.OfflineAudioContext ?? g.webkitOfflineAudioContext;
    if (!OAC) return null;
    for (const sampleRate of [22050, 44100])
      for (const make of [() => new OAC({ numberOfChannels: 1, length: 1, sampleRate }), () => new OAC(1, 1, sampleRate)])
        try { const ctx = make(); return (b) => decodeWith(ctx, b); } catch { /* next */ }
    return null;
  }
  /** decodeAudioData, old Safari's callback form included. */
  function decodeWith(ctx: BaseAudioContext, bytes: ArrayBuffer): Promise<AudioBuffer> {
    return new Promise((resolve, reject) => {
      const p = ctx.decodeAudioData(bytes, resolve, reject);
      if (p && typeof p.then === 'function') p.then(resolve, reject);
    });
  }
  ```
  `decodeAudioData` resamples to the offline context's rate; a 22.05 kHz buffer plays on the 48 kHz live context (AudioBufferSourceNode resamples).

### 4c. `src/audio/audio.ts`

- Remove `voiceIndex`, `voiceIndexReady`, `voiceBufs` (:364-366), `loadVoiceIndex` and `preloadVoice` (:788-811). Add `readonly voices = new VoiceBank();` and `private voiceLine: { src: AudioBufferSourceNode; gain: GainNode } | null = null;`.
- `unlock()` :439: `this.voiceIndexReady = this.loadVoiceIndex();` → `this.voices.useLive(ctx); this.voices.begin();`.
- New:
  ```ts
  /** Whether a radio line's voice can start now: 'loading' while it decodes or while audio is still starting. */
  voiceStatus(id: string): VoiceStatus {
    const s = this.voices.status(id);
    if (s !== 'ready') return s;
    if (!this.ctx) return 'none';
    return this.ready ? 'ready' : 'loading';
  }
  ```
- `playVoice` (:814-831): `const buf = this.voices.get(id);`, then one voice at a time: route `src → hp → lp → gain → voiceGain`; before `src.start()`, fade the previous line (`prev.gain.gain.setTargetAtTime(0, t, 0.02); prev.src.stop(t + 0.12)`, in try/catch); keep `{src, gain}`; `src.onended` clears it if it is still the current one.
- `new AudioEngine()` must still construct in node (tests/crowd.test.ts:111, flightCheers.test.ts:56, :98): VoiceBank's constructor touches nothing global.

### 4d. `src/game/radio.ts`

- Third constructor argument, default keeps old behaviour (radio.test.ts:24 and flightCheers.test.ts:16 pass two):
  ```ts
  /** whether a line's voice can start now ('loading': decoding, or audio still starting) */
  private voice: (id: string) => 'ready' | 'loading' | 'none' = () => 'none',
  ```
- `private held: { line: RadioLine; until: number } | null = null;` and `reset()` also sets `held = null`.
- `lines(key: string): RadioLine[] { return this.pick(key) ?? []; }`: what `key` would pick from now (scope and swap applied).
- `say` opts gain `wait?: number`. After `this.recent` is updated (:149-150):
  ```ts
  this.lastUse[key] = now;
  if (opts.wait && this.voice(line.id) === 'loading') {
    // hold it until its voice can start, so the subtitle and the voice begin together
    this.held = { line, until: now + opts.wait };
    this.busyUntil = now + opts.wait + 2.6;
    return true;
  }
  this.held = null;            // a forced line replaces a held one
  this.speak(line, now);
  return true;
  ```
  `speak(line, now)` is today's tail (:151-154: play, seconds, show, busyUntil), moved into a private method.
- `update(now)`: if `held` and (`voice(id) !== 'loading'` or `now >= until`): clear it and `speak()`; a line still loading at the deadline shows with subtitle timing (play returns 0).
- Export `cityVoiceIds(city: { radio: Record<string, RadioLine[]> }): string[]`: every `SHARED` group's ids plus that city's groups' ids.
- Header :3-4 changes in piece 5.

### 4e. `src/main.ts`

- :18 `import { Radio, RADIO } from './game/radio';` → `import { Radio, cityVoiceIds } from './game/radio';` (RADIO's only other use is :632).
- :273-276 add the third argument: `(id) => this.audio.voiceStatus(id),`.
- After :531 (scope and swap are both set by then): `this.audio.voices.want(this.radio.lines('start').map((l) => l.id), cityVoiceIds(cityOf(def.route)));`. A time trial's `swap` (:485) makes it `ttStart`.
- :591 `this.radio.say('start', this.clock, { force: true, wait: 1.2 });` (the countdown is 3.2 s).
- :629-633 `startAudio()` becomes `this.audio.unlock();` only.
- Frame loop: a new line after :1828 (`if (this.mode === 'race' || this.mode === 'results') this.stepRace(dt);`): `if (this.mode === 'race') this.radio.update(this.clock);`. A held line waits through a pause, then plays or shows.
- `start()` :2135-2155: `this.audio.voices.begin();` after `this.showTitle();`, so the index and the start line load while the title is up.

Flow on a fresh load: the constructor's prepareRace (:377) wants the first event's lines; `start()` begins loading; by the Drive click the start line is decoded; `say('start', {wait})` sees `'loading'` only for the few ms until the new context runs, then `update` plays voice and subtitle together. Career `startEvent` (:651-658) changes city in the same click: the new start line jumps the queue and usually lands inside 1.2 s, otherwise it shows as a subtitle.

### 4f. Tests

`tests/voiceBank.test.ts` (fake fetch and decode injected; no globals unless stubbed):
1. No pack: index 404 → `status` 'none', no mp3 fetched; `begin()` twice → one index fetch; index `[]` → 'none'; index fetch throwing → 'none', no unhandled rejection.
2. Before `begin()` every status is 'none' and nothing is fetched.
3. Order: `want(['s1'], ['a','b','s1'])` then `begin()` → fetches index.json, then s1 first; ids missing from the index or not plain names (`'../x'`, `'a/b'`) are never fetched.
4. loading → ready: 'loading' while decode is pending, 'ready' after, `get()` returns the buffer.
5. City switch: load A + shared, `want(B + shared)` → A-only buffers gone (`get` null, 'none'), shared ones kept and not fetched again, `bytes` falls.
6. A result for an id dropped while in flight isn't stored; wanted again while in flight → no second fetch, result kept.
7. 404 and decode failure → 'none' for that id, the rest load.
8. At most 2 fetches in flight.
9. Decoder (`vi.stubGlobal('OfflineAudioContext', Fake)`): 22050 asked first; 22050 throwing → 44100; no OfflineAudioContext → 'loading' until `useLive(fakeCtx)`, then decoded on it; callback-only `decodeAudioData` works.
10. AudioEngine: `voiceStatus` 'none' without a context, 'loading' for a held buffer while `ctx.state` is 'suspended', 'ready' when 'running'; `playVoice` on a fake context stops the previous line's source when the next starts.

`tests/radioWait.test.ts` (new file: tests/radio.test.ts is W1's):
1. Held then synced: status 'loading', `say('start', 0, { force: true, wait: 1.2 })` returns true and calls neither show nor play; status 'ready'; `update(0.3)` calls play and show once each, in the same update, with play's duration.
2. Deadline: still 'loading' → `update(1.0)` nothing; `update(1.25)` shows with subtitle timing (`max(2.6, 1.2 + len × 0.055) + 0.4`).
3. 'none' → shown at once; no `wait` → old behaviour even when 'loading'.
4. `reset()` drops a held line.
5. While held, a non-forced say is refused (busy); a forced one replaces it and the held line is never shown.
6. `lines('start')` follows `swap` (`ttStart`) and `scope` (`start_<event>` first).
7. Two-argument constructor behaves as today.
8. Reach: every city group's key ends in `_<scope>` for one of its own city's scopes (event ids, route ids, city id), scope sets don't overlap between cities, and every SHARED id is in `cityVoiceIds(c)` for every city. So no event can pick a line that wasn't loaded. (A gen-voice-side scan at 95341359 found no city group with a foreign suffix.)

Run: `npx vitest run tests/voiceBank.test.ts tests/radioWait.test.ts tests/radio.test.ts tests/flightCheers.test.ts tests/crowd.test.ts --maxWorkers=1` and `npm run typecheck`. Without baked files the browser path is 'none' everywhere; after the bake, check by hand once: a fresh load, Drive, and the start line voiced together with its subtitle.

## 5. Stale labels and small truths (each checked)

| Where | Now | Proposed |
|---|---|---|
| src/game/radio.ts:3-4 | "Subtitles always show, so the game reads the same with or without the voice files." (subtitles are a setting: main.ts:274, save.ts:96) | "…plays the file when it exists. Subtitles show (Settings → Audio → Radio subtitles, on at first) with or without the voice files." |
| VOICE_LINES.md:3 | "the game always shows them as subtitles" | "the game shows them as subtitles while Settings → Audio → Radio subtitles is on (it starts on)". :5's commands: add "see docs/VOICE_BAKE.md". The tables and Total line (voiceLines.test.ts:51-64) don't change. |
| src/core/input.ts:14 | `respawn: 'Respawn at checkpoint'` (race.ts:667-690 puts the car back on the road a few samples behind, not at a checkpoint) | `'Respawn on the road'` |
| src/core/input.ts:20 | `nitro: 'LB'` (LB, RB and B all fire it: input.ts:215) | `'LB/RB'` (B stays in the help line; title.ts:58 already shows LB RB). Feeds the nitro chip (hud.ts:362) and tips via `hint()`. |
| src/ui/hud.ts:295 | `'Press R to respawn'` | new field right after `export class Hud {` (:27), away from `keys` (:57): `/** the respawn key's label, or the controller's button (refreshKeys in main.ts); '' if unbound */ respawnKey = 'R';`; :295 `this.showBanner('Wrong way', 'red', this.respawnKey ? \`Press ${this.respawnKey} to respawn\` : '', 1.5);`; main.ts new line after :605: `this.hud.respawnKey = label('respawn');` (keyboard: first binding, e.g. 'R'; pad: 'D-pad ↑'). |
| src/ui/settings.ts:152 | controller help has no photo mode (input.ts:163 maps button 13) | `… · D-pad up: respawn · D-pad down: photo mode · Start: pause · Back: restart`. Edit only :152: :141-148 are the other workflow's. |
| src/ui/settings.ts:105 | Music slider, but no music exists (music is only baked streams, audio.ts:46-49; public/audio/index.json is `{}`) | Hide it while the build has none: `SettingsContext.hasMusic?: () => boolean`; `audio()` adds the slider only if `this.ctx.hasMusic?.() !== false`; audio.ts `export function hasBakedMusic() { return STREAMS.some((id) => id.startsWith('music_') && assetUrl('audio', id) !== null); }`; main.ts settings context (:313-330) `hasMusic: hasBakedMusic,`. The indexes load at boot (world.ts:99), so it is right by the time Settings opens; baked music later brings the slider back. |
| index.html:7 | "Drift to charge your wing, then glide the shortcuts." (drifting fills the nitro: hud.ts:128, :363; the wing no longer charges: race.ts:62) | "…starting at Lake Kagami. Drift to fill your nitro, then fly the wing-gate shortcuts." |
| src/ui/trophy.ts:1-2, :53, :129 | "the Meshy model … (see scripts/gen-models.ts)", `meshyTrophy()` | "the Blender model (public/models/trophy.glb, built by scripts/blender/build_models.py) when the build has one, else a cup made here"; rename to `modelTrophy()` (two places). |
| src/world/meshKit.ts:69 | "Swap in the baked Meshy models and fal pictures that exist." | "Swap in any baked models and pictures this build has (public/models, public/art). Safe to call once, any time." |
| src/ui/postcard.ts:3 | "until fal.ai's postcards are baked" | "Shown on its own until a build has a baked postcard (public/art, postcard_<route>), and behind it while it loads." |
| src/ui/career.ts:198 | "fal.ai's postcard goes on top when baked" (it loads `postcard_<route>` via main.ts:296) | "the route at the event's hour, drawn in code; a baked postcard (public/art) goes on top when the build has one" |
| src/game/roster.ts:49, :71 | Pia "Rally kid with a hatchback older than she is." (her car is the Puffin F4); "nobody brings a hypercar to a hatchback fight". The bio isn't shown anywhere (no reader of `.bio`). | `'Rally kid in a Puffin F4 older than she is.'`; "nobody brings a grand prix car to a junior race". |
| src/car/carDefs.ts:245 | `{ D: 'Street', C: 'Grand Touring', B: 'Sport', A: 'Hyper', X: 'Joke' }`, shown as "D · Street" (garage.ts:118). The cars are F4 (D), F3 (C), F2 (B), GP/FE/F1 (A). | `{ D: 'Junior', C: 'National', B: 'Continental', A: 'Grand Prix', X: 'Joke' }` (X has no cars). No car renamed. |
| src/world/track.ts:292 | "m/s (86 km/h) to open a gate". 24 m/s is 86.4 km/h, but opening takes `minSpeed + 2` (race.ts:1024; rivals :1005), 26 m/s = 94 km/h; an open gate stays open down to 24. | `minSpeed: 24, // m/s (86 km/h): an open gate stays open down to this; opening one takes 2 m/s more (94 km/h, Race.gateReason). A gate can ask less (WingGateDef.minSpeed)`. Optional: same wording at :53 and :276. |

Skipped (other workflow's areas): main.ts tips at ~866/~888/~1042, hud.ts flight strip ~369, settings.ts key slots ~143.

Tests, new `tests/staleLabels.test.ts`: `PAD_LABELS.nitro === 'LB/RB'`; `ACTION_LABELS.respawn` has no "checkpoint"; `CLASS_LABEL` has none of Street/Grand Touring/Sport/Hyper and its labels are distinct; no `src/**/*.ts` except `src/ui/credits.ts` matches `/\bMeshy\b|\bfal\b|fal\.ai/i` (this also catches `src/world/propsLayout.ts:5`, "whatever shape Meshy gives it": fix it to "whatever shape the model has"); index.html has no "charge your wing"; radio.ts has no "Subtitles always show"; `hasBakedMusic()` false with `{}` and true when audio/index.json lists `music_title` (stub fetch, `vi.resetModules()` because assets.ts caches its promise). Run: `npx vitest run tests/staleLabels.test.ts tests/voiceLines.test.ts --maxWorkers=1`, `npm run typecheck`.

## 6. Not verified (Context7 hit its monthly quota; no network was used)

- Whether ElevenLabs bills audio tags as characters: the plan assumes yes (counts `sent`). The pilot's before/after credits settle it.
- The out-of-credits answer's shape (401 `quota_exceeded` is believed): `classify()` matches the words, any status.
- Whether eleven_v4 honours `speed`: left out for v3/v4 either way.
- Whether a request is billed per character or rounded up: the plan prints both and `--max-credits` uses the higher.
- Old Safari's lowest OfflineAudioContext rate: 22050 is believed safe; 44100 and the live context are the fallbacks.

## 7. For the lead (outside these five pieces)

- Order: pieces 1 → 2 → 3 in w1t (3's docs name piece 1's flags), 4 and 5 independent. All five are in w1t; piece 4 also edits radio.ts and main.ts, which W1 edits (SHARED lines; main.ts ~1020, 1074-1075, 1085, race.ts). Nearest hunks: radio.ts:3-4 (piece 5) and the Radio class (piece 4) vs W1's SHARED groups; main.ts :18, :273-276, after :531, :591, :629-633, after :1828, :2151 (piece 4) and after :605 (piece 5): none next to W1's or the gameplay workflow's lines. settings.ts:152 is 4 lines below the other workflow's key slots: change only that line. carDefs.ts:245 and track.ts:292 are close to data the gameplay merge may touch.
- The pilot ids exist at 95341359; W1 changes tess_start_1's text (FIXES.md:38), which is fine, since the pilot runs after the merge. Full plan today: 227 lines, 14,308 characters sent, 7,154 credits (7,216 rounded up); pilot 227 characters, 114 (116).
- Also stale, for the docs workflow: STORE_PAGE.md, docs/GAMEPLAY.md and docs/cities/FRAMEWORK.md say "charge your wing"; SPONSOR_USAGE.md:31-32 (subtitles "whether or not", the fallback to eleven_multilingual_v2); title.ts:47-59 shows the default keys, not the player's bindings; hud.ts:128's comment says "N, LB" only.
