// Helionisos: the Land (CITY.md 4). The height function is region.ts (a port of LAYOUT 3.1); this
// adds the rim village and the plateau biomes, tree cover, the fine chunks and the ground paint.
// Pure TS (no three.js).

import { Simplex } from '../../core/rng';
import { smoothstep } from '../../core/math';
import type { GroundSample, Land } from '../types';
import { naturalHeight, biomeAt, plateauEdgeX } from './region';

const n = new Simplex(31337);

export type GreekBiome = 'town' | 'village' | 'rock' | 'olive' | 'scrub' | 'plateau' | 'caldera' | 'beach';

/** LAYOUT's six biomes plus Asprochori (`village`) and the rim plateau (ATMOSPHERE 2.2, verbatim). */
export function greekBiome(x: number, z: number): GreekBiome {
  const b = biomeAt(x, z);
  if (b === 'beach' || b === 'rock' || b === 'town') return b;
  // the box first: the height is only needed inside it
  if (x < -990 && x > -1470 && z < -265 && z > -450 && naturalHeight(x, z) > 55) return 'village';
  if (b !== 'caldera' && z < -400 && x < plateauEdgeX(z) - 30 && x > -1900) return 'plateau';
  return b;
}

const TREES: Record<string, number> = { town: 0.12, village: 0.05, caldera: 0, olive: 0.6, scrub: 0.3, plateau: 0.15, beach: 0.04, rock: 0.15 };

/** Chunks that need the fine mesh: the Rock with the Propylaia ramp and the theatre, the Skala and
 *  its benches, Icarus Cove, the temple platform, and the dig's walls. */
export const FINE: [x0: number, z0: number, x1: number, z1: number][] = [
  [-290, -80, 370, 280], [-800, -600, -430, -180], [-1760, -480, -1540, -220], [-2020, -320, -1900, -195], [260, 270, 340, 330],
];

// ---- colours: sRGB hex in, linear out, made once ----
type RGB = [number, number, number];
const toLin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
function srgb(hex: string): RGB {
  const v = parseInt(hex.slice(1), 16);
  return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
}
const lin = (hex: string): RGB => srgb(hex).map(toLin) as RGB;
/** A colour with its HSL saturation scaled (clamped to 1), then made linear. */
function saturated(hex: string, k: number): RGB {
  const [r, g, b] = srgb(hex);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (d === 0) return [toLin(r), toLin(g), toLin(b)];
  const s0 = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  let h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h /= 6;
  const s = Math.min(1, s0 * k);
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const f = (t: number) => {
    t = (t + 1) % 1;
    return t < 1 / 6 ? p + (q - p) * 6 * t : t < 0.5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p;
  };
  return [toLin(f(h + 1 / 3)), toLin(f(h)), toLin(f(h - 1 / 3))];
}

const SEA_SHALLOW = lin('#62c6bd'), SEA_DEEP = lin('#16456a');
const SAND_BLACK = lin('#2a2624'), SAND_BLACK_DRY = lin('#3b3633');
const BEACH = lin('#d9c9a3'), LIMESTONE = lin('#c4b393');
// the caldera bands, saturation x 1.6 until Land.rockPaint (R8) exists (CITY.md 4.3 rule 5)
const PUMICE = saturated('#d8ccb2', 1.6), ASH = saturated('#7b746c', 1.6), TUFF = saturated('#b08a52', 1.6);
const RUST = saturated('#7a3e2c', 1.6), LAVA = saturated('#4a2f27', 1.6);

const STYLE: Record<GreekBiome, { base: RGB; alt: RGB; mix: number; veg: number }> = {
  town: { base: lin('#cbbfa8'), alt: lin('#b5a587'), mix: 0.35, veg: 0.25 },
  village: { base: lin('#d6cfc0'), alt: lin('#bdb3a0'), mix: 0.3, veg: 0.15 },
  rock: { base: lin('#b9a98c'), alt: lin('#a8977a'), mix: 0.4, veg: 0.35 },
  olive: { base: lin('#8f5a3c'), alt: lin('#b89c5a'), mix: 0.55, veg: 0.8 },
  scrub: { base: lin('#b7a46a'), alt: lin('#8c8a5a'), mix: 0.45, veg: 0.9 },
  plateau: { base: lin('#b9b1a0'), alt: lin('#a39886'), mix: 0.4, veg: 0.5 },
  caldera: { base: lin('#7a3e2c'), alt: lin('#5d4438'), mix: 0.5, veg: 0.1 },
  beach: { base: lin('#d9c9a3'), alt: lin('#c9b48a'), mix: 0.3, veg: 0 },
};
const BANDED = new Set<GreekBiome>(['caldera', 'village', 'plateau', 'scrub', 'beach']);

function set(o: GroundSample, c: RGB) { o.r = c[0]; o.g = c[1]; o.b = c[2]; }
function mix(o: GroundSample, a: RGB, b: RGB, k: number) {
  o.r = a[0] + (b[0] - a[0]) * k; o.g = a[1] + (b[1] - a[1]) * k; o.b = a[2] + (b[2] - a[2]) * k;
}
const noise = (x: number, z: number, f = 1) => n.noise(x * f, z * f);

/** What the ground is made of (CITY.md 4.3): the first rule that matches wins. */
export function ground(x: number, z: number, h: number, ny: number, _roadDist: number, _theme: string, o: GroundSample) {
  o.veg = 0; o.rock = 0; o.tone = 0;
  // 1. under the sea
  if (h < -0.3) { mix(o, SEA_SHALLOW, SEA_DEEP, smoothstep(0.5, 20, -h)); return; }
  // 2. black sand at the caldera's foot, from the old port west
  if (h < 2.2 && ny > 0.6 && x < -470 && z < -150) { mix(o, SAND_BLACK, SAND_BLACK_DRY, smoothstep(0.1, 1.6, h)); return; }
  const biome = greekBiome(x, z);
  // 3. beach
  if (biome === 'beach' || (biome === 'town' && h < 2.2)) { set(o, BEACH); return; }
  // 4. the Rock's faces
  if (biome === 'rock' && ny < 0.6) { set(o, LIMESTONE); o.rock = 1; return; }
  // 5. the caldera bands (ATMOSPHERE 2.3, verbatim)
  if (ny < 0.6 && h >= 2 && BANDED.has(biome)) {
    const w = h + 5 * noise(x, z, 0.008) + 2 * noise(x, z, 0.05);
    if (w > 80) set(o, PUMICE);
    else if (w > 62) {
      const k = Math.floor((((w * 0.17 + noise(x, z, 0.02) + 3) % 3) + 3) % 3);
      set(o, k === 0 ? ASH : k === 1 ? TUFF : RUST);
    } else if (w > 35) mix(o, RUST, ASH, 0.5 * smoothstep(0.3, 0.7, n.noise(x * 0.03, h * 0.2) * 0.5 + 0.5));
    else mix(o, LAVA, RUST, 0.6 * smoothstep(0.4, 0.8, n.noise(x * 0.04, h * 0.15) * 0.5 + 0.5));
    o.rock = 1;
    return;
  }
  // 6. the biome's style
  const s = STYLE[biome];
  mix(o, s.base, s.alt, (noise(x, z, 0.012) * 0.5 + 0.5) * s.mix);
  o.veg = s.veg;
}

export const GREECE_LAND: Land = {
  height: naturalHeight,
  biome: greekBiome,
  trees: (x, z) => TREES[greekBiome(x, z)] ?? 0,
  noise,
  seaLevel: 0,
  waters: [],
  waterAt: () => null,
  fine: (x0, z0, x1, z1) => FINE.some(([a, b, c, d]) => x0 < c && x1 > a && z0 < d && z1 > b),
  ground,
};
