// Bakes Driftwing GP's team radio into public/voice/<id>.mp3 with ElevenLabs, ahead of time.
// The game never calls ElevenLabs: it plays these files when they exist and shows the same
// lines as subtitles either way (src/game/radio.ts holds the lines).
//
//   npm run gen:voice -- --dry-run              what would be made; needs no key
//   ELEVENLABS_API_KEY=… npm run gen:voice      make the missing or changed lines
//
// Options: --design (design each uncast character's voice from their brief, below),
// --only tess,mags_pass_1 (speakers or line ids), --force (remake), --list-voices,
// --model <id> (default eleven_v4), --concurrency <n> (default 2).
//
// Casting, in order: scripts/sponsor/voices.json (edit it to choose a voice by id); a voice
// in your ElevenLabs account named after the character (e.g. "Driftwing Tess"); with
// --design, a new voice designed from the brief; otherwise the best match from your voices.

import fs from 'node:fs';
import path from 'node:path';
import { CITIES } from '../src/cities';
import type { CityDef } from '../src/cities/types';
import { RADIO, SPEAKERS, type RadioLine } from '../src/game/radio';
import {
  ApiError, ROOT, PUBLIC, existsPublic, isMain, kb, parseArgs, pool, readLog, report, request, requireKey,
  sha1, writeLog, writePublic, type Args,
} from './sponsor/common';

const API = 'https://api.elevenlabs.io';
const FORMAT = 'mp3_44100_64';
const DEFAULT_MODEL = 'eleven_v4';
const FALLBACK_MODEL = 'eleven_multilingual_v2';
const DESIGN_MODEL = 'eleven_ttv_v3';
const CAST_FILE = path.join(ROOT, 'scripts', 'sponsor', 'voices.json');
const PREVIEW_DIR = path.join(ROOT, 'gen-raw', 'voice-design');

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

const readCast = (): Record<string, Cast> => {
  try { return JSON.parse(fs.readFileSync(CAST_FILE, 'utf8')); } catch { return {}; }
};
const writeCast = (c: Record<string, Cast>) => fs.writeFileSync(CAST_FILE, JSON.stringify(c, null, 2) + '\n');

const tagFor = (l: { group: string }, model: string) => deliveryTagFor(l.group, model);
const seedOf = (s: string) => parseInt(sha1(s).slice(0, 8), 16);
const fileOf = (id: string) => `voice/${id}.mp3`;

function dryRun(args: Args) {
  const cast = readCast();
  const model = args.values.get('model') ?? DEFAULT_MODEL;
  const { lines, wanted, speakers } = planVoiceJobs({ only: args.only, model });
  const log = readLog('voice', 'ElevenLabs');
  let chars = 0, todo = 0;
  console.log(`\nDriftwing GP team radio: ${lines.length} lines from ${speakers.length} speakers (model ${model}).\n`);
  for (const who of speakers) {
    const mine = wanted.filter((l) => l.who === who);
    if (!mine.length) continue;
    const c = mine.reduce((n, l) => n + l.text.length, 0);
    const made = mine.filter((l) => existsPublic(fileOf(l.id)) && log.items[l.id]).length;
    const voice = cast[who] ? `${cast[who].voice_name} (${cast[who].how})` : args.flags.has('design') ? 'to be designed from the brief' : 'to be matched from your voices';
    console.log(`  ${BRIEFS[who].name.padEnd(22)} ${String(mine.length).padStart(2)} lines  ${String(c).padStart(4)} characters  ${made} made  voice: ${voice}`);
    for (const l of mine) {
      const fresh = args.force || !(existsPublic(fileOf(l.id)) && log.items[l.id]);
      if (fresh) { chars += l.text.length; todo++; }
      console.log(`      ${fresh ? '+' : '='} ${l.id.padEnd(24)} ${l.sent}`);
    }
  }
  const design = args.flags.has('design') ? speakers.filter((w) => !cast[w]).length : 0;
  console.log(`\nWould make ${todo} voice files, about ${chars} characters of text to speech (ElevenLabs bills by the character; check your plan's rate).`);
  if (design) console.log(`Would design ${design} new voices first (one design and one save each; see your plan for its cost).`);
  console.log('Nothing was sent: this was a dry run.\n');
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

async function castAll(key: string, speakers: string[], wanted: ScopedRadioLine[], doDesign: boolean): Promise<Record<string, Cast>> {
  const cast = readCast();
  const need = speakers.filter((w) => !cast[w] && wanted.some((l) => l.who === w));
  if (!need.length) return cast;
  const voices = await listVoices(key);
  const taken = new Set(Object.values(cast).map((c) => c.voice_id));
  for (const who of need) {
    const mine = voices.find((v) => named(v, who) && !taken.has(v.voice_id));
    if (mine) cast[who] = { voice_id: mine.voice_id, voice_name: mine.name ?? mine.voice_id, how: 'named' };
    else if (doDesign) cast[who] = await design(key, who);
    else {
      const best = voices.filter((v) => !taken.has(v.voice_id)).map((v) => ({ v, s: score(v, BRIEFS[who]) })).filter((x) => x.s > -Infinity).sort((a, b) => b.s - a.s)[0];
      if (!best) throw new Error(`No unused ${BRIEFS[who].gender} voice in your ElevenLabs account for ${BRIEFS[who].name}. Run with --design, or add a voice id to scripts/sponsor/voices.json.`);
      cast[who] = { voice_id: best.v.voice_id, voice_name: best.v.name ?? best.v.voice_id, how: 'matched' };
    }
    taken.add(cast[who].voice_id);
    console.log(`  ${BRIEFS[who].name}: ${cast[who].voice_name} (${cast[who].how})`);
    writeCast(cast);
  }
  return cast;
}

const isMp3 = (b: Uint8Array) => (b[0] === 0x49 && b[1] === 0x44 && b[2] === 0x33) || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0);

async function main() {
  const args = parseArgs();
  if (args.dryRun) return dryRun(args);
  const key = requireKey(['ELEVENLABS_API_KEY', 'ELEVEN_API_KEY'], 'ElevenLabs');

  if (args.flags.has('list-voices')) {
    for (const v of await listVoices(key)) console.log(`${v.voice_id}  ${(v.name ?? '').padEnd(28)} ${(v.category ?? '').padEnd(12)} ${JSON.stringify(v.labels ?? {})}`);
    return;
  }

  let model = args.values.get('model') ?? DEFAULT_MODEL;
  const { lines, wanted, speakers } = planVoiceJobs({ only: args.only, model });

  console.log('Casting:');
  const cast = await castAll(key, speakers, wanted, args.flags.has('design'));
  const log = readLog('voice', 'ElevenLabs');
  let made = 0, kept = 0, bytes = 0;

  const speak = async (l: ScopedRadioLine) => {
    const c = cast[l.who];
    for (;;) {
      const text = tagFor(l, model) + l.text;
      const settings = { stability: 0.5, similarity_boost: 0.75, style: 0, use_speaker_boost: true, speed: BRIEFS[l.who].speed };
      const hash = sha1(JSON.stringify({ text, voice: c.voice_id, model, settings, FORMAT }));
      if (!args.force && existsPublic(fileOf(l.id)) && log.items[l.id]?.hash === hash) { kept++; return; }
      if (!args.force && existsPublic(fileOf(l.id)) && !log.items[l.id]) {
        console.log(`  ${l.id}: keeping the file already in public/ (not made by this script; --force replaces it)`);
        kept++;
        return;
      }
      try {
        const res = await request(`${API}/v1/text-to-speech/${encodeURIComponent(c.voice_id)}?output_format=${FORMAT}`, {
          service: 'ElevenLabs', method: 'POST',
          headers: { 'xi-api-key': key, 'content-type': 'application/json', accept: 'audio/mpeg' },
          body: JSON.stringify({ text, model_id: model, voice_settings: settings, seed: seedOf(l.id) }),
        });
        const audio = new Uint8Array(await res.arrayBuffer());
        if (audio.length < 1000 || !isMp3(audio)) throw new Error(`ElevenLabs sent back something that isn't an MP3 for ${l.id} (${audio.length} bytes).`);
        const size = writePublic(fileOf(l.id), audio);
        log.items[l.id] = { hash, file: fileOf(l.id), bytes: size, date: new Date().toISOString(), speaker: l.who, text: l.text, sent: text, model, voice: c.voice_name, voice_id: c.voice_id, cast: c.how };
        writeLog(log);
        made++;
        bytes += size;
        console.log(`  ${l.id.padEnd(16)} ${kb(size).padStart(6)}  ${BRIEFS[l.who].name}: ${l.text}`);
        return;
      } catch (e) {
        if (e instanceof ApiError && [400, 404, 422].includes(e.status) && /model/i.test(e.body) && model !== FALLBACK_MODEL) {
          console.log(`  ElevenLabs won't take model ${model} here; switching to ${FALLBACK_MODEL} for the rest of this run.`);
          model = FALLBACK_MODEL;
          continue;
        }
        throw e;
      }
    }
  };

  console.log(`\nSpeaking ${wanted.length} lines with ${model}:`);
  await pool(wanted, Number(args.values.get('concurrency')) || 2, speak);

  // The game reads this list before fetching any voice file.
  const ids = lines.map((l) => l.id).filter((id) => existsPublic(fileOf(id))).sort();
  writePublic('voice/index.json', JSON.stringify(ids) + '\n');
  const stale = fs.readdirSync(path.join(PUBLIC, 'voice')).filter((f) => f.endsWith('.mp3') && !lines.some((l) => `${l.id}.mp3` === f));
  console.log(`\nMade ${made} (${kb(bytes)}), kept ${kept}. public/voice/index.json lists ${ids.length} of ${lines.length} lines.`);
  if (stale.length) console.log(`Not used by any line any more (delete them if you like): ${stale.join(', ')}`);
}

if (isMain(import.meta.url)) {
  main().catch((e) => {
    console.error('\nVoice generation stopped:');
    report(e);
    process.exit(1);
  });
}
