// Shared helpers for the sponsor generation scripts (gen-voice, gen-sfx, gen-images, gen-models).
// They run on your own computer, ahead of time. Keys come from environment variables only, are
// never written anywhere and never printed in full; what each run made is recorded in
// sponsor-log/<tool>.json for SPONSOR_USAGE.md.

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(import.meta.dirname, '..', '..');
export const PUBLIC = path.join(ROOT, 'public');
export const LOG_DIR = path.join(ROOT, 'sponsor-log');

/** True when this module is the CLI entry point (so importing helpers in tests does not run main). */
export function isMain(metaUrl: string): boolean {
  const entry = process.argv[1];
  if (!entry) return false;
  try {
    return fs.realpathSync(path.resolve(entry)) === fs.realpathSync(fileURLToPath(metaUrl));
  } catch {
    return path.resolve(entry) === fileURLToPath(metaUrl);
  }
}

export const humanizeId = (id: string): string => id.replace(/[-_]+/g, ' ').trim();

export function joinList(items: string[]): string {
  if (items.length <= 1) return items[0] ?? '';
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`;
}

const TRADEMARK_RULES: [RegExp, string][] = [
  [/\b(?:Mount|Mt\.?)\s+Fuji(?:yama)?\b|\bfujiyama\b/gi, 'a snow-capped volcano'],
  [/\bGolden\s+Gate(?:\s+Bridge)?\b/gi, 'an unnamed red steel suspension bridge'],
  [/\bEmpire\s+State(?:\s+Building)?\b/gi, 'a stepped art-deco skyscraper'],
  [/\bChrysler\s+Building\b/gi, 'a terraced metallic spire tower'],
  [/\bOne\s+World\s+Trade(?:\s+Center)?\b/gi, 'a tall glass waterfront tower'],
  [/\bBrooklyn\s+Bridge\b/gi, 'a stone-towered suspension bridge'],
  [/\bManhattan\s+Bridge\b/gi, 'a steel suspension bridge'],
  [/\bTimes\s+Square\b/gi, 'a bright metropolitan crossroads'],
  [/\bStatue\s+of\s+Liberty\b/gi, 'a harbour monument'],
  [/\bRialto\s+Bridge\b/gi, 'an arched stone canal bridge'],
  [/\bTower\s+Bridge\b/gi, 'a twin-towered river bridge'],
  [/\bEiffel\s+Tower\b/gi, 'an iron lattice tower'],
  [/\bBurj\s+Khalifa\b/gi, 'a needle-spire skyscraper'],
  [/\bSpace\s+Needle\b/gi, 'a coastal observation spire'],
  [/\b(?:Santiago\s+)?Bernab[eé]u\b/gi, 'a grand terraced stadium'],
  [/\bCamp\s+Nou\b/gi, 'a grand terraced stadium'],
  [/\bReal\s+Madrid\b|\bFC\s+Barcelona\b/gi, 'the city club'],
  [/\bFormula\s+1\b|\bF1\b/gi, 'grand prix'],
  [/\b(?:Ferrari|Porsche|Lamborghini|McLaren|Mercedes|Bugatti|Aston\s+Martin|Red\s+Bull|Rolex|Pirelli|Michelin|Shell|Castrol|Tag\s+Heuer|Coca[- ]Cola|Pepsi|Nike|Adidas)\b/gi, 'original'],
];

export const TRADEMARK_CHECK_PATTERNS: RegExp[] = TRADEMARK_RULES.map(([re]) => new RegExp(re.source, 'i'));

/** Replace any trademarked building, bridge, brand, or series name with generic original-IP wording. */
export function sanitizeOriginalIp(text: string): string {
  let out = text;
  for (const [re, replacement] of TRADEMARK_RULES) out = out.replace(re, replacement);
  return out.replace(/\s{2,}/g, ' ').trim();
}

/** Return any trademarked building, bridge, or brand matches found in `text`. */
export function findTrademarkedTerms(text: string): string[] {
  const hits: string[] = [];
  for (const [re] of TRADEMARK_RULES) {
    const m = text.match(new RegExp(re.source, re.flags));
    if (m) hits.push(...m);
  }
  return hits;
}

export interface Args { dryRun: boolean; force: boolean; only: Set<string> | null; flags: Set<string>; values: Map<string, string> }

/** A command line a script that spends credits won't guess at. */
export class ArgError extends Error {}

/** What a strict script accepts: plain flags, and options that take a value. `script` is its npm
 *  script name (gen:voice), for the messages. */
export interface ArgSpec { flags: string[]; values: string[]; script?: string }

/** Options that take a value in every script. */
const VALUED = ['model', 'concurrency', 'out', 'only'];

/** --dry-run, --force, --only a,b, --name value and --name=value. With a spec, an unknown option,
 *  a valued option with no value or a stray word is an ArgError: a script that spends credits
 *  must not guess what was meant. A lone -- is skipped. */
export function parseArgs(argv = process.argv.slice(2), spec?: ArgSpec): Args {
  const flags = new Set<string>(), values = new Map<string, string>();
  const valued = new Set([...VALUED, ...(spec?.values ?? [])]);
  if (spec) for (const f of spec.flags) valued.delete(f);
  let only: Set<string> | null = null;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--') continue;
    if (!a.startsWith('--')) {
      if (spec) throw new ArgError(strayWord(a, spec));
      continue;
    }
    const eq = a.indexOf('=');
    const name = eq < 0 ? a.slice(2) : a.slice(2, eq);
    let value = eq < 0 ? undefined : a.slice(eq + 1);
    if (spec && !spec.flags.includes(name) && !spec.values.includes(name)) {
      throw new ArgError(`Unknown option --${name}. This script takes ${joinList([...spec.flags, ...spec.values].map((o) => `--${o}`))}.`);
    }
    if (valued.has(name)) {
      if (value === undefined && argv[i + 1] !== undefined && !argv[i + 1].startsWith('--')) value = argv[++i];
      if (value === undefined || value === '') {
        if (spec) throw new ArgError(`--${name} needs a value: --${name} <value> or --${name}=<value>.`);
        flags.add(name);
        continue;
      }
      if (name === 'only') only = new Set(value.split(',').map((s) => s.trim()).filter(Boolean));
      else values.set(name, value);
      continue;
    }
    if (value !== undefined && spec) throw new ArgError(`--${name} takes no value (it was given --${name}=${value}).`);
    flags.add(name);
  }
  return { dryRun: flags.has('dry-run'), force: flags.has('force'), only, flags, values };
}

function strayWord(word: string, spec: ArgSpec): string {
  const script = spec.script ?? 'gen:…';
  return `"${word}" isn't an option. With npm run, put -- before the options (npm run ${script} -- --model eleven_v4_turbo), `
    + `or run the script directly (npx tsx ${scriptFile(script)} --model eleven_v4_turbo).`;
}

const scriptFile = (script: string) => `scripts/${script.replace(/^gen:/, 'gen-')}.ts`;

/** Options npm may keep for itself. */
const NPM_TRAPS = ['dry-run', 'force', 'all', 'only', 'model', 'concurrency', 'out', 'design', 'match', 'list-voices', 'max-credits'];

/**
 * Options `npm run gen:…` kept for itself. Without -- in front of them, npm keeps --dry-run,
 * --force, --all and most other --flags, and leaves npm_config_dry_run=true and the like in the
 * environment instead (and `--model x` reaches the script as a stray x). So
 * `npm run gen:voice --dry-run` would NOT be a dry run. (--only leaves no trace at all.) Only under
 * an npm script named gen:…, so other npm commands' settings never trip it.
 */
export function npmKeptOptions(env: NodeJS.ProcessEnv = process.env, names = NPM_TRAPS): string[] {
  if (!/^gen:/.test(env.npm_lifecycle_event ?? '')) return [];
  return names.filter((o) => env[`npm_config_${o.replace(/-/g, '_')}`] !== undefined);
}

export function npmKeptMessage(kept: string[], env: NodeJS.ProcessEnv = process.env): string {
  const script = env.npm_lifecycle_event ?? 'gen:…';
  // npm leaves "true" for `--model x` (x goes to the script as a stray word) and the value for --model=x
  const shown = (o: string) => {
    const v = env[`npm_config_${o.replace(/-/g, '_')}`];
    return v && v !== 'true' ? `--${o} ${v}` : [...VALUED, 'max-credits'].includes(o) ? `--${o} <value>` : `--${o}`;
  };
  const opts = kept.map(shown).join(' ');
  return `npm kept ${joinList(kept.map((o) => `--${o}`))} for itself, so this script never saw ${kept.length > 1 ? 'them' : 'it'}. Nothing was sent.\n`
    + `Put -- before the options: npm run ${script} -- ${opts}\n`
    + `or run the script directly: npx tsx ${scriptFile(script)} ${opts}`;
}

/** The key from the environment, or a clear message and exit. Also the last stop before a paid
 *  run: it refuses when npm kept the script's options (npmKeptOptions). */
export function requireKey(names: string[], what: string): string {
  const kept = npmKeptOptions();
  if (kept.length) {
    console.error(`\n${npmKeptMessage(kept)}\n`);
    process.exit(2);
  }
  for (const n of names) {
    const v = process.env[n]?.trim();
    if (v) {
      secrets.push(v);
      console.log(`Using ${n} (${mask(v)}).`);
      return v;
    }
  }
  const ev = process.env.npm_lifecycle_event;
  const script = ev?.startsWith('gen:') ? ev : `gen:${path.basename(process.argv[1] ?? '').replace(/^gen-|\.ts$/g, '')}`;
  console.error(`\nNo ${what} key found. Set it in your terminal for this one command, for example:\n\n  ${names[0]}=your-key npm run ${script}\n\nThe key is only read from the environment; it is never saved or put in the build.\nTo see what would be made without a key: npm run ${script} -- --dry-run\n`);
  process.exit(1);
}

export const mask = (k: string) => (k.length <= 8 ? '****' : `${k.slice(0, 3)}…${k.slice(-2)}`);

// Keys this run has read, so nothing printed can ever contain one.
const secrets: string[] = [];
export function scrub(s: string): string {
  for (const k of secrets) s = s.split(k).join('[key]');
  return s;
}

export const sha1 = (s: string) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 16);

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export class ApiError extends Error {
  constructor(public status: number, public body: string, message: string) { super(message); }
}

/** Plain-language advice for an HTTP status from an AI service. An answer that says the quota is
 *  used up is worded as that, whatever its status (ElevenLabs answers an empty account with a 401). */
export function explain(status: number, service: string, body = ''): string {
  if (/quota_exceeded|exceeds your quota|out of credits|insufficient[_ ](credits|funds)/i.test(body)) {
    return `${service} says the account doesn't have the credits for this (${status}).`;
  }
  if (status === 401) return `${service} refused the key (401). Check that it is copied in full and still active.`;
  if (status === 402) return `${service} says the account is out of credits or this needs a paid plan (402).`;
  if (status === 403) return `${service} says this key or plan can't use this feature (403).`;
  if (status === 404) return `${service} couldn't find that (404): a model, voice or task id may be wrong or retired.`;
  if (status === 422 || status === 400) return `${service} rejected the request (${status}); the details below say which field.`;
  if (status === 429) return `${service} is rate limiting or the quota is used up (429).`;
  return `${service} answered ${status}.`;
}

/**
 * fetch with retries on network errors, 429 and 5xx (with backoff); other errors throw an
 * ApiError carrying the body, so callers can show what the service said.
 */
export async function request(url: string, init: RequestInit & { service: string; tries?: number; timeoutMs?: number }): Promise<Response> {
  const tries = init.tries ?? 4;
  let lastErr: unknown = null;
  for (let attempt = 1; attempt <= tries; attempt++) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), init.timeoutMs ?? 180_000);
    try {
      const res = await fetch(url, { ...init, signal: ctl.signal });
      clearTimeout(timer);
      if (res.ok) return res;
      const body = await res.text().catch(() => '');
      const retryable = res.status === 429 || res.status >= 500;
      if (retryable && attempt < tries) {
        const wait = Number(res.headers.get('retry-after')) * 1000 || 2000 * 2 ** attempt;
        console.log(`  ${init.service} answered ${res.status}; trying again in ${Math.round(wait / 1000)} s…`);
        await sleep(wait);
        continue;
      }
      throw new ApiError(res.status, scrub(body), explain(res.status, init.service, body));
    } catch (e) {
      clearTimeout(timer);
      if (e instanceof ApiError) throw e;
      lastErr = e;
      if (attempt < tries) {
        console.log(`  Network problem (${scrub((e as Error).message)}); trying again…`);
        await sleep(2000 * 2 ** attempt);
      }
    }
  }
  throw new Error(scrub(`Couldn't reach ${init.service}: ${(lastErr as Error)?.message ?? lastErr}`));
}

/** Show an ApiError's own words (trimmed), without anything that could echo a key. */
export function report(e: unknown) {
  if (e instanceof ApiError) {
    console.error(`  ${e.message}`);
    if (e.body) console.error(`  The service said: ${scrub(e.body).replace(/\s+/g, ' ').slice(0, 400)}`);
  } else console.error(`  ${scrub(String((e as Error)?.message ?? e))}`);
}

// ---------- the log of what was made ----------

export interface LogEntry { [k: string]: unknown; hash: string; file: string; bytes: number; date: string }
export interface ToolLog { tool: string; service: string; updated: string; items: Record<string, LogEntry> }

export function readLog(tool: string, service: string): ToolLog {
  const p = path.join(LOG_DIR, `${tool}.json`);
  try {
    return JSON.parse(fs.readFileSync(p, 'utf8')) as ToolLog;
  } catch {
    return { tool, service, updated: '', items: {} };
  }
}

export function writeLog(log: ToolLog) {
  fs.mkdirSync(LOG_DIR, { recursive: true });
  log.updated = new Date().toISOString();
  const sorted = Object.fromEntries(Object.entries(log.items).sort(([a], [b]) => a.localeCompare(b)));
  fs.writeFileSync(path.join(LOG_DIR, `${log.tool}.json`), JSON.stringify({ ...log, items: sorted }, null, 2) + '\n');
}

/** Write a file into public/, creating folders; returns its size. */
export function writePublic(rel: string, data: Uint8Array | string): number {
  const p = path.join(PUBLIC, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, data);
  return fs.statSync(p).size;
}

export const existsPublic = (rel: string) => fs.existsSync(path.join(PUBLIC, rel));

/** Run tasks with a little concurrency; stops starting new ones after a fatal error. */
export async function pool<T>(items: T[], n: number, fn: (item: T, i: number) => Promise<void>) {
  let next = 0, fatal: unknown = null;
  const worker = async () => {
    while (next < items.length && !fatal) {
      const i = next++;
      try { await fn(items[i], i); } catch (e) { fatal = e; }
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, n) }, worker));
  if (fatal) throw fatal;
}

export const kb = (n: number) => (n < 1024 * 1024 ? `${(n / 1024).toFixed(0)} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);

// ---------- file types ----------

export function audioType(b: Uint8Array): 'mp3' | 'wav' | 'ogg' | 'flac' | null {
  const s = String.fromCharCode(...b.subarray(0, 4));
  if (s.startsWith('ID3') || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0)) return 'mp3';
  if (s === 'RIFF') return 'wav';
  if (s === 'OggS') return 'ogg';
  if (s === 'fLaC') return 'flac';
  return null;
}

export function imageType(b: Uint8Array): 'jpg' | 'png' | 'webp' | null {
  if (b[0] === 0xff && b[1] === 0xd8) return 'jpg';
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'png';
  if (String.fromCharCode(...b.subarray(0, 4)) === 'RIFF' && String.fromCharCode(...b.subarray(8, 12)) === 'WEBP') return 'webp';
  return null;
}

/** A small JSON map in public/ (id → file) that the game reads before fetching any of the files. */
export function updateIndex(rel: string, id: string, file: string | null) {
  let map: Record<string, string> = {};
  try { map = JSON.parse(fs.readFileSync(path.join(PUBLIC, rel), 'utf8')); } catch { /* new */ }
  if (file) map[id] = file; else delete map[id];
  const sorted = Object.fromEntries(Object.entries(map).sort(([a], [b]) => a.localeCompare(b)));
  writePublic(rel, JSON.stringify(sorted, null, 2) + '\n');
}

// ---------- the shared job runner (sfx, music, images, models) ----------

export interface Job {
  id: string;
  /** where it goes in public/, without the extension */
  base: string;
  /** everything that decides the result: a change remakes it */
  spec: Record<string, unknown>;
  /** one line for the dry run */
  label: string;
  /** rough cost in the service's own unit, for the dry run's total */
  cost?: number;
}

export interface Made { data: Uint8Array; ext: string; meta?: Record<string, unknown> }

const EXTS = ['mp3', 'wav', 'ogg', 'flac', 'jpg', 'png', 'webp', 'glb'];

export async function runJobs<J extends Job>(o: {
  tool: string; service: string; jobs: J[]; args: Args; concurrency: number; costUnit: string;
  make: (job: J) => Promise<Made>;
  saved?: (job: J, file: string) => void;
}) {
  const log = readLog(o.tool, o.service);
  const jobs = o.jobs.filter((j) => !o.args.only || o.args.only.has(j.id));
  const existing = (j: J) => EXTS.map((e) => `${j.base}.${e}`).find((f) => existsPublic(f));
  const state = (j: J): 'make' | 'same' | 'outside' => {
    if (o.args.force) return 'make';
    const e = log.items[j.id];
    if (e && existsPublic(e.file)) return e.hash === sha1(JSON.stringify(j.spec)) ? 'same' : 'make';
    return existing(j) && !e ? 'outside' : 'make';
  };

  if (o.args.dryRun) {
    let cost = 0, n = 0;
    console.log(`\n${o.service}: ${jobs.length} ${o.tool} items\n`);
    for (const j of jobs) {
      const s = state(j);
      if (s === 'make') { cost += j.cost ?? 0; n++; }
      console.log(`  ${s === 'make' ? '+' : '='} ${j.id.padEnd(22)} ${j.label}${s === 'outside' ? '  (a file is already there; kept)' : ''}`);
    }
    console.log(`\nWould make ${n} of ${jobs.length}${cost ? `, about ${Math.round(cost)} ${o.costUnit}` : ''}.`);
    console.log('Nothing was sent: this was a dry run. + means it would be made, = that it is already up to date.\n');
    return;
  }

  let made = 0, kept = 0, bytes = 0;
  await pool(jobs, o.concurrency, async (j) => {
    const s = state(j);
    if (s !== 'make') {
      if (s === 'outside') console.log(`  ${j.id}: keeping the file already in public/ (not made by this script; --force replaces it)`);
      kept++;
      return;
    }
    console.log(`  ${j.id}: asking ${o.service}…`);
    const r = await o.make(j);
    const file = `${j.base}.${r.ext}`;
    const old = existing(j);
    if (old && old !== file) fs.rmSync(path.join(PUBLIC, old));
    const size = writePublic(file, r.data);
    log.items[j.id] = { hash: sha1(JSON.stringify(j.spec)), file, bytes: size, date: new Date().toISOString(), ...j.spec, ...r.meta };
    writeLog(log);
    o.saved?.(j, file);
    made++;
    bytes += size;
    console.log(`  ${j.id}: saved public/${file} (${kb(size)})`);
  });
  console.log(`\nMade ${made} (${kb(bytes)}), kept ${kept}. The log is sponsor-log/${o.tool}.json.`);
}

/** Download a result file the service hosts (short-lived links: fetch it at once). */
export async function download(url: string, service: string): Promise<Uint8Array> {
  if (!/^https:\/\//.test(url)) throw new Error(`${service} returned a link that isn't https: ${url.slice(0, 80)}`);
  const res = await request(url, { service, timeoutMs: 300_000 });
  return new Uint8Array(await res.arrayBuffer());
}
