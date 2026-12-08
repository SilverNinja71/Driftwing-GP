// Greece's sky keys (full values) and the KeyTint[] derived from them by dropping every field equal to
// the shared KEYS in tod.ts (copied here: tod.ts doesn't export them). usage: tsx tints.ts
type K = Record<string, number | string> & { h: number };
export const SHARED: K[] = [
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
  { h: 24, zenith: '#03050f', horizon: '#1c2148', away: '#121838', ground: '#0a0c16', sun: '#8fa6ff', sunI: 0.18, env: 0.35, fog: '#10153a', fogSun: '#181d44', fogD: 0.0009, exp: 1.25, cloudLit: '#2b3466', cloudShade: '#0a0d1e', stars: 1, lights: 1, bloom: 1.1, tint: '#c4ccff', sat: 1.08, con: 1.06, lift: 0.01, glow: 0.2 },
];
// Greece: clear meltemi air (fog about 0.7x), a deeper noon blue with a pale heat-haze horizon, honey-gold
// golden hour, an orange-gold Aegean sunset with a pink-mauve away side, the violet dusk ("violet-crowned"),
// a deep-blue starry night with no city glow.
export const GREECE: K[] = [
  { h: 0, zenith: '#03061a', horizon: '#1a2450', away: '#111a3e', ground: '#090c18', sun: '#8fa6ff', sunI: 0.2, env: 0.36, fog: '#0f1738', fogSun: '#16204a', fogD: 0.00062, exp: 1.25, cloudLit: '#2c3870', cloudShade: '#090d20', stars: 1, lights: 1, bloom: 1.1, tint: '#c2ccff', sat: 1.1, con: 1.06, lift: 0.01, glow: 0.2 },
  { h: 4.6, zenith: '#060b24', horizon: '#28336a', away: '#151d44', ground: '#0c0f1c', sun: '#8fa6ff', sunI: 0.2, env: 0.4, fog: '#151d46', fogSun: '#222b5c', fogD: 0.00062, exp: 1.2, cloudLit: '#3a4280', cloudShade: '#0c1026', stars: 0.9, lights: 1, bloom: 1.05, tint: '#c6cfff', sat: 1.08, con: 1.06, lift: 0.01, glow: 0.2 },
  { h: 5.6, zenith: '#2a3474', horizon: '#f0a088', away: '#7a6c9e', ground: '#2c2436', sun: '#ffa080', sunI: 0.9, env: 0.55, fog: '#6e6a98', fogSun: '#dc9c96', fogD: 0.0007, exp: 1.15, cloudLit: '#ffbca4', cloudShade: '#4c3e72', stars: 0.22, lights: 0.7, bloom: 0.95, tint: '#ffe4e2', sat: 1.14, con: 1.06, lift: 0.012, glow: 1.05 },
  { h: 6.4, zenith: '#4868b4', horizon: '#ffcc96', away: '#b2b8da', ground: '#3c322c', sun: '#ffc08a', sunI: 2.5, env: 0.75, fog: '#b2b6d2', fogSun: '#f6c49e', fogD: 0.0005, exp: 1.05, cloudLit: '#ffe4c4', cloudShade: '#7a6e9e', stars: 0, lights: 0.2, bloom: 0.8, tint: '#fff2e6', sat: 1.14, con: 1.07, lift: 0.006, glow: 1.05 },
  { h: 8.5, zenith: '#2d72d4', horizon: '#e4eef6', away: '#bed8f0', ground: '#403c34', sun: '#fff2dc', sunI: 3.8, env: 0.88, fog: '#c0d6ec', fogSun: '#f0ebe0', fogD: 0.00032, exp: 1.0, cloudLit: '#ffffff', cloudShade: '#9cacc4', stars: 0, lights: 0, bloom: 0.62, tint: '#fffaf4', sat: 1.08, con: 1.09, lift: 0.0, glow: 0.5 },
  { h: 12.5, zenith: '#1d62cc', horizon: '#dbe9f6', away: '#b8d6f2', ground: '#454036', sun: '#fff8ee', sunI: 4.2, env: 0.92, fog: '#c2d8ee', fogSun: '#e2ecf6', fogD: 0.0003, exp: 0.98, cloudLit: '#ffffff', cloudShade: '#a6b6cc', stars: 0, lights: 0, bloom: 0.62, tint: '#fffbf6', sat: 1.07, con: 1.1, lift: 0.0, glow: 0.42 },
  { h: 16.2, zenith: '#2866c6', horizon: '#f4e2c6', away: '#b4cdea', ground: '#423b30', sun: '#ffe6bc', sunI: 3.8, env: 0.86, fog: '#b6cae2', fogSun: '#efd8bc', fogD: 0.00034, exp: 1.0, cloudLit: '#fff2de', cloudShade: '#a69cb2', stars: 0, lights: 0, bloom: 0.66, tint: '#fff8ee', sat: 1.14, con: 1.09, lift: 0.0, glow: 0.75 },
  { h: 17.9, zenith: '#2a5cb0', horizon: '#ffb862', away: '#a4b8d8', ground: '#33291f', sun: '#ffc476', sunI: 3.5, env: 0.8, fog: '#a2b2ca', fogSun: '#f6b276', fogD: 0.0004, exp: 1.0, cloudLit: '#ffd6a0', cloudShade: '#7c78a2', stars: 0, lights: 0.05, bloom: 0.92, tint: '#fff2e0', sat: 1.2, con: 1.09, lift: 0.0, glow: 1.4 },
  { h: 18.9, zenith: '#28397c', horizon: '#ff8640', away: '#c494be', ground: '#3a2828', sun: '#ff8e4c', sunI: 2.3, env: 0.66, fog: '#a47e9e', fogSun: '#ff9058', fogD: 0.00048, exp: 1.08, cloudLit: '#ffa06a', cloudShade: '#5a3b66', stars: 0.04, lights: 0.35, bloom: 1.12, tint: '#ffe8d8', sat: 1.2, con: 1.08, lift: 0.008, glow: 1.6 },
  { h: 19.6, zenith: '#1a2056', horizon: '#dc5c78', away: '#5a4284', ground: '#281e32', sun: '#ff5c52', sunI: 0.6, env: 0.5, fog: '#423870', fogSun: '#b24e6a', fogD: 0.00058, exp: 1.18, cloudLit: '#d466a0', cloudShade: '#2e224e', stars: 0.35, lights: 0.85, bloom: 1.15, tint: '#eed0ee', sat: 1.16, con: 1.07, lift: 0.01, glow: 1.05 },
  { h: 20.6, zenith: '#060a22', horizon: '#22295c', away: '#121a3e', ground: '#0b0d1a', sun: '#8fa6ff', sunI: 0.2, env: 0.38, fog: '#121a3e', fogSun: '#1a224c', fogD: 0.00062, exp: 1.25, cloudLit: '#343e7c', cloudShade: '#0a0e24', stars: 0.95, lights: 1, bloom: 1.1, tint: '#c6cfff', sat: 1.1, con: 1.06, lift: 0.01, glow: 0.2 },
  { h: 24, zenith: '#03061a', horizon: '#1a2450', away: '#111a3e', ground: '#090c18', sun: '#8fa6ff', sunI: 0.2, env: 0.36, fog: '#0f1738', fogSun: '#16204a', fogD: 0.00062, exp: 1.25, cloudLit: '#2c3870', cloudShade: '#090d20', stars: 1, lights: 1, bloom: 1.1, tint: '#c2ccff', sat: 1.1, con: 1.06, lift: 0.01, glow: 0.2 },
];
export function tints() {
  return GREECE.map((g, i) => {
    const t: K = { h: g.h };
    for (const k of Object.keys(g)) if (k !== 'h' && g[k] !== SHARED[i][k]) t[k] = g[k];
    return t;
  });
}
/** tod.ts's blend of one numeric field at an hour */
export function at(keys: K[], hour: number, field: string) {
  let i = 0;
  while (i < keys.length - 2 && keys[i + 1].h <= hour) i++;
  const a = keys[i], b = keys[i + 1];
  const t = Math.min(1, Math.max(0, (hour - a.h) / (b.h - a.h)));
  const f = t * t * (3 - 2 * t);
  return (a[field] as number) + ((b[field] as number) - (a[field] as number)) * f;
}
if (process.argv[1]?.endsWith('tints.ts')) {
  for (const t of tints()) console.log(`    ${JSON.stringify(t).replace(/"(\w+)":/g, '$1: ').replace(/,(?=\w)/g, ', ').replace(/"/g, "'")},`);
}
