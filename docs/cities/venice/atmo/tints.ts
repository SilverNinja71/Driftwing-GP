// Derive Venice's CitySky.keys (KeyTint[]) from its full key table by dropping the fields equal to the
// shared KEYS in tod.ts, and print both tables for ATMOSPHERE.md 5.1.
// Run: cd /home/user/driftwing-gp && node_modules/.bin/tsx <this file>
import { readFileSync } from 'node:fs';

type Row = Record<string, number | string>;
const src = readFileSync('/home/user/driftwing-gp/src/render/tod.ts', 'utf8');
const block = src.slice(src.indexOf('const KEYS: Key[] = ['), src.indexOf('];', src.indexOf('const KEYS: Key[] = [')));
const SHARED: Row[] = [...block.matchAll(/\{ h: [^}]+\}/g)].map((m) => Function(`return (${m[0]})`)() as Row);

export const VENICE_KEYS: Row[] = [
  { h: 0,    zenith: '#040817', horizon: '#2a2c55', away: '#161c3e', ground: '#0b0d18', sun: '#9fb2ff', sunI: 0.2,  env: 0.4,  fog: '#17193c', fogSun: '#262650', fogD: 0.00085, exp: 1.24, cloudLit: '#3a3d70', cloudShade: '#0c0e22', stars: 0.8,  lights: 1,    bloom: 1.14, tint: '#c8cdfa', sat: 1.08, con: 1.06, lift: 0.012, glow: 0.22 },
  { h: 4.6,  zenith: '#070b22', horizon: '#343463', away: '#1a1f44', ground: '#0e1020', sun: '#9fb2ff', sunI: 0.22, env: 0.42, fog: '#1c2046', fogSun: '#2c2d5a', fogD: 0.00095, exp: 1.2,  cloudLit: '#45457e', cloudShade: '#0f1228', stars: 0.75, lights: 1,    bloom: 1.08, tint: '#ccd0ff', sat: 1.06, con: 1.06, lift: 0.012, glow: 0.22 },
  { h: 5.6,  zenith: '#2c3672', horizon: '#eaa09a', away: '#6c6a96', ground: '#2e2838', sun: '#ffa688', sunI: 0.85, env: 0.6,  fog: '#7a7698', fogSun: '#dca4a4', fogD: 0.0011,  exp: 1.15, cloudLit: '#ffbcaa', cloudShade: '#4e4374', stars: 0.2,  lights: 0.7,  bloom: 1.0,  tint: '#ffe4e6', sat: 1.08, con: 1.04, lift: 0.016, glow: 1.1 },
  { h: 6.4,  zenith: '#4a68ac', horizon: '#ffc89a', away: '#b6b8d6', ground: '#3c3430', sun: '#ffc492', sunI: 2.3,  env: 0.8,  fog: '#b9b8d0', fogSun: '#f6c6a2', fogD: 0.0009,  exp: 1.05, cloudLit: '#ffe4c6', cloudShade: '#82769e', stars: 0,    lights: 0.25, bloom: 0.85, tint: '#fff0e8', sat: 1.08, con: 1.05, lift: 0.008, glow: 1.1 },
  { h: 8.5,  zenith: '#3f7cc8', horizon: '#e4eaee', away: '#c6d8ea', ground: '#3c3c38', sun: '#fff0da', sunI: 3.5,  env: 0.88, fog: '#c4d4e2', fogSun: '#ece8e0', fogD: 0.0005,  exp: 1.0,  cloudLit: '#ffffff', cloudShade: '#a0acc2', stars: 0,    lights: 0,    bloom: 0.6,  tint: '#fffaf4', sat: 1.04, con: 1.07, lift: 0.002, glow: 0.55 },
  { h: 12.5, zenith: '#3474c8', horizon: '#dae6ee', away: '#c2d8ec', ground: '#403f3a', sun: '#fff6ea', sunI: 3.9,  env: 0.92, fog: '#bfd2e2', fogSun: '#e0e8ee', fogD: 0.00045, exp: 1.0,  cloudLit: '#ffffff', cloudShade: '#a8b6ca', stars: 0,    lights: 0,    bloom: 0.55, tint: '#fffaf6', sat: 1.04, con: 1.07, lift: 0.002, glow: 0.45 },
  { h: 16.2, zenith: '#3a6cbc', horizon: '#f2dec4', away: '#b8cce4', ground: '#403a32', sun: '#ffe6bc', sunI: 3.6,  env: 0.86, fog: '#b8c8dc', fogSun: '#eed8c0', fogD: 0.0005,  exp: 1.0,  cloudLit: '#fff2de', cloudShade: '#a89eb4', stars: 0,    lights: 0,    bloom: 0.66, tint: '#fff8ee', sat: 1.12, con: 1.07, lift: 0,     glow: 0.75 },
  { h: 17.9, zenith: '#3462ae', horizon: '#ffbe74', away: '#bcb4d0', ground: '#34302a', sun: '#ffd28a', sunI: 3.4,  env: 0.82, fog: '#a8b2cc', fogSun: '#f8bc84', fogD: 0.0006,  exp: 1.0,  cloudLit: '#ffd8a8', cloudShade: '#8a7ea4', stars: 0,    lights: 0.1,  bloom: 0.92, tint: '#fff2e0', sat: 1.16, con: 1.08, lift: 0,     glow: 1.4 },
  { h: 18.9, zenith: '#4a5c9c', horizon: '#ff9a5c', away: '#d6a2b8', ground: '#3a2a2c', sun: '#ff9456', sunI: 2.2,  env: 0.68, fog: '#b48aa4', fogSun: '#ff9864', fogD: 0.00075, exp: 1.08, cloudLit: '#ffa474', cloudShade: '#66406c', stars: 0.04, lights: 0.45, bloom: 1.12, tint: '#ffe6d6', sat: 1.16, con: 1.07, lift: 0.008, glow: 1.6 },
  { h: 19.6, zenith: '#1c2558', horizon: '#d86478', away: '#50467c', ground: '#2a2032', sun: '#ff6656', sunI: 0.6,  env: 0.52, fog: '#463e70', fogSun: '#b4566e', fogD: 0.00085, exp: 1.18, cloudLit: '#d66a96', cloudShade: '#30244c', stars: 0.3,  lights: 0.85, bloom: 1.18, tint: '#eed2ec', sat: 1.12, con: 1.06, lift: 0.012, glow: 1.05 },
  { h: 20.6, zenith: '#070b20', horizon: '#2c2c58', away: '#181d40', ground: '#0d0f1c', sun: '#9fb2ff', sunI: 0.2,  env: 0.4,  fog: '#181c40', fogSun: '#22244c', fogD: 0.00085, exp: 1.24, cloudLit: '#3e4278', cloudShade: '#0d1024', stars: 0.8,  lights: 1,    bloom: 1.14, tint: '#c8cdfa', sat: 1.08, con: 1.06, lift: 0.012, glow: 0.22 },
];
VENICE_KEYS.push({ ...VENICE_KEYS[0], h: 24 });

const fmt = (k: string, v: number | string) => `${k}: ${typeof v === 'string' ? `'${v}'` : v}`;
console.log('// tints (fields equal to the shared keys dropped)');
let dropped = 0, kept = 0;
for (const row of VENICE_KEYS) {
  const sh = SHARED.find((r) => r.h === row.h);
  if (!sh) throw new Error(`no shared key at ${row.h}`);
  const parts = Object.entries(row).filter(([k, v]) => k === 'h' || v !== sh[k]);
  dropped += Object.keys(row).length - parts.length; kept += parts.length - 1;
  console.log(`    { ${parts.map(([k, v]) => fmt(k, v)).join(', ')} },`);
}
console.log(`// ${kept} fields set, ${dropped} equal to the shared table`);
// LAYOUT's two tints at new hours, for comparison: 18.0 sun #ffd28a; 19.0 horizon #ff9a5c, zenith #5b6fa8
