// Everest's sky: the shared tod.ts keys with Everest's tints merged the way the framework's cityKeys()
// will (a tint at a key's hour replaces fields; a tint at a new hour inserts an interpolated key).
// Prints the merged keys, fog at 1, 3 and 6 km, and day snow against bloom; draws palette.png.
import { Img, text } from '../scripts/png';
import { writeFileSync } from 'node:fs';
type K = Record<string, any>;
const KEYS: K[] = [
  { h: 0, zenith: '#03050f', horizon: '#1c2148', away: '#121838', ground: '#0a0c16', sun: '#8fa6ff', sunI: 0.18, env: 0.35, fog: '#10153a', fogSun: '#181d44', fogD: 0.0009, exp: 1.25, cloudLit: '#2b3466', cloudShade: '#0a0d1e', stars: 1, lights: 1, bloom: 1.1, tint: '#c4ccff', sat: 1.08, con: 1.06, lift: 0.01, glow: 0.2 },
  { h: 4.6, zenith: '#060a1f', horizon: '#2a3060', away: '#161c40', ground: '#0d0f1b', sun: '#8fa6ff', sunI: 0.2, env: 0.4, fog: '#161c42', fogSun: '#232a55', fogD: 0.0009, exp: 1.2, cloudLit: '#3a3f78', cloudShade: '#0d1024', stars: 0.9, lights: 1, bloom: 1.05, tint: '#c8cfff', sat: 1.06, con: 1.06, lift: 0.01, glow: 0.2 },
  { h: 5.6, zenith: '#28306c', horizon: '#e08a8e', away: '#5c5a8a', ground: '#2b2234', sun: '#ff9a7a', sunI: 0.9, env: 0.55, fog: '#5e5a88', fogSun: '#c88a96', fogD: 0.0009, exp: 1.15, cloudLit: '#ffb3a0', cloudShade: '#4a3b6e', stars: 0.25, lights: 0.7, bloom: 0.95, tint: '#ffe0e4', sat: 1.12, con: 1.06, lift: 0.012, glow: 1.0 },
  { h: 6.4, zenith: '#4562aa', horizon: '#ffc08e', away: '#a9b0d2', ground: '#3a302c', sun: '#ffbc88', sunI: 2.4, env: 0.75, fog: '#acb0cc', fogSun: '#f4bc98', fogD: 0.0007, exp: 1.05, cloudLit: '#ffe0c0', cloudShade: '#7a6c9a', stars: 0, lights: 0.25, bloom: 0.8, tint: '#fff0e6', sat: 1.12, con: 1.07, lift: 0.006, glow: 1.0 },
  { h: 8.5, zenith: '#3a78cc', horizon: '#e9ebef', away: '#c0d5ec', ground: '#3a3a36', sun: '#fff0d8', sunI: 3.6, env: 0.85, fog: '#bccfe4', fogSun: '#eee6da', fogD: 0.00045, exp: 1.0, cloudLit: '#ffffff', cloudShade: '#9aa8c0', stars: 0, lights: 0, bloom: 0.6, tint: '#fffaf4', sat: 1.06, con: 1.08, lift: 0.0, glow: 0.5 },
  { h: 12.5, zenith: '#2a6fd0', horizon: '#d6e8f6', away: '#bcd6ee', ground: '#3d3d3a', sun: '#fff7ea', sunI: 4.0, env: 0.9, fog: '#b9d0e6', fogSun: '#dce8f2', fogD: 0.0004, exp: 1.0, cloudLit: '#ffffff', cloudShade: '#a3b2c8', stars: 0, lights: 0, bloom: 0.55, tint: '#fffaf6', sat: 1.05, con: 1.08, lift: 0.0, glow: 0.4 },
  { h: 16.2, zenith: '#3068c0', horizon: '#f2dcc0', away: '#b2c9e4', ground: '#3d3830', sun: '#ffe4b8', sunI: 3.7, env: 0.85, fog: '#b2c6de', fogSun: '#ecd6bc', fogD: 0.00045, exp: 1.0, cloudLit: '#fff2dc', cloudShade: '#a49ab0', stars: 0, lights: 0, bloom: 0.65, tint: '#fff8ee', sat: 1.14, con: 1.08, lift: 0.0, glow: 0.7 },
  { h: 17.9, zenith: '#2f5fae', horizon: '#ffb468', away: '#a8b8d4', ground: '#2e2a26', sun: '#ffc27a', sunI: 3.4, env: 0.8, fog: '#9fb0cc', fogSun: '#f4b07a', fogD: 0.00055, exp: 1.0, cloudLit: '#ffd2a0', cloudShade: '#7d7aa0', stars: 0, lights: 0.1, bloom: 0.9, tint: '#fff2e2', sat: 1.16, con: 1.09, lift: 0.0, glow: 1.3 },
  { h: 18.9, zenith: '#25397a', horizon: '#ff7d4a', away: '#c79bb6', ground: '#36272a', sun: '#ff8c50', sunI: 2.2, env: 0.65, fog: '#a07c9a', fogSun: '#ff8a5a', fogD: 0.0007, exp: 1.08, cloudLit: '#ff9a6a', cloudShade: '#5a3a64', stars: 0.05, lights: 0.45, bloom: 1.1, tint: '#ffe6d8', sat: 1.16, con: 1.08, lift: 0.008, glow: 1.5 },
  { h: 19.6, zenith: '#1a2152', horizon: '#d9566e', away: '#4b3f73', ground: '#271e2e', sun: '#ff5a50', sunI: 0.6, env: 0.5, fog: '#3e3866', fogSun: '#b04a66', fogD: 0.0008, exp: 1.18, cloudLit: '#d06090', cloudShade: '#2e2148', stars: 0.35, lights: 0.85, bloom: 1.15, tint: '#f0d0ec', sat: 1.14, con: 1.07, lift: 0.01, glow: 1.0 },
  { h: 20.6, zenith: '#070a1f', horizon: '#262a58', away: '#141a3a', ground: '#0c0e19', sun: '#8fa6ff', sunI: 0.2, env: 0.38, fog: '#141a3a', fogSun: '#1c2148', fogD: 0.0009, exp: 1.25, cloudLit: '#373f7a', cloudShade: '#0b0e22', stars: 0.9, lights: 1, bloom: 1.1, tint: '#c8cfff', sat: 1.08, con: 1.06, lift: 0.01, glow: 0.2 },
];
KEYS.push({ ...KEYS[0], h: 24 });
// ---- Everest's tints (the table in ATMOSPHERE.md section 5.1)
const NIGHT = { zenith: '#01030b', horizon: '#121a3e', away: '#0b1230', ground: '#111830', env: 0.42, fog: '#0d1434', fogSun: '#141c44', fogD: 0.00022, exp: 1.3, cloudLit: '#34407a', cloudShade: '#070a1a', bloom: 1.0, tint: '#c2ceff', sat: 1.04, con: 1.08, lift: 0.012, glow: 0.15 };
export const TINTS: K[] = [
  { h: 0, ...NIGHT },
  { h: 4.6, zenith: '#040820', horizon: '#26305e', away: '#121a3c', ground: '#141a30', fog: '#121a40', fogSun: '#1e2650', fogD: 0.00022, cloudLit: '#3a4278', cloudShade: '#0a0e22', stars: 0.95, exp: 1.25, env: 0.42, bloom: 1.0 },
  { h: 5.6, zenith: '#1b2560', horizon: '#ef8f86', away: '#4c4a86', ground: '#2a2a44', sun: '#ff9f8a', sunI: 0.7, env: 0.5, fog: '#575a8a', fogSun: '#d98e98', fogD: 0.0002, exp: 1.15, cloudLit: '#ffb0a4', cloudShade: '#3e3666', stars: 0.3, lights: 0.75, bloom: 0.9, tint: '#ffe2e6', sat: 1.14, con: 1.08, lift: 0.012, glow: 1.0 },
  { h: 6.05, zenith: '#26357a', horizon: '#ffa070', away: '#8a6aa0', ground: '#34304a', sun: '#ff8f6e', sunI: 1.1, env: 0.55, fog: '#7e74a2', fogSun: '#f2a08a', fogD: 0.0002, exp: 1.1, cloudLit: '#ffc0a0', cloudShade: '#5a4a78', stars: 0.08, lights: 0.55, bloom: 0.8, tint: '#ffe8e2', sat: 1.16, con: 1.08, lift: 0.01, glow: 1.3 },
  { h: 6.4, zenith: '#3557a8', horizon: '#ffbe86', away: '#a7a8d4', ground: '#4a4658', sun: '#ffb47e', sunI: 2.2, env: 0.6, fog: '#a6abcc', fogSun: '#f6b994', fogD: 0.00018, exp: 1.02, cloudLit: '#ffdcbc', cloudShade: '#6e6898', lights: 0.3, bloom: 0.6, sat: 1.12, con: 1.08, lift: 0.004, glow: 1.1 },
  { h: 8.5, zenith: '#1d5ac6', horizon: '#d9e8f5', away: '#a6c4ea', ground: '#5c6474', sun: '#fff3e0', sunI: 3.8, env: 0.7, fog: '#b3c9e4', fogSun: '#eee8de', fogD: 0.00015, exp: 0.95, cloudShade: '#93a5c4', bloom: 0.42, tint: '#fafbff', sat: 1.08, con: 1.1, glow: 0.45 },
  { h: 12.5, zenith: '#1149c4', horizon: '#cde2f5', away: '#9fc0ea', ground: '#626b7a', sun: '#fff9f0', env: 0.7, fog: '#b0c8e6', fogSun: '#d9e7f4', fogD: 0.00013, exp: 0.92, cloudShade: '#98aaca', bloom: 0.38, tint: '#f6f9ff', sat: 1.07, con: 1.12, glow: 0.3 },
  { h: 16.2, zenith: '#1752be', horizon: '#e6dccb', away: '#a3bee4', ground: '#5e626e', sun: '#ffe8c6', env: 0.68, fog: '#acc2de', fogSun: '#ecdcc6', fogD: 0.00015, exp: 0.95, cloudLit: '#fff4e4', cloudShade: '#9698b6', bloom: 0.45, tint: '#fffaf2', sat: 1.1, con: 1.1, glow: 0.6 },
  { h: 17.9, zenith: '#1d4ca6', horizon: '#ffbb74', away: '#9db2d8', ground: '#4e4c58', sun: '#ffc47e', env: 0.62, fog: '#9aaed0', fogSun: '#f7b57e', fogD: 0.00018, exp: 0.98, cloudLit: '#ffd6a4', cloudShade: '#7a78a2', lights: 0.15, bloom: 0.7, tint: '#fff0de', con: 1.1 },
  { h: 18.9, zenith: '#1c2c70', horizon: '#ff7c46', away: '#b68fb8', ground: '#3e3040', sun: '#ff8a4e', sunI: 2.3, env: 0.55, fog: '#977aa0', fogSun: '#ff8e5c', fogD: 0.00022, exp: 1.06, cloudLit: '#ffa070', cloudShade: '#573a62', lights: 0.5, bloom: 0.95, tint: '#ffe4d6', sat: 1.18, lift: 0.006, glow: 1.6 },
  { h: 19.25, zenith: '#18225e', horizon: '#f06a62', away: '#7a5a92', ground: '#2e2638', sun: '#ff6c5a', sunI: 1.0, env: 0.5, fog: '#5e4c7e', fogSun: '#d0607a', fogD: 0.00024, exp: 1.12, cloudLit: '#e87a8e', cloudShade: '#3a2852', stars: 0.15, lights: 0.75, bloom: 1.0, tint: '#f6dae6', sat: 1.16, con: 1.08, lift: 0.008, glow: 1.3 },
  { h: 19.6, zenith: '#121a4a', horizon: '#c25270', away: '#3c3a72', ground: '#1c1a30', sun: '#ff6a5a', sunI: 0.5, env: 0.45, fog: '#30325e', fogSun: '#974866', fogD: 0.00025, exp: 1.2, cloudLit: '#c45e8c', cloudShade: '#221a3e', stars: 0.45, lights: 0.9, bloom: 1.05, tint: '#ead2ee', sat: 1.12, con: 1.08, glow: 0.9 },
  { h: 20.6, ...NIGHT, horizon: '#141c42', stars: 0.95 },
  { h: 24, ...NIGHT },
];
// ---- cityKeys(), as DESIGN.md describes it
const hex = (s: string) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);
const toHex = (c: number[]) => '#' + c.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0')).join('');
const ss = (t: number) => t * t * (3 - 2 * t);
function lerpKey(a: K, b: K, h: number): K {
  const f = ss(Math.min(1, Math.max(0, (h - a.h) / (b.h - a.h))));
  const o: K = { h };
  for (const k of Object.keys(a)) if (k !== 'h') o[k] = typeof a[k] === 'string' ? toHex(hex(a[k]).map((v, i) => v + (hex(b[k])[i] - v) * f)) : a[k] + (b[k] - a[k]) * f;
  return o;
}
export function cityKeys(tints: K[]): K[] {
  const keys = KEYS.map((k) => ({ ...k }));
  for (const t of tints) {
    let k = keys.find((x) => Math.abs(x.h - t.h) < 1e-6);
    if (!k) { const i = keys.findIndex((x) => x.h > t.h); k = lerpKey(keys[i - 1], keys[i], t.h); keys.splice(i, 0, k); }
    Object.assign(k, t);
  }
  return keys;
}
const K2 = cityKeys(TINTS);
const out: string[] = [];
const log = (s: string) => { out.push(s); console.log(s); };
// the fog the shaders apply: FogExp2 with the height term (shaderChunks.ts), base 2 m
const fogAt = (fogD: number, d: number, y: number, base = 2) => 1 - Math.exp(-d * d * fogD * fogD * (0.3 + 0.95 * Math.exp(-Math.max(y - base, 0) * 0.012)));
const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
const lum = (c: number[]) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
log('Merged Everest keys (h, zenith, horizon, away, ground, sun, sunI, env, fog, fogSun, fogD, exp, bloom)');
for (const k of K2) log(`  ${k.h.toFixed(2).padStart(5)} ${k.zenith} ${k.horizon} ${k.away} ${k.ground} ${k.sun} ${k.sunI.toFixed(2)} ${k.env.toFixed(2)} ${k.fog} ${k.fogSun} ${k.fogD.toFixed(5)} ${k.exp.toFixed(2)} ${k.bloom.toFixed(2)}`);
log('\nFog share (base 2 m today / base 60 m proposed) on the valley floor (y 120) and the summit (y 1200)');
for (const k of K2) {
  const r = (y: number, base: number) => [1000, 3000, 6000].map((d) => Math.round(fogAt(k.fogD, d, y, base) * 100)).join('/');
  log(`  ${k.h.toFixed(2).padStart(5)}  floor ${r(120, 2).padEnd(9)} (${r(120, 60).padEnd(9)})  summit ${r(1200, 2)} %  [1/3/6 km]   shared key would give floor ${[1000, 3000, 6000].map((d) => Math.round(fogAt(KEYS.find((x) => Math.abs(x.h - k.h) < 0.01)?.fogD ?? k.fogD, d, 120) * 100)).join('/')}`);
}
// day snow: albedo (sRGB) under the sun (flat and sun-facing) plus the sky's ambient, in linear HDR
log('\nSnow radiance in linear HDR (bloom reads it before exposure; threshold 0.82 today, 1.10 proposed)');
const SNOW = '#dfe6ec';
for (const k of K2.filter((x) => x.h >= 6.4 && x.h <= 18.9)) {
  const a = lum(hex(SNOW).map(lin));
  const dayT = (k.h - 6.2) / 12.9, el = Math.max(0, Math.sin(dayT * Math.PI) * 0.95);
  const sky = (lum(hex(k.zenith).map(lin)) + 2 * lum(hex(k.horizon).map(lin))) / 3;
  const amb = a * sky * k.env;
  const flat = (a * k.sunI * Math.sin(el)) / Math.PI + amb, face = (a * k.sunI) / Math.PI + amb;
  log(`  ${k.h.toFixed(2).padStart(5)} sun el ${((el * 180) / Math.PI).toFixed(0).padStart(2)}  flat snow ${flat.toFixed(2)}  sun-facing ${face.toFixed(2)}  shade ${amb.toFixed(2)}  -> blooms at 0.82: ${flat > 0.82 ? 'YES' : 'no '} / at 1.10: ${face > 1.1 ? 'faces only' : 'no'}`);
}
writeFileSync(new URL('./out-palette.txt', import.meta.url), out.join('\n') + '\n');
// ---- palette.png: one row per key; swatches, then a sky strip (away -> horizon -> zenith)
const cols = ['zenith', 'horizon', 'away', 'ground', 'sun', 'fog', 'fogSun', 'cloudLit', 'cloudShade', 'tint'];
const W = 40 + cols.length * 46 + 140, RH = 34, img = new Img(W, 24 + K2.length * RH);
for (let i = 0; i < img.W * img.H; i++) img.data.set([24, 24, 28], i * 3);
cols.forEach((c, j) => text(img, 40 + j * 46, 4, c.slice(0, 7), [220, 220, 220]));
K2.forEach((k, r) => {
  const y0 = 22 + r * RH;
  text(img, 2, y0 + 10, k.h.toFixed(2), [230, 230, 230]);
  cols.forEach((c, j) => { const v = hex(k[c]).map((x) => x * 255); for (let y = 0; y < RH - 4; y++) for (let x = 0; x < 42; x++) img.set(40 + j * 46 + x, y0 + y, v); });
  const x0 = 40 + cols.length * 46 + 6;
  for (let y = 0; y < RH - 4; y++) {
    const t = 1 - y / (RH - 5), up = t;
    const base = hex(k.horizon).map((v, i) => v + (hex(k.away)[i] - v) * 0.0);
    const c = base.map((v, i) => v + (hex(k.zenith)[i] - v) * (1 - Math.exp(-up * 4)));
    for (let x = 0; x < 64; x++) img.set(x0 + x, y0 + y, c.map((v) => v * 255));
    const ca = hex(k.away).map((v, i) => v + (hex(k.zenith)[i] - v) * (1 - Math.exp(-up * 4)));
    for (let x = 66; x < 130; x++) img.set(x0 + x, y0 + y, ca.map((v) => v * 255));
  }
});
img.save(new URL('./palette.png', import.meta.url).pathname);
log('wrote palette.png');
