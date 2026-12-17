// The bay city's land: the height function and biomes (region.ts), tree cover, the Old Reservoir's
// pond, the sea, the fine-mesh mask (the water features only) and the ground paint (ground.ts).

import type { Land, WaterBody } from '../types';
import { Simplex } from '../../core/rng';
import { bayHeight, bayBiome, RESERVOIR, RAVINES, CANAL, SLIP } from './region';
import { paintGround } from './ground';

const shared = new Simplex(4111);
/** Shared smooth noise, -1..1. */
export const bayNoise = (x: number, z: number, f = 0.01) => shared.noise(x * f, z * f);

/** The Old Reservoir's pond (inside its brick basin). */
export const POND = { x: RESERVOIR.x, z: RESERVOIR.z, rx: 40, rz: 31, level: 31 };
const inPond = (x: number, z: number) => ((x - POND.x) / POND.rx) ** 2 + ((z - POND.z) / POND.rz) ** 2 < 1;

export const WATERS: WaterBody[] = [
  { id: 'reservoir', kind: 'pond', level: POND.level, ellipses: [{ x: POND.x, z: POND.z, rx: POND.rx, rz: POND.rz }], colour: '#3e5c55', calm: 0.6 },
];

/** Tree cover by biome (LAYOUT's COVER table). */
const COVER: Record<string, number> = { water: 0, headland: 0.15, bluff: 0.85, beach: 0.05, park: 0.5, waterfront: 0.1, city: 0.12, downtown: 0.03, island: 0.1 };

/** Boxes the fine terrain mesh covers: the reservoir, the canal, the slip and both ravines. */
const FINE: { x0: number; x1: number; z0: number; z1: number }[] = [
  { x0: RESERVOIR.x - RESERVOIR.rx - 8, x1: RESERVOIR.x + RESERVOIR.rx + 8, z0: RESERVOIR.z - RESERVOIR.rz - 8, z1: RESERVOIR.z + RESERVOIR.rz + 8 },
  { x0: CANAL.x - CANAL.w / 2 - 8, x1: CANAL.x + CANAL.w / 2 + 8, z0: CANAL.z0 - 8, z1: CANAL.z1 + 8 },
  { x0: SLIP.x - SLIP.w / 2 - 8, x1: SLIP.x + SLIP.w / 2 + 8, z0: SLIP.z0 - 8, z1: SLIP.z1 + 8 },
  ...RAVINES.map((r) => ({ x0: r.x - r.halfW - 10, x1: r.x + r.halfW + 10, z0: Math.min(r.headZ, r.mouthZ) - 10, z1: Math.max(r.headZ, r.mouthZ) + 10 })),
];

export const land: Land = {
  height: bayHeight,
  biome: bayBiome,
  trees: (x, z) => (COVER[bayBiome(x, z)] ?? 0) * (0.75 + 0.25 * bayNoise(x, z)),
  noise: bayNoise,
  seaLevel: 0,
  waters: WATERS,
  waterAt: (x, z) => (inPond(x, z) ? POND.level : bayHeight(x, z) < 0 ? 0 : null),
  fine: (x0, z0, x1, z1) => FINE.some((b) => x1 > b.x0 && x0 < b.x1 && z1 > b.z0 && z0 < b.z1),
  ground: paintGround,
};
