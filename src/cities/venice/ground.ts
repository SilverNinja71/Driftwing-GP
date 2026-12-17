// Venice's ground paint (ATMOSPHERE §2.1-2.2, via CITY.md §3.3): trachyte paving in large blocks on
// every paved biome, Istrian stone at the water's edge, the tide zone's wet stone low on every bank,
// lawns and gravel in the gardens, grass and stubble on the mainland, the beds under the water.
// Colours are converted to linear RGB, as three.js stores them. Pure TS (no three.js).

import { hash2 } from '../../core/rng';
import { smoothstep } from '../../core/math';
import type { GroundSample } from '../types';
import { baseBiome, regionNoise, type Biome } from './land';

/** sRGB hex to linear RGB. */
function lin(hex: string): [number, number, number] {
  const v = parseInt(hex.slice(1), 16);
  const f = (c: number) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return [f((v >> 16) & 255), f((v >> 8) & 255), f(v & 255)];
}

type C = [number, number, number];
interface Style { base: C; alt: C; mix: number; veg: number; rock: C }
const S = (base: string, alt: string, mix: number, veg: number, rock: string): Style =>
  ({ base: lin(base), alt: lin(alt), mix, veg, rock: lin(rock) });

/** ATMOSPHERE §2.2's styles, by biome (`quay` is painted as `fabric` plus the stone rim). */
const STYLE: Record<Biome, Style> = {
  fabric: S('#6f6b66', '#5e5b57', 0.4, 0, '#9b4b33'),
  quay: S('#77726b', '#6a6660', 0.3, 0, '#e7e0d0'),
  campo: S('#706c66', '#625e58', 0.35, 0.05, '#9b4b33'),
  garden: S('#5f7a3c', '#6f8a44', 0.5, 1, '#9b4b33'),
  park: S('#6c8040', '#7d8648', 0.4, 0.9, '#b9b2a5'),
  mainland: S('#7d8648', '#8f8a52', 0.6, 0.8, '#8a7a5e'),
  lido: S('#7a8450', '#d8c8a2', 0.25, 0.7, '#b9b2a5'),
  islet: S('#6a7a42', '#7d7a4c', 0.5, 0.8, '#9b4b33'),
  canal: S('#1e2a24', '#26332a', 0.3, 0, '#1e2a24'),
  lagoon: S('#3c4a3a', '#4a5540', 0.5, 0, '#3c4a3a'),
};
const PAVED = new Set<Biome>(['fabric', 'quay', 'campo']);
const TRACHYTE = lin('#6f6b66'), TRACHYTE_ALT = lin('#5e5b57');
const ISTRIAN = lin('#e7e0d0'), TIDE = lin('#3e3a30'), GRAVEL = lin('#c4b593'), VERGE = lin('#8a7a5e');

const set = (o: GroundSample, c: C) => { o.r = c[0]; o.g = c[1]; o.b = c[2]; };
const mixInto = (o: GroundSample, c: C, k: number) => {
  o.r += (c[0] - o.r) * k; o.g += (c[1] - o.g) * k; o.b += (c[2] - o.b) * k;
};

export function ground(x: number, z: number, h: number, ny: number, roadDist: number, _theme: string, o: GroundSample) {
  o.veg = 0; o.rock = 0; o.tone = 0;
  const biome = baseBiome(x, z);
  const st = STYLE[biome];
  // under the water: the canal's silt, the lagoon's milky floor
  if (h < 0) {
    set(o, st.base);
    mixInto(o, st.alt, (regionNoise(x, z, 0.02) * 0.5 + 0.5) * st.mix);
    return;
  }
  // the tide zone: every vertex low on a bank is the wall's wet foot (CITY.md §3.5)
  if (h < 1.0) {
    set(o, TIDE);
    o.rock = 1; o.tone = 2;
    return;
  }
  if (PAVED.has(biome)) {
    // trachyte in large blocks of tone (the vertices are too far apart for real joints)
    set(o, TRACHYTE);
    mixInto(o, TRACHYTE_ALT, hash2(Math.floor(x / 2.7), Math.floor(z / 1.8)) * 0.4 + regionNoise(x, z, 0.05) * 0.1);
    // the Istrian rim where the ground starts to fall to the water
    if (h < 1.9) mixInto(o, ISTRIAN, smoothstep(1.0, 1.6, h));
    o.veg = st.veg;
  } else {
    set(o, st.base);
    mixInto(o, st.alt, (regionNoise(x, z, 0.012) * 0.5 + 0.5) * st.mix);
    o.veg = st.veg;
    // gravel: the villa's avenue axis and the gardens' paths
    if (biome === 'park' && Math.abs(x + 2600) < 4) { mixInto(o, GRAVEL, 0.9); o.veg = 0; }
    if (biome === 'garden' && Math.abs(regionNoise(x, z, 0.05)) < 0.06) { mixInto(o, GRAVEL, 0.8); o.veg *= 0.2; }
    // worn verges by the mainland road
    if (biome === 'mainland' && roadDist < 8) { mixInto(o, VERGE, (1 - roadDist / 8) * 0.5); o.veg *= 0.5 + roadDist / 16; }
  }
  // steep faces (a bank inside one terrain cell): the biome's bank colour
  const rock = smoothstep(0.3, 0.5, 1 - ny);
  if (rock > 0) {
    mixInto(o, st.rock, rock);
    o.rock = rock;
    o.veg *= 1 - rock;
  }
}
