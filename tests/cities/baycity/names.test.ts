// The bay city's name test (CITY.md 13): the real names the city evokes appear nowhere in its code,
// its design folder or anything it shows. The names are stored only base64-encoded here, decoded
// at run time and matched as whole words, case-insensitively (so other cities' ids, such as Japan's
// comparison event in the measure plan, never trip it). Never write them out in plain text.
import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, lstatSync } from 'node:fs';
import { join, relative } from 'node:path';
import { CITY_BY_ID } from '../../../src/cities';
import { CHAMPIONSHIPS, EVENTS } from '../../../src/cities/baycity/events';
import { RADIO, RADIO_PENDING } from '../../../src/cities/baycity/radio';

const ENCODED = [
  'R29sZGVuIEdhdGU=', 'QWxjYXRyYXo=', 'TG9tYmFyZA==', 'Q29pdA==', 'U3V0cm8=', 'VHJhbnNhbWVyaWNh', 'QWxhbW8gU3F1YXJl',
  'UGFsYWNlIG9mIEZpbmUgQXJ0cw==', 'Rm9ydCBQb2ludA==', 'RmVycnkgQnVpbGRpbmc=', 'UGllciAzOQ==', 'TWFyaW4=', 'R29sZGVuIEdhdGUgUGFyaw==',
];
/** whole words, any case; a space in a name also matches a hyphen, an underscore or nothing */
const NAMES = ENCODED.map((b) => new RegExp(`\\b${Buffer.from(b, 'base64').toString('utf8').split(' ').join('[\\s_-]*')}\\b`, 'i'));
/** which names (by index, never by text) a string holds */
const hits = (text: string) => NAMES.flatMap((re, k) => (re.test(text) ? [k] : []));

const ROOT = join(__dirname, '../../..');
/** Design files that came into the folder with one of the names already in them (prior research
 *  notes and superseded prototypes). They are skipped, and the test checks they still need it. */
const PRE_EXISTING = [
  'docs/cities/baycity/LANDMARKS.md',
  'docs/cities/baycity/scripts/old/bayRegion.long.ts',
  'docs/cities/baycity/scripts/old/bayRegion.saddle22.ts',
  'docs/cities/baycity/scripts/old/bayRegion.v5.ts',
];

function* files(dir: string): Generator<string> {
  for (const e of readdirSync(dir)) {
    const p = join(dir, e), st = lstatSync(p);
    if (st.isSymbolicLink()) continue;
    if (st.isDirectory()) { if (e !== 'shots' && e !== 'node_modules') yield* files(p); } else yield p;
  }
}

/** every string reachable from a value (routes are built by calling their functions) */
function strings(v: unknown, out: string[] = [], seen = new Set<unknown>()): string[] {
  if (typeof v === 'string') out.push(v);
  else if (v && typeof v === 'object' && !seen.has(v)) {
    seen.add(v);
    for (const x of Object.values(v)) strings(x, out, seen);
  }
  return out;
}

describe('the bay city\'s names', () => {
  it('decodes thirteen names', () => {
    expect(NAMES.length).toBe(13);
    for (const re of NAMES) expect(re.source.length).toBeGreaterThan(6);
  });

  it('no file of the city or its design folder uses a real name (but shots/ and binaries)', () => {
    const bad: string[] = [];
    let n = 0;
    for (const dir of ['src/cities/baycity', 'docs/cities/baycity']) {
      for (const f of files(join(ROOT, dir))) {
        const rel = relative(ROOT, f).split('\\').join('/');
        const buf = readFileSync(f);
        if (buf.includes(0)) continue; // binary
        n++;
        const h = hits(buf.toString('utf8'));
        if (PRE_EXISTING.includes(rel)) {
          expect(h.length, `${rel} is on the pre-existing list but no longer needs to be`).toBeGreaterThan(0);
          continue;
        }
        if (h.length) bad.push(`${rel} (name ${h.join(', ')})`);
      }
    }
    expect(n).toBeGreaterThan(30);
    expect(bad).toEqual([]);
  });

  it('nothing the city exposes uses a real name', () => {
    const city = CITY_BY_ID.baycity;
    const all: string[] = [];
    strings({ ...city, land: null, kit: null, audio: null, routes: null }, all);
    for (const id of Object.keys(city.routes)) strings({ ...city.routes[id](), land: null, points: null }, all);
    strings([EVENTS, CHAMPIONSHIPS, RADIO, RADIO_PENDING, Object.keys(RADIO), Object.keys(RADIO_PENDING)], all);
    expect(all.length).toBeGreaterThan(50);
    const bad = all.filter((s) => hits(s).length).map((s) => `name ${hits(s).join(', ')} in a ${s.length}-character string`);
    expect(bad).toEqual([]);
  });
});
