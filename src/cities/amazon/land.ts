// Sumaúma Falls' Land for the city framework: the height function, the zones the kit reads as
// biomes, tree cover, the plateau river's water and the ground's paint (ATMOSPHERE.md 2.1-2.2 as
// the built `ground`). Pure TS (no three.js).

import type { GroundSample, Land, WaterBody } from '../types';
import { clamp, smoothstep } from '../../core/math';
import { hash2 } from '../../core/rng';
import { AMZ, FALLS, PLATEAU_RIVER } from './places';
import { amazonHeight, clearingAt, fineAt, landNoise, plateauWaterAt, rimZ, zoneAt, FACE } from './terrain';

/** Biomes: the zones (river, flooded, beach, varzea, face, terra, gorge), and clearing inside
 *  85 % of a clearing's radius (the Sun Terrace, the Leap's east rim, the Mother Tree's glade). */
export function biomeAt(x: number, z: number, h?: number): string {
  if (clearingAt(x, z, 0.85)) return 'clearing';
  return zoneAt(x, z, h);
}

const COVER: Record<string, number> = { river: 0, beach: 0.04, varzea: 0.85, flooded: 0.75, face: 0.3, terra: 0.95, gorge: 0, clearing: 0.05 };

/** The plateau river's water as circles of its half width at each point and each midpoint. */
function riverEllipses() {
  const out: { x: number; z: number; rx: number; rz: number }[] = [];
  const p = PLATEAU_RIVER.pts, w = PLATEAU_RIVER.w;
  for (let i = 0; i < p.length; i++) {
    out.push({ x: p[i][0], z: p[i][1], rx: w[i], rz: w[i] });
    if (i + 1 < p.length) {
      const r = (w[i] + w[i + 1]) / 2;
      out.push({ x: (p[i][0] + p[i + 1][0]) / 2, z: (p[i][1] + p[i + 1][1]) / 2, rx: r, rz: r });
    }
  }
  return out;
}

/** The plateau river (the engine draws no `waters`: P7's ribbon is its surface). */
export const WATERS: WaterBody[] = [
  { id: 'plateau-river', kind: 'river', level: AMZ.plateauWater, ellipses: riverEllipses(), colour: '#7a5a36', calm: 0.25 },
];

// ---------------------------------------------------------------- ground paint

/** sRGB hex to linear RGB (as three.js stores colours). */
function lin(hex: string): [number, number, number] {
  const v = parseInt(hex.slice(1), 16);
  const f = (c: number) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return [f((v >> 16) & 255), f((v >> 8) & 255), f(v & 255)];
}

type RGB = [number, number, number];
interface Style { base: RGB; alt: RGB; mix: number; veg: RGB; rock: RGB }
const S = (base: string, alt: string, mix: number, veg: string, rock: string): Style => ({ base: lin(base), alt: lin(alt), mix, veg: lin(veg), rock: lin(rock) });
/** ATMOSPHERE 2.1's GroundStyle per biome. */
const STYLE: Record<string, Style> = {
  beach: S('#c9ae7c', '#8d7650', 0.5, '#8d7650', '#8b7b63'),
  // the forest floors: dark leaf litter and moss under the canopy (the review: the first paint read
  // as red laterite between bare trunks)
  varzea: S('#2f2e1c', '#34482a', 0.55, '#3a5226', '#6f6558'),
  flooded: S('#4a3a28', '#2a2218', 0.4, '#3a4a22', '#6f6558'),
  face: S('#7a4a30', '#5e3c26', 0.3, '#4a6a2a', '#6f6558'), // (#9a4a2c read as a red cliff: vines take most of it now)
  terra: S('#33301d', '#36502a', 0.6, '#3f5a2a', '#6f6558'),
  gorge: S('#2e2b28', '#2f4a2a', 0.3, '#2f4a2a', '#3a3632'),
  clearing: S('#6b8a3a', '#7d9a46', 0.5, '#7d9a46', '#8e4a2b'),
};
STYLE.river = STYLE.beach;
const BED_A = lin('#3a2a1a'), BED_B = lin('#22170d'), WET_SAND = lin('#8d7650'), TIDE = lin('#2a2218');
const STRATA = lin('#7a3a22'), VINES = lin('#4a6a2a'), ALGAE = lin('#2f4a2a'), LATERITE = lin('#5a3a24');
const LEAVES = lin('#7a5a2a'), MOSS = lin('#3f5a2a'), PATH = lin('#8e4a2b');

const set = (o: GroundSample, c: RGB) => { o.r = c[0]; o.g = c[1]; o.b = c[2]; };
const mixInto = (o: GroundSample, c: RGB, k: number) => {
  o.r += (c[0] - o.r) * k; o.g += (c[1] - o.g) * k; o.b += (c[2] - o.b) * k;
};

/** The ground at a terrain vertex (ATMOSPHERE 2.2's rules, in order). `roadDist` is metres past
 *  the road's shoulder. */
export function ground(x: number, z: number, h: number, ny: number, roadDist: number, _theme: string, o: GroundSample) {
  o.veg = 0; o.rock = 0; o.tone = 1;
  // 1. the riverbed (and the plateau river's bed)
  const water = h > 20 ? plateauWaterAt(x, z) : null;
  const depth = water !== null ? water - h : -h;
  if (depth > 0) {
    set(o, BED_A);
    mixInto(o, BED_B, clamp(depth / 4, 0, 1));
    o.tone = 1.4;
    return;
  }
  const biome = biomeAt(x, z, h);
  const st = STYLE[biome] ?? STYLE.varzea;
  const n = landNoise(x, z, 1.3) * 0.5 + 0.5;
  set(o, st.base);
  mixInto(o, st.alt, st.mix * n * 1.6 > 1 ? 1 : st.mix * n * 1.6);
  o.veg = biome === 'beach' || biome === 'river' ? 0.05 : biome === 'gorge' ? 0.15 : biome === 'face' ? 0.35 : biome === 'clearing' ? 0.9 : biome === 'terra' || biome === 'varzea' ? 0.3 : 0.75;
  o.tone = 1;
  // 2. the shore: wet sand at the waterline (and the beach's wet band within 6 m of the water)
  const above = water !== null ? h - water : h;
  if ((biome === 'beach' || biome === 'river' || biome === 'varzea' || biome === 'flooded') && above <= 1.4) {
    const k = 1 - clamp(above / 1.4, 0, 1);
    mixInto(o, WET_SAND, k);
    o.veg *= 1 - k;
    if (above < 0.8) o.tone = 1.3;
  }
  // 3. the tide mark on the flooded forest's hummocks
  if (biome === 'flooded' && above >= 0.6 && above <= 1.4) mixInto(o, TIDE, 0.6);
  // 4. the face: laterite strata, vine curtains and the bare rock mix (ATMOSPHERE A7)
  if (biome === 'face') {
    const band = (((h % 3.2) + 3.2) % 3.2) < 0.6;
    if (band) mixInto(o, STRATA, 0.8);
    if (landNoise(x * 8, z * 8) > -0.15) { mixInto(o, VINES, 0.8); o.veg = 0.7; }
    const steep = smoothstep(0.92, 0.6, ny);
    mixInto(o, LATERITE, 0.3 * (1 - steep));
    mixInto(o, st.rock, 0.7 * steep);
    o.rock = 0.7 * steep;
    o.tone = 0.9 + 0.4 * steep;
  }
  // 5. the gorge: dark wet rock with algae streaks, denser near the falls' foot
  if (biome === 'gorge') {
    const nearFalls = Math.hypot(x - FALLS.spray.x, z - FALLS.spray.z + 8) < 60 ? 1.25 : 1;
    if (landNoise((x + z) * 35, h * 4) * nearFalls > 0.55) mixInto(o, ALGAE, 0.8);
    o.rock = 0.85;
    o.tone = 1.6;
  }
  // 6. litter on the forest floor: alluvium, dry leaves and moss by hash cell
  if (biome === 'varzea' || biome === 'terra') {
    const r = hash2(Math.floor(x / 0.6), Math.floor(z / 0.6));
    if (r < 0.25) mixInto(o, STYLE.varzea.alt, 0.5);
    else if (r < 0.31) mixInto(o, LEAVES, 0.35);
    else if (r < 0.43) mixInto(o, MOSS, 0.5);
  }
  // 7. clearings: grass with laterite paths
  if (biome === 'clearing' && landNoise(x * 3, z * 3) > 0.62) { mixInto(o, PATH, 0.8); o.veg = 0.1; }
  // steep ground anywhere: rock (the escarpment's shoulders, the creek banks)
  if (biome !== 'face' && biome !== 'gorge') {
    const rock = smoothstep(0.82, 0.62, ny);
    if (rock > 0) {
      mixInto(o, st.rock, rock * 0.85);
      o.rock = Math.max(o.rock, rock);
      o.veg *= 1 - rock;
    }
  }
  // the verge: bare laterite within 3 m of the corridor, worn ground out to 8 m
  if (roadDist < 8) {
    const k = roadDist < 3 ? 0.5 : 0.5 * (1 - (roadDist - 3) / 5); // (0.75: read as red earth in golden light)
    mixInto(o, LATERITE, k);
    o.veg *= 1 - k * 0.8;
  }
}

export const land: Land = {
  height: amazonHeight,
  biome: (x, z) => biomeAt(x, z),
  trees: (x, z) => COVER[biomeAt(x, z)] ?? 0.5,
  noise: landNoise,
  // the main river, the creeks, the gorge pool, the lagoon and the flooded forest all lie at the
  // global plane (y 0), coloured by the city's water
  seaLevel: AMZ.riverLevel,
  waters: WATERS,
  // the plateau river's channel only: not over the gorge's pit, where the falls take over
  waterAt: plateauWaterAt,
  // the gorge, the ravine and the escarpment's face need the fine terrain mesh
  fine: fineAt,
  ground,
};

/** The escarpment's rim and face depth, for scripts. */
export const ESCARPMENT = { rimZ, face: FACE };
