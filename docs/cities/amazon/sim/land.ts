// The Amazon's Land for the city framework (japan/DESIGN.md 1.3), over the heights in amazon.ts.
// It goes to src/cities/amazon/land.ts with amazon.ts folded in; the two interfaces below are local
// copies of the framework's, so this file typechecks before the framework exists.
import { Simplex } from './src/core/rng';
import { naturalHeight, zoneAt, rimZ, FACE, CLEARINGS, GORGE, CAIMAN_RAVINE, PLATEAU_RIVER, PLATEAU_WATER, plateauWaterAt } from './src/world/amazon';

interface WaterBody {
  id: string; kind: 'pond' | 'tarn' | 'river'; level: number;
  ellipses?: { x: number; z: number; rx: number; rz: number }[];
  line?: [number, number][]; half?: number;
  colour: string; calm: number;
}
interface Land {
  height(x: number, z: number): number;
  biome(x: number, z: number): string;
  trees(x: number, z: number): number;
  noise(x: number, z: number, f?: number): number;
  seaLevel: number | null;
  waters: WaterBody[];
  waterAt(x: number, z: number): number | null;
  fine?(x0: number, z0: number, x1: number, z1: number): boolean;
}

const n = new Simplex(4401);

/** Biomes: river, beach, varzea (floodplain forest), flooded (hummocks in the flooded forest),
 *  face (the escarpment: rock, vine curtains, shrubs), terra (plateau forest), gorge, tepui, and
 *  clearing (the Sun Terrace and the Leap's east rim). */
function biome(x: number, z: number): string {
  for (const c of CLEARINGS) if (Math.hypot(x - c.x, z - c.z) < c.r * 0.85) return 'clearing';
  return zoneAt(x, z);
}

const COVER: Record<string, number> = { river: 0, beach: 0.04, varzea: 0.85, flooded: 0.75, face: 0.3, terra: 0.95, gorge: 0, tepui: 0.15, clearing: 0.05 };

const box = (pts: [number, number][], pad: number) => ({
  x0: Math.min(...pts.map((p) => p[0])) - pad, x1: Math.max(...pts.map((p) => p[0])) + pad,
  z0: Math.min(...pts.map((p) => p[1])) - pad, z1: Math.max(...pts.map((p) => p[1])) + pad,
});
const FINE = [box(GORGE.pts, 110), box(CAIMAN_RAVINE.pts, 40)];

export const AMAZON_LAND: Land = {
  height: naturalHeight,
  biome,
  trees: (x, z) => COVER[biome(x, z)] ?? 0.5,
  noise: (x, z, f = 1) => n.noise(x * 0.01 * f, z * 0.01 * f),
  // the main river, the creeks, the gorge pool, the lagoon and the flooded forest all sit at the
  // global plane (y 0), painted brown by the city's water style
  seaLevel: 0,
  // half 19: the ground lies below the water up to 18.5 m from the line (wet.ts)
  waters: [{ id: 'plateau-river', kind: 'river', level: PLATEAU_WATER, line: PLATEAU_RIVER.pts, half: 19, colour: '#7a5a36', calm: 0.25 }],
  // in the channel only: not over the gorge's pit, where the falls take over
  waterAt: plateauWaterAt,
  // the gorge, the ravine and the escarpment face need the fine terrain mesh
  fine(x0, z0, x1, z1) {
    if (FINE.some((b) => x1 > b.x0 && x0 < b.x1 && z1 > b.z0 && z0 < b.z1)) return true;
    for (const x of [x0, (x0 + x1) / 2, x1]) { const r = rimZ(x); if (z1 > r - 10 && z0 < r + FACE + 10) return true; }
    return false;
  },
};

if (process.argv[1]?.endsWith('land.ts')) {
  for (const [x, z] of [[150, -600], [150, -470], [92, 524], [-235, 575], [-300, 520], [290, -345], [78, -508], [-297, -200], [1296, 365]] as [number, number][])
    console.log(`(${x}, ${z}) h ${naturalHeight(x, z).toFixed(1)} biome ${AMAZON_LAND.biome(x, z)} trees ${AMAZON_LAND.trees(x, z)} water ${AMAZON_LAND.waterAt(x, z)} fine ${AMAZON_LAND.fine!(x - 50, z - 50, x + 50, z + 50)}`);
}
