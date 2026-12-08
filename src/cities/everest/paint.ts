// Everest's ground paint: the colour of every terrain vertex, the road's verge included (CITY.md 4.2,
// ATMOSPHERE 2.2). In order: the biome's base (base and alternate mixed by noise, rock on steep faces);
// ATMOSPHERE's seven rules (snow on ledges, lingering patches, medial moraine, blue crevasse walls, the
// tarn's silt ring, base camp's gravel, the snow biomes); the verge (dirt low, packed snow high); and
// the cave's floor (deep ice, so it reads turquoise under the cave light). The engine's shared snow
// line is not used: Everest paints its own. Pure TS.

import type { GroundSample } from '../types';
import { Simplex } from '../../core/rng';
import { smoothstep } from '../../core/math';
import { biomeAt, groundHeight, type EverestBiome } from './terrain';
import { CAMP_RECT, TARN, TUNNEL } from './places';
import { PLAN } from './shape';

/** The land's own noise (land.ts uses the same seed): -1..1. */
const nz = new Simplex(1953);
const noise = (x: number, z: number, f: number) => nz.noise(x * f, z * f);

type RGB = [number, number, number];

/** sRGB hex to linear RGB (as three.js stores colours). */
export function lin(hex: string): RGB {
  const v = parseInt(hex.slice(1), 16);
  const f = (c: number) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return [f((v >> 16) & 255), f((v >> 8) & 255), f(v & 255)];
}

/** Each biome's base, alternate and rock colours, how much the noise mixes them, and its vegetation
 *  (ATMOSPHERE 2.2's table; `veg` feeds the terrain shader's grass, not the scatter). */
export const STYLE: Record<EverestBiome, { base: RGB; alt: RGB; rock: RGB; mix: number; veg: number }> = {
  pasture: { base: lin('#8a7a4e'), alt: lin('#6b6a3e'), rock: lin('#6e6862'), mix: 0.45, veg: 0.55 },
  moraine: { base: lin('#7b746a'), alt: lin('#8f877a'), rock: lin('#575350'), mix: 0.5, veg: 0.12 },
  tarn: { base: lin('#7d7564'), alt: lin('#8a7a4e'), rock: lin('#6e6862'), mix: 0.4, veg: 0.3 },
  glacier: { base: lin('#dfe6ec'), alt: lin('#9cc8da'), rock: lin('#4e4b49'), mix: 0.35, veg: 0 },
  icefall: { base: lin('#cfe2ec'), alt: lin('#9cc8da'), rock: lin('#4a4846'), mix: 0.5, veg: 0 },
  crevasse: { base: lin('#bcd8e4'), alt: lin('#5fa9c6'), rock: lin('#4a4846'), mix: 0.6, veg: 0 },
  icecap: { base: lin('#e6ecf1'), alt: lin('#c9d9e4'), rock: lin('#4e4b4a'), mix: 0.3, veg: 0 },
  snow: { base: lin('#dfe6ec'), alt: lin('#c8d4de'), rock: lin('#3f3d3c'), mix: 0.4, veg: 0 },
  rock: { base: lin('#575350'), alt: lin('#6e6862'), rock: lin('#3c3a39'), mix: 0.45, veg: 0.05 },
  rift: { base: lin('#46423f'), alt: lin('#5c5753'), rock: lin('#2e2c2b'), mix: 0.4, veg: 0 },
};

/** The rules' colours (linear). */
export const GROUND = {
  snow: lin('#dfe6ec'),
  moraineStripe: lin('#4e4b49'),
  deepIce: lin('#5fa9c6'),
  abyssIce: lin('#2f7f9e'),
  silt: lin('#a39a86'),
  gravel: lin('#8d8477'),
  vergeDirt: lin('#6f6252'),
  vergeSnow: lin('#cfd8e0'),
  portalRock: lin('#2a2826'),
} as const;

const mixInto = (o: GroundSample, c: RGB, k: number) => {
  if (k <= 0) return;
  if (k > 1) k = 1;
  o.r += (c[0] - o.r) * k; o.g += (c[1] - o.g) * k; o.b += (c[2] - o.b) * k;
};

/** The sprint's centreline through the cave's footprint, every 2 m (x, z, s): the cave floor's
 *  test, and where the portal is (the plan routes.ts's inTunnelFootprint reads, with the same reach). */
const CAVE = (() => {
  const pts = PLAN.sprint.t.dense.filter((p) => p.s >= TUNNEL.footprint.from && p.s <= TUNNEL.footprint.to && Math.round(p.s) % 2 === 0);
  const m = TUNNEL.footprint.reach;
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const p of pts) { x0 = Math.min(x0, p.x); z0 = Math.min(z0, p.z); x1 = Math.max(x1, p.x); z1 = Math.max(z1, p.z); }
  return {
    x: Float32Array.from(pts, (p) => p.x), z: Float32Array.from(pts, (p) => p.z), s: Float32Array.from(pts, (p) => p.s),
    x0: x0 - m, z0: z0 - m, x1: x1 + m, z1: z1 + m,
  };
})();

/** The road s of the cave centreline nearest (x, z), or -1 outside the footprint (130 m). */
export function caveS(x: number, z: number): number {
  if (x < CAVE.x0 || x > CAVE.x1 || z < CAVE.z0 || z > CAVE.z1) return -1;
  let best = TUNNEL.footprint.reach ** 2, s = -1;
  for (let i = 0; i < CAVE.s.length; i++) {
    const d = (x - CAVE.x[i]) ** 2 + (z - CAVE.z[i]) ** 2;
    if (d <= best) { best = d; s = CAVE.s[i]; }
  }
  return s;
}

/** Base camp's gravel: 1 inside the tent rectangle, faded over 12 m past its edges. */
function campAt(x: number, z: number) {
  const r = CAMP_RECT;
  const dx = Math.max(r.x0 - x, x - r.x1, 0), dz = Math.max(r.z0 - z, z - r.z1, 0);
  return 1 - smoothstep(0, 12, Math.hypot(dx, dz));
}

/** The ground at a terrain vertex (Land.ground without the theme). `roadDist` is metres past the
 *  road's shoulder (99 far off), `ny` the normal's up component. */
export function paintGround(x: number, z: number, h: number, ny: number, roadDist: number, out: GroundSample): void {
  const biome = biomeAt(x, z, h);
  const st = STYLE[biome];
  const snowBiome = biome === 'snow' || biome === 'icecap';
  // 1. the biome's base: base and alternate mixed by noise; the biome's rock on steep faces
  const k = (noise(x, z, 0.012) * 0.5 + 0.5) * st.mix * 2;
  out.r = st.base[0]; out.g = st.base[1]; out.b = st.base[2];
  mixInto(out, st.alt, k);
  out.veg = st.veg; out.rock = 0; out.tone = 1;
  if (!snowBiome) {
    const rock = 1 - smoothstep(0.6, 0.75, ny);
    if (rock > 0) {
      mixInto(out, st.rock, rock);
      out.rock = rock;
      out.veg *= 1 - rock;
    }
  }
  // 2. ATMOSPHERE 2.2's seven rules
  // (1) snow on ledges above a wavy line; steep faces stay black (the wind scours them)
  if (biome === 'rock' || biome === 'moraine' || biome === 'pasture') {
    const line = 300 + 45 * noise(x, z, 0.02);
    const s = smoothstep(line - 30, line + 40, h) * smoothstep(0.62, 0.82, ny);
    if (s > 0) { mixInto(out, GROUND.snow, s); out.veg *= 1 - s; out.rock *= 1 - s; }
  }
  // (2) lingering patches above 140 m (at half strength on base camp's gravel, rule 6)
  let patch = 0;
  if (h > 140 && ny > 0.85 && !snowBiome) {
    const n2 = noise(x + 400, z - 900, 0.035);
    if (n2 > 0.55) patch = 0.85 * smoothstep(0.55, 0.7, n2) * smoothstep(140, 180, h);
  }
  const camp = campAt(x, z);
  if (patch > 0) { mixInto(out, GROUND.snow, patch * (1 - camp)); out.veg *= 1 - patch * (1 - camp); }
  // (3) medial moraine on the glacier
  if (biome === 'glacier') {
    const m = smoothstep(0.86, 0.95, Math.abs(Math.sin(x * 0.045 + 1.7 * noise(x, z, 0.004))));
    mixInto(out, GROUND.moraineStripe, 0.75 * m);
  }
  // (4) blue crevasse and icefall walls
  if ((biome === 'crevasse' || biome === 'icefall') && ny < 0.55) {
    const t = 0.6 * smoothstep(0.35, 0, ny);
    out.r = GROUND.deepIce[0] + (GROUND.abyssIce[0] - GROUND.deepIce[0]) * t;
    out.g = GROUND.deepIce[1] + (GROUND.abyssIce[1] - GROUND.deepIce[1]) * t;
    out.b = GROUND.deepIce[2] + (GROUND.abyssIce[2] - GROUND.deepIce[2]) * t;
    out.rock = 0;
  }
  // (5) the tarn's silt ring, round the bowl and its bay
  const d = h - TARN.water;
  if (d > 0.3 && d < 2.5 && Math.hypot((x - TARN.x) / TARN.rx, (z - TARN.z) / TARN.rz) < 1.4) {
    mixInto(out, GROUND.silt, 1 - smoothstep(1.2, 2.5, d));
    out.veg *= 0.3;
  }
  // (6) base camp's trampled gravel, then rule 2's patches at half strength
  if (camp > 0) {
    mixInto(out, GROUND.gravel, 0.7 * camp);
    out.veg *= 1 - 0.8 * camp;
    if (patch > 0) mixInto(out, GROUND.snow, 0.5 * patch * camp);
  }
  // (7) the snow biomes: snow on all but faces steeper than 0.5, which show the biome's rock
  if (snowBiome) {
    const s = smoothstep(0.5, 0.7, ny);
    out.r = st.rock[0] + (out.r - st.rock[0]) * s;
    out.g = st.rock[1] + (out.g - st.rock[1]) * s;
    out.b = st.rock[2] + (out.b - st.rock[2]) * s;
    out.rock = 1 - s;
  }
  // 3. the verge: dirt below y 240, packed snow above (blended over 240-250), faded out 8 -> 12 m
  if (roadDist < 12) {
    const v = 1 - smoothstep(8, 12, roadDist);
    const up = smoothstep(240, 250, h);
    const D = GROUND.vergeDirt, S = GROUND.vergeSnow;
    out.r += (D[0] + (S[0] - D[0]) * up - out.r) * v;
    out.g += (D[1] + (S[1] - D[1]) * up - out.g) * v;
    out.b += (D[2] + (S[2] - D[2]) * up - out.b) * v;
    out.veg *= 1 - v;
    out.rock *= 1 - v;
  }
  // 4. the cave floor: deep ice under the lid; the portal's first 10 m stay dark rock
  const s = caveS(x, z);
  if (s >= 0 && h < groundHeight(x, z) - 2) {
    const c = s < TUNNEL.portal + 10 ? GROUND.portalRock : GROUND.deepIce;
    out.r = c[0]; out.g = c[1]; out.b = c[2];
    out.veg = 0; out.rock = 0;
  }
}
