// Everest's far massif: its height functions (pure TS, no three.js), ported from
// docs/cities/everest/lm/hero.ts. They are not part of the Land's height (LANDMARKS 4.10): art/massif.ts
// draws them, and viewHeight() adds them to the ground for sightline tests and scripts. Shaped to read
// as the mountain from the valley (the view from the south):
//   the summit   a dark, wind-scoured pyramid. Two steep front faces split by a buttress that points
//                down the valley: the SW face (left, gold at golden hour) and the SE face (right,
//                blue). Gentle back faces, so both skylines are about 30 degrees. The South Summit is a
//                step on the right skyline; the West Shoulder a long level hump on the left one.
//   the Wall     the LAYOUT's serrated ridge, its first point moved out to the South Col, so the
//                summit's right skyline drops to a col and rises again into the Wall's high point
//               , then runs east as a fluted, serrated wall.
//   West Spire   a steep, symmetric snow pyramid (two lit/shadowed front faces).
//   the Lantern  a horn on a broad base with two long arms and a hanging glacier on its north face
//                seen from the start looking back south.
import { Simplex } from '../../core/rng';
import { clamp, smoothstep } from '../../core/math';
import { groundHeight } from './terrain';

const nA = new Simplex(8848);
const nB = new Simplex(29029);
const R = Math.PI / 180;

/** distance along bearing b (degrees, 0 north, 90 east; x east, z south) */
export const along = (dx: number, dz: number, b: number) => dx * Math.sin(b * R) - dz * Math.cos(b * R);
/** distance to the right of bearing b */
export const across = (dx: number, dz: number, b: number) => dx * Math.cos(b * R) + dz * Math.sin(b * R);

export function knots(k: [number, number][], t: number) {
  if (t <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (t <= k[i][0]) {
    const [t0, v0] = k[i - 1], [t1, v1] = k[i];
    return v0 + ((v1 - v0) * (t - t0)) / (t1 - t0);
  }
  return k[k.length - 1][1];
}

/** a pyramid whose faces have their own slopes (bearing, slope), with a concave profile: the drop
 *  grows as D / (1 + D / dk) where D = the largest slope * distance along a face normal */
function facePyramid(dx: number, dz: number, top: number, faces: [number, number][], dk: number) {
  let D = 0;
  for (const [b, s] of faces) D = Math.max(D, s * along(dx, dz, b));
  return { h: top - D / (1 + D / dk), D };
}

/** a crest along a polyline of [x, z, y], falling sideways at `flank` (per side: left, right) */
function crest(x: number, z: number, pts: [number, number, number][], flankL: number, flankR: number) {
  let best = Infinity, y = -1e9, side = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz;
    const t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / l2, 0, 1);
    const px = a[0] + dx * t, pz = a[1] + dz * t;
    const d = Math.hypot(x - px, z - pz);
    if (d < best) { best = d; y = a[2] + (b[2] - a[2]) * t; side = dx * (z - pz) - dz * (x - px); }
  }
  return y - best * (side >= 0 ? flankR : flankL);
}

// ------------------------------------------------------------------ the summit

export const SUMMIT = { x: -80, z: -6000, y: 1200 };
/** face normals (bearing) and their slopes: SW face, SE face (the front), NE and NW (the back) */
export const SUMMIT_FACES: [number, number][] = [[222, 1.42], [150, 1.26], [62, 0.62], [316, 0.6]];
/** the right skyline as built: the summit, a notch, the South Summit, the step, the South Col */
export const SOUTH_COL = { x: 420, z: -5735, y: 740 };
const SE_RIDGE: [number, number, number][] = [
  [-80, -6000, 1200], [55, -5960, 1149], [118, -5938, 1153], [175, -5915, 1120], [300, -5830, 905], [420, -5735, 740],
];
/** the left skyline's West Shoulder: a long, nearly level snow hump */
const W_SHOULDER: [number, number, number][] = [[-420, -6040, 905], [-700, -6020, 895], [-960, -5980, 872], [-1250, -5900, 760], [-1600, -5780, 520]];

export function summitH(x: number, z: number) {
  const dx = x - SUMMIT.x, dz = z - SUMMIT.z;
  // the pyramid: nearly planar steep front faces (the SW face 55 deg, the SE face 52), gentle back faces
  const { h: base, D } = facePyramid(dx, dz, SUMMIT.y, SUMMIT_FACES, 5200);
  // ribs and gullies, none at the top (it stays a clean point), deeper lower down
  const rib = 26 * (nA.ridge(x * 0.0065 + 3.3, z * 0.0021, 3) - 0.45) * smoothstep(60, 420, D);
  let h = base + rib;
  // the snowy plinth the pyramid stands on (the Cwm's head, the Wall's foot): 690 m at its
  // edge, falling away into the cloud; elongated east-west, with buttresses
  const r = Math.hypot(dx * 0.8, dz * 1.15), o = Math.max(0, r - 520);
  const bear = Math.atan2(dx, -dz);
  const buttress = 46 * (Math.abs(Math.sin(bear * 9 + 1.7 * nA.noise(r * 0.002, 4.4))) - 0.55) * smoothstep(0, 250, o);
  const ped = 610 - 0.42 * o - 0.00018 * o * o + buttress + 16 * (nB.ridge(x * 0.004, z * 0.004 + 9, 3) - 0.45);
  h = Math.max(h, ped);
  h = Math.max(h, crest(x, z, SE_RIDGE, 1.5, 1.05) + 6 * nB.noise(x * 0.02, z * 0.02));
  h = Math.max(h, crest(x, z, W_SHOULDER, 0.75, 0.95) + 10 * (nB.ridge(x * 0.008, z * 0.008, 2) - 0.4));
  return h;
}

// ------------------------------------------------------------------ the Wall

/** LAYOUT's Wall with its first point moved from (230, -5830, 700) out to the South Col, and a
 *  second high point a little higher and sharper */
export const WALL: [number, number, number][] = [
  [420, -5735, 740], [700, -5560, 975], [1150, -5370, 900], [1700, -5160, 940], [2300, -4900, 820], [2900, -4620, 640],
];
export function wallH(x: number, z: number) {
  let best = Infinity, y = -1e9, u = 0;
  let acc = 0;
  for (let i = 1; i < WALL.length; i++) {
    const a = WALL[i - 1], b = WALL[i];
    const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz, L = Math.sqrt(l2);
    const t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / l2, 0, 1);
    const d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
    if (d < best) { best = d; y = a[2] + (b[2] - a[2]) * t; u = acc + t * L; }
    acc += L;
  }
  // distinct summits and towers along the crest (two periods, so it never looks regular)
  const tower = 58 * Math.pow(Math.abs(Math.sin(u * 0.0125 + 0.9 * nA.noise(u * 0.003, 2.2))), 4)
    + 22 * Math.pow(Math.abs(Math.sin(u * 0.031 + 2.1)), 6) - 26;
  const jag = 26 * (nB.ridge(x * 0.006, z * 0.006, 3) - 0.4);
  // concave flanks: steep (54 deg) for 180 m under the crest, then snowfields at 29 deg
  const drop = best < 180 ? 1.38 * best : 248 + 0.55 * (best - 180);
  return y + tower + jag - drop;
}

// ------------------------------------------------------------------ the West Spire

export const WEST_SPIRE = { x: -1650, z: -4300, y: 880 };
export const SPIRE_FACES: [number, number][] = [[110, 1.45], [205, 1.45], [325, 1.2]];
export function spireH(x: number, z: number) {
  const dx = x - WEST_SPIRE.x, dz = z - WEST_SPIRE.z;
  const { h, D } = facePyramid(dx, dz, WEST_SPIRE.y, SPIRE_FACES, 3000);
  return h + 18 * (nA.ridge(x * 0.009, z * 0.004 + 1.7, 3) - 0.45) * smoothstep(40, 300, D);
}

// ------------------------------------------------------------------ the Lantern

export const LANTERN = { x: 600, z: 3500, y: 780 };
const HORN_FACES: [number, number][] = [[352, 1.75], [82, 1.9], [172, 1.75], [262, 1.9]];
/** the arms, as seen from the start (looking south): the left arm runs east, the right one west,
 *  both curling forward (north) like arms held out */
const ARM_E: [number, number, number][] = [[740, 3485, 525], [1000, 3420, 492], [1250, 3300, 432], [1450, 3120, 300], [1600, 2950, 120]];
const ARM_W: [number, number, number][] = [[460, 3485, 530], [200, 3420, 482], [-20, 3300, 412], [-200, 3120, 270], [-330, 2930, 100]];
export function lanternH(x: number, z: number) {
  const dx = x - LANTERN.x, dz = z - LANTERN.z;
  // the horn: four near-vertical faces (66-69 deg) from 780 m down to its shoulders
  const { h: horn, D } = facePyramid(dx, dz, LANTERN.y, HORN_FACES, 1e9);
  let h = horn + 8 * (nA.ridge(x * 0.02, z * 0.02, 2) - 0.4) * smoothstep(20, 120, D);
  // the broad base the arms grow from, falling into the cloud, with buttresses
  const r = Math.hypot(dx, dz), bear = Math.atan2(dx, -dz);
  const base = 470 - 1.05 * Math.max(0, r - 190) + 30 * (Math.abs(Math.sin(bear * 7 + 1.3)) - 0.5) * smoothstep(190, 400, r);
  h = Math.max(h, base);
  h = Math.max(h, crest(x, z, ARM_E, 1.3, 1.3) + 14 * (nB.ridge(x * 0.012, z * 0.012, 2) - 0.4));
  h = Math.max(h, crest(x, z, ARM_W, 1.3, 1.3) + 14 * (nB.ridge(x * 0.012 + 5, z * 0.012, 2) - 0.4));
  // the hanging glacier on the north face: a rounded ice pendant 90 m below the top
  const gd = Math.hypot((x - 600) / 66, (z - 3449) / 20);
  if (gd < 1) h = Math.max(h, 694 + 16 * Math.sqrt(1 - gd * gd));
  return h;
}

/** the whole far massif (summit, Wall, West Spire, Lantern) */
export function massifH(x: number, z: number) {
  return Math.max(summitH(x, z), wallH(x, z), spireH(x, z), lanternH(x, z));
}
/** which hero a point belongs to (for colours) */
export function heroAt(x: number, z: number): 'summit' | 'wall' | 'spire' | 'lantern' {
  const s = summitH(x, z), w = wallH(x, z), p = spireH(x, z), l = lanternH(x, z);
  const m = Math.max(s, w, p, l);
  return m === s ? 'summit' : m === w ? 'wall' : m === p ? 'spire' : 'lantern';
}

/** What the eye sees: the ground or the massif, whichever stands higher (tests and scripts only). */
export function viewHeight(x: number, z: number) {
  return Math.max(groundHeight(x, z), massifH(x, z));
}
