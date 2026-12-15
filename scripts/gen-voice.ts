// Bakes Driftwing GP's team radio into public/voice/<id>.mp3 with ElevenLabs, ahead of time.
// The game never calls ElevenLabs: it plays these files when they exist, and shows the lines as
// subtitles while Settings → Audio → Radio subtitles is on (src/game/radio.ts holds the lines).
// Each line is recorded once: a remade line is billed again. See docs/VOICE_BAKE.md.
//
//   npx tsx scripts/gen-voice.ts --dry-run                       what would be made and what it costs; needs no key
//   npx tsx scripts/gen-voice.ts --all --max-credits 7300        make every missing or changed line
//   npx tsx scripts/gen-voice.ts --only tess,mags_pass_1 --max-credits 150
//
// With npm run, put -- before the options (npm run gen:voice -- --dry-run): without it npm keeps
// them for itself, and the script refuses to run. A real run must say what to make (--all, or
// --only with line ids or speakers, any letter case) and the most credits it may use
// (--max-credits N); it checks the account's credits first and stops at the first refusal.
//
// Options: --model <id> or --model=<id> (default eleven_v4_turbo; never switched to another),
// --force (remake: billed again), --concurrency <n> (default 2), --list-voices, and for a speaker
// with no voice in scripts/sponsor/voices.json, --match (the best match from your voices) or
// --design (design one from the brief below: costs credits of its own).
//
// Casting: scripts/sponsor/voices.json (edit it to choose a voice by id); with --match or
// --design, a voice in your ElevenLabs account named after the character (e.g. "Driftwing Tess")
// comes first. A retake needs a new seed: scripts/sponsor/voice-takes.json ({ "dario_pass_1": 2 }).

import fs from 'node:fs';
import path from 'node:path';
import { CITIES } from '../src/cities';
import type { CityDef } from '../src/cities/types';
import { RADIO, SPEAKERS, type RadioLine } from '../src/game/radio';
import {
  ApiError, ArgError, ROOT, PUBLIC, existsPublic, isMain, joinList, kb, npmKeptMessage, npmKeptOptions, parseArgs, pool,
  readLog, report, request, requireKey, sha1, writeLog, writePublic, type ArgSpec, type LogEntry, type ToolLog,
} from './sponsor/common';

const API = 'https://api.elevenlabs.io';
export const FORMAT = 'mp3_44100_64';
export const DEFAULT_MODEL = 'eleven_v4_turbo';
const DESIGN_MODEL = 'eleven_ttv_v3';
const CAST_FILE = path.join(ROOT, 'scripts', 'sponsor', 'voices.json');
const TAKES_FILE = path.join(ROOT, 'scripts', 'sponsor', 'voice-takes.json');
const PREVIEW_DIR = path.join(ROOT, 'gen-raw', 'voice-design');

/** Credits per character sent: ElevenLabs' character_cost_multiplier (GET /v1/models, read
 *  2026-12-15). Only these models can be asked for, so a typo never reaches ElevenLabs. */
export const CREDITS_PER_CHAR: Record<string, number> = {
  eleven_v4_turbo: 0.5, eleven_v4: 1, eleven_v3: 1, eleven_multilingual_v2: 1, eleven_flash_v2_5: 0.5, eleven_turbo_v2_5: 0.5,
};

interface Brief {
  name: string;
  gender: 'female' | 'male';
  age: string[];
  accent: string[];
  words: string[];
  speed: number;
  /** for voice design: who they are and how they sound */
  describe: string;
  /** for voice design: 100–1000 characters in their voice */
  sample: string;
}

const BRIEFS: Record<string, Brief> = {
  tess: {
    name: 'Tess Marlow', gender: 'female', age: ['middle'], accent: ['british', 'irish', 'scottish', 'english'],
    words: ['warm', 'calm', 'confident', 'mature', 'professional', 'clear'], speed: 1.04,
    describe: 'Tess Marlow, a motor racing crew chief in her mid forties. Warm, dry and unflappable, with a light British accent. She speaks quickly and clearly over team radio, encouraging but never gushing, with a hint of a smile in her voice.',
    sample: 'Radio check, this is Tess. Sun is dropping fast, so drift to fill your nitro and line up the next gate. Keep it tidy through the first corner. Beautiful landing, that is time in the bank. Now bring it home.',
  },
  mags: {
    name: 'Marisol "Mags" Ferro', gender: 'female', age: ['middle', 'young'], accent: ['spanish', 'american', 'transatlantic'],
    words: ['confident', 'strong', 'cool', 'authoritative', 'mature', 'deep'], speed: 1.0,
    describe: 'Marisol Ferro, a three-time racing champion in her late thirties with a slight Spanish accent. Cool, clipped and supremely confident, a low steady voice that never needs to shout.',
    sample: 'Marisol Ferro. Three titles, and I intend to make it four. Stay in my mirrors, rookie. Clean lines, late brakes, no mistakes. Hands off the paint, and we will get along just fine.',
  },
  nyx: {
    name: 'Nyx Calder', gender: 'female', age: ['young'], accent: ['american', 'british', 'australian'],
    words: ['raspy', 'husky', 'seductive', 'playful', 'sassy', 'young', 'smooth'], speed: 0.96,
    describe: 'Nyx Calder, a racer in her late twenties who prefers to race after sundown. A smoky, low, teasing voice with a mischievous edge, unhurried and amused.',
    sample: 'Nyx Calder. I do my best driving after dark, when everyone else gets careful. Too slow, sweetheart, the sun is going down on you. Oh, you want to play? Fine. Try to keep up.',
  },
  celeste: {
    name: 'Celeste Arden', gender: 'female', age: ['young'], accent: ['american', 'british', 'transatlantic', 'swedish'],
    words: ['calm', 'soft', 'clear', 'gentle', 'young', 'pleasant'], speed: 0.97,
    describe: 'Celeste Arden, a rookie racer and former test pilot in her early twenties. A calm, precise, quietly confident voice, very even, as if reading out flight checks.',
    sample: 'Celeste Arden, test pilot, first season on the world tour. Smooth is fast. Brake, turn, commit, and let the car settle. Try it sometime. Really, was that necessary? I will see you at the finish.',
  },
  dario: {
    name: 'Dario Venn', gender: 'male', age: ['young', 'middle'], accent: ['italian'],
    words: ['charming', 'expressive', 'energetic', 'confident', 'casual', 'warm'], speed: 1.04,
    describe: 'Dario Venn, a flamboyant racing showman in his early thirties from a Mediterranean harbour town, with an Italian accent. Charming, theatrical and quick to laugh.',
    sample: 'Ciao! Dario Venn, the pride of my harbour town. Why overtake when you can slide past with style? See you at the finish, my friend. Hey! Watch the bodywork, this paint is older than you!',
  },
  rook: {
    name: 'Hollis Rook', gender: 'male', age: ['middle', 'old'], accent: ['american'],
    words: ['gruff', 'gravelly', 'blunt', 'rough', 'deep', 'seasoned'], speed: 0.98,
    describe: 'Hollis Rook, a gruff veteran racing driver in his fifties. Low, gravelly, no-nonsense and blunt over team radio.',
    sample: 'Hollis Rook. Keep your elbows out and stay off my bumper. I did not come all this way to look at your tail lights.',
  },
  pia: {
    name: 'Pia Okafor', gender: 'female', age: ['young'], accent: ['british'],
    words: ['bright', 'energetic', 'youthful', 'cheerful', 'quick', 'warm'], speed: 1.06,
    describe: 'Pia Okafor, an upbeat nineteen-year-old British-Nigerian rally driver. Quick, bright and fearless, grinning as she slides through corners.',
    sample: 'Pia Okafor, flat out and sideways! Love this mud, love this road. Catch me on the next jump if you can!',
  },
};

// Delivery directions for models that read audio tags (Eleven v3 and v4). They never reach the
// subtitles: the game shows the plain line. Scoped city/route/event groups inherit their base
// group's tag dynamically from CITIES.
export const TAG_MODELS = /^eleven_v(3|4)/;
export const DELIVERY: Record<string, string> = {
  glideClean: 'excited', lead: 'excited', win: 'excited', win_sunset: 'excited', finalLap: 'excited',
  podium: 'happy', respawn: 'calm', lostLead: 'calm', finish: 'calm', gateRefused: 'sighs',
  gateAhead: 'excited', rampAhead: 'calm', boostFull: 'excited', launch: 'excited', landPerfect: 'excited',
  ring: 'happy', careerWin: 'excited', careerRetry: 'calm', demoOffer: 'calm', unlockCar: 'happy',
  ttStart: 'calm', ttBest: 'happy',
  passed_mags: 'sarcastic', passed_nyx: 'mischievously', passed_dario: 'laughs', passed_celeste: 'calm',
  passed_rook: 'annoyed', passed_pia: 'happy',
  bump_mags: 'annoyed', bump_nyx: 'mischievously', bump_dario: 'annoyed', bump_celeste: 'sighs',
  bump_rook: 'annoyed', bump_pia: 'excited',
  flight_mags: 'sarcastic', flight_nyx: 'mischievously', flight_dario: 'laughs', flight_celeste: 'calm',
  flight_rook: 'excited', flight_pia: 'happy',
};

interface Cast { voice_id: string; voice_name: string; how: 'chosen' | 'named' | 'designed' | 'matched' }
interface Voice { voice_id: string; name?: string; category?: string; description?: string | null; labels?: Record<string, string> | null }

export type ScopedRadioLine = RadioLine & { group: string; baseGroup: string; tag: string; sent: string };

export function cityScopes(cities: CityDef[] = CITIES): string[] {
  // the scopes main.ts adds itself: a win at sunset, a gate refused on angle
  const scopes = new Set<string>(['sunset', 'angle']);
  for (const c of cities) {
    scopes.add(c.id);
    for (const r of Object.keys(c.routes)) scopes.add(r);
    for (const e of c.events) scopes.add(e.id);
  }
  return [...scopes].sort((a, b) => b.length - a.length);
}

export function baseRadioGroup(group: string, cities: CityDef[] = CITIES): string {
  if (DELIVERY[group]) return group;
  for (const scope of cityScopes(cities)) {
    const suffix = `_${scope}`;
    if (group.endsWith(suffix)) return group.slice(0, -suffix.length);
  }
  return group;
}

export function deliveryTagFor(group: string, model = DEFAULT_MODEL, cities: CityDef[] = CITIES): string {
  if (!TAG_MODELS.test(model)) return '';
  const direct = DELIVERY[group];
  if (direct) return `[${direct}] `;
  const base = baseRadioGroup(group, cities);
  return DELIVERY[base] ? `[${DELIVERY[base]}] ` : '';
}

export function planVoiceJobs(opts: {
  cities?: CityDef[];
  radio?: Record<string, RadioLine[]>;
  only?: Set<string> | null;
  model?: string;
} = {}): { lines: ScopedRadioLine[]; wanted: ScopedRadioLine[]; speakers: string[]; model: string } {
  const cities = opts.cities ?? CITIES;
  const radio: Record<string, RadioLine[]> = opts.radio ?? (opts.cities
    ? Object.assign({}, RADIO, ...cities.map((c) => c.radio)) as Record<string, RadioLine[]>
    : RADIO);
  const model = opts.model ?? DEFAULT_MODEL;
  const lines: ScopedRadioLine[] = Object.entries(radio).flatMap(([group, ls]) =>
    ls.map((l) => {
      const baseGroup = baseRadioGroup(group, cities);
      const tag = deliveryTagFor(group, model, cities);
      return { ...l, group, baseGroup, tag, sent: `${tag}${l.text}` };
    }),
  );
  const speakers = [...new Set(lines.map((l) => l.who))];
  for (const who of speakers) if (!BRIEFS[who]) throw new Error(`No casting brief for speaker "${who}" in scripts/gen-voice.ts`);
  const wanted = lines.filter((l) => !opts.only || opts.only.has(l.id) || opts.only.has(l.who));
  return { lines, wanted, speakers, model };
}

export type VoiceCast = Cast;
const CAST_HOW: Cast['how'][] = ['chosen', 'named', 'designed', 'matched'];

/** A run refused before anything was sent (exit 2). */
export class Refused extends Error {}
/** ElevenLabs refused the model: the run stops, and never switches to another model. */
export class ModelRefusedError extends Error {}
/** The account ran out of credits: the run stops. */
export class OutOfCreditsError extends Error {}
/** A running total that would pass --max-credits: no more lines are started. */
export class CapReached extends Error {}

const rel = (p: string) => path.relative(ROOT, p);
const fmt = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 1 });

/** Everything gen-voice takes (parseArgs refuses anything else). */
export const VOICE_ARGS: ArgSpec = {
  script: 'gen:voice',
  flags: ['dry-run', 'force', 'all', 'design', 'match', 'list-voices'],
  values: ['model', 'only', 'concurrency', 'max-credits'],
};

/** Options `npm run gen:voice` kept for itself: `npm run gen:voice --dry-run` hides --dry-run from
 *  this script and leaves npm_config_dry_run=true, so the run would NOT be a dry run. Checked before
 *  anything else. (--only leaves no trace at all: a real run must say --all or --only, which
 *  catches that one.) */
export function npmAteOptions(env: NodeJS.ProcessEnv = process.env): string[] {
  return npmKeptOptions(env, [...VOICE_ARGS.flags, ...VOICE_ARGS.values]);
}

const unknownModel = (model: string) =>
  `Unknown model ${model}. gen-voice knows ${joinList(Object.keys(CREDITS_PER_CHAR))}; a new one goes in CREDITS_PER_CHAR `
  + '(scripts/gen-voice.ts) with its character_cost_multiplier from ElevenLabs\' model list.';

/** scripts/sponsor/voices.json: the voice each speaker speaks with. No file: nobody is cast. A file
 *  that isn't JSON, or an entry with no voice_id or voice_name, is refused: treating it as empty
 *  would quietly cast other voices. */
export function readCast(file = CAST_FILE): Record<string, Cast> {
  let raw: string;
  try {
    raw = fs.readFileSync(file, 'utf8');
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return {};
    throw e;
  }
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch (e) {
    throw new Refused(`${rel(file)} isn't valid JSON (${(e as Error).message}). Fix it first: a broken cast would pick other voices.`);
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Refused(`${rel(file)} must map each speaker to { "voice_id", "voice_name", "how" }.`);
  }
  const out: Record<string, Cast> = {};
  for (const [who, c] of Object.entries(data as Record<string, Partial<Cast> | null>)) {
    if (!c || typeof c.voice_id !== 'string' || !c.voice_id.trim() || typeof c.voice_name !== 'string' || !c.voice_name.trim()) {
      throw new Refused(`${rel(file)}: ${who} needs a voice_id and a voice_name.`);
    }
    const how = c.how ?? 'chosen';
    if (!CAST_HOW.includes(how)) throw new Refused(`${rel(file)}: ${who}'s "how" is ${JSON.stringify(c.how)}; it is one of ${CAST_HOW.join(', ')}.`);
    out[who] = { voice_id: c.voice_id, voice_name: c.voice_name, how };
  }
  return out;
}
const writeCast = (c: Record<string, Cast>) => fs.writeFileSync(CAST_FILE, JSON.stringify(c, null, 2) + '\n');

/** scripts/sponsor/voice-takes.json: { "dario_pass_1": 2 } gives that line its second take (a new
 *  seed). Take 1, the first recording, needs no entry. No file: {}. Anything else that isn't a
 *  whole number from 1 is refused. */
export function readTakes(file = TAKES_FILE): Record<string, number> {
  let raw: string;
  try {
    raw = fs.readFileSync(file, 'utf8');
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return {};
    throw e;
  }
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch (e) {
    throw new Refused(`${rel(file)} isn't valid JSON (${(e as Error).message}).`);
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Refused(`${rel(file)} must be an object such as { "dario_pass_1": 2 }.`);
  for (const [id, n] of Object.entries(data)) {
    if (!Number.isInteger(n) || (n as number) < 1) throw new Refused(`${rel(file)}: ${id}'s take is ${JSON.stringify(n)}; a take is a whole number from 1.`);
  }
  return data as Record<string, number>;
}

export const seedOf = (s: string) => parseInt(sha1(s).slice(0, 8), 16);
/** The seed a line is sent with. Take 1 keeps the seed it always had. The same text, voice,
 *  settings and seed give the same audio (and bill it again), so a retake needs a new take. */
export const seedFor = (id: string, take = 1) => seedOf(take > 1 ? `${id}#${take}` : id);
export const fileOf = (id: string) => `voice/${id}.mp3`;

/** voice_settings sent. Eleven v3/v4 take their delivery from the audio tags and can't use style or
 *  speaker boost (GET /v1/models: can_use_style and can_use_speaker_boost false); speed is left out
 *  too, so the pilot hears each voice at its own pace. eleven_multilingual_v2 keeps the brief's
 *  full set; the v2.5 models can't use style or speaker boost either, so they get the speed only. */
export function voiceSettings(model: string, who: string): Record<string, number | boolean> {
  const base = { stability: 0.5, similarity_boost: 0.75 };
  if (TAG_MODELS.test(model)) return base;
  if (model === 'eleven_multilingual_v2') return { ...base, style: 0, use_speaker_boost: true, speed: BRIEFS[who].speed };
  return { ...base, speed: BRIEFS[who].speed };
}

/** Everything that decides a line's audio. A change to any of it is a new recording, billed again. */
export function lineHash(p: { sent: string; voiceId: string; model: string; settings: object; seed: number }): string {
  return sha1(JSON.stringify({ text: p.sent, voice: p.voiceId, model: p.model, settings: p.settings, seed: p.seed, format: FORMAT }));
}

/** ElevenLabs' refusals in plain words; never a reason to try another model. */
export function classify(e: unknown, model: string): unknown {
  if (!(e instanceof ApiError)) return e;
  const said = e.body ? ` ElevenLabs said: ${e.body.replace(/\s+/g, ' ').slice(0, 300)}` : '';
  if (e.status === 402 || /quota|credit/i.test(e.body)) {
    return new OutOfCreditsError(`ElevenLabs says the account doesn't have the credits for this line (${e.status}). The run stopped; no more lines were sent.${said}`);
  }
  if ([400, 404, 422].includes(e.status) && /model/i.test(e.body)) {
    return new ModelRefusedError(`ElevenLabs won't take model ${model} (${e.status}). The run stopped: gen-voice never switches to another model.${said}`);
  }
  return e;
}

/** --only's names (line ids, speaker ids or names, any letter case) → what they match, and the
 *  names that match nothing. A speaker counts only if it has lines. */
export function resolveOnly(names: Set<string> | null, lines: RadioLine[]): { only: Set<string> | null; unknown: string[] } {
  if (!names) return { only: null, unknown: [] };
  const ids = new Map(lines.map((l) => [l.id.toLowerCase(), l.id]));
  const who = new Map<string, string>();
  for (const l of lines) {
    who.set(l.who.toLowerCase(), l.who);
    if (SPEAKERS[l.who]) who.set(SPEAKERS[l.who].toLowerCase(), l.who);
  }
  const only = new Set<string>(), unknown: string[] = [];
  for (const n of names) {
    const hit = ids.get(n.toLowerCase()) ?? who.get(n.toLowerCase());
    if (hit) only.add(hit);
    else unknown.push(n);
  }
  return { only, unknown };
}

/** + new; ~ made before and billed again (why says what changed); = up to date; k a file this
 *  script didn't make (kept: --force replaces it); ! --force; ? no voice chosen for its speaker. */
export type LineState = '+' | '~' | '=' | 'k' | '!' | '?';
/** The states that send a request. '?' counts: once its speaker is cast, the line is made. */
export const SENDS: ReadonlySet<LineState> = new Set<LineState>(['+', '~', '!', '?']);

export interface PlannedLine {
  line: ScopedRadioLine;
  state: LineState;
  why: string;
  /** null until the speaker has a voice */
  hash: string | null;
  seed: number;
  take: number;
  settings: Record<string, number | boolean>;
  /** whether its file is in public/voice/ */
  exists: boolean;
  /** characters sent (the delivery tag included), and their credits: exact, and rounded up as if
   *  each request rounds up */
  chars: number;
  credits: number;
  creditsMax: number;
}

export interface BakePlan {
  rows: PlannedLine[];
  /** lines that would be sent */
  toMake: number;
  /** of those, remakes of files this script made before (billed again) */
  rebilled: number;
  chars: number;
  credits: number;
  creditsMax: number;
}

/** What a run would send, line by line: the one plan behind both the dry run and the real run. */
export function planBake(o: {
  wanted: ScopedRadioLine[]; cast: Record<string, Cast>; model: string; log: ToolLog;
  takes: Record<string, number>; force: boolean; exists: (rel: string) => boolean;
}): BakePlan {
  const rate = CREDITS_PER_CHAR[o.model];
  if (rate === undefined) throw new Refused(unknownModel(o.model));
  const rows = o.wanted.map((line): PlannedLine => {
    const take = o.takes[line.id] ?? 1;
    const seed = seedFor(line.id, take);
    const settings = voiceSettings(o.model, line.who);
    const chars = [...line.sent].length;
    const c = o.cast[line.who];
    const hash = c ? lineHash({ sent: line.sent, voiceId: c.voice_id, model: o.model, settings, seed }) : null;
    const exists = o.exists(fileOf(line.id));
    const e = o.log.items[line.id];
    let state: LineState, why = '';
    if (!c) [state, why] = ['?', `no voice chosen for ${SPEAKERS[line.who] ?? line.who} in scripts/sponsor/voices.json`];
    else if (o.force) [state, why] = ['!', e ? '--force: made before, billed again' : '--force'];
    else if (exists && e?.hash === hash) state = '=';
    else if (e) [state, why] = ['~', exists ? changed(e, { sent: line.sent, voiceId: c.voice_id, model: o.model, settings, seed, take }) : 'its file is gone'];
    else if (exists) [state, why] = ['k', 'a file this script didn\'t make: kept (--force replaces it)'];
    else state = '+';
    return { line, state, why, hash, seed, take, settings, exists, chars, credits: chars * rate, creditsMax: Math.ceil(chars * rate) };
  });
  const sent = rows.filter((r) => SENDS.has(r.state));
  const sum = (k: 'chars' | 'credits' | 'creditsMax') => sent.reduce((n, r) => n + r[k], 0);
  return {
    rows,
    toMake: sent.length,
    rebilled: sent.filter((r) => r.state === '~' || (r.state === '!' && o.log.items[r.line.id])).length,
    chars: sum('chars'),
    credits: sum('credits'),
    creditsMax: sum('creditsMax'),
  };
}

/** Why a line made before is made again: the first thing that differs from its log entry. */
function changed(e: LogEntry, now: { sent: string; voiceId: string; model: string; settings: object; seed: number; take: number }): string {
  if (e.sent !== now.sent) return 'the text or its tag changed';
  if (e.voice_id !== now.voiceId) return 'another voice';
  if (e.model !== now.model) return `made with ${e.model}`;
  if (e.settings === undefined || e.seed === undefined || e.format === undefined) return 'made by an older gen-voice';
  if (JSON.stringify(e.settings) !== JSON.stringify(now.settings)) return 'other voice settings';
  if (e.seed !== now.seed) return (typeof e.take === 'number' ? e.take : 1) !== now.take ? 'a new take' : 'another seed';
  if (e.format !== FORMAT) return 'another format';
  return 'made by an older gen-voice';
}

/** The dry run's report: per speaker, then per line, then the totals. Sends nothing. */
export function describePlan(o: {
  plan: BakePlan; lines: ScopedRadioLine[]; speakers: string[]; cast: Record<string, Cast>; model: string;
  strayTakes?: string[]; cap?: number; match?: boolean; design?: boolean;
}): string {
  const { plan, model } = o;
  const rate = CREDITS_PER_CHAR[model];
  const out = ['', `Driftwing GP team radio: ${o.lines.length} lines from ${o.speakers.length} speakers; model ${model}, ${fmt(rate)} credits a character.`, ''];
  for (const who of o.speakers) {
    const mine = plan.rows.filter((r) => r.line.who === who);
    if (!mine.length) continue;
    const send = mine.filter((r) => SENDS.has(r.state));
    const chars = send.reduce((n, r) => n + r.chars, 0), credits = send.reduce((n, r) => n + r.credits, 0);
    const c = o.cast[who];
    const voice = c ? `${c.voice_name} (${c.how})`
      : o.design ? 'none chosen: to be designed from the brief'
      : o.match ? 'none chosen: to be matched from your voices'
      : 'none chosen in scripts/sponsor/voices.json';
    out.push(`  ${BRIEFS[who].name.padEnd(22)} ${String(mine.length).padStart(3)} lines, ${String(mine.filter((r) => r.exists).length).padStart(3)} made;`
      + ` to send ${fmt(chars).padStart(6)} characters = ${fmt(credits).padStart(6)} credits; voice: ${voice}`);
    for (const r of mine) {
      // a ? line's reason is in the speaker's row above
      const note = r.why && r.state !== '?' ? `  (${r.state === '~' ? 're-billed: ' : ''}${r.why})` : '';
      out.push(`      ${r.state} ${r.line.id.padEnd(26)} ${r.line.sent}${note}`);
    }
  }
  out.push('');
  if (!plan.toMake) out.push('Would make nothing: every line asked for is up to date.');
  else {
    out.push(`Would make ${plan.toMake} file${plan.toMake > 1 ? 's' : ''}: ${fmt(plan.chars)} characters sent = ${fmt(plan.credits)} credits on ${model}`
      + ` (${fmt(rate)} a character; at most ${fmt(plan.creditsMax)} if each request rounds up).`);
    out.push(`${plan.rebilled} of them ${plan.rebilled === 1 ? 'is a re-billed remake' : 'are re-billed remakes'} of files already made.`);
  }
  const uncast = o.speakers.filter((w) => !o.cast[w] && plan.rows.some((r) => r.line.who === w));
  if (uncast.length) {
    out.push(o.design ? `Would design ${uncast.length} new voice${uncast.length > 1 ? 's' : ''} first (each costs credits of its own, not counted here).`
      : o.match ? `Would pick a voice for ${joinList(uncast.map((w) => BRIEFS[w].name))} from your ElevenLabs voices first.`
      : `A real run refuses: no voice is chosen for ${joinList(uncast.map((w) => BRIEFS[w].name))} (add one to scripts/sponsor/voices.json).`);
  }
  if (o.cap !== undefined) {
    out.push(plan.creditsMax <= o.cap ? `--max-credits ${fmt(o.cap)}: the plan fits (it needs up to ${fmt(plan.creditsMax)}).`
      : `--max-credits ${fmt(o.cap)}: too low, a real run would be refused (it needs up to ${fmt(plan.creditsMax)}).`);
  }
  for (const id of o.strayTakes ?? []) out.push(`Warning: scripts/sponsor/voice-takes.json names ${id}, which is no radio line (a real run refuses this).`);
  out.push('+ new, ~ made before and billed again, = up to date, k kept (a file this script didn\'t make), ! --force, ? no voice chosen.');
  out.push('Nothing was sent: this was a dry run.', '');
  return out.join('\n');
}

async function listVoices(key: string): Promise<Voice[]> {
  const out: Voice[] = [];
  try {
    let token = '';
    for (let page = 0; page < 30; page++) {
      const url = new URL('/v2/voices', API);
      url.searchParams.set('page_size', '100');
      if (token) url.searchParams.set('next_page_token', token);
      const res = await request(url.toString(), { service: 'ElevenLabs', headers: { 'xi-api-key': key } });
      const j = (await res.json()) as { voices?: Voice[]; has_more?: boolean; next_page_token?: string };
      out.push(...(j.voices ?? []));
      if (!j.has_more || !j.next_page_token) break;
      token = j.next_page_token;
    }
  } catch (e) {
    if (!(e instanceof ApiError) || e.status === 401) throw e;
  }
  if (out.length) return out;
  const res = await request(`${API}/v1/voices`, { service: 'ElevenLabs', headers: { 'xi-api-key': key } });
  return ((await res.json()) as { voices?: Voice[] }).voices ?? [];
}

const named = (v: Voice, who: string) => new RegExp(`\\b(${who}|${SPEAKERS[who]})\\b`, 'i').test(v.name ?? '');

function score(v: Voice, b: Brief): number {
  const L: Record<string, string> = {};
  for (const [k, x] of Object.entries(v.labels ?? {})) L[k.toLowerCase()] = String(x).toLowerCase();
  if (L.gender && L.gender !== b.gender) return -Infinity;
  let s = L.gender ? 5 : -3;
  if (b.accent.some((a) => (L.accent ?? '').includes(a))) s += 3;
  if (b.age.some((a) => (L.age ?? '').includes(a))) s += 2;
  const text = `${L.descriptive ?? ''} ${L.description ?? ''} ${L.use_case ?? ''} ${v.description ?? ''}`.toLowerCase();
  for (const w of b.words) if (text.includes(w)) s += 1;
  if (v.category === 'premade') s += 0.5;
  return s;
}

async function design(key: string, who: string): Promise<Cast> {
  const b = BRIEFS[who];
  console.log(`  Designing a voice for ${b.name}…`);
  const res = await request(`${API}/v1/text-to-voice/design?output_format=${FORMAT}`, {
    service: 'ElevenLabs', method: 'POST',
    headers: { 'xi-api-key': key, 'content-type': 'application/json' },
    body: JSON.stringify({ voice_description: b.describe, model_id: DESIGN_MODEL, text: b.sample, seed: seedOf(`design/${who}`) }),
  });
  const j = (await res.json()) as { previews?: { generated_voice_id: string; audio_base_64: string }[] };
  const previews = j.previews ?? [];
  if (!previews.length) throw new Error(`ElevenLabs designed no previews for ${b.name}.`);
  fs.mkdirSync(PREVIEW_DIR, { recursive: true });
  previews.forEach((p, i) => fs.writeFileSync(path.join(PREVIEW_DIR, `${who}-${i + 1}.mp3`), Buffer.from(p.audio_base_64, 'base64')));
  const voiceName = `Driftwing ${SPEAKERS[who]}`;
  const saved = await request(`${API}/v1/text-to-voice`, {
    service: 'ElevenLabs', method: 'POST',
    headers: { 'xi-api-key': key, 'content-type': 'application/json' },
    body: JSON.stringify({
      voice_name: voiceName, voice_description: b.describe, generated_voice_id: previews[0].generated_voice_id,
      labels: { project: 'driftwing-gp', character: who },
    }),
  });
  const v = (await saved.json()) as { voice_id?: string };
  if (!v.voice_id) throw new Error(`ElevenLabs didn't return a voice id for ${b.name}.`);
  console.log(`    saved as "${voiceName}"; the ${previews.length} previews are in gen-raw/voice-design/ (the first was used).`);
  return { voice_id: v.voice_id, voice_name: voiceName, how: 'designed' };
}

/** Voices for speakers voices.json doesn't cast (only with --match or --design): a voice in the
 *  account named after the character first, then a designed or the best-matching one. */
async function castAll(key: string, need: string[], how: { design: boolean; match: boolean }): Promise<Record<string, Cast>> {
  const cast = readCast();
  need = need.filter((w) => !cast[w]);
  if (!need.length) return cast;
  const voices = await listVoices(key);
  const taken = new Set(Object.values(cast).map((c) => c.voice_id));
  for (const who of need) {
    const mine = voices.find((v) => named(v, who) && !taken.has(v.voice_id));
    if (mine) cast[who] = { voice_id: mine.voice_id, voice_name: mine.name ?? mine.voice_id, how: 'named' };
    else if (how.design) cast[who] = await design(key, who);
    else if (how.match) {
      const best = voices.filter((v) => !taken.has(v.voice_id)).map((v) => ({ v, s: score(v, BRIEFS[who]) })).filter((x) => x.s > -Infinity).sort((a, b) => b.s - a.s)[0];
      if (!best) throw new Error(`No unused ${BRIEFS[who].gender} voice in your ElevenLabs account for ${BRIEFS[who].name}. Run with --design, or add a voice id to scripts/sponsor/voices.json.`);
      cast[who] = { voice_id: best.v.voice_id, voice_name: best.v.name ?? best.v.voice_id, how: 'matched' };
    } else throw new Refused(`No voice chosen for ${BRIEFS[who].name} in scripts/sponsor/voices.json.`);
    taken.add(cast[who].voice_id);
    console.log(`  ${BRIEFS[who].name}: ${cast[who].voice_name} (${cast[who].how})`);
    writeCast(cast);
  }
  return cast;
}

const isMp3 = (b: Uint8Array) => (b[0] === 0x49 && b[1] === 0x44 && b[2] === 0x33) || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0);

/** Where a bake reads and writes (public/ and sponsor-log/ on disk; in memory in the tests). */
export interface VoiceIO {
  exists(rel: string): boolean;
  write(rel: string, data: Uint8Array | string): number;
  list(dir: string): string[];
  readLog(): ToolLog;
  writeLog(log: ToolLog): void;
}

export const DISK: VoiceIO = {
  exists: existsPublic,
  write: writePublic,
  list: (dir) => {
    try { return fs.readdirSync(path.join(PUBLIC, dir)); } catch { return []; }
  },
  readLog: () => readLog('voice', 'ElevenLabs'),
  writeLog,
};

/** Make the plan's lines that send (+ ~ !), `concurrency` at a time. The first refusal stops it:
 *  ElevenLabs refusing the model (ModelRefusedError, never a switch to another model), the account
 *  out of credits (OutOfCreditsError), or a running total that would pass maxCredits. Requests
 *  already in flight finish and are kept. voice/index.json is written however it ends. */
export async function bakeVoices(o: {
  lines: ScopedRadioLine[]; plan: PlannedLine[]; cast: Record<string, Cast>; model: string;
  key: string; maxCredits: number; concurrency: number; say?: (s: string) => void;
}, io: VoiceIO = DISK): Promise<{ made: number; kept: number; bytes: number; credits: number }> {
  const say = o.say ?? ((s: string) => console.log(s));
  const todo = o.plan.filter((r) => SENDS.has(r.state));
  const uncast = todo.filter((r) => !r.hash || !o.cast[r.line.who]);
  if (uncast.length) throw new Refused(`No voice for ${joinList([...new Set(uncast.map((r) => r.line.who))])}: cast them and plan again.`);
  const log = io.readLog();
  const kept = o.plan.length - todo.length;
  let made = 0, bytes = 0, credits = 0;
  for (const r of o.plan) if (r.state === 'k') say(`  ${r.line.id}: keeping the file already in public/ (not made by this script; --force replaces it)`);
  try {
    if (todo.length) say(`\nSpeaking ${todo.length} line${todo.length > 1 ? 's' : ''} with ${o.model}:`);
    await pool(todo, o.concurrency, async (r) => {
      if (credits + r.creditsMax > o.maxCredits) throw new CapReached(`The next line would take this run past --max-credits ${fmt(o.maxCredits)}, so it stopped there.`);
      credits += r.creditsMax;
      const c = o.cast[r.line.who];
      let res: Response;
      try {
        res = await request(`${API}/v1/text-to-speech/${encodeURIComponent(c.voice_id)}?output_format=${FORMAT}`, {
          service: 'ElevenLabs', method: 'POST',
          headers: { 'xi-api-key': o.key, 'content-type': 'application/json', accept: 'audio/mpeg' },
          body: JSON.stringify({ text: r.line.sent, model_id: o.model, voice_settings: r.settings, seed: r.seed }),
        });
      } catch (e) {
        throw classify(e, o.model);
      }
      const audio = new Uint8Array(await res.arrayBuffer());
      if (audio.length < 1000 || !isMp3(audio)) throw new Error(`ElevenLabs sent back something that isn't an MP3 for ${r.line.id} (${audio.length} bytes).`);
      const file = fileOf(r.line.id);
      const size = io.write(file, audio);
      log.items[r.line.id] = {
        hash: r.hash!, file, bytes: size, date: new Date().toISOString(), speaker: r.line.who, text: r.line.text, sent: r.line.sent,
        model: o.model, voice: c.voice_name, voice_id: c.voice_id, cast: c.how, settings: r.settings, seed: r.seed, take: r.take,
        format: FORMAT, credits: r.creditsMax,
      };
      io.writeLog(log);
      made++;
      bytes += size;
      say(`  ${r.line.id.padEnd(26)} ${kb(size).padStart(6)}  ${BRIEFS[r.line.who].name}: ${r.line.text}`);
    });
  } finally {
    // the game reads this list before fetching any voice file, so a stopped run's files count too
    const ids = o.lines.map((l) => l.id).filter((id) => io.exists(fileOf(id))).sort();
    io.write('voice/index.json', JSON.stringify(ids) + '\n');
    const stale = io.list('voice').filter((f) => f.endsWith('.mp3') && !o.lines.some((l) => `${l.id}.mp3` === f));
    say(`\nMade ${made} (${kb(bytes)}), kept ${kept}. public/voice/index.json lists ${ids.length} of ${o.lines.length} lines.`);
    if (stale.length) say(`Not used by any line any more (delete them if you like): ${stale.join(', ')}`);
  }
  return { made, kept, bytes, credits };
}

/** The account's credits left (a free, read-only GET), or null if they can't be read. */
async function creditsLeft(key: string, say: (s: string) => void): Promise<number | null> {
  try {
    const res = await request(`${API}/v1/user/subscription`, { service: 'ElevenLabs', headers: { 'xi-api-key': key }, tries: 2, timeoutMs: 30_000 });
    const j = (await res.json()) as { character_count?: unknown; character_limit?: unknown };
    if (typeof j.character_count === 'number' && typeof j.character_limit === 'number') return j.character_limit - j.character_count;
    say('  The account\'s answer had no credit numbers in it.');
  } catch (e) {
    say(`  Couldn't read the account's credits (${(e as Error).message}).`);
  }
  return null;
}

/** Before a real run sends anything: the account's credits left, refused if the plan needs more.
 *  null if they can't be read: the run goes on, and --max-credits still caps it. */
export async function preflight(key: string, needs: number, say: (s: string) => void = (s) => console.log(s)): Promise<number | null> {
  const left = await creditsLeft(key, say);
  if (left === null) {
    say('Going on without it: --max-credits still caps this run.');
    return null;
  }
  say(`The account has ${fmt(left)} credits left.`);
  if (needs > left) throw new Refused(`The account has ${fmt(left)} credits left; this run needs up to ${fmt(needs)}.`);
  return left;
}

function numberOption(values: Map<string, string>, name: string, ok: (n: number) => boolean): number | undefined {
  const v = values.get(name);
  if (v === undefined) return undefined;
  const n = Number(v.replace(/[,_]/g, ''));
  if (!Number.isFinite(n) || !ok(n)) throw new ArgError(`--${name} ${v}: that isn't a number this option can take.`);
  return n;
}

export async function main(argv = process.argv.slice(2), env: NodeJS.ProcessEnv = process.env): Promise<void> {
  // before anything else: npm may have kept --dry-run (and the rest) for itself
  const ate = npmAteOptions(env);
  if (ate.length) throw new Refused(npmKeptMessage(ate, env));
  const args = parseArgs(argv, VOICE_ARGS);
  const model = args.values.get('model') ?? DEFAULT_MODEL;
  if (CREDITS_PER_CHAR[model] === undefined) throw new Refused(unknownModel(model));
  const cap = numberOption(args.values, 'max-credits', (n) => n > 0);
  const concurrency = numberOption(args.values, 'concurrency', (n) => Number.isInteger(n) && n >= 1 && n <= 8) ?? 2;
  const { only, unknown } = resolveOnly(args.only, planVoiceJobs({ model }).lines);
  if (unknown.length) throw new Refused(`--only: no radio line or speaker is called ${joinList(unknown.map((n) => `"${n}"`))}. The dry run lists every line id.`);
  if (only && !only.size) throw new Refused('--only names nothing: give line ids or speakers, e.g. --only tess_start_1,mags.');
  const { lines, wanted, speakers } = planVoiceJobs({ only, model });
  const takes = readTakes();
  const strayTakes = Object.keys(takes).filter((id) => !lines.some((l) => l.id === id));
  const match = args.flags.has('match'), design = args.flags.has('design');
  let cast = readCast();
  const plan = () => planBake({ wanted, cast, model, log: readLog('voice', 'ElevenLabs'), takes, force: args.force, exists: existsPublic });

  if (args.dryRun) {
    console.log(describePlan({ plan: plan(), lines, speakers, cast, model, strayTakes, cap, match, design }));
    return;
  }
  if (args.flags.has('list-voices')) {
    const key = requireKey(['ELEVENLABS_API_KEY', 'ELEVEN_API_KEY'], 'ElevenLabs');
    for (const v of await listVoices(key)) console.log(`${v.voice_id}  ${(v.name ?? '').padEnd(28)} ${(v.category ?? '').padEnd(12)} ${JSON.stringify(v.labels ?? {})}`);
    return;
  }

  // a real run says what to make and how much it may spend
  const all = args.flags.has('all');
  if (all && args.only) throw new Refused('Give --all or --only, not both.');
  if (!all && !args.only) {
    throw new Refused('Say what to make: --all for every line, or --only with line ids or speakers (e.g. --only tess_start_1,mags). '
      + 'Run with --dry-run first to see the plan and its cost.');
  }
  if (cap === undefined) throw new Refused('Say the most credits this run may use, e.g. --max-credits 150. The dry run prints what the plan needs.');
  if (strayTakes.length) throw new Refused(`scripts/sponsor/voice-takes.json names ${joinList(strayTakes)}, which ${strayTakes.length > 1 ? 'are' : 'is'} no radio line. Fix it first.`);
  const uncast = speakers.filter((w) => !cast[w] && wanted.some((l) => l.who === w));
  if (uncast.length && !match && !design) {
    throw new Refused(`No voice chosen for ${joinList(uncast.map((w) => BRIEFS[w].name))} in scripts/sponsor/voices.json. Add one there, `
      + 'or run with --match (the best match from your voices) or --design (a new voice from the brief: costs credits of its own).');
  }
  let p = plan();
  if (p.creditsMax > cap) {
    throw new Refused(`This run needs up to ${fmt(p.creditsMax)} credits (${p.toMake} lines, ${fmt(p.chars)} characters on ${model}), over --max-credits ${fmt(cap)}.`);
  }
  if (!p.toMake) {
    console.log('Nothing to make: every line asked for is up to date.');
    await bakeVoices({ lines, plan: p.rows, cast, model, key: '', maxCredits: cap, concurrency });
    return;
  }
  const key = requireKey(['ELEVENLABS_API_KEY', 'ELEVEN_API_KEY'], 'ElevenLabs');
  console.log(`Plan: ${p.toMake} lines, ${fmt(p.chars)} characters, up to ${fmt(p.creditsMax)} credits on ${model} (--max-credits ${fmt(cap)}).`);
  const before = await preflight(key, p.creditsMax);
  if (uncast.length) {
    console.log('Casting:');
    cast = await castAll(key, uncast, { design, match });
    p = plan();
  }
  try {
    await bakeVoices({ lines, plan: p.rows, cast, model, key, maxCredits: cap, concurrency });
  } finally {
    const after = before === null ? null : await creditsLeft(key, (s) => console.log(s));
    if (before !== null && after !== null) {
      const used = before - after;
      console.log(`This run used ${fmt(used)} credits (planned up to ${fmt(p.creditsMax)} for all ${p.toMake} lines).`);
      if (used > p.creditsMax * 1.05 + 1) console.log('Warning: that is more than planned. Check the account\'s usage page before the next run.');
    }
  }
}

if (isMain(import.meta.url)) {
  main().catch((e) => {
    if (e instanceof Refused || e instanceof ArgError) {
      console.error(`\n${e.message}${/Nothing was sent/.test(e.message) ? '' : '\nNothing was sent.'}\n`);
      process.exit(2);
    }
    console.error('\nVoice generation stopped:');
    report(e);
    process.exit(1);
  });
}
