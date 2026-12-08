// Round trip for ATMOSPHERE.md 5.1: derive the tints from the document's BAY_KEYS (the full table) by dropping
// every field equal to tod.ts's shared KEYS, and check that they equal the document's SKY.keys, field by field.
// Also prints the fog bank's colours for 5.3 from BAY_KEYS (lit = mix(fog, cloudLit, 0.6), shade = mix(fog,
// cloudShade, 0.55), mixed as THREE.Color.lerp does, in the linear working space) and the `night` factor of
// section 9 at the events' start and end hours.
// Run: ./node_modules/.bin/tsx tints.ts
import { readFileSync } from 'node:fs';
import * as THREE from 'three';

type Row = Record<string, number | string>;
/** The array literal at the first '[' that ends or follows `start`, by bracket depth (no brackets in strings). */
function grab(text: string, start: string): Row[] {
  const i = text.indexOf(start);
  if (i < 0) throw new Error(`not found: ${start}`);
  const a = text.indexOf('[', i + start.length - (start.endsWith('[') ? 1 : 0));
  let depth = 0, b = a;
  for (; b < text.length; b++) {
    if (text[b] === '[') depth++;
    else if (text[b] === ']' && --depth === 0) break;
  }
  return (0, eval)(text.slice(a, b + 1)) as Row[];
}

const doc = readFileSync(new URL('../ATMOSPHERE.md', import.meta.url), 'utf8');
const shared = grab(readFileSync('/home/user/driftwing-gp/src/render/tod.ts', 'utf8'), 'const KEYS: Key[] =');
const full = grab(doc, 'const BAY_KEYS = [');
const tints = grab(doc.slice(doc.indexOf('export const SKY: CitySky')), 'keys: [');

let bad = 0;
const fields = Object.keys(shared[0]);
if (full.length !== shared.length) { console.log(`BAY_KEYS has ${full.length} rows, KEYS ${shared.length}`); bad++; }
for (const s of shared) {
  const f = full.find((r) => r.h === s.h);
  const t = tints.find((r) => r.h === s.h);
  if (!f) { console.log(`h ${s.h}: missing from BAY_KEYS`); bad++; continue; }
  for (const k of fields) if (!(k in f)) { console.log(`h ${s.h}: BAY_KEYS lacks ${k}`); bad++; }
  for (const k of Object.keys(f)) {
    const v = f[k];
    if (typeof v === 'string' && !/^#[0-9a-f]{6}$/.test(v)) { console.log(`h ${s.h}: ${k} '${v}' is not #rrggbb`); bad++; }
  }
  const derived = Object.fromEntries(Object.entries(f).filter(([k, v]) => k === 'h' || v !== s[k]));
  const dk = Object.keys(derived).sort().join(','), tk = Object.keys(t ?? { h: s.h }).sort().join(',');
  if (dk !== tk) { console.log(`h ${s.h}: derived fields [${dk}] but SKY.keys has [${tk}]`); bad++; continue; }
  for (const k of Object.keys(derived)) if (t && derived[k] !== t[k]) { console.log(`h ${s.h}: ${k} ${derived[k]} vs ${t[k]}`); bad++; }
}
console.log(bad ? `${bad} problems` : `round trip OK: ${tints.length} tint rows match BAY_KEYS minus the shared KEYS`);

// 5.3's table: the fog bank's colours at the listed hours
const c = (hex: string) => new THREE.Color(hex);
const hours = [12.5, 17.9, 18.9, 19.6, 0, 5.6, 6.4];
const lit: string[] = [], shade: string[] = [];
for (const h of hours) {
  const r = full.find((x) => x.h === h)!;
  lit.push('#' + c(r.fog as string).lerp(c(r.cloudLit as string), 0.6).getHexString());
  shade.push('#' + c(r.fog as string).lerp(c(r.cloudShade as string), 0.55).getHexString());
}
console.log('\nfog bank (5.3) at', hours.join(' / '));
console.log('top (lit)     ', lit.join(' '));
console.log('depths (shade)', shade.join(' '));

// section 9's night factor, with evaluate()'s floor of 0.6 x cloud
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function lightsAt(h: number, cloud: number) {
  let i = 0;
  while (i < full.length - 2 && (full[i + 1].h as number) <= h) i++;
  const a = full[i], b = full[i + 1];
  const f = smooth(0, 1, (h - (a.h as number)) / ((b.h as number) - (a.h as number)));
  return Math.max((a.lights as number) + ((b.lights as number) - (a.lights as number)) * f, 0.6 * cloud);
}
const EV: [string, number, number, number, number][] = [ // name, from, to, cloud at start, cloud at end
  ['Above the Fog', 17.8, 18.9, 0.2, 0.2], ['Marine Layer', 6.0, 6.9, 0.5, 0.15], ['Noon', 12.4, 12.9, 0.15, 0.15],
  ['Lamplighter', 19.1, 19.8, 0.25, 0.25], ['Foghorn Run', 21.2, 21.8, 0.3, 0.3], ['Squall (cloud 0.85 at t 0.18)', 15.8, 16.6, 0.55, 0.3],
];
console.log('\nlights / night at start and end');
for (const [n, a, b, c0, c1] of EV) {
  const l0 = lightsAt(a, c0), l1 = lightsAt(b, c1);
  console.log(`${n.padEnd(30)} ${l0.toFixed(2)} / ${smooth(0.15, 0.85, l0).toFixed(2)}  ->  ${l1.toFixed(2)} / ${smooth(0.15, 0.85, l1).toFixed(2)}`);
}
const sq = lightsAt(15.8 + 0.8 * 0.18, 0.85);
console.log(`squall at its darkest (16.0, cloud 0.85): lights ${sq.toFixed(2)}, night ${smooth(0.15, 0.85, sq).toFixed(2)}`);
