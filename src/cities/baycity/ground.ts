// The bay city's ground paint: what colour the land is at a terrain vertex, by biome, with the
// overlays the design lists (CITY.md 4.3, 9.3). Pure and allocation-free: it runs once per vertex.

import type { GroundSample } from '../types';
import { smoothstep } from '../../core/math';
import { bayBiome } from './region';
import { Simplex } from '../../core/rng';

const paintNoise = new Simplex(5123);

/** sRGB hex to linear RGB. */
export function lin(hex: string): [number, number, number] {
  const v = parseInt(hex.slice(1), 16);
  const f = (c: number) => { const s = c / 255; return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); };
  return [f((v >> 16) & 255), f((v >> 8) & 255), f(v & 255)];
}

/** Each biome's two base colours (mixed by noise), its vegetation and rock. */
export const BASE: Record<string, { a: [number, number, number]; b: [number, number, number]; veg: number; rock: number; tone: number }> = {
  headland: { a: lin('#a89a5c'), b: lin('#7d8a5a'), veg: 0.8, rock: 0.1, tone: 0.6 },
  bluff: { a: lin('#5e5a45'), b: lin('#4f5d3a'), veg: 0.7, rock: 0.15, tone: 0.8 },
  beach: { a: lin('#d8c9a0'), b: lin('#b8b27a'), veg: 0.15, rock: 0, tone: 0.2 },
  park: { a: lin('#6f8f4a'), b: lin('#7f9c55'), veg: 1, rock: 0, tone: 0.5 },
  city: { a: lin('#b9b1a6'), b: lin('#aca499'), veg: 0.05, rock: 0, tone: 0.4 },
  waterfront: { a: lin('#a8a29a'), b: lin('#bab3a8'), veg: 0, rock: 0, tone: 0.5 },
  downtown: { a: lin('#9a978f'), b: lin('#8a8780'), veg: 0, rock: 0, tone: 0.5 },
  island: { a: lin('#857d6e'), b: lin('#a3955e'), veg: 0.4, rock: 0.5, tone: 1 },
  water: { a: lin('#5c6458'), b: lin('#4c564e'), veg: 0, rock: 0.2, tone: 1 },
};

/** Paint one terrain vertex (P1's base colours; P5 writes the full overlays). */
export function paintGround(x: number, z: number, h: number, _ny: number, _roadDist: number, _theme: string, out: GroundSample): void {
  const biome = bayBiome(x, z), n = paintNoise.noise(x * 0.012, z * 0.012);
  const c = BASE[biome] ?? BASE.city;
  const t = smoothstep(-0.6, 0.6, n);
  out.r = c.a[0] + (c.b[0] - c.a[0]) * t;
  out.g = c.a[1] + (c.b[1] - c.a[1]) * t;
  out.b = c.a[2] + (c.b[2] - c.a[2]) * t;
  out.veg = c.veg; out.rock = c.rock; out.tone = c.tone;
  if (h < 0) { const s = BASE.water; out.r = s.a[0]; out.g = s.a[1]; out.b = s.a[2]; out.veg = 0; }
}
