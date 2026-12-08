// Rome's Land: the height function (terrain.ts), the biome zones (LAYOUT 3.2), tree cover, the
// Tiber as a water body and the ground's paint (ATMOSPHERE 2.1-2.2). Pure TS (no three.js).

import { Simplex, hash2 } from '../../core/rng';
import { smoothstep } from '../../core/math';
import type { GroundSample, Land, WaterBody } from '../types';
import {
  BASINS, HILLS, ISLAND, JANICULUM, QUAY_W, ellR, fineAt, inRiver, inVittorianoCut, naturalHeight, polyDistD, waterDist,
} from './terrain';
import { COLOSSEUM, LANDMARKS_AT, TUNNEL, inside } from './places';

const n1 = new Simplex(4127);

export type Biome = 'quay' | 'isola' | 'lungotevere' | 'circus' | 'fora' | 'piazza' | 'hill' | 'campagna' | 'quarter';

const FORA = BASINS.filter((b) => b.name !== 'Circus Maximus');
const CIRCUS = BASINS[0];

/** LAYOUT 3.2's zones: the first match wins. */
export function biomeAt(x: number, z: number): Biome {
  return biomeWith(x, z, waterDist(x, z), NaN);
}

/** biomeAt with the water distance known, and the ground height if known (NaN: work it out). */
function biomeWith(x: number, z: number, wd: number, h: number): Biome {
  if (ellR(x, z, ISLAND.x, ISLAND.z, ISLAND.rx, ISLAND.rz, ISLAND.rot) < 1.02) return 'isola';
  if (wd < QUAY_W && (Number.isNaN(h) ? naturalHeight(x, z) : h) < 5) return 'quay';
  if (wd < 60) return 'lungotevere';
  if (ellR(x, z, CIRCUS.x, CIRCUS.z, CIRCUS.rx, CIRCUS.rz, CIRCUS.rot) < 1) return 'circus';
  for (const b of FORA) if (ellR(x, z, b.x, b.z, b.rx, b.rz, b.rot) < 1.1) return 'fora';
  if (Math.hypot(x, z) < 45) return 'piazza';
  if (ellR(x, z, COLOSSEUM.x, COLOSSEUM.z, COLOSSEUM.a + 70, COLOSSEUM.b + 70, -COLOSSEUM.rot) < 1) return 'piazza';
  for (const h of HILLS) {
    const r = ellR(x, z, h.x, h.z, h.rx, h.rz, h.rot);
    if (r < 1 && 1 - smoothstep(h.flat, 1, r) > 0.3) return 'hill';
  }
  if (polyDistD(JANICULUM, x, z) < 300) return 'hill';
  if (Math.hypot(x, z) > 1400) return 'campagna';
  return 'quarter';
}

const COVER: Record<Biome, number> = { hill: 0.5, campagna: 0.4, isola: 0.3, fora: 0.15, quarter: 0.1, piazza: 0, quay: 0, circus: 0, lungotevere: 0 };

/** True within the tunnel's cut (35 m of the line over circuit s 2595-2752): a box round it. */
function inTunnelCut(x: number, z: number) {
  const { south, north } = TUNNEL;
  // the cut runs from the south portal round to the north one: two straight-ish legs
  const seg = (ax: number, az: number, bx: number, bz: number) => {
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
    return Math.hypot(x - ax - dx * t, z - az - dz * t);
  };
  return Math.min(seg(south.x, south.z, -98, 210), seg(-98, 210, north.x, north.z)) < TUNNEL.cut.half;
}

/** Tree cover 0..1: none in the tunnel's cut, the monument's cut or any landmark footprint. */
export function treeCover(x: number, z: number): number {
  const b = biomeAt(x, z);
  let c = COVER[b];
  if (c === 0) return 0;
  if (inTunnelCut(x, z) || inVittorianoCut(x, z)) return 0;
  for (const lm of LANDMARKS_AT) {
    if (Math.abs(lm.x - x) > 180 || Math.abs(lm.z - z) > 180) continue;
    if (inside(lm, x, z, 1)) return 0;
  }
  c *= 0.75 + 0.5 * (n1.fbm(x * 0.004, z * 0.004, 2) * 0.5 + 0.5);
  return Math.min(1, c);
}

export const regionNoise = (x: number, z: number, f = 1) => n1.noise(x * f, z * f);

export const WATERS: WaterBody[] = [
  { id: 'tiber', kind: 'river', level: 0, colour: '#4f6e52', calm: 0.12 },
  { id: 'tiber-pool', kind: 'pond', level: 0, ellipses: [{ x: -268, z: 445, rx: 66, rz: 118 }], colour: '#4f6e52', calm: 0.07 },
];

export const waterAt = (x: number, z: number): number | null => (inRiver(x, z) ? 0 : null);

// ---------- ground colours (ATMOSPHERE 2.1) ----------

function lin(hex: string): [number, number, number] {
  const v = parseInt(hex.slice(1), 16);
  const f = (c: number) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return [f((v >> 16) & 255), f((v >> 8) & 255), f(v & 255)];
}

interface Style { base: [number, number, number]; alt: [number, number, number]; mix: number; veg: number; rock: [number, number, number] }
const S = (base: string, alt: string, mix: number, veg: number, rock: string): Style => ({ base: lin(base), alt: lin(alt), mix, veg, rock: lin(rock) });
const STYLE: Record<Biome, Style> = {
  piazza: S('#8e8476', '#a69a88', 0.45, 0, '#9a7a58'),
  fora: S('#b89a6a', '#9c9a5c', 0.5, 0.35, '#a88b6a'),
  hill: S('#6f7f45', '#7f8a4e', 0.45, 0.6, '#a88b6a'),
  circus: S('#8f9654', '#b3a865', 0.45, 0.5, '#a88b6a'),
  lungotevere: S('#c9bca0', '#b5a88c', 0.3, 0, '#d8ccb0'),
  quay: S('#a9a194', '#958d80', 0.35, 0, '#9a7a58'),
  isola: S('#d8ccb0', '#7d8a4e', 0.35, 0.3, '#cfc2a4'),
  quarter: S('#c79a5c', '#b86a3c', 0.5, 0.1, '#a88b6a'),
  campagna: S('#a49a5e', '#8e8a4e', 0.5, 0.4, '#a88b6a'),
};
const BED = lin('#2a4536'), STAIN = lin('#6b6a55'), WALL = lin('#bcae90'), QUAYWALL = lin('#a9a194');
const BAND = lin('#cdbf9f'), PAVE_DARK = lin('#8a7f6e'), JOINT = lin('#4e463c');
const LAWN = lin('#6f7f45');
const TUFA = lin('#9a7a58'), BRICK = lin('#94583a'), IVY = lin('#3f5a2f'), STREAK = lin('#5e5244');
const ROOF_A = lin('#c8743c'), ROOF_B = lin('#d9a441'), STREET = lin('#5a4a3e'), CHIPS = lin('#e8e2d4');
const PAVED = new Set<Biome>(['piazza', 'lungotevere', 'quay', 'quarter']);

const set = (o: GroundSample, c: [number, number, number]) => { o.r = c[0]; o.g = c[1]; o.b = c[2]; };
const mixInto = (o: GroundSample, c: [number, number, number], k: number) => {
  o.r += (c[0] - o.r) * k; o.g += (c[1] - o.g) * k; o.b += (c[2] - o.b) * k;
};
const fract = (v: number) => v - Math.floor(v);

/** Ivy patches and rain streaks on a wall face (k: how much of a wall it is). */
function wallDress(x: number, z: number, h: number, o: GroundSample, k = 1) {
  const ivy = smoothstep(0.25, 0.5, n1.noise(x * 0.05 - 31, z * 0.05 + h * 0.08));
  if (ivy > 0) { mixInto(o, IVY, ivy * 0.85 * k); o.veg = Math.max(o.veg, ivy * 0.6 * k); }
  if (fract(x * 0.071 + z * 0.053) < 0.025) mixInto(o, STREAK, 0.45 * k);
}

export function ground(x: number, z: number, h: number, ny: number, roadDist: number, _theme: string, o: GroundSample) {
  o.veg = 0; o.rock = 0; o.tone = 0;
  const wd = waterDist(x, z);
  // the river bed, under the water
  if (wd < 1 && h < 0.2) { set(o, BED); return; }
  // the quay walls and the embankment walls: travertine courses, ivy, a waterline stain (Rome's
  // own stone colour: the engine's rock layer stays faint and dark, so no white faces)
  if (wd < QUAY_W + 4 && (ny < 0.6 || (wd > QUAY_W - 0.5 && h > 3.5) || wd < 1.5)) {
    set(o, wd > QUAY_W - 1 ? WALL : QUAYWALL);
    if (wd > QUAY_W - 1 && fract(h / 4.2) < 0.08) mixInto(o, STAIN, 0.3);
    if (h < 5.5) mixInto(o, STAIN, 1 - smoothstep(4, 5.5, h));
    wallDress(x, z, h, o);
    o.rock = 0.1; o.tone = 1;
    return;
  }
  const biome = biomeWith(x, z, wd, h);
  const st = STYLE[biome];
  const n = n1.noise(x * 0.012, z * 0.012) * 0.5 + 0.5;
  set(o, st.base);
  mixInto(o, st.alt, n * st.mix * 1.6 > 1 ? 1 : n * st.mix * 1.6);
  o.veg = st.veg;
  // the far roofscape: terracotta and ochre with darker street lines
  // (roadDist stops at 99 m, so "far from the road" is far from the lap's middle)
  if (biome === 'quarter') {
    const k = smoothstep(800, 1000, Math.hypot(x - 300, z - 450));
    if (k > 0) {
      const rn = n1.noise(x * 0.02, z * 0.02) * 0.5 + 0.5;
      const r: [number, number, number] = [ROOF_A[0] + (ROOF_B[0] - ROOF_A[0]) * rn, ROOF_A[1] + (ROOF_B[1] - ROOF_A[1]) * rn, ROOF_A[2] + (ROOF_B[2] - ROOF_A[2]) * rn];
      mixInto(o, r, k);
      if (fract(x / 38) < 0.08 || fract((x * 0.31 + z) / 42) < 0.07) mixInto(o, STREET, k * 0.8);
      o.veg *= 1 - k;
    }
  }
  // the arena's piazza: rings of travertine slabs in two tones round the amphitheatre, 7 m wide,
  // so the paving reads from the glide 15-25 m up
  if (biome === 'piazza' && Math.hypot(x, z) > 60) {
    const r = ellR(x, z, COLOSSEUM.x, COLOSSEUM.z, COLOSSEUM.a, COLOSSEUM.b, -COLOSSEUM.rot);
    const ring = (r - 1) * 78 / 7;
    mixInto(o, (Math.floor(ring) & 1) === 0 ? BAND : PAVE_DARK, 0.75);
    if (fract(ring) < 0.1) mixInto(o, JOINT, 0.6);
  }
  // marble chips strewn in the fora
  if (biome === 'fora' && hash2(Math.floor(x / 1.3), Math.floor(z / 1.3)) > 0.96) mixInto(o, CHIPS, 0.8);
  // grassy banks on moderate slopes (the cuts and embankments beside the roads), so they don't read
  // as sand; the steep faces below take masonry
  const bank = smoothstep(0.05, 0.12, 1 - ny) * (biome === 'piazza' || biome === 'fora' ? 0 : 1);
  if (bank > 0) {
    mixInto(o, LAWN, bank * 0.8);
    wallDress(x, z, h, o, bank * 0.6);
    o.veg = Math.max(o.veg, bank * 0.7);
  }
  // steep faces: tuff and brick masonry with ivy and streaks (the engine's pale rock layer
  // stays faint and dark, so cuts and walls never read as snow)
  const rock = smoothstep(0.25, 0.5, 1 - ny);
  if (rock > 0) {
    const m = n1.noise(x * 0.03 + 50, z * 0.03) > 0.1 ? BRICK : TUFA;
    mixInto(o, m, rock * 0.9);
    if (fract(h / 1.4) < 0.1) mixInto(o, STREAK, rock * 0.3);
    wallDress(x, z, h, o, rock);
    o.rock = rock * 0.15; o.tone = 1;
    o.veg *= 1 - rock;
  }
  // paved verges: the biome's stone, not a dirt verge
  if (roadDist < 12 && PAVED.has(biome)) {
    mixInto(o, st.base, (1 - roadDist / 12) * 0.85);
    o.veg *= roadDist / 12;
  }
}

export const land: Land = {
  height: naturalHeight,
  biome: biomeAt,
  trees: treeCover,
  noise: regionNoise,
  seaLevel: null,
  waters: WATERS,
  waterAt,
  fine: fineAt,
  ground,
};
