// Prototype land for the Japan design check (scratch only): Lake Kagami, the Akari Shrine hill
// with its precinct and the Koi Garden bowl, Hanamura village, the Mirror Causeway, Heron Inlet,
// and the front range in the north. +x east, +z south, y up, lake level 0.
import { Simplex } from '/home/user/dw-wt/japan/src/core/rng';
import { clamp, lerp, smoothstep } from '/home/user/dw-wt/japan/src/core/math';

const n1 = new Simplex(1868);
const n2 = new Simplex(2026);

export const LAKE = { x: -40, z: -545, rx: 470, rz: 300 };
export const PRECINCT = { x0: -175, x1: 95, z0: 150, z1: 350, y: 28 };
/** The shrine hill is a mesa: the precinct on top, a shelf round it (the sunken garden is cut
 *  into the northern shelf), then the slope to the foot. Per direction: shelf reach S, shelf
 *  height Y at its edge, and where the slope reaches the plain F (m from the precinct). */
const HILL = {
  n: { S: 205, Y: 15, F: 440 },
  e: { S: 170, Y: 18, F: 420 },
  s: { S: 40, Y: 25, F: 520 },
  w: { S: 60, Y: 22, F: 420 },
};
const PRECINCT_AXIS = -40;
export const BOWL = { x: -40, z: 72, rx: 82, rz: 64, floor: 8 };
export const VILLAGE = { x: -530, z: -140, rx: 150, rz: 240, y0: 4, y1: 16 };
export const CAUSEWAY = { x: -40, z0: -150, z1: -905, half: 15, y: 1.6 };
export const INLET = { x: -545, z: -625, rx: 58, rz: 66 };
export const SUMMIT = { x: -40, y: 2200, z: -12800 };

const lakeD = (x: number, z: number) => Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz);

function rectK(x: number, z: number, x0: number, x1: number, z0: number, z1: number, soft: number) {
  const dx = Math.max(x0 - x, 0, x - x1), dz = Math.max(z0 - z, 0, z - z1);
  return 1 - smoothstep(0, soft, Math.hypot(dx, dz));
}

export function naturalHeight(x: number, z: number): number {
  const d = lakeD(x, z);
  // land around the lake: low shore flats rising gently, small undulations
  let h = 2.2 + 18 * smoothstep(1.05, 2.6, d) + n1.fbm(x * 0.004, z * 0.004, 3) * 5 * smoothstep(1.0, 1.4, d);
  // hills all round: the front range in the north, wooded ridges east, west and south
  const ridge = n2.ridge(x * 0.0007, z * 0.0007, 4);
  h += smoothstep(-1300, -2900, z) * (70 + 90 * ridge);
  h += smoothstep(800, 1700, Math.abs(x + 40)) * (60 + 70 * ridge) * smoothstep(-1500, -300, z);
  h += smoothstep(700, 1500, z) * (70 + 80 * ridge);
  // the shrine hill: the precinct on its level crest, a shelf round it, then the slope
  {
    const dx = Math.max(PRECINCT.x0 - x, 0, x - PRECINCT.x1), dz = Math.max(PRECINCT.z0 - z, 0, z - PRECINCT.z1);
    const dp = Math.hypot(dx, dz);
    const cx = (PRECINCT.x0 + PRECINCT.x1) / 2, cz = (PRECINCT.z0 + PRECINCT.z1) / 2;
    const ax = x - cx, az = z - cz, al = Math.hypot(ax, az) || 1;
    const w = [Math.max(0, -az / al) ** 2, Math.max(0, ax / al) ** 2, Math.max(0, az / al) ** 2, Math.max(0, -ax / al) ** 2];
    const k = [HILL.n, HILL.e, HILL.s, HILL.w];
    const ws = w[0] + w[1] + w[2] + w[3];
    const S = k.reduce((a, d, i) => a + d.S * w[i], 0) / ws;
    const Y = k.reduce((a, d, i) => a + d.Y * w[i], 0) / ws;
    const F = k.reduce((a, d, i) => a + d.F * w[i], 0) / ws;
    const shelf = lerp(PRECINCT.y, Y, smoothstep(0, S, dp));
    // the shrine axis comes down the north face as one even slope: no bumps within 70 m of it
    const calm = 1 - (1 - smoothstep(40, 110, Math.abs(x - PRECINCT_AXIS))) * smoothstep(0, 1, w[0] / ws);
    const hill = dp < S ? shelf : lerp(Y, 0, smoothstep(S, F, dp)) + n1.fbm(x * 0.012, z * 0.012, 2) * 2 * smoothstep(S, S + 40, dp) * calm;
    h = Math.max(h, hill);
  }
  // the Koi Garden: a bowl in the hill's north face, its floor well below the glide
  const bd = Math.hypot((x - BOWL.x) / BOWL.rx, (z - BOWL.z) / BOWL.rz);
  const bk = 1 - smoothstep(0.75, 1.2, bd);
  h = lerp(h, BOWL.floor + 3 * smoothstep(0.2, 0.75, bd), bk);
  // the village: level ground rising gently to the south
  const vk = 1 - smoothstep(0.85, 1.25, Math.hypot((x - VILLAGE.x) / VILLAGE.rx, (z - VILLAGE.z) / VILLAGE.rz));
  h = lerp(h, lerp(VILLAGE.y0, VILLAGE.y1, smoothstep(-330, 120, z)), vk);
  // the lake: a shelving bowl
  if (d < 1.06) {
    const under = lerp(-12, -0.8, smoothstep(0.55, 1.0, d));
    h = lerp(under, h, smoothstep(1.0, 1.06, d));
  }
  // Heron Inlet: a stream mouth cutting into the west shore
  const id = Math.hypot((x - INLET.x) / INLET.rx, (z - INLET.z) / INLET.rz);
  if (id < 1.3) h = lerp(h, -3, 1 - smoothstep(0.8, 1.2, id));
  // the Mirror Causeway: a stone-faced embankment straight across the lake
  if (z < CAUSEWAY.z0 && z > CAUSEWAY.z1) {
    const ck = 1 - smoothstep(CAUSEWAY.half, CAUSEWAY.half + 6, Math.abs(x - CAUSEWAY.x));
    h = Math.max(h, lerp(h, CAUSEWAY.y, ck));
  }
  return clamp(h, -14, 400);
}

/** Horizontal angle (rad) from heading (dx, dz) to the summit seen from (x, z); and its elevation. */
export function summitView(x: number, y: number, z: number, dx: number, dz: number) {
  const sx = SUMMIT.x - x, sz = SUMMIT.z - z;
  const dist = Math.hypot(sx, sz);
  const a = Math.atan2(dx * sz - dz * sx, dx * sx + dz * sz);
  return { off: Math.abs(a), elev: Math.atan2(SUMMIT.y * 0.55 - y, dist), dist };
}
