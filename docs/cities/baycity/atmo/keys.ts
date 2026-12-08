// The bay city's sky keys: the tints (only what differs from tod.ts's shared KEYS) and the full table built
// from them, printed in the two forms ATMOSPHERE.md 5.1 uses. tints.ts checks the round trip from the doc.
// Run: ./node_modules/.bin/tsx keys.ts
import { readFileSync } from 'node:fs';
const grab = (text: string, start: string) => {
  const i = text.indexOf(start), a = text.indexOf('[', i), b = text.indexOf('];', a);
  return (0, eval)(text.slice(a, b + 1)) as Record<string, number | string>[];
};
const shared = grab(readFileSync('/home/user/driftwing-gp/src/render/tod.ts', 'utf8'), 'const KEYS: Key[]');
const NIGHT = { horizon: '#35283e', away: '#1a1c36', fog: '#1c1a30', fogSun: '#24203a', fogD: 0.00095, cloudLit: '#4a3c58', stars: 0.55, tint: '#d2d0ee' };
const TINTS: Record<string, number | string>[] = [
  { h: 0, zenith: '#060a1c', ...NIGHT },
  { h: 4.6, horizon: '#2c2a46', away: '#1c1e3c', fog: '#1e1c38', fogSun: '#2a2646', fogD: 0.00095, cloudLit: '#463e60', stars: 0.5, tint: '#d0d0f4' },
  { h: 5.6, zenith: '#2a3266', horizon: '#d8a0a0', away: '#646288', sun: '#ffa888', fog: '#6c6a8c', fogSun: '#c8999e', fogD: 0.001, cloudLit: '#f0b8a8', cloudShade: '#4c4670', stars: 0.2, tint: '#f6e2e6', sat: 1.08, glow: 0.9 },
  { h: 6.4, zenith: '#4a64a8', horizon: '#f2c4a0', sun: '#ffc898', sunI: 2.2, fog: '#b0b4c8', fogSun: '#f0c4a4', fogD: 0.0008, cloudShade: '#7a7494', lights: 0.3, sat: 1.08, glow: 0.9 },
  { h: 8.5, zenith: '#3270c8', horizon: '#d6e0ea', away: '#b4c8e0', fog: '#bccad8', fogSun: '#e8e4dc', fogD: 0.0005, cloudShade: '#98a6bc', tint: '#f8f8f8', sat: 1.04, con: 1.07 },
  { h: 12.5, zenith: '#2d6cc8', horizon: '#d4e0ea', away: '#b8cfe4', sun: '#fff4e4', sunI: 3.9, fog: '#bfcdd8', fogSun: '#e2e6ea', fogD: 0.00045, cloudShade: '#9aa6b4', tint: '#f6f8fa', sat: 1.02, con: 1.07 },
  { h: 16.2, horizon: '#e6dcc8', away: '#aac0dc', fog: '#b4c2d4', fogSun: '#e8d6bc', fogD: 0.0005, cloudShade: '#9c9cb0', sat: 1.1 },
  { h: 17.9, away: '#9fb2cc', fog: '#a6b2c6', fogD: 0.0006 },
  { h: 18.9, away: '#b99ab8', fogD: 0.00075, cloudShade: '#583c66' },
  { h: 19.6, horizon: '#c85a78', away: '#4a4472', fogSun: '#9c4c6c', fogD: 0.00085, cloudLit: '#c96690', stars: 0.25 },
  { h: 20.6, horizon: '#33283f', away: '#181b36', fog: '#1c1a32', fogSun: '#24203c', fogD: 0.00095, cloudLit: '#463a56', stars: 0.5, tint: '#d2d0ee' },
  { h: 24, zenith: '#060a1c', ...NIGHT },
];
const fmt = (k: string, v: number | string) => `${k}: ${typeof v === 'string' ? `'${v}'` : v}`;
console.log('// SKY.keys (tints)');
for (const t of TINTS) {
  const s = shared.find((k) => k.h === t.h)!;
  for (const f of Object.keys(t)) if (f !== 'h' && t[f] === s[f]) throw new Error(`${t.h} ${f} equals the shared value`);
  console.log(`    { ${Object.entries(t).map(([k, v]) => fmt(k, v)).join(', ')} },`);
}
console.log('\n// BAY_KEYS (full)');
const fields = Object.keys(shared[0]);
for (const s of shared) {
  const t = TINTS.find((x) => x.h === s.h) ?? {};
  console.log(`  { ${fields.map((f) => fmt(f, (t as any)[f] ?? s[f])).join(', ')} },`);
}
