// The bay city: one terrain function for the whole area (ported from the design's prototype).
// +x is east, +z is south, y is up, sea level y = 0 (the game's world convention).
// The bay is NORTH of the city (z smaller); the strait the bridge spans runs west to the Pacific.
// Pure TS (no three.js) so world checks and the layout scripts run in Node.

import { Simplex } from '../../core/rng';
import { clamp, lerp, smoothstep } from '../../core/math';

const noise = new Simplex(19370527); // any fixed seed

// ---------------------------------------------------------------- helpers

/** Monotone cubic (Fritsch-Carlson) through knots [x, y] (x ascending), clamped at both ends:
 *  smooth like a spline, never overshoots, so a profile table never grows bumps between knots. */
export function mono(k: readonly (readonly [number, number])[], x: number): number {
  const n = k.length;
  if (x <= k[0][0]) return k[0][1];
  if (x >= k[n - 1][0]) return k[n - 1][1];
  let i = 0;
  while (x > k[i + 1][0]) i++;
  const h = k[i + 1][0] - k[i][0], t = (x - k[i][0]) / h;
  const t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * k[i][1] + (t3 - 2 * t2 + t) * h * monoTan(k, i)
    + (-2 * t3 + 3 * t2) * k[i + 1][1] + (t3 - t2) * h * monoTan(k, i + 1);
}
/** A knot table's slope over segment j. */
function monoSlope(k: readonly (readonly [number, number])[], j: number) {
  return (k[j + 1][1] - k[j][1]) / (k[j + 1][0] - k[j][0]);
}
/** The monotone tangent at knot j (harmonic mean of the neighbouring slopes). */
function monoTan(k: readonly (readonly [number, number])[], j: number) {
  const n = k.length;
  if (j === 0) return monoSlope(k, 0);
  if (j === n - 1) return monoSlope(k, n - 2);
  const a = monoSlope(k, j - 1), b = monoSlope(k, j);
  return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
}

/** Piecewise-linear lookup in a knot table (for shorelines). */
function plin(k: readonly (readonly [number, number])[], x: number): number {
  if (x <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (x <= k[i][0]) return lerp(k[i - 1][1], k[i][1], (x - k[i - 1][0]) / (k[i][0] - k[i - 1][0]));
  return k[k.length - 1][1];
}

/** Smooth maximum (polynomial, blend width k metres): hills merge without creases. */
function smax(a: number, b: number, k = 10) {
  const h = clamp(0.5 + (0.5 * (a - b)) / k, 0, 1);
  return lerp(b, a, h) + k * h * (1 - h) * 0.5;
}

// ---------------------------------------------------------------- water and shores

/** The city's north shore: z of the shoreline at x (the bay and the strait lie at smaller z).
 *  From the ocean beach in the west, round the bluff the bridge lands on, past the ravine mouth
 *  and the marina, then the straight seawall of the waterfront out to the north-east corner. */
export const CITY_SHORE: [number, number][] = [
  [-2800, -540], [-2300, -600], [-1960, -690], [-1760, -760], [-1680, -778], [-1600, -776],
  [-1480, -760], [-1330, -748], [-1200, -728], [-1060, -700], [-970, -672], [-920, -652],
  [-880, -645], [1200, -645],
];
/** The city's east shore: x of the shoreline at z (the east bay lies at larger x). */
export const CITY_EAST: [number, number][] = [[-645, 1200], [0, 1230], [800, 1270], [2400, 1320]];
/** The ocean beach: the city's west edge (the Pacific lies at smaller x). */
export const CITY_WEST_X = -2800;

/** The north headlands' south shore: z of the shoreline at x (the strait lies at larger z). */
export const HEAD_SHORE: [number, number][] = [
  [-3000, -1240], [-2500, -1330], [-2000, -1460], [-1760, -1546], [-1680, -1568], [-1600, -1580],
  [-1450, -1594], [-1300, -1602], [-1150, -1590], [-950, -1562], [-720, -1505], [-540, -1445], [-430, -1405],
];
/** The headlands' east shore: x of the shoreline at z (for z north of -1405, the bay lies east). */
export const HEAD_EAST: [number, number][] = [[-3000, -180], [-2200, -230], [-1800, -300], [-1405, -430]];

/** The wing-gate ravines: straight channels running north-south (along z) at x, from the head (the
 *  inland end, floor headY) to the mouth (at the shore, floor mouthY). Across, a flat floor and
 *  steep walls up to the rim at halfW (headHalfW at the head); the channel closes within 30 m
 *  behind its head. */
export interface Ravine { name: string; x: number; headZ: number; mouthZ: number; headY: number; mouthY: number; halfW: number; headHalfW: number }
export const RAVINES: Ravine[] = [
  // the Headland Gully: a fog-filled cleft down the headland's south face (WG1 glides across it)
  { name: 'Headland Gully', x: -1300, headZ: -2000, mouthZ: -1585, headY: 64, mouthY: -4, halfW: 72, headHalfW: 24 },
  // the Hollow: a wooded ravine in the bluff below the bridge (WG2 glides across it)
  { name: 'the Hollow', x: -1330, headZ: -455, mouthZ: -760, headY: 16, mouthY: -4, halfW: 75, headHalfW: 24 },
];

/** The island in the bay, dead ahead from the top of the Cable Drop. */
export const ISLAND = { x: 300, z: -1460, rx: 150, rz: 92, top: 38 };

/** The marina: the bay inside two stone moles north of the waterfront (water, y < 0) and the canal
 *  that runs south from its east end under the waterfront's drawbridge into the Lagoon. */
export const MARINA = { x0: -910, x1: -430, z0: -805, z1: -645, entranceX0: -600, entranceX1: -470, moleW: 14, moleY: 3.2 };
export const CANAL = { x: -455, w: 16, z0: -645, z1: -548 };
export const LAGOON = { x: -470, z: -500, rx: 82, rz: 56 };
/** The ferry slip: a boat slip from the bay south under the waterfront at x = -300, spanned by the
 *  double-leaf drawbridge (both routes cross it, leaves down). */
export const SLIP = { x: -300, w: 22, z0: -645, z1: -578 };
/** The Old Reservoir: a brick-lined basin on the ridge, now a park with a pond at the bottom. Ridge
 *  Street loops round its north side; the circuit's wing gate glides straight across it, along the
 *  street's old line (z = -80). Elliptical (long axis along the glide); the lined wall falls from
 *  the rim (e = 1) to the floor (e = 0.86). */
export const RESERVOIR = { x: -195.6, z: -80, rx: 45, rz: 35, floorY: 28, pondY: 31 };

/** Signed inland distance (m) for the city (positive on land). Axis-aligned distances to each shore,
 *  so it is exact on the straight seawalls and a fair approximation round the gentle curves. */
export function cityInland(x: number, z: number) {
  return Math.min(z - plin(CITY_SHORE, x), plin(CITY_EAST, z) - x, x - CITY_WEST_X);
}
/** Signed inland distance (m) for the north headlands. */
export function headInland(x: number, z: number) {
  const south = plin(HEAD_SHORE, x) - z;
  const east = z < -1405 ? plin(HEAD_EAST, z) - x : 1e9;
  return Math.min(south, east);
}

// ---------------------------------------------------------------- the city's hills

/** Lantern Hill: the crooked street's hill. Height above the city floor (4 m) by distance from its
 *  summit; the knots are the Cable Drop's intersections (r = 170, 280, 390, 500 m north). */
const LANTERN = { x: 300, z: -20, k: [[0, 88], [60, 84], [170, 56], [280, 40], [390, 21], [500, 6], [610, 0]] as [number, number][] };
/** Tower Hill: the lookout tower's hill by the piers. */
const TOWER_HILL = { x: 700, z: -330, k: [[0, 70], [50, 67], [130, 48], [200, 24], [260, 8], [320, 0]] as [number, number][] };
/** Grand Hill: the hotels and the cable-car summit, south of Lantern Hill. */
const GRAND_HILL = { x: 380, z: 330, k: [[0, 94], [100, 86], [250, 55], [400, 25], [560, 6], [700, 0]] as [number, number][] };
/** The Twin Summits on the southern skyline, with the radio mast. */
const SUMMITS = [
  { x: -360, z: 1360, k: [[0, 252], [140, 232], [420, 150], [800, 55], [1150, 0]] as [number, number][] },
  { x: -120, z: 1440, k: [[0, 238], [140, 220], [420, 140], [800, 50], [1150, 0]] as [number, number][] },
];
/** The Heights: the ridge Painted Row runs along, rising east from the bluff's woods to Lantern Hill.
 *  Absolute height along x on its crest line (z = -40), and the share of it kept at a distance from that line. */
const HEIGHTS_ALONG: [number, number][] = [[-1150, 26], [-950, 38], [-700, 46], [-420, 52], [-150, 60], [60, 69], [180, 79], [260, 86], [330, 88]];
const HEIGHTS_ACROSS: [number, number][] = [[0, 1], [60, 0.97], [150, 0.8], [300, 0.47], [450, 0.17], [600, 0]];
/** The bluff: the wooded plateau the bridge lands on (about 50 m), falling in the east to
 *  the marina flat over 400 m (Fort Hill, which the sprint's Steps run down). Absolute height by x
 *  measured from the plateau's east edge, on the bay side of the Heights (z < -80). */
const PLATEAU_SHAPE: [number, number][] = [[-900, 46], [-700, 50], [-500, 51], [-250, 50], [-80, 47], [0, 44], [80, 37], [180, 25], [300, 11], [380, 5], [420, 4]];
/** x of the plateau's east edge (where it starts to fall to the marina flat) at z: further east in
 *  the south, where the plateau meets the Heights. */
const plateauEdge = (z: number) => lerp(-1120, -800, smoothstep(-420, -250, z));
/** The Brick Fort: under the bridge's south side span the bluff steps down to an old brick fort on a
 *  terrace by the water. Height cap by inland distance from the shore (m), within 120 m of the
 *  bridge axis. */
export const BRIDGE_X = -1640;
const FORT_CAP: [number, number][] = [[0, 0], [5, 8], [45, 9.5], [70, 22], [112, 44], [140, 49]];

const hill = (h: { x: number; z: number; k: [number, number][] }, x: number, z: number) =>
  mono(h.k, Math.hypot(x - h.x, z - h.z));

/** Smooth max of two heights above the floor (both >= 0). The blend width shrinks with the lower
 *  of the two, so a hill's flat tail never lifts the floor (plain smax adds k/4 where two equal
 *  values meet). */
function smaxRel(a: number, b: number, k: number) {
  return smax(a, b, Math.min(k, 0.5 * Math.min(a, b)) + 1e-3);
}

/** The smooth hills before the street grid is laid over them: the city floor is 4 m. */
function cityHills(x: number, z: number) {
  const floor = 4;
  const heights = (mono(HEIGHTS_ALONG, x) - floor) * smoothstep(-1250, -1100, x) * (1 - smoothstep(330, 480, x));
  // the ridge narrows as it climbs onto Lantern Hill, so the hill's own north face (the Cable Drop's
  // terraces) stays Lantern Hill's
  let rel = Math.max(0, heights * mono(HEIGHTS_ACROSS, Math.abs(z + 40) * lerp(1, 1.6, smoothstep(0, 250, x))));
  rel = smaxRel(rel, hill(LANTERN, x, z), 14);
  rel = smaxRel(rel, hill(TOWER_HILL, x, z), 12);
  rel = smaxRel(rel, hill(GRAND_HILL, x, z), 16);
  for (const s of SUMMITS) rel = smaxRel(rel, hill(s, x, z), 30);
  // the bluff's plateau north of the Heights, highest by the bridge, sheer to the strait
  const plateau = Math.max(0, mono(PLATEAU_SHAPE, x - plateauEdge(z)) - floor) * (1 - smoothstep(-200, -80, z));
  rel = smaxRel(rel, plateau, 10);
  let h = floor + rel;
  // downtown and the waterfront are made ground: flat, a few metres above the bay
  const made = smoothstep(640, 820, x) * (1 - smoothstep(600, 900, z));
  h = lerp(h, 6 + 0.6 * noise.noise(x * 0.01, z * 0.01), made * 0.85);
  // rolling city to the south and west (keeps the far districts from reading as a table top)
  h += 6 * smoothstep(300, 900, z) * (noise.fbm(x * 0.0016, z * 0.0016, 3) * 0.5 + 0.5);
  return h;
}

// ---------------------------------------------------------------- the street grid

/** The street grid over the hills: north-south streets every 120 m in x (x = 300 is the Cable
 *  Drop), east-west streets every 110 m in z (z = -80 is Ridge Street, the top of the crooked
 *  street). Every intersection is a flat terrace at the hills' height there (16 m across); every
 *  block face between two terraces is a straight ramp. That is what makes the streets jump. */
export const GRID = { x0: 300, dx: 120, z0: -80, dz: 110, plateau: 16 };
/** Where the grid applies (it fades out over 60 m round this box): the old city east of the
 *  bluff, north of the Twin Summits. The crooked street's garden block and the parks keep their
 *  smooth slopes (GRID_HOLES). */
export const GRID_BOX = { x0: -560, x1: 1180, z0: -560, z1: 900 };
export const GRID_HOLES: { x0: number; x1: number; z0: number; z1: number }[] = [
  { x0: 236, x1: 364, z0: -192, z1: -72 }, // Hydrangea Bends: the crooked street's garden
  { x0: -310, x1: -80, z0: -200, z1: -30 }, // Reservoir Park: the Old Reservoir and the road's loop round it
  { x0: -60, x1: 150, z0: -60, z1: 40 }, // Painted Row Park (its lawn slopes to the south)
  { x0: 560, x1: 720, z0: -440, z1: -280 }, // the top of Tower Hill (the lookout's park)
];

function gridRamp(u: number, p: number) {
  // 0 on the first terrace, 1 on the next, a straight ramp between
  return clamp((u - p) / (1 - 2 * p), 0, 1);
}

/** A grid crossing's terrace height (memoised: there are only a few hundred crossings). */
const gridNodes = new Map<number, number>();
function gridNode(a: number, b: number) {
  const key = (a + 512) * 4096 + (b + 512);
  let h = gridNodes.get(key);
  if (h === undefined) { h = cityHills(GRID.x0 + a * GRID.dx, GRID.z0 + b * GRID.dz); gridNodes.set(key, h); }
  return h;
}

/** Heights quantised to the street grid: bilinear between the four terraces round the block. */
function gridded(x: number, z: number) {
  const gx = (x - GRID.x0) / GRID.dx, gz = (z - GRID.z0) / GRID.dz;
  const ix = Math.floor(gx), iz = Math.floor(gz);
  const u = gridRamp(gx - ix, GRID.plateau / 2 / GRID.dx), v = gridRamp(gz - iz, GRID.plateau / 2 / GRID.dz);
  const h00 = gridNode(ix, iz), h10 = gridNode(ix + 1, iz), h01 = gridNode(ix, iz + 1), h11 = gridNode(ix + 1, iz + 1);
  return lerp(lerp(h00, h10, u), lerp(h01, h11, u), v);
}

function gridWeight(x: number, z: number) {
  const b = GRID_BOX;
  let w = smoothstep(b.x0 - 60, b.x0, x) * (1 - smoothstep(b.x1, b.x1 + 60, x)) * smoothstep(b.z0 - 60, b.z0, z) * (1 - smoothstep(b.z1, b.z1 + 60, z));
  for (const r of GRID_HOLES) {
    const inX = smoothstep(r.x0 - 12, r.x0, x) * (1 - smoothstep(r.x1, r.x1 + 12, x));
    const inZ = smoothstep(r.z0 - 12, r.z0, z) * (1 - smoothstep(r.z1, r.z1 + 12, z));
    w *= 1 - inX * inZ;
  }
  return w;
}

// ---------------------------------------------------------------- the headlands

/** Height of the north headlands by inland distance, west (by the bridge) and east (the start). */
const HEAD_WEST: [number, number][] = [[0, 0], [28, 30], [130, 51], [220, 58], [420, 98], [700, 178], [1000, 238], [1400, 262]];
const HEAD_EASTP: [number, number][] = [[0, 0], [30, 36], [150, 74], [372, 118], [600, 168], [900, 236], [1300, 268]];
const HEAD_TIP: [number, number][] = [[0, 0], [30, 26], [150, 58], [372, 96], [600, 136], [900, 186], [1300, 214]];

/** The saddle: depth (m), centred this far behind (north of) the gully head, flattened across the
 *  gully's line by squash, full depth within r0 m and gone by r1 m. */
export const SADDLE = { depth: 14, behind: 30, squash: 1.3, r0: 50, r1: 140 };
function headlands(x: number, z: number, d: number) {
  const a = mono(HEAD_WEST, d), b = mono(HEAD_EASTP, d), c = mono(HEAD_TIP, d);
  let h = lerp(a, b, smoothstep(-1640, -1000, x));
  h = lerp(h, c, smoothstep(-1000, -560, x));
  // grassy folds and rocky knolls, none of them near the road's shelf
  h += smoothstep(250, 700, d) * noise.ridge(x * 0.0022, z * 0.0022, 3) * 28;
  h += noise.fbm(x * 0.012, z * 0.012, 2) * 1.2;
  // a saddle behind the Headland Gully's head, where the road loops round it (the loop's legs stay on
  // the natural slope, so the road needs neither a deep cutting at the top nor a causeway on the legs)
  const g = RAVINES[0];
  const dg = Math.hypot(x - g.x, (z - (g.headZ - SADDLE.behind)) * SADDLE.squash);
  h -= SADDLE.depth * (1 - smoothstep(SADDLE.r0, SADDLE.r1, dg));
  return h;
}

// ---------------------------------------------------------------- the whole area

/** How much of the ravine cut applies at (x, z) (0..1), and the floor height there. */
export function ravineAt(r: Ravine, x: number, z: number) {
  const dir = Math.sign(r.mouthZ - r.headZ);
  const along = (z - r.headZ) * dir; // m from the head towards the mouth
  if (along < -30) return { w: 0, floor: 0 };
  const len = Math.abs(r.mouthZ - r.headZ);
  const t = clamp(along / len, 0, 1);
  const hw = lerp(r.headHalfW, r.halfW, smoothstep(0, 0.4, t));
  const across = Math.abs(x - r.x) / hw;
  if (across >= 1) return { w: 0, floor: 0 };
  // the channel closes 30 m behind its head and ends 40 m past its mouth (out in the water)
  const w = smoothstep(-30, 5, along) * (1 - smoothstep(len, len + 40, along)) * (1 - smoothstep(0.2, 1, across));
  return { w, floor: lerp(r.headY, r.mouthY, t) };
}

function ravineCut(h: number, x: number, z: number) {
  for (const r of RAVINES) {
    const { w, floor } = ravineAt(r, x, z);
    if (w > 0) h = lerp(h, Math.min(h, floor), w);
  }
  return h;
}

// A small memo: the terrain mesh asks the height, then the biome and the ground paint ask it again
// at the same vertex, so the second and third asks are free.
const MEMO = 65536;
const memoX = new Float64Array(MEMO).fill(NaN), memoZ = new Float64Array(MEMO), memoH = new Float64Array(MEMO);

/** Natural terrain height at (x, z) (before road carving). */
export function bayHeight(x: number, z: number): number {
  const k = ((Math.imul(Math.floor(x * 4), 73856093) ^ Math.imul(Math.floor(z * 4), 19349663)) >>> 0) & (MEMO - 1);
  if (memoX[k] === x && memoZ[k] === z) return memoH[k];
  const h = heightAt(x, z);
  memoX[k] = x; memoZ[k] = z; memoH[k] = h;
  return h;
}

function heightAt(x: number, z: number): number {
  const dC = cityInland(x, z);
  const dH = headInland(x, z);
  let h: number;
  if (dC > 0) {
    let land = cityHills(x, z);
    const w = gridWeight(x, z);
    if (w > 0) land = lerp(land, gridded(x, z), w);
    // shores: a stone seawall along the waterfront (east of the marina), the bluff's sheer face, beach
    // and dunes along the ocean in the west
    const seawall = smoothstep(-1000, -900, x);
    const bluff = smoothstep(-2200, -1900, x) * (1 - seawall);
    const wallEdge = smoothstep(0, 1.5, dC);
    const bluffEdge = 1 - Math.pow(1 - clamp(dC / 45, 0, 1), 2.4);
    const beach = smoothstep(0, 140, dC);
    const edge = seawall * wallEdge + bluff * bluffEdge + (1 - seawall - bluff) * beach;
    h = lerp(-3, land, edge);
    h = Math.max(h, seawall * wallEdge * 3.2 - (1 - wallEdge) * 6); // the wall's top stays at 3.2 m
    // the Brick Fort: the bluff steps down to the fort's terrace under the bridge's south side span
    const fort = 1 - smoothstep(70, 120, Math.abs(x - BRIDGE_X));
    if (fort > 0) h = lerp(h, Math.min(h, mono(FORT_CAP, dC)), fort);
  } else if (dH > 0) {
    h = headlands(x, z, dH);
  } else {
    h = -6 + Math.max(Math.max(dC, dH) * 0.12, -34); // the bay and the strait shelve to -40 m
    h += noise.noise(x * 0.004, z * 0.004) * 0.6 * smoothstep(-8, -14, h); // an uneven bed in deep water
  }
  h = ravineCut(h, x, z);
  // the marina: water inside its moles; the moles themselves; the canal; the lagoon
  const m = MARINA;
  if (x > m.x0 - 30 && x < m.x1 + 30 && z > m.z0 - 30 && z < m.z1 + 2) {
    const inBasin = x > m.x0 && x < m.x1 && z > m.z0 && z < m.z1;
    if (inBasin) h = Math.min(h, -5);
    const westMole = Math.abs(x - m.x0) < m.moleW / 2 && z > m.z0 - m.moleW / 2 && z < m.z1;
    const northMole = Math.abs(z - m.z0) < m.moleW / 2 && x > m.x0 - m.moleW / 2 && x < m.entranceX0;
    const eastMole = Math.abs(z - m.z0) < m.moleW / 2 && x > m.entranceX1 && x < m.x1 + m.moleW / 2;
    const eastSide = Math.abs(x - m.x1) < m.moleW / 2 && z > m.z0 && z < m.z1;
    if (westMole || northMole || eastMole || eastSide) h = m.moleY;
  }
  if (Math.abs(x - CANAL.x) < CANAL.w / 2 && z > CANAL.z0 - 2 && z < CANAL.z1) h = Math.min(h, -3.5);
  if (Math.abs(x - SLIP.x) < SLIP.w / 2 && z > SLIP.z0 - 2 && z < SLIP.z1) h = Math.min(h, -3.5);
  const re = Math.hypot((x - RESERVOIR.x) / RESERVOIR.rx, (z - RESERVOIR.z) / RESERVOIR.rz);
  if (re < 1) h = lerp(h, RESERVOIR.floorY, 1 - smoothstep(0.86, 1.0, re));
  const lg = Math.hypot((x - LAGOON.x) / LAGOON.rx, (z - LAGOON.z) / LAGOON.rz);
  if (lg < 1.15) h = lerp(h, -2.5, 1 - smoothstep(0.85, 1.0, lg));
  // the island
  const ie = Math.hypot((x - ISLAND.x) / ISLAND.rx, (z - ISLAND.z) / ISLAND.rz);
  if (ie < 1.3) h = Math.max(h, lerp(-6, ISLAND.top, Math.pow(1 - smoothstep(0.2, 1.05, ie), 0.6)));
  return h;
}

/** Which kind of land this is: drives the ground colour and the scenery kits. */
export type BayBiome = 'water' | 'headland' | 'bluff' | 'beach' | 'waterfront' | 'city' | 'park' | 'downtown' | 'island';
export function bayBiome(x: number, z: number): BayBiome {
  if (bayHeight(x, z) < 0.3) return 'water';
  if (Math.hypot((x - ISLAND.x) / ISLAND.rx, (z - ISLAND.z) / ISLAND.rz) < 1.3) return 'island';
  if (headInland(x, z) > 0) return 'headland';
  const dC = cityInland(x, z);
  if (x < -1900) return dC < 160 ? 'beach' : 'park';
  if (x < -950 && z < -150) return 'bluff';
  if (dC < 45) return 'waterfront';
  if (x > 700 && z > -300) return 'downtown';
  for (const r of GRID_HOLES) if (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1) return 'park';
  return 'city';
}
