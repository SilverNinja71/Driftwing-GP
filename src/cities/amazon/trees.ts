// Sumaúma Falls' scenery kit (CITY.md section 10, ATMOSPHERE.md 3.3): six kinds, and `pick`, what
// grows on each candidate the engine's scatter offers. Near the road (0-150 m) a wall of canopy
// trees with kapok groves, açaí by the water, a heliconia verge and fig patches; further out only what
// stands above the canopy shell. Pure TS (no three.js): Node scripts and tests load it.

import type { SceneryKit } from '../types';
import { Track } from '../../world/track';
import { hash2 } from '../../core/rng';
import { CLEARINGS, FLIGHT_SPANS } from './places';
import { ROUTES } from './routes';

export const KINDS = ['kapok', 'canopy', 'palm', 'shrub', 'strangler', 'rock'];

/** Footprint radius at scale 1 (canopy, not trunk): the clearance rule's. */
export const RADIUS: Record<string, number> = { kapok: 5.0, canopy: 3.5, palm: 2.0, shrub: 1.6, strangler: 2.4, rock: 1.3 };

/** Each kind's shape as TV-camera blocker rings [radius, bottom, top] at scale 1 (art/trees.ts). */
const BANDS: Record<string, [number, number, number][]> = {
  kapok: [[1.6, 0, 38], [13, 41, 49]],
  canopy: [[0.6, 0, 21], [6.5, 22, 29]],
  palm: [[1.0, 0, 16]],
  shrub: [[1.4, 0, 2.6]],
  strangler: [[0.9, 0, 15], [4, 15, 20]],
  rock: [[1.2, -0.3, 1.0]],
};

/** Scale ranges by kind [lo, hi] (ATMOSPHERE.md 3.3). The engine gives every kind the same stretch
 *  (0.85-1.2). */
const SCALE: Record<string, [number, number]> = {
  kapok: [0.85, 1.2], canopy: [0.8, 1.25], palm: [0.8, 1.25], shrub: [0.9, 1.7], strangler: [0.8, 1.2], rock: [0.5, 1.9],
};

/** Per-kind LOD1 distances on Medium (E5): where each kind's outline stops changing visibly. */
export const LOD_AT: Record<string, number> = { kapok: 120, canopy: 160, palm: 110, strangler: 120, shrub: 70, rock: 50 };
/** Casters past this distance from the shadow's focus cast with their simple mesh (E5). */
export const SHADOW_LOD_BEYOND = 60;
/** The kinds that cast shadows: the kapoks and the canopy trees. The palms and figs go shadowless
 *  (CITY.md section 10, step 5) to save four draw calls at the pack, where the base leaves none. */
export const CASTERS = ['kapok', 'canopy'];

/** The band edge between the near forest and the far band (m from a road's centre line). */
const NEAR = 150;
/** Understory grows only this close to a road (thinned from 45 m: CITY.md section 10, step 3). */
const UNDER_REACH = 38; // (30 after step 3; the review brought the verge back for a denser look, within the share)
/** Near-band density kept beside Buttress Alley and the Canopy Stair (section 10, step 4). */
const THIN_KEEP = 0.75;
/** Within this many metres of a ramp flight's road (25 m past the corridor's edge), only the verge. */
const FLIGHT_CLEAR = 34;

/** The far band's emergent kapoks over the shell (its canopy pokers are cut: the shell carries the
 *  sea of crowns, and their draws pay for the near forest). */
const FAR_KAPOK = 0.05;

export type Weights = Partial<Record<string, number>>;

/** Sparse kinds grow in patches: 320 m squares on the 160 m draw-cell grid, so a kind with only a
 *  few trees costs draw calls in a few cells, not in all of them. */
export function patch(x: number, z: number, salt: number, share: number) {
  return hash2(Math.floor(x / 320) * 7 + salt, Math.floor(z / 320) * 13 - salt * 3) < share;
}

/** The kapok groves' centres: every 60 m along the drift zones (ATMOSPHERE.md 3.3, atmo/grove.ts). */
export const GROVES: [number, number][] = [
  [92, 298], [71, 244], [19, 215], [-32, 184], [-75, 146], [-134, 135], [-189, 115],
  [-555, -11], [-595, -45],
  [988, -103], [1032, -66], [1044, -8], [1072, 43], [1059, 101], [1078, 157],
  [-507, 467], [-525, 519],
];

export function inGrove(x: number, z: number) {
  if (patch(x, z, 1, 0.3)) return true;
  for (const [gx, gz] of GROVES) if ((x - gx) ** 2 + (z - gz) ** 2 < 90 * 90) return true;
  return false;
}

/** ATMOSPHERE.md 3.3's weights for one candidate (whatever is left of 1 is "nothing here"); `rd` is
 *  metres from the nearer road's centre line. */
export function weights(biome: string, h: number, slope: number, rd: number, x: number, z: number): Weights {
  if (rd >= NEAR) switch (biome) {
    case 'varzea': case 'terra': return { kapok: FAR_KAPOK };
    case 'flooded': return { palm: 0.22 };
    case 'beach': return h > 1.6 ? { palm: 0.08 } : {};
    default: return {};
  }
  const fall = rd < 50 ? 1 : Math.max(0.4, 1 - ((rd - 50) / 100) * 0.6);
  const under = rd < UNDER_REACH ? 0.48 : 0;
  switch (biome) {
    case 'varzea': return { canopy: 0.3 * fall, kapok: inGrove(x, z) ? 0.04 : 0, palm: (h < 4.5 ? 0.16 : h < 7 ? 0.06 : 0) * fall, shrub: under };
    case 'terra': return { canopy: 0.32 * fall, kapok: inGrove(x, z) ? 0.04 : 0, shrub: under, strangler: patch(x, z, 2, 0.4) ? 0.08 : 0 };
    case 'flooded': return { canopy: 0.18, palm: 0.26, shrub: rd < UNDER_REACH ? 0.04 : 0 };
    case 'face': {
      const scree = patch(x, z, 3, 0.5);
      return slope > 0.8 ? { rock: scree ? 0.25 : 0 } : { shrub: under * 0.85, rock: scree ? 0.12 : 0, palm: 0.06, canopy: slope < 0.45 ? 0.1 : 0 };
    }
    case 'beach': return h > 1.6 ? { palm: 0.07, rock: 0.03 } : {};
    case 'clearing': return { shrub: 0.1, rock: 0.05 };
    default: return {}; // river, gorge
  }
}

/** Draws a kind from weights with a 0..1 pick (in KINDS order). */
export function draw(w: Weights, r: number): string | null {
  let u = r;
  for (const k of KINDS) {
    const wk = w[k] ?? 0;
    if (u < wk) return k;
    u -= wk;
  }
  return null;
}

// Where the near forest is thinned, and where only the verge grows: an 8 m mask over the routes'
// land, built on first use from both routes' road samples.
const MX0 = -1400, MZ0 = -1400, MC = 8, MNX = 500, MNZ = 363;
let mask: Uint8Array | null = null;
const THIN = 1, VERGE = 2;
function stamp(m: Uint8Array, x: number, z: number, r: number, bit: number) {
  const i0 = Math.max(0, Math.floor((x - r - MX0) / MC)), i1 = Math.min(MNX - 1, Math.ceil((x + r - MX0) / MC));
  const j0 = Math.max(0, Math.floor((z - r - MZ0) / MC)), j1 = Math.min(MNZ - 1, Math.ceil((z + r - MZ0) / MC));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const cx = MX0 + (i + 0.5) * MC - x, cz = MZ0 + (j + 0.5) * MC - z;
    if (cx * cx + cz * cz <= r * r) m[j * MNX + i] |= bit;
  }
}
/** Road spans (route, from, to in m) whose near forest is thinned: Buttress Alley and the Canopy
 *  Stair on the sprint (the root fins, the Hollow and the light shafts carry them). */
export const THIN_SPANS: [string, number, number][] = [['amazon-canopy', 250, 624], ['amazon-canopy', 1150, 1585]];
/** Each route's Track, built once for the mask, the flight check and the road grid (load time). */
const tracks: Record<string, Track> = {};
const track = (id: string) => (tracks[id] ??= new Track(ROUTES[id]()));
function buildMask() {
  const m = new Uint8Array(MNX * MNZ);
  for (const [id, a, b] of THIN_SPANS) {
    const t = track(id);
    for (let i = Math.round(a / t.ds); i <= Math.round(b / t.ds); i += 4) stamp(m, t.x[i], t.z[i], NEAR, THIN);
  }
  for (const id of Object.keys(FLIGHT_SPANS)) {
    const t = track(id);
    for (const [a, b] of FLIGHT_SPANS[id]) for (let i = Math.round(a / t.ds); i <= Math.round(b / t.ds); i++) stamp(m, t.x[i], t.z[i], FLIGHT_CLEAR + MC, VERGE);
  }
  return m;
}
function maskAt(x: number, z: number) {
  const i = Math.floor((x - MX0) / MC), j = Math.floor((z - MZ0) / MC);
  if (i < 0 || j < 0 || i >= MNX || j >= MNZ) return 0;
  return (mask ??= buildMask())[j * MNX + i];
}

/** Beside Buttress Alley or the Canopy Stair, where the near forest is thinned. */
export function inThin(x: number, z: number) {
  return (maskAt(x, z) & THIN) !== 0;
}

/** Within a flight span's verge reach (the mask is coarse: this checks the road itself). */
export function nearFlight(x: number, z: number) {
  if (!(maskAt(x, z) & VERGE)) return false;
  for (const id of Object.keys(FLIGHT_SPANS)) {
    const t = track(id);
    for (const [a, b] of FLIGHT_SPANS[id]) {
      for (let i = Math.round(a / t.ds); i <= Math.round(b / t.ds); i++) {
        if ((t.x[i] - x) ** 2 + (t.z[i] - z) ** 2 < FLIGHT_CLEAR * FLIGHT_CLEAR) return true;
      }
    }
  }
  return false;
}

export function inClearing(x: number, z: number) {
  for (const c of CLEARINGS) if ((x - c.x) ** 2 + (z - c.z) ** 2 < c.r * c.r) return true;
  return false;
}

// Metres to the nearer road's centre line (either route), on an 8 m grid over the routes' land,
// built on first use with a two-pass chamfer transform; 255 outside it. (The built `pick` gets no
// road distance.)
const RX0 = -1400, RZ0 = -1400, RC = 8, RNX = 501, RNZ = 364;
let roads: Float32Array | null = null;
function buildRoads() {
  const d = new Float32Array(RNX * RNZ).fill(1e9);
  for (const id of Object.keys(ROUTES)) {
    const t = track(id);
    for (let i = 0; i < t.n; i++) {
      const ix = Math.round((t.x[i] - RX0) / RC), iz = Math.round((t.z[i] - RZ0) / RC);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        const jx = ix + a, jz = iz + b;
        if (jx < 0 || jz < 0 || jx >= RNX || jz >= RNZ) continue;
        const dd = Math.hypot(RX0 + jx * RC - t.x[i], RZ0 + jz * RC - t.z[i]);
        if (dd < d[jz * RNX + jx]) d[jz * RNX + jx] = dd;
      }
    }
  }
  const c = RC, c2 = RC * Math.SQRT2;
  for (let z = 0; z < RNZ; z++) for (let x = 0; x < RNX; x++) {
    const k = z * RNX + x;
    let v = d[k];
    if (x > 0) v = Math.min(v, d[k - 1] + c);
    if (z > 0) { v = Math.min(v, d[k - RNX] + c); if (x > 0) v = Math.min(v, d[k - RNX - 1] + c2); if (x < RNX - 1) v = Math.min(v, d[k - RNX + 1] + c2); }
    d[k] = v;
  }
  for (let z = RNZ - 1; z >= 0; z--) for (let x = RNX - 1; x >= 0; x--) {
    const k = z * RNX + x;
    let v = d[k];
    if (x < RNX - 1) v = Math.min(v, d[k + 1] + c);
    if (z < RNZ - 1) { v = Math.min(v, d[k + RNX] + c); if (x < RNX - 1) v = Math.min(v, d[k + RNX + 1] + c2); if (x > 0) v = Math.min(v, d[k + RNX - 1] + c2); }
    d[k] = v;
  }
  return d;
}
/** Metres from (x, z) to the nearer road's centre line, bilinear; 255 off the grid. */
export function roadDist(x: number, z: number) {
  const fx = (x - RX0) / RC, fz = (z - RZ0) / RC;
  const i = Math.floor(fx), j = Math.floor(fz);
  if (i < 0 || j < 0 || i >= RNX - 1 || j >= RNZ - 1) return 255;
  const d = (roads ??= buildRoads()), u = fx - i, v = fz - j, k = j * RNX + i;
  const a = d[k] + (d[k + 1] - d[k]) * u, b = d[k + RNX] + (d[k + RNX + 1] - d[k + RNX]) * u;
  return Math.min(255, a + (b - a) * v);
}

const VERGE_ONLY = new Set(['shrub', 'rock']);
/** The biome of the last pick, for `scale` (the engine calls it right after `pick` for the same
 *  candidate): canopy trees standing in the flooded forest grow lower (18-24 m). */
let lastBiome = '';

/** What grows on a candidate: ATMOSPHERE.md's weights, with only the verge near a ramp flight and in
 *  the clearings, and the near forest thinned beside Buttress Alley and the Canopy Stair. */
export function pick(biome: string, x: number, z: number, h: number, slope: number, r: number): string | null {
  const rd = roadDist(x, z);
  const clearing = inClearing(x, z);
  const w = weights(clearing && biome !== 'gorge' && biome !== 'river' ? 'clearing' : biome, h, slope, rd, x, z);
  let kind = draw(w, r);
  if (!kind) return null;
  if (!VERGE_ONLY.has(kind) && rd < FLIGHT_CLEAR + 20 && nearFlight(x, z)) return null;
  // thinning: a share of the candidates turns to nothing (a hash of the position, not `r`, so the
  // kinds keep their shares)
  if (rd < NEAR && maskAt(x, z) & THIN && hash2(Math.round(x * 3.1), Math.round(z * 2.7)) > THIN_KEEP) kind = null;
  lastBiome = biome;
  return kind;
}

export const scenery: SceneryKit = {
  kinds: KINDS,
  radius: RADIUS,
  shadowless: ['shrub', 'rock', 'palm', 'strangler'],
  bands: BANDS,
  pick,
  scale(kind, v, far) {
    const [lo, hi] = SCALE[kind] ?? [0.8, 1.2];
    let s = lo + v * (hi - lo);
    if (kind === 'canopy' && far) s *= 1.12; // far crowns poke through the canopy shell
    if (kind === 'canopy' && lastBiome === 'flooded') s *= 0.78;
    return s;
  },
  drop(kind, scale, slope) {
    if (kind === 'rock') return (0.28 + 0.5 * slope) * scale;
    if (kind === 'shrub') return 0.2 + 0.6 * slope * scale;
    return 0.25;
  },
  lodAt: LOD_AT,
  shadowLodBeyond: SHADOW_LOD_BEYOND,
  casters: CASTERS,
  perTree: true,
};
