// Build gate for the static site in dist/:
// - index.html sits at the root and every file it references exists;
// - nothing in the build looks like an API key or names a sponsor key variable;
// - the first playable frame needs under 40 MB and the whole build is under 150 MB;
// - nothing is fetched from another origin (the game must start offline).
// Exits with code 1 on any failure.

import fs from 'node:fs';
import path from 'node:path';

const dist = path.resolve(process.argv[2] ?? 'dist');
const MB = 1024 * 1024;
const fail = [];
const note = (s) => console.log(s);

function walk(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p));
    else out.push(p);
  }
  return out;
}

if (!fs.existsSync(path.join(dist, 'index.html'))) {
  console.error(`FAIL no index.html at the root of ${dist}`);
  process.exit(1);
}
const files = walk(dist);
const rel = (p) => path.relative(dist, p).split(path.sep).join('/');
const sizeOf = (p) => fs.statSync(p).size;
const total = files.reduce((s, p) => s + sizeOf(p), 0);

// 1. secrets. The brief's list: sk_, key, Bearer, FAL_KEY, ELEVEN, MESHY. Anything shaped like a
// secret fails; the plain word "key" is normal in code (keyboard events), so each use is listed.
const textExt = /\.(html|js|mjs|css|json|txt|svg|map|webmanifest|md)$/i;
const patterns = [
  [/\bsk_(?:live_|test_)?[A-Za-z0-9]{20,}/, 'an sk_ secret'],
  [/Bearer\s+[A-Za-z0-9._~+/-]{12,}/, 'a Bearer token'],
  [/FAL_KEY/, 'FAL_KEY'],
  [/ELEVEN/, 'ELEVEN (an ElevenLabs variable)'],
  [/MESHY/, 'MESHY (a Meshy variable)'],
  [/xi-api-key/i, 'an ElevenLabs key header'],
  [/(api[_-]?key|apikey|secret|token)["']?\s*[:=]\s*["'`][A-Za-z0-9_\-.]{12,}["'`]/i, 'a hard-coded key'],
  [/AIza[0-9A-Za-z_-]{30,}/, 'a Google API key'],
];
const keyUses = new Map();
for (const f of files) {
  if (!textExt.test(f)) continue;
  const text = fs.readFileSync(f, 'utf8');
  for (const [re, what] of patterns) {
    const all = [...text.matchAll(new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g'))];
    for (const m of all.slice(0, 5)) fail.push(`${rel(f)} contains ${what}: "${m[0].slice(0, 24)}…"`);
  }
  for (const m of text.matchAll(/.{0,24}\bkey\b.{0,24}/gi)) {
    const ctx = m[0].replace(/\s+/g, ' ');
    keyUses.set(ctx, `${rel(f)}: ${ctx}`);
  }
}
const secrets = fail.length;
note(`keys: ${secrets ? `${secrets} secret-shaped strings (listed at the end)` : 'nothing shaped like a secret'} in ${files.length} files; the word "key" appears ${keyUses.size} times:`);
for (const u of [...keyUses.values()].slice(0, 20)) note(`  ${u}`);

// 2. no other origins: the game must run with the network off
for (const f of files) {
  if (!/\.(html|js|css)$/i.test(f)) continue;
  const text = fs.readFileSync(f, 'utf8');
  const refs = text.match(/\b(?:src|href)\s*=\s*["']https?:\/\/[^"']+|url\(\s*["']?https?:\/\/[^)"']+|fetch\(\s*["'`]https?:\/\/[^"'`]+|import\(\s*["']https?:\/\/[^"']+/gi) ?? [];
  for (const r of refs) fail.push(`${rel(f)} loads from another origin: ${r.slice(0, 80)}`);
}

// 3. index.html references resolve, and add up the first-playable download
const html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
const refs = [...html.matchAll(/(?:src|href)=["']([^"'#?]+)["']/g)].map((m) => m[1]).filter((r) => !/^(https?:|data:|mailto:)/.test(r));
let first = sizeOf(path.join(dist, 'index.html'));
const seen = new Set();
const addFile = (r, from) => {
  const p = path.resolve(path.dirname(from), r);
  if (seen.has(p)) return;
  seen.add(p);
  if (!fs.existsSync(p)) { fail.push(`index.html references a missing file: ${r}`); return; }
  first += sizeOf(p);
  // follow the JS module graph (static imports and dynamic imports of chunks)
  if (/\.(js|mjs)$/.test(p)) {
    const js = fs.readFileSync(p, 'utf8');
    for (const m of js.matchAll(/(?:from\s*|import\s*\(?\s*)["'](\.{1,2}\/[^"']+\.js)["']/g)) addFile(m[1], p);
  }
  if (/\.css$/.test(p)) {
    const css = fs.readFileSync(p, 'utf8');
    for (const m of css.matchAll(/url\(\s*["']?(\.{0,2}\/?[^)"':]+)["']?\s*\)/g)) addFile(m[1], p);
  }
};
for (const r of refs) addFile(r, path.join(dist, 'index.html'));
note(`size: first playable frame ${(first / MB).toFixed(2)} MB (limit 40), whole build ${(total / MB).toFixed(2)} MB (limit 150), ${files.length} files`);
if (first > 40 * MB) fail.push(`first playable frame needs ${(first / MB).toFixed(1)} MB (limit 40 MB)`);
if (total > 150 * MB) fail.push(`build is ${(total / MB).toFixed(1)} MB (limit 150 MB)`);

if (fail.length) {
  for (const f of fail) console.error(`FAIL ${f}`);
  process.exit(1);
}
note('build checks passed');
