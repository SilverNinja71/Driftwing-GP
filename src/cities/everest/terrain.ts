// Chomolungma, High Himalaya: the Everest city's land. One height function for the whole area,
// like the coast's region.ts. +x is east, +z is south (north is -z), y is up, metres.
// Pure TS (no three.js) so world checks run in Node. Ported from docs/cities/everest/city/everestTerrain.ts;
// the far massif (the summit, the Wall, the West Spire, the Lantern) is in massif.ts.
//
// The world is an island of mountains in a sea of cloud: everything away from the valley sinks
// under the cloud deck (CLOUD_Y), which hides the far terrain ring's edge (no sea plane here).
//
//   south of the spur  the valley: the monastery (start), the yak pastures, base camp, the tarn,
//                      the glacier with its snout and the crevasse, the icefall, the Stairs' rib
//   the spur           an ice-capped ridge across the head of the valley; the rock bore and the
//                      Blue Cathedral run through it (a tunnel span: carved by the framework)
//   north of the spur  the Sky Ledge, the Sky Rift, the Roof Col arete, two basins full of cloud
//                      (the Cwm west of the arete, the East Cwm), and far off the massif: the
//                      summit pyramid, the Wall, the West Spire; the Lantern spire behind the start

import { Simplex } from '../../core/rng';
import { clamp, lerp, smoothstep } from '../../core/math';
import { ROAD_SPINE, STAIRS, CREVASSE, SKY_RIFT, TARN_BAY, TARN_RUNOUT, type Slot } from './shape';
import { TARN } from './places';

const nA = new Simplex(8848);
const nB = new Simplex(29029);


/** piecewise linear through [t, v] knots (t ascending); held flat beyond the ends */
function knots(k: [number, number][], t: number) {
  if (t <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (t <= k[i][0]) {
    const [t0, v0] = k[i - 1], [t1, v1] = k[i];
    return v0 + ((v1 - v0) * (t - t0)) / (t1 - t0);
  }
  return k[k.length - 1][1];
}

// ------------------------------------------------------------------ the valley

/** Valley floor by z on its east side, where the sprint runs (the road follows it to the Stairs).
 *  South of the monastery it falls into the cloud sea. */
const FLOOR_Z: [number, number][] = [
  [-2700, 296], [-2484, 257], [-2444, 254], [-1951, 162], [-1940, 162], [-1700, 160], [-1500, 149],
  [-1263, 135], [-1153, 131], [-853, 120], [-773, 117], [-521, 107.5], [-456, 106], [60, 100],
  [300, 93], [800, 70], [1500, 20], [3000, -40],
];
/** The floor, tilting down 2 % to the west north of the Yak Bends (meltwater runs to the tarn). */
export function floorY(x: number, z: number) {
  return knots(FLOOR_Z, z) - 0.02 * Math.max(0, 190 - x) * smoothstep(-500, -700, z);
}

/** West and east edges of the valley floor by z: where the walls start rising. */
const EDGE_W: [number, number][] = [[-2700, -260], [-2450, -260], [-2000, -280], [-1700, -300], [-1300, -380], [-900, -360], [-500, -300], [0, -280], [600, -420], [1500, -700], [3000, -900]];
const EDGE_E: [number, number][] = [[-2700, 440], [-2450, 440], [-2000, 420], [-1700, 345], [-1300, 340], [-900, 340], [-500, 290], [0, 230], [600, 330], [1500, 500], [3000, 700]];

function outside(x: number, z: number) {
  const w = knots(EDGE_W, z), e = knots(EDGE_E, z);
  if (x < w) return w - x;
  if (x > e) return x - e;
  return 0;
}

/** The valley walls: granite and snow rising 380-740 m in about 600 m, buttresses and gullies,
 *  then falling away on their far sides into the cloud sea. Height relative to the floor. */
function wallRise(x: number, z: number, floor: number) {
  const d = outside(x, z);
  if (d <= 0) return 0;
  const H = 380 + 360 * nA.ridge(x * 0.0011 + 7, z * 0.0011, 4);
  const rise = H * (1 - Math.pow(1 - clamp(d / 620, 0, 1), 1.7));
  const fall = (H + floor + 140) * smoothstep(900, 2300 + 300 * nB.noise(x * 0.0007, z * 0.0007), d);
  const crags = 26 * nB.ridge(x * 0.006, z * 0.006, 3) * smoothstep(20, 120, d);
  // south of the monastery the walls sink into the cloud sea too, so the island has an end
  const south = smoothstep(700, 2100 + 400 * nA.noise(x * 0.0009, 5.5), z);
  return (rise - fall + crags) * (1 - south) - (floor + 160) * south;
}

// ------------------------------------------------------------------ the glacier and the icefall

/** The glacier fills the floor west of the road from its snout (an ice cliff at z -1400, north of
 *  the circuit's Snout Hairpin) to the icefall; between z -1700 and -1960 it spreads east to the
 *  wall, so the sprint crosses its debris-covered margin there and rounds the crevasse's head. */
const GLACIER = { snoutZ: -1400, topZ: -2470, west: -250 };
const GLACIER_EAST: [number, number][] = [[-2470, 140], [-1995, 140], [-1960, 330], [-1700, 330], [-1590, 150], [-1400, 140]];

export function glacierAt(x: number, z: number) {
  if (z > GLACIER.snoutZ + 20 || z < GLACIER.topZ - 60) return 0;
  const e = knots(GLACIER_EAST, z) + 14 * nA.noise(z * 0.006, 1.7), w = GLACIER.west + 30 * nA.noise(z * 0.004, 9.1);
  if (x < w || x > e) return 0;
  // the bulge keeps to the main tongue (x -250..140); the eastern lobe is a flat debris margin
  const u = Math.min(x - w, 140 - x) / ((140 - w) / 2); // 0 at the margins, 1 on the centre line
  const body = 22 * smoothstep(0.42, 0.85, u); // convex ice; the debris-covered margins stay low
  const snout = smoothstep(GLACIER.snoutZ + 10, GLACIER.snoutZ - 25, z); // the snout's ice cliff
  const top = smoothstep(GLACIER.topZ - 60, GLACIER.topZ, z); // hands over to the icefall
  return body * snout * top + 0.8 * snout * top;
}

/** The icefall: chaotic steps of ice between the glacier and the spur, west of the Stairs. The
 *  seracs and the climbers' ladders are scenery; this is the ground under them. */
function icefall(x: number, z: number) {
  if (z > -1900 || z < -2560 || x < -260 || x > 150) return 0;
  const wob = 30 * nA.noise(x * 0.005, z * 0.005);
  const k = smoothstep(-1900, -1990, z + wob) * smoothstep(-2560, -2470, z) * smoothstep(-260, -210, x - wob) * (1 - smoothstep(105, 145, x));
  return k * (6 + 9 * nB.ridge(x * 0.03, z * 0.03, 3) + 4 * nA.noise(x * 0.08, z * 0.08));
}

// ------------------------------------------------------------------ the Stairs' rib

/** The rib the Stairs zig-zag up: its ground is interpolated from the road itself, so the
 *  hairpins sit on the land (no cuts or fills), with rock steps between the legs. The weighted
 *  road height and the distance to the road are baked into a 4 m grid over the rib on first use;
 *  the rock steps' noise stays live. */
function ribExact(x: number, z: number): [number, number] {
  let sw = 0, sy = 0, dmin = Infinity;
  for (const p of STAIRS.pts) {
    const d2 = (x - p[0]) ** 2 + (z - p[1]) ** 2;
    if (d2 < dmin) dmin = d2;
    const w = 1 / (d2 + 16) ** 2;
    sw += w; sy += w * p[2];
  }
  return [sy / sw, Math.sqrt(dmin)];
}
const RIB_CELL = 4;
let ribGrid: { nx: number; nz: number; y: Float32Array; d: Float32Array } | null = null;
function ribBake() {
  const x0 = RIB.x0 - RIB.soft, z0 = RIB.z0 - RIB.soft;
  const nx = Math.ceil((RIB.x1 - RIB.x0 + 2 * RIB.soft) / RIB_CELL) + 1, nz = Math.ceil((RIB.z1 - RIB.z0 + 2 * RIB.soft) / RIB_CELL) + 1;
  const y = new Float32Array(nx * nz), d = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const [hy, hd] = ribExact(x0 + i * RIB_CELL, z0 + j * RIB_CELL);
    y[j * nx + i] = hy; d[j * nx + i] = hd;
  }
  return { nx, nz, y, d };
}
function stairsRib(x: number, z: number) {
  const g = (ribGrid ??= ribBake());
  const fx = clamp((x - (RIB.x0 - RIB.soft)) / RIB_CELL, 0, g.nx - 1.001), fz = clamp((z - (RIB.z0 - RIB.soft)) / RIB_CELL, 0, g.nz - 1.001);
  const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * g.nx + i;
  const bl = (a: Float32Array) => lerp(lerp(a[k], a[k + 1], u), lerp(a[k + g.nx], a[k + g.nx + 1], u), v);
  return bl(g.y) + 2.2 * nB.ridge(x * 0.02, z * 0.02, 2) * smoothstep(14, 40, bl(g.d));
}
const RIB = { x0: 115, x1: 415, z0: -2495, z1: -1925, soft: 35 };
function ribMask(x: number, z: number) {
  const dx = Math.max(RIB.x0 - x, 0, x - RIB.x1), dz = Math.max(RIB.z0 - z, 0, z - RIB.z1);
  return 1 - smoothstep(0, RIB.soft, Math.hypot(dx, dz));
}

// ------------------------------------------------------------------ slots (crevasse, rift, bay)

/** Where (x, z) is relative to a slot: r = distance from its axis (rounded past the head),
 *  w = its half width there. Null when well past either end. */
function slotFrame(s: Slot, x: number, z: number) {
  const ax = s.from[0], az = s.from[1], dx = s.to[0] - ax, dz = s.to[1] - az;
  const L = Math.hypot(dx, dz);
  const t = ((x - ax) * dx + (z - az) * dz) / (L * L);
  if (t < -0.3 || t > 1.15) return null;
  const across = Math.abs((x - ax) * dz - (z - az) * dx) / L;
  const past = t < 0 ? -t * L : 0;
  return { r: Math.hypot(across, past), w: knots(s.width, clamp(t, 0, 1)), t };
}
/** Cut a slot: sheer walls (a slightly convex lip), its floor far below. */
function slotCut(s: Slot, x: number, z: number, h: number) {
  const f = slotFrame(s, x, z);
  if (!f) return h;
  const w = f.w * (1 + 0.08 * nB.noise(x * 0.05, z * 0.05));
  if (f.r >= w) return h;
  const u = clamp((f.r - w * 0.6) / (w * 0.4), 0, 1);
  return Math.min(h, lerp(s.floor, h, u * u * u));
}

// ------------------------------------------------------------------ the tarn

/** The turquoise tarn below the glacier's snout, west of the road; half frozen. Its bay runs east
 *  under the circuit's west road, where the Tarn Gate glides across it. Decor water (a plane at
 *  TARN.water): walls keep every road's cars out of it. */
function tarnBowl(x: number, z: number, h: number) {
  const r = Math.hypot((x - TARN.x) / TARN.rx, (z - TARN.z) / TARN.rz);
  let k = 1 - smoothstep(0.85, 1.15, r);
  const b = slotFrame(TARN_BAY, x, z);
  if (b) k = Math.max(k, 1 - smoothstep(b.w * 0.75, b.w * 1.1, b.r));
  if (k > 0) h = lerp(h, TARN.water - 5, k);
  // the Tarn Gate's run-out: a shallow trough under the glide from the far shore to the landing
  const R = TARN_RUNOUT;
  if (z > R.z0 && z < R.z2) {
    const q = (1 - smoothstep(R.half, R.half + R.fade, Math.abs(x - R.x))) * (1 - smoothstep(R.z1, R.z2, z));
    if (q > 0) h = Math.min(h, lerp(h, floorY(x, z) - R.drop, q));
  }
  return h;
}

// ------------------------------------------------------------------ the spur

/** The spur closes the valley: an ice-capped ridge whose saddle (400 m) sits over the Blue
 *  Cathedral and frames the summit from the start; it rises east and west into the valley walls. */
export const CREST_Z = -2700;
const SADDLE_X = 205;
function crestY(x: number) {
  const a = Math.abs(x - SADDLE_X);
  const line = 400 + 190 * smoothstep(110, 520, a) + 18 * nA.noise(x * 0.004, 3.1) - 1000 * smoothstep(1500, 2600, a);
  const fl = knots(FLOOR_Z, CREST_Z);
  return Math.max(line, fl + wallRise(x, CREST_Z, fl)); // the walls meet the spur: never a step
}
/** South of the crest: the ice cap (36 %) for 150 m, then a steep ice face (130 %) down to the
 *  valley; round the portal a granite buttress whose face stands 33 m over the bore (z -2482). */
function spurSouth(x: number, z: number, crest: number) {
  const dz = z - CREST_Z;
  const cap = crest - 0.36 * dz;
  const face = crest - 0.36 * Math.min(dz, 150) - 1.3 * Math.max(0, dz - 150); // the ice cap, then a steep ice face
  // the granite buttress the portal is cut into: 180 m wide, its face 33 m tall at z -2482
  const k = 1 - smoothstep(70, 110, Math.abs(x - 220));
  if (k <= 0) return face;
  const band = knots([[-2530, 337], [-2496, 293], [-2482, 290], [-2476, 0]], z);
  return Math.min(cap, Math.max(face, lerp(face, band, k)));
}

/** The spur's north edge, walked with the spur on the right: its north cliff from the west,
 *  curling round the inside of the Sky Ledge's first bend (the mouth's east jamb), along the right
 *  of the ledge 13 m from the road's centre line, round the outside of the rift's head, then east,
 *  leaving the far rim and the arete open to the East Cwm. */
const NORTH_CLIFF: [number, number][] = [
  [-1500, -2820], [-900, -2834], [-300, -2856], [100, -2870], [150, -2874], [187, -2881], [190, -2896],
  [199, -2911], [258, -2923], [294, -2944], [309, -2983], [335, -2996], [500, -3004], [900, -3020], [1600, -3000],
];
/** signed distance to the cliff line: + inside the spur (right of the walk), - outside */
function cliffSide(x: number, z: number) {
  let best = Infinity, sign = 1;
  for (let i = 1; i < NORTH_CLIFF.length; i++) {
    const [ax, az] = NORTH_CLIFF[i - 1], [bx, bz] = NORTH_CLIFF[i];
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1);
    const px = ax + dx * t, pz = az + dz * t;
    const d = Math.hypot(x - px, z - pz);
    if (d < best - 1e-6) {
      best = d;
      sign = dx * (z - pz) - dz * (x - px) >= 0 ? 1 : -1; // right of the walk (+z is right of +x)
    }
  }
  return best * sign;
}
/** North of the crest: the spur's north face (30 %) down to its cliff line, then sheer to the basins. */
function spurNorth(x: number, z: number, crest: number) {
  const face = crest - 0.3 * (CREST_Z - z);
  const s = cliffSide(x, z);
  if (s >= 6) return face;
  if (s >= 0) return face - (6 - s) * 3;
  return face - 30 + s * 12; // sheer: the ice cliff over the cave mouth, the ledge's rock wall
}

// ------------------------------------------------------------------ north of the spur

/** The Cwm and the East Cwm: basins far under the cloud deck either side of the arete. */
function basins(x: number, z: number) {
  return -260 + 30 * nA.fbm(x * 0.002, z * 0.002, 3);
}

/** The spine's segments near each 25 m cell: every segment that can be the nearest to a point in
 *  the cell (within the cell centre's nearest distance plus the cell's diagonal). Built on first use. */
const SPINE_CELL = 25;
let spineCells: { x0: number; z0: number; nx: number; nz: number; segs: Uint16Array[] } | null = null;
function segDist(x: number, z: number, i: number) {
  const a = ROAD_SPINE.pts[i - 1], b = ROAD_SPINE.pts[i];
  const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz;
  const t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / l2, 0, 1);
  return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
}
function spineBake() {
  const S = ROAD_SPINE, n = S.pts.length;
  const x0 = S.minx - 300, z0 = S.minz - 300;
  const nx = Math.ceil((S.maxx + 300 - x0) / SPINE_CELL), nz = Math.ceil((S.maxz + 300 - z0) / SPINE_CELL);
  const diag = SPINE_CELL * Math.SQRT2;
  const segs: Uint16Array[] = [];
  const d = new Float64Array(n);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const cx = x0 + (i + 0.5) * SPINE_CELL, cz = z0 + (j + 0.5) * SPINE_CELL;
    let m = Infinity;
    for (let k = 1; k < n; k++) { d[k] = segDist(cx, cz, k); m = Math.min(m, d[k]); }
    const keep: number[] = [];
    for (let k = 1; k < n; k++) if (d[k] <= m + diag + 1e-6) keep.push(k);
    segs.push(Uint16Array.from(keep));
  }
  return { x0, z0, nx, nz, segs };
}

/** The ground the road spine holds up north of the spur: level with the road for 14 m either side
 *  of its centre line (40 m on the Roof Col), then cliffs falling 2.4:1 with buttresses. */
function spine(x: number, z: number) {
  const S = ROAD_SPINE;
  if (x < S.minx - 300 || x > S.maxx + 300 || z < S.minz - 300 || z > S.maxz + 300) return -1e9;
  const g = (spineCells ??= spineBake());
  const ci = Math.min(g.nx - 1, Math.floor((x - g.x0) / SPINE_CELL)), cj = Math.min(g.nz - 1, Math.floor((z - g.z0) / SPINE_CELL));
  let best = Infinity, y = 0;
  for (const i of g.segs[cj * g.nx + ci]) {
    const a = S.pts[i - 1], b = S.pts[i];
    const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz;
    const t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / l2, 0, 1);
    const d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
    if (d < best) { best = d; y = lerp(a[2], b[2], t); }
  }
  const shelf = 14 + 26 * S.wideAt(x, z);
  if (best <= shelf) return y;
  const cliff = 2.4 + 0.8 * nB.noise(x * 0.02, z * 0.02);
  return y - (best - shelf) * cliff + 6 * nA.ridge(x * 0.03, z * 0.03, 2) * smoothstep(0, 10, best - shelf);
}

// ------------------------------------------------------------------ everything

/** Natural terrain height before road carving, without the far massif (massif.ts; LANDMARKS 4.10):
 *  the Land's `height`. */
export function groundHeight(x: number, z: number): number {
  let h: number;
  if (z > CREST_Z) {
    const floor = floorY(x, z);
    // moraine hummocks; calmer on the glacier's margin, where both glides cross the ground
    const amp = lerp(0.6, 2.2, smoothstep(-1650, -1500, z));
    h = floor + amp * nB.fbm(x * 0.007, z * 0.007, 2) + wallRise(x, z, floor);
    const g = glacierAt(x, z);
    if (g > 0) h = Math.max(h, floor + g);
    h += icefall(x, z);
    const m = ribMask(x, z);
    if (m > 0) h = lerp(h, stairsRib(x, z), m);
    h = tarnBowl(x, z, h);
    h = slotCut(CREVASSE, x, z, h);
    if (z < -2200) h = Math.max(h, spurSouth(x, z, crestY(x)));
  } else {
    h = Math.max(basins(x, z), spine(x, z), spurNorth(x, z, crestY(x)));
    h = slotCut(SKY_RIFT, x, z, h);
  }
  return h;
}

/** What the ground is, for the terrain colours and the scenery scatter. */
export type EverestBiome = 'pasture' | 'moraine' | 'snow' | 'rock' | 'glacier' | 'icefall' | 'icecap' | 'tarn' | 'crevasse' | 'rift';
export function biomeAt(x: number, z: number, h = groundHeight(x, z)): EverestBiome {
  if (Math.hypot((x - TARN.x) / TARN.rx, (z - TARN.z) / TARN.rz) < 0.92) return 'tarn';
  const c = slotFrame(CREVASSE, x, z);
  if (c && c.r < c.w && z > CREST_Z) return 'crevasse';
  const r = slotFrame(SKY_RIFT, x, z);
  if (r && r.r < r.w && z < CREST_Z) return 'rift';
  if (z > CREST_Z && glacierAt(x, z) > 0.5) return 'glacier';
  if (z > CREST_Z && icefall(x, z) > 2) return 'icefall';
  if (z < -2500 && z > -2880 && Math.abs(x - SADDLE_X) < 360 && h > 300) return 'icecap';
  if (h > 420) return 'snow';
  if (z < CREST_Z || z > 900 || outside(x, z) > 40) return 'rock'; // z > 900: the Lantern's flanks
  return z > -560 ? 'pasture' : 'moraine';
}
