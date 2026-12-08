// The bay city's ground paint: what colour the land is at a terrain vertex, by biome, with the
// overlays the design lists (CITY.md 4.3 and 9.3, ATMOSPHERE 2.1-2.2): gold grass and sage on the
// headland with red chert outcrops, greywacke cliffs and ice plant by the sea; gum litter and moss
// under the bluff's gums; sand, wet sand and a foam line on the beach; lawn, gravel paths and the
// hydrangea beds' dotted mulch in the parks; the city's street grid (asphalt, sidewalks, backyards)
// over pale stucco; granite along the seawall and the moles; guano on the island's north cliffs; the
// Old Reservoir's brick lining; silt under the sea.
//
// Writes LINEAR RGB into `out` (the palette is converted once, at load). Pure and allocation-free:
// it runs once per ground vertex. GroundSample: `veg` drives the terrain shader's grass noise,
// `rock` forces its layered stone (tinted 45 % toward this colour), `tone` 1 greys that stone.

import type { GroundSample } from '../types';
import { smoothstep } from '../../core/math';
import { Simplex } from '../../core/rng';
import { bayBiome, cityInland, GRID, RESERVOIR } from './region';
import { inFortHillStrip } from './places';

type RGB = [number, number, number];

/** sRGB hex to linear RGB. */
export function lin(hex: string): RGB {
  const v = parseInt(hex.slice(1), 16);
  const f = (c: number) => { const s = c / 255; return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); };
  return [f((v >> 16) & 255), f((v >> 8) & 255), f(v & 255)];
}

/** ATMOSPHERE 2.1's palette (sRGB), as written. */
export const PALETTE = {
  goldGrass: '#a89a5c', sage: '#7d8a5a', chert: '#7e4a3e', greywacke: '#6f6a60', icePlant: '#6f8a3e', icePlantFlower: '#c8407e',
  gumLitter: '#5e5a45', moss: '#4f5d3a', barkLitter: '#9c8a6a', sandstone: '#7d7466', wetCliff: '#5a5248',
  sand: '#d8c9a0', duneGrass: '#b8b27a', wetSand: '#a89a7c', foam: '#e8ecea',
  lawn: '#6f8f4a', lawn2: '#7f9c55', mulch: '#4a3a2e', gravelPath: '#c9bfa8', bedBlue: '#7d9be0', bedPink: '#e08cb4',
  stucco: '#b9b1a6', stucco2: '#aca499', streetAsphalt: '#5a5c5e', sidewalk: '#a9a49c', backyard: '#6c7a50',
  paving: '#a8a29a', paving2: '#bab3a8', downtownPaving: '#9a978f', downtownPaving2: '#8a8780', seawallGranite: '#8c8f93',
  reservoirBrick: '#8a4a3a', islandRock: '#857d6e', islandGrass: '#a3955e', guano: '#cfcabc', silt: '#5c6458', silt2: '#4c564e',
} as const;
type Name = keyof typeof PALETTE;
const L = Object.fromEntries(Object.entries(PALETTE).map(([k, v]) => [k, lin(v)])) as Record<Name, RGB>;

interface Style { a: RGB; b: RGB; mix: number; rock: RGB; veg: number; tone: number }
/** ATMOSPHERE 2.2's ground styles: base / alt (the alt's share), the steep faces' rock, veg, tone. */
export const BASE: Record<string, Style> = {
  water: { a: L.silt, b: L.silt2, mix: 0.5, rock: L.wetCliff, veg: 0, tone: 1 },
  headland: { a: L.goldGrass, b: L.sage, mix: 0.35, rock: L.chert, veg: 1, tone: 0 },
  bluff: { a: L.gumLitter, b: L.moss, mix: 0.4, rock: L.sandstone, veg: 1, tone: 0 },
  beach: { a: L.sand, b: L.duneGrass, mix: 0.3, rock: L.sandstone, veg: 0.5, tone: 0 },
  park: { a: L.lawn, b: L.lawn2, mix: 0.3, rock: L.sandstone, veg: 1, tone: 0 },
  city: { a: L.stucco, b: L.stucco2, mix: 0.3, rock: L.sandstone, veg: 0.4, tone: 0 },
  waterfront: { a: L.paving, b: L.paving2, mix: 0.3, rock: L.seawallGranite, veg: 0.2, tone: 1 },
  downtown: { a: L.downtownPaving, b: L.downtownPaving2, mix: 0.3, rock: L.sandstone, veg: 0, tone: 0.5 },
  island: { a: L.islandRock, b: L.islandGrass, mix: 0.5, rock: L.islandRock, veg: 0.3, tone: 0.3 },
};

const paintNoise = new Simplex(5123), dotNoise = new Simplex(9161);

const set = (o: GroundSample, c: RGB) => { o.r = c[0]; o.g = c[1]; o.b = c[2]; };
const mixInto = (o: GroundSample, c: RGB, k: number) => {
  if (k <= 0) return;
  if (k >= 1) { set(o, c); return; }
  o.r += (c[0] - o.r) * k; o.g += (c[1] - o.g) * k; o.b += (c[2] - o.b) * k;
};

/** Distance (m) from the nearest grid street line (x = 300 + 120k or z = -80 + 110k). */
export function gridStreetDist(x: number, z: number): number {
  const gx = x - GRID.x0 - GRID.dx * Math.round((x - GRID.x0) / GRID.dx);
  const gz = z - GRID.z0 - GRID.dz * Math.round((z - GRID.z0) / GRID.dz);
  return Math.min(Math.abs(gx), Math.abs(gz));
}

/** The hydrangea beds' block (GRID_HOLES[0]). */
const inBeds = (x: number, z: number) => x > 236 && x < 364 && z > -192 && z < -72;

/** Paint one terrain vertex. `ny` is the ground normal's y; the road (roadDist) is the engine's. */
export function paintGround(x: number, z: number, h: number, ny: number, _roadDist: number, _theme: string, out: GroundSample): void {
  const n = paintNoise.noise(x * 0.012, z * 0.012); // ~80 m patches, -1..1
  // under the sea: silt
  if (h < 0) {
    // patchy near the shore; one even colour in deep water, so the terrain's coarse levels apply there
    set(out, L.silt); mixInto(out, L.silt2, h < -6 ? 0.5 : smoothstep(-0.3, 0.3, n) * smoothstep(-6, -3, h) + 0.5 * (1 - smoothstep(-6, -3, h)));
    out.veg = 0; out.rock = 0; out.tone = 1;
    return;
  }
  const biome = inFortHillStrip(x, z) ? 'city' : bayBiome(x, z);
  const st = BASE[biome] ?? BASE.city;
  const f = paintNoise.noise(x * 0.048 + 31.7, z * 0.048 - 12.3); // the same at 4x the frequency
  const nyc = ny > 0.05 ? ny : 0.05;
  const slope = Math.sqrt(Math.max(0, 1 - nyc * nyc)) / nyc; // rise over run, as the scatter measures it
  set(out, st.a);
  mixInto(out, st.b, smoothstep(1 - st.mix - 0.15, 1 - st.mix + 0.15, n * 0.5 + 0.5));
  out.veg = st.veg; out.rock = 0; out.tone = st.tone;
  let rockCol = st.rock;

  switch (biome) {
    case 'headland': {
      // red chert outcrops on slopes over 0.5; grey greywacke streaks where the cliffs show
      // (outcrops, not whole hillsides: patchy on the moderate slopes, solid only on the steep ones)
      const patch = paintNoise.noise(x * 0.03 + 7.1, z * 0.03 - 5.3);
      const k = smoothstep(0.45, 0.55, slope) * Math.max(smoothstep(0.25, 0.4, patch), smoothstep(0.8, 1.0, slope));
      mixInto(out, L.chert, k);
      out.veg *= 1 - k * 0.8;
      if (n > 0.3) rockCol = L.greywacke;
      // ice plant mats on the sea cliffs below 25 m, flowering in patches
      const ice = smoothstep(0.3, 0.4, slope) * (1 - smoothstep(23, 25, h));
      if (ice > 0) {
        mixInto(out, L.icePlant, ice);
        mixInto(out, L.icePlantFlower, ice * smoothstep(0.55, 0.65, f));
        out.veg = Math.max(out.veg, 0.5 * ice);
      }
      break;
    }
    case 'bluff':
      // shed bark strips under the biggest gums
      mixInto(out, L.barkLitter, smoothstep(0.55, 0.65, f));
      break;
    case 'park': {
      if (inBeds(x, z)) {
        // the hydrangea beds: mulch, dotted with fallen blue and pink heads (they read even on Low)
        const k = smoothstep(-0.25, -0.15, f);
        mixInto(out, L.mulch, k);
        const d = dotNoise.noise(x * 0.35, z * 0.35);
        mixInto(out, L.bedBlue, k * smoothstep(0.7, 0.75, d));
        mixInto(out, L.bedPink, k * (1 - smoothstep(-0.75, -0.7, d)));
        out.veg *= 1 - k;
      } else {
        // decomposed-granite paths winding across the lawns
        const p = 1 - smoothstep(0.035, 0.05, Math.abs(Math.sin(x * 0.021 + n * 2.4)));
        mixInto(out, L.gravelPath, p);
        out.veg *= 1 - p;
      }
      break;
    }
    case 'city': case 'downtown': {
      // the grid's streets: asphalt within 7 m of each line, sidewalks 7-10 m, backyards mid-block
      const d = gridStreetDist(x, z);
      if (d < 10.5) {
        const walk = 1 - smoothstep(9.5, 10.5, d), road = 1 - smoothstep(6.5, 7.5, d);
        mixInto(out, L.sidewalk, walk);
        mixInto(out, L.streetAsphalt, road);
        out.veg *= 1 - walk;
      } else if (biome === 'city' && d > 28) {
        const k = smoothstep(28, 32, d);
        mixInto(out, L.backyard, k);
        out.veg += (0.8 - out.veg) * k;
      }
      break;
    }
    case 'waterfront': {
      // seawall granite within 4 m of the seawall line, and on the moles (out past the shore line)
      const k = 1 - smoothstep(3.5, 4.5, cityInland(x, z));
      mixInto(out, L.seawallGranite, k);
      out.veg *= 1 - k;
      break;
    }
    case 'island':
      // guano on the north cliffs
      if (z < -1480) {
        const k = smoothstep(0.45, 0.55, slope) * smoothstep(-1480, -1490, z);
        mixInto(out, L.guano, k);
        out.veg *= 1 - k;
      }
      break;
    default: break;
  }

  // the steep faces: the biome's rock (the shader's stone takes 45 % of this colour)
  const steep = smoothstep(0.25, 0.45, 1 - ny);
  if (steep > 0) {
    mixInto(out, rockCol, steep);
    out.rock = steep;
    out.veg *= 1 - steep;
  }
  // the bluff's strait face: wet cliff below 8 m
  if (biome === 'bluff' && h < 8) {
    const k = smoothstep(0.55, 0.65, slope) * (1 - smoothstep(7, 8, h));
    mixInto(out, L.wetCliff, k);
    out.veg *= 1 - k;
  }
  // the tide line: wet sand below 1.2 m, and the beach's swash line of foam (0.2-0.6 m)
  if (h < 1.2 && (biome === 'headland' || biome === 'bluff' || biome === 'beach')) {
    const k = 1 - smoothstep(1.0, 1.2, h);
    mixInto(out, L.wetSand, k);
    out.veg *= 1 - k;
    if (biome === 'beach') mixInto(out, L.foam, 1 - smoothstep(0.12, 0.17, Math.abs(h - 0.4 - 0.08 * n)));
  }
  // the Old Reservoir's brick lining (the ellipse's 0.86-1.0 of the rim), whatever the biome
  const dx = x - RESERVOIR.x, dz = z - RESERVOIR.z;
  if (dx * dx + dz * dz < 3600) {
    const e = Math.sqrt((dx / RESERVOIR.rx) ** 2 + (dz / RESERVOIR.rz) ** 2);
    const k = smoothstep(0.85, 0.87, e) * (1 - smoothstep(0.99, 1.01, e));
    mixInto(out, L.reservoirBrick, k);
    out.veg *= 1 - k;
  }
}
