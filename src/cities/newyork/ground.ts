// New York's ground paint (P5; ATMOSPHERE 2.2): wet asphalt side streets, granite setts and brick
// paving by zone, Lumen Square's dark slate, rock on steep faces (brownstone on the Heights' bluff,
// dark diabase on the far cliffs, granite on the quay walls), and green only in Lamplighter Park
// (lawn and a bluestone ring path), the Heights' back gardens, the cliffs and the far shore. No
// grass shows in any built zone. Writes LINEAR RGB; the palette is converted once, at load.
//
// GroundSample: `veg` drives the terrain's scrub-and-dry-patch noise (0 in the paved city), `rock`
// forces the layered stone of steep faces, `tone` 1 makes that stone granite-grey (0 warm).

import type { GroundSample } from '../types';
import { smoothstep } from '../../core/math';
import { nyNoise, nyZoneAt } from './land';
import { PARK } from './places';

type RGB = [number, number, number];

const lin = (hex: string): RGB => {
  const v = parseInt(hex.slice(1), 16);
  const f = (c: number) => { const s = c / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
  return [f((v >> 16) & 255), f((v >> 8) & 255), f(v & 255)];
};

interface Style { base: RGB; alt: RGB; mix: number; rock: RGB; veg: number; tone: number; beach?: { below: number; colour: RGB } }

const S = (base: string, alt: string, mix: number, rock: string, veg: number, tone: number, beach?: [number, string]): Style => ({
  base: lin(base), alt: lin(alt), mix, rock: lin(rock), veg, tone,
  beach: beach ? { below: beach[0], colour: lin(beach[1]) } : undefined,
});

/** ATMOSPHERE 2.2's GROUND styles, linear. Built zones keep veg at (almost) 0: no grass. */
const GROUND: Record<string, Style> = {
  river: S('#2b2d2a', '#34332e', 0.5, '#3d3b36', 0, 1),
  wharf: S('#5b5852', '#46454a', 0.45, '#8a8780', 0.04, 1), // lot gravel / patched asphalt
  heights: S('#4d4c4a', '#6f6b63', 0.35, '#6a5546', 0.03, 0), // asphalt / bluestone, brownstone bluff
  brooklyn: S('#4d4c4a', '#7d7a73', 0.35, '#6e5a4c', 0.02, 0), // asphalt / pavement, brick cuts
  civic: S('#8a8780', '#4d4c4a', 0.5, '#86827a', 0.02, 1),
  lumen: S('#3c3c40', '#2f2f33', 0.4, '#55545a', 0, 1),
  manhattan: S('#4d4c4a', '#7d7a73', 0.35, '#8a8780', 0.02, 1),
  midtown: S('#4a4a4a', '#6c6a66', 0.3, '#7a7872', 0, 1),
  downtown: S('#4b4a47', '#68645c', 0.35, '#75716a', 0, 1),
  cliffs: S('#5a4a30', '#6a5030', 0.5, '#3e3a36', 0.85, 1, [2, '#4a463e']),
  farshore: S('#5a4a30', '#6e5a36', 0.5, '#4e4a42', 0.9, 0.5, [2.5, '#6e6658']),
};

const ASPHALT = lin('#4d4c4a'), PAVEMENT = lin('#7d7a73'), BLUESTONE = lin('#6f6b63'), GRANITE = lin('#8a8780');
const SETTS = lin('#5c5650'), JOINTS = lin('#3a3632'), BRICK = lin('#6e5a4c'), SLATE = lin('#3c3c40');
const LAWN = lin('#4a5a32'), LAWN2 = lin('#3f4f2a'), WOODS = lin('#5a4a30'), BED = lin('#2b2d2a'), DEEP = lin('#1c1e1c');
const QUAY = lin('#2a2c28');

const mixInto = (o: GroundSample, c: RGB, k: number) => {
  o.r += (c[0] - o.r) * k; o.g += (c[1] - o.g) * k; o.b += (c[2] - o.b) * k;
};
const set = (o: GroundSample, c: RGB) => { o.r = c[0]; o.g = c[1]; o.b = c[2]; };

/** Lamplighter Park: 0 outside, 1 lawn, 2 the bluestone ring path (ATMOSPHERE 2.2's paint). */
export function parkAt(x: number, z: number): 0 | 1 | 2 {
  if (Math.abs(x - PARK.x) >= PARK.w / 2 || Math.abs(z - PARK.z) >= PARK.d / 2) return 0;
  const ring = Math.hypot((x - PARK.x) / 15, (z - PARK.z) / 10.5);
  return Math.abs(ring - 1) < 0.1 ? 2 : 1;
}

/** The Heights' back gardens: the middles of the blocks between the tree streets (z 430 … 880). */
export function gardenAt(x: number, z: number): boolean {
  if (x <= 330 || x >= 520 || z <= 430 || z >= 880) return false;
  const f = ((z - 430) / 90) % 1;
  return f > 0.3 && f < 0.7;
}

export function paintGround(x: number, z: number, h: number, ny: number, roadDist: number, _theme: string, o: GroundSample) {
  const zone = nyZoneAt(x, z);
  const st = GROUND[zone] ?? GROUND.manhattan;
  const n = nyNoise(x, z, 0.05) * 0.5 + 0.5; // ~20 m patches
  const n2 = nyNoise(x + 311, z - 173, 0.21) * 0.5 + 0.5; // ~5 m
  set(o, st.base);
  mixInto(o, st.alt, smoothstep(1 - st.mix - 0.15, 1 - st.mix + 0.15, n));
  o.veg = st.veg;
  o.rock = 0;
  o.tone = st.tone;

  // under the water: the river bed, darker with depth
  if (h < -0.4) {
    set(o, BED);
    mixInto(o, DEEP, smoothstep(1, 12, -h));
    o.veg = 0;
    return;
  }

  // paving by zone (the streets between the lots are ground, not road)
  switch (zone) {
    case 'wharf': // granite setts in the old streets, gravel and patched asphalt in the yards
      mixInto(o, SETTS, smoothstep(0.45, 0.6, n2) * 0.7);
      mixInto(o, JOINTS, smoothstep(0.82, 0.95, n2) * 0.4);
      break;
    case 'brooklyn': // brick paving in patches on the side streets, wet asphalt elsewhere
      mixInto(o, BRICK, smoothstep(0.55, 0.72, n2) * 0.55);
      break;
    case 'heights': // bluestone flags and brick
      mixInto(o, BLUESTONE, smoothstep(0.5, 0.7, n2) * 0.6);
      mixInto(o, BRICK, smoothstep(0.75, 0.9, n) * 0.4);
      break;
    case 'civic': // granite plazas around the Courthouse
      mixInto(o, GRANITE, smoothstep(0.4, 0.6, n2) * 0.4);
      break;
    case 'lumen': { // Lumen Square: dark slate with broad granite bands every 24 m
      const band = Math.abs(((x + 880) / 24) % 1);
      const k = smoothstep(0.42, 0.47, Math.abs(band - 0.5)) * 0.45;
      set(o, SLATE);
      mixInto(o, st.alt, n * 0.5);
      mixInto(o, GRANITE, k);
      break;
    }
    case 'manhattan': case 'midtown': case 'downtown': // wet asphalt and concrete
      mixInto(o, ASPHALT, smoothstep(0.4, 0.65, n2) * 0.5);
      break;
    default: break;
  }

  // sidewalks and kerbs beside the race roads (concrete pavement, a granite kerb line)
  if (zone !== 'cliffs' && zone !== 'farshore' && zone !== 'river' && roadDist < 4.5) {
    const k = 1 - smoothstep(3, 4.5, roadDist);
    mixInto(o, zone === 'lumen' ? GRANITE : zone === 'heights' ? BLUESTONE : PAVEMENT, k * 0.6);
  }

  // green: Lamplighter Park, the Heights' back gardens, the cliffs and the far shore
  const park = parkAt(x, z);
  if (park === 1) {
    set(o, LAWN); mixInto(o, LAWN2, smoothstep(0.3, 0.7, n2) * 0.4);
    o.veg = 1;
  } else if (park === 2) {
    set(o, BLUESTONE); o.veg = 0;
  } else if (zone === 'heights' && gardenAt(x, z)) {
    set(o, LAWN); mixInto(o, WOODS, smoothstep(0.4, 0.8, n) * 0.3);
    o.veg = 0.8;
  }
  if (st.beach && h < st.beach.below) {
    const k = 1 - smoothstep(st.beach.below - 1, st.beach.below, h);
    mixInto(o, st.beach.colour, k);
    o.veg *= 1 - k;
  }

  // the quay walls' waterline stain (0-1.5 m over the water)
  if (h < 1.5 && zone !== 'cliffs' && zone !== 'farshore') mixInto(o, QUAY, 1 - smoothstep(0.8, 1.5, h));

  // rock on steep faces: brownstone on the bluff, diabase on the cliffs, granite on quay walls
  const rock = smoothstep(0.25, 0.45, 1 - ny);
  if (rock > 0) {
    mixInto(o, st.rock, rock * (0.85 + n * 0.15));
    o.rock = rock;
    o.veg *= 1 - rock;
  }
}
