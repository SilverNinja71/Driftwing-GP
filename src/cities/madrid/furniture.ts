// Madrid's street furniture, lamps, crowds and tribunas (CITY.md 8.2-8.4). Everything is a fixed
// prop laid out once for the whole city against BOTH routes (the furniture stands whatever route
// is loaded), so every piece keeps check-world's rules on either road:
// - lamp posts and bollards stand at the local corridor edge + 4.6 m (14.2 m from the centre line
//   of a 14 m road), never nearer either route's corridor, never within 13.2 m of a glide line;
//   the plaza rings (the Diosa's island and pavement, the globe) stand further out;
// - benches, bins, planters, kiosks, metro mouths, shelters, pennants and tribunas keep 4.5 m and
//   more from both corridors and both glide bands, off the water and the landmarks;
// - nothing inside the fabric's buildings; its 14 churches are emitted here as check-only props;
// - the 12 crowd groups (480 figures) are clusters of 5 or 10 figures, each a fixed prop whose
//   footprint holds all its figures; the Puente's deck group spans the run-off like an arch.
// Pure TS: the placer, scripts/check-world.ts, the tests and art/props.ts read it.

import type { Track } from '../../world/track';
import type { FixedProp, PropWant } from '../types';
import { hash2 } from '../../core/rng';
import { CHECK_SIZES, checkProps } from './checks';
import { LM, PUENTE, PROMENADE } from './places';
import { fabricLayout, fabricOccupied, fabricTracks } from './art/blocks/layout';

/** The tribuna module (a temporary scaffold stand, three modules to a stand): plan size along the
 *  road (`length`, local x) and across it (`depth`, local z, the front at +z facing the road), its
 *  four tiers (`rise` each, the first `first` up, `step` deep) and the back wall's height. */
export const TRIBUNA = { length: 10, depth: 8, tiers: 4, step: 2, first: 0.6, rise: 1.2, height: 6 };

/** A tier's floor: its local z (centre) and height above the module's base. */
export function tribunaTier(k: number) {
  return { z: TRIBUNA.depth / 2 - TRIBUNA.step / 2 - k * TRIBUNA.step, y: TRIBUNA.first + k * TRIBUNA.rise };
}

/** Spacing (m) between figures in a crowd cluster, along the row and between rows. */
export const FIGURE_GAP = 0.9;

/** Footprint radius and height (m) of each furniture kind at scale 1. The posts' footprints are the
 *  post itself: the Báculo's 0.6 m bracket overhangs it (and keeps 4.0 m from the corridor). */
export const FURNITURE_SIZES: Record<string, { radius: number; height: number }> = {
  'lamp-baculo': { radius: 0.1, height: 9 },
  'lamp-villa': { radius: 0.1, height: 5.5 },
  'lamp-baliza': { radius: 0.1, height: 0.9 },
  bollard: { radius: 0.1, height: 0.9 },
  bench: { radius: 1.0, height: 0.9 },
  bin: { radius: 0.35, height: 1.0 },
  planter: { radius: 0.7, height: 1.3 },
  kiosk: { radius: 2.4, height: 4.2 },
  metro: { radius: 3.0, height: 3.4 },
  shelter: { radius: 2.3, height: 2.7 },
  pennant: { radius: 1.0, height: 8 },
  tribuna: { radius: Math.hypot(5, 4), height: 6 },
  /** ten figures, two rows of five */
  crowd: { radius: Math.hypot(2.25 * FIGURE_GAP, FIGURE_GAP / 2) + 0.4, height: 1.9 },
  /** five figures in a row */
  'crowd-5': { radius: 2 * FIGURE_GAP + 0.4, height: 1.9 },
  /** ten figures in a row along a tribuna's tier */
  'crowd-row': { radius: 4.5 * FIGURE_GAP + 0.4, height: 1.9 },
  /** thirty figures along the Puente's north parapet, on the deck over the run-off */
  'crowd-deck': { radius: 20, height: 2 },
  /** the paseo's plane trees (the scenery's plane, drawn instanced by art/props.ts): the crown's
   *  reach and height at scale 1; their scales keep them under 10 m */
  'avenue-plane': { radius: 4.0, height: 9.5 },
  /** a fountain's stone basin with its pedestal and bowl (the jets are art/fx.ts's, visual only) */
  basin: { radius: 4.6, height: 1.6 },
  /** check-only: the fabric's churches (art/blocks.ts draws them; buildProps skips them) */
  church: { radius: 22, height: 48.6 },
};

/** Posts held to CITY.md 8.2's rule. */
export const POST_KINDS: ReadonlySet<string> = new Set(['lamp-baculo', 'lamp-villa', 'lamp-baliza', 'bollard']);
export const CROWD_KINDS: ReadonlySet<string> = new Set(['crowd', 'crowd-5', 'crowd-row', 'crowd-deck']);

/** The figures' local positions (x along the row, z towards the front) for a crowd prop. */
export function figureOffsets(kind: string, half = 20): [number, number][] {
  const g = FIGURE_GAP;
  const out: [number, number][] = [];
  if (kind === 'crowd') for (let r = 0; r < 2; r++) for (let k = 0; k < 5; k++) out.push([(k - 2) * g + (r ? g / 4 : -g / 4), (0.5 - r) * g]);
  else if (kind === 'crowd-5') for (let k = 0; k < 5; k++) out.push([(k - 2) * g, 0]);
  else if (kind === 'crowd-row') for (let k = 0; k < 10; k++) out.push([(k - 4.5) * g, 0]);
  else if (kind === 'crowd-deck') for (let k = 0; k < 30; k++) out.push([-half + 1 + ((2 * half - 2) * k) / 29, 0]);
  return out;
}

/** The figures of a crowd prop in world plan coordinates. */
export function figuresOf(p: { kind: string; x: number; z: number; rot: number; arch?: { half: number } }): [number, number][] {
  const c = Math.cos(p.rot), s = Math.sin(p.rot);
  // local x turns to (cos rot, -sin rot), local z to (sin rot, cos rot)
  return figureOffsets(p.kind, p.arch?.half).map(([lx, lz]) => [p.x + lx * c + lz * s, p.z - lx * s + lz * c]);
}

// ---------------------------------------------------------------------------------------------
// distances (the placer's own measures, rewritten here so this file needs no world module)

/** Posts stand at the corridor edge + this (m). */
export const POST_GAP = 4.6;
const POST_SET = 4.62; // where the solver puts them (a hair outside, for float safety)
const CLEAR = 4.51; // every footprint: the placer drops anything under 4.5
const GLIDE_HALF = 8.6;
/** A tree's trunk (m): what the furniture keeps from (the crown may overhang it). */
const TRUNK = 0.6;

/** Distance (m) from (x, z) to the edge of a track's drivable corridor (negative inside). */
export function edgeDistance(t: Track, x: number, z: number): number {
  const i = t.nearestGlobal(x, z);
  if (i < 0) return Infinity;
  const d0 = Math.hypot(t.x[i] - x, t.z[i] - z);
  const em = 7 + t.shoulder + 2;
  if (d0 - t.ds - em > 40) return d0 - t.ds - em;
  const segs = t.closed ? t.n : t.n - 1;
  let best = Infinity;
  t.forEachSampleNear(x, z, d0 + em + t.ds, (k) => {
    for (let a = k - 1; a <= k; a++) {
      const s = a < 0 ? (t.closed ? a + t.n : -1) : a;
      if (s < 0 || s >= segs) continue;
      const b = (s + 1) % t.n;
      const ax = t.x[s], az = t.z[s], dx = t.x[b] - ax, dz = t.z[b] - az;
      const l2 = dx * dx + dz * dz;
      const f = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
      const gap = Math.hypot(x - ax - dx * f, z - az - dz * f) - (t.halfW[s] * (1 - f) + t.halfW[b] * f + t.shoulder);
      if (gap < best) best = gap;
    }
  });
  return best;
}

/** Plan distance (m) from (x, z) to a track's nearest glide line. */
export function glideLineDistance(t: Track, x: number, z: number): number {
  let best = Infinity;
  for (const g of t.gates) {
    const ax = g.start[0], az = g.start[2], dx = g.target[0] - ax, dz = g.target[2] - az;
    const l2 = dx * dx + dz * dz;
    const f = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
    best = Math.min(best, Math.hypot(x - ax - dx * f, z - az - dz * f));
  }
  return best;
}

function wet(t: Track, x: number, z: number) {
  const land = t.def.land;
  const h = t.terrainHeight(x, z);
  return h < (land.waterAt(x, z) ?? -Infinity) || (land.seaLevel !== null && h < land.seaLevel);
}

// ---------------------------------------------------------------------------------------------
// the layout

interface Disc { x: number; z: number; r: number }

class Layout {
  out: FixedProp[] = [];
  blocks: Disc[] = [];
  constructor(public tracks: Track[]) {
    // the landmarks' footprints (arches only at their posts) and the jet curtain
    for (const f of checkProps()) {
      const r = f.radius ?? CHECK_SIZES[f.kind].radius;
      if (f.arch) {
        const ux = Math.cos(f.rot), uz = -Math.sin(f.rot);
        for (const sd of [-1, 1]) this.blocks.push({ x: f.x + ux * f.arch.half * sd, z: f.z + uz * f.arch.half * sd, r: f.arch.post + 0.5 });
      } else if (!f.underGlide) this.blocks.push({ x: f.x, z: f.z, r });
    }
    const c = PROMENADE.curtain;
    for (let z = c.z0 - 4; z <= c.z1 + 4; z += 3) this.blocks.push({ x: c.x, z, r: 2.5 });
  }

  /** Room for a footprint on both routes: corridors, glide bands, water and everything placed. */
  free(x: number, z: number, r: number, gap = 0.6, post = false) {
    if (!this.clear(x, z, r, post) || !this.room(x, z, r, gap)) return false;
    // not inside (or against) a building or a church of the fabric
    if (fabricOccupied(x, z, r + gap)) return false;
    return true;
  }

  /** A footprint clear of both routes' corridors and glide bands, and off the water. */
  clear(x: number, z: number, r: number, post = false) {
    for (const t of this.tracks) {
      if (edgeDistance(t, x, z) - (post ? 0 : r) < (post ? POST_GAP + 0.01 : CLEAR)) return false;
      if (glideLineDistance(t, x, z) - r - GLIDE_HALF < CLEAR) return false;
      if (wet(t, x, z)) return false;
    }
    return true;
  }

  /** A footprint clear of the landmarks and of everything placed so far. */
  room(x: number, z: number, r: number, gap: number) {
    for (const b of this.blocks) if (Math.hypot(b.x - x, b.z - z) < b.r + r + gap) return false;
    return true;
  }

  /** A row of plane trees each side of track k from s `from` to `to`, every `spacing` m, the two
   *  sides' trunks level with each other `off` m from the centre line: each crown clears both
   *  corridors and glide bands and the buildings; the trunk only keeps 1 m from what is placed (a
   *  crown may shade a bench or a lamp). A bench under every other gap, facing the road. */
  avenue(k: number, from: number, to: number, spacing: number, off: number) {
    const t = this.tracks[k];
    const size = FURNITURE_SIZES['avenue-plane'];
    for (const side of [1, -1]) {
      let gaps = 0;
      for (let s = from; s <= to + 1e-6; s += spacing) {
        const i = Math.round(s / t.ds) % t.n;
        const scale = 0.9 + hash2(i, side * 13 + k) * 0.1;
        const r = size.radius * scale;
        const q = this.beside(k, i, side, off - t.halfW[i] - t.shoulder);
        if (!q) continue;
        const [x, z] = q;
        if (!this.clear(x, z, r) || !this.room(x, z, TRUNK, 1) || fabricOccupied(x, z, r)) continue;
        // on the pavement: level ground, not down a cutting's wall
        if (this.spread(x, z, 1.2) > 0.5 || Math.abs(t.terrainHeight(x, z) - t.y[i]) > 1.2) continue;
        this.out.push({ kind: 'avenue-plane', x, z, rot: hash2(i * 3 + 1, side) * Math.PI * 2, scale, variant: hash2(side + 9, i) });
        this.blocks.push({ x, z, r: TRUNK });
        // a bench in every other gap, a little further out than the trunks, facing the road
        if (gaps++ % 2 || s + spacing > to + 1e-6) continue;
        const j = Math.round((s + spacing / 2) / t.ds) % t.n;
        const b = this.beside(k, j, side, off + 1.6 - t.halfW[j] - t.shoulder);
        if (b && this.free(b[0], b[1], FURNITURE_SIZES.bench.radius, 0.5) && this.spread(b[0], b[1], 1.3) < 0.6) {
          this.add({ kind: 'bench', x: b[0], z: b[1], rot: this.faceRoad(b[0], b[1]), variant: hash2(j, side * 3 + 1) });
        }
      }
    }
  }

  /** A fountain's basin exactly at (x, z), if it has room and level ground. */
  basin(x: number, z: number) {
    if (!this.free(x, z, FURNITURE_SIZES.basin.radius, 1.0) || this.spread(x, z, FURNITURE_SIZES.basin.radius) > 0.3) return false;
    this.add({ kind: 'basin', x, z, rot: 0, variant: 0 });
    return true;
  }

  /** Height spread of the ground under a footprint (both routes' carving). */
  spread(x: number, z: number, r: number) {
    let lo = Infinity, hi = -Infinity;
    const k = r * 0.75;
    for (const t of this.tracks) for (const [dx, dz] of [[0, 0], [k, 0], [-k, 0], [0, k], [0, -k]]) {
      const h = t.terrainHeight(x + dx, z + dz);
      lo = Math.min(lo, h); hi = Math.max(hi, h);
    }
    return hi - lo;
  }

  add(p: FixedProp) {
    this.out.push(p);
    if (!p.arch) this.blocks.push({ x: p.x, z: p.z, r: p.radius ?? FURNITURE_SIZES[p.kind].radius });
  }

  /** Yaw turning a prop's front (+z) towards the nearest road of either route. */
  faceRoad(x: number, z: number) {
    let best = Infinity, fx = 0, fz = 1;
    for (const t of this.tracks) {
      const i = t.nearestGlobal(x, z);
      const d = Math.hypot(t.x[i] - x, t.z[i] - z);
      if (d < best) { best = d; fx = t.x[i] - x; fz = t.z[i] - z; }
    }
    return Math.atan2(fx, fz);
  }

  /** The point `gap` metres beyond track k's corridor edge, out from sample i on `side`; null if
   *  the solver can't land it there (the inside of a tight bend). */
  beside(k: number, i: number, side: number, gap: number): [number, number] | null {
    const t = this.tracks[k];
    const nx = t.rx[i] * side, nz = t.rz[i] * side;
    let off = t.halfW[i] + t.shoulder + gap;
    for (let it = 0; it < 8; it++) {
      const d = edgeDistance(t, t.x[i] + nx * off, t.z[i] + nz * off);
      if (Math.abs(d - gap) < 0.004) return [t.x[i] + nx * off, t.z[i] + nz * off];
      off += gap - d;
      if (off < 0) return null;
    }
    return null;
  }

  /** True where track k's road at sample i is a road an earlier route already lined. */
  shared(k: number, i: number) {
    const t = this.tracks[k];
    for (let e = 0; e < k; e++) if (edgeDistance(this.tracks[e], t.x[i], t.z[i]) < -(t.halfW[i] + t.shoulder) + 1.5) return true;
    return false;
  }

  /** A line of posts beside track k from s `from` to `to`: every `spacing` m on each side given,
   *  the sides staggered half a spacing; benches, bins and planters in the gaps if `furnish`. */
  line(k: number, kind: string, from: number, to: number, spacing: number, sides: number[], furnish = true, shift = 0) {
    const t = this.tracks[k];
    const last = (t.closed ? t.n : t.n - 1) * t.ds;
    for (const side of sides) {
      let gaps = 0;
      const start = from + spacing / 2 + shift + (sides.length === 2 && side < 0 ? spacing / 2 : 0);
      for (let s = start; s <= Math.min(to, last); s += spacing) {
        const i = Math.round(s / t.ds) % t.n;
        if (this.shared(k, i)) continue;
        const r = FURNITURE_SIZES[kind].radius;
        const placed = POST_KINDS.has(kind) ? this.post(k, i, side, kind) : this.beside_(k, i, side, kind, POST_GAP + r + 0.02);
        if (!placed || !furnish || s + spacing / 2 > Math.min(to, last)) continue;
        // the gap after it: a bench, a bin or a planter in turn
        const j = Math.round((s + spacing / 2) / t.ds) % t.n;
        const what = ['bench', 'bin', 'bench', 'planter'][gaps++ % 4];
        this.beside_(k, j, side, what, POST_GAP + FURNITURE_SIZES[what].radius + 0.6);
      }
    }
  }

  /** A footprint `gap` beyond the corridor edge at sample i, if it has room and level ground. */
  private beside_(k: number, i: number, side: number, kind: string, gap: number) {
    const t = this.tracks[k];
    const r = FURNITURE_SIZES[kind].radius;
    const q = this.beside(k, i, side, gap);
    if (!q || !this.free(q[0], q[1], r, 0.5) || this.spread(q[0], q[1], r + 0.3) > 0.6) return false;
    if (Math.abs(t.terrainHeight(q[0], q[1]) - t.y[i]) > 1.2) return false;
    this.add({ kind, x: q[0], z: q[1], rot: this.faceRoad(q[0], q[1]), variant: hash2(i, side * 7 + k) });
    return true;
  }

  /** One post on the rule, beside track k at sample i. */
  post(k: number, i: number, side: number, kind: string) {
    const t = this.tracks[k];
    const q = this.beside(k, i, side, POST_SET);
    if (!q) return false;
    if (!this.free(q[0], q[1], 0.1, 0.8, true)) return false;
    // on the pavement: not down a cutting's wall or off a bridge
    if (Math.abs(t.terrainHeight(q[0], q[1]) - t.y[i]) > 1.2) return false;
    this.add({ kind, x: q[0], z: q[1], rot: this.faceRoad(q[0], q[1]), variant: hash2(i, side + k * 5) });
    return true;
  }

  /** A post in a plaza ring (further out than the rule's 4.6 m, never nearer). */
  ringPost(kind: string, x: number, z: number) {
    if (!this.free(x, z, 0.1, 0.8, true)) return;
    this.add({ kind, x, z, rot: this.faceRoad(x, z), variant: hash2(Math.round(x), Math.round(z)) });
  }

  /** Search outward from (x, z) for a spot with room and level ground; place the prop there. */
  settle(kind: string, x: number, z: number, reach = 24, level = 0.7) {
    const r = FURNITURE_SIZES[kind].radius;
    for (let ring = 0; ring * 1.5 <= reach; ring++) {
      const around = ring === 0 ? 1 : Math.ceil(2 * Math.PI * ring);
      for (let a = 0; a < around; a++) {
        const ang = (a / around) * Math.PI * 2 + ring * 0.7;
        const px = x + Math.cos(ang) * ring * 1.5, pz = z + Math.sin(ang) * ring * 1.5;
        if (!this.free(px, pz, r, 1.0) || this.spread(px, pz, r) > level) continue;
        const p: FixedProp = { kind, x: px, z: pz, rot: this.faceRoad(px, pz), variant: hash2(Math.round(px * 3), Math.round(pz * 3)) };
        this.add(p);
        return p;
      }
    }
    return null;
  }
}

/** A crowd group: its name, its figures, and the props (clusters) that hold them. */
export interface CrowdGroup { name: string; figures: number; props: FixedProp[] }

/** A tribuna stand of three modules along the road, centred at (x, z), facing the road. */
function stand(L: Layout, x: number, z: number): FixedProp[] {
  const rot = L.faceRoad(x, z);
  const ax = Math.cos(rot), az = -Math.sin(rot); // local x in the world
  return [-1, 0, 1].map((k) => {
    const p: FixedProp = { kind: 'tribuna', x: x + ax * k * TRIBUNA.length, z: z + az * k * TRIBUNA.length, rot, variant: (k + 1) / 3 };
    L.add(p);
    return p;
  });
}

/** Rows of ten on a stand's tiers: [module -1..1, tier] for each row. */
function onStand(L: Layout, mods: FixedProp[], rows: [number, number][]): FixedProp[] {
  return rows.map(([m, tier]) => {
    const t = mods[m + 1];
    const lz = tribunaTier(tier).z;
    const p: FixedProp = { kind: 'crowd-row', x: t.x + Math.sin(t.rot) * lz, z: t.z + Math.cos(t.rot) * lz, rot: t.rot, variant: tier / 4 };
    L.out.push(p);
    return p;
  });
}

/** Clusters of figures in a line through (x, z) along yaw `dir` (0 = along +x), facing the road. */
function clusters(L: Layout, x: number, z: number, count: number, dir: number, gap = 5.2): FixedProp[] {
  const n = Math.ceil(count / 10);
  return Array.from({ length: n }, (_, k) => {
    const kind = count - k * 10 >= 10 ? 'crowd' : 'crowd-5';
    const o = (k - (n - 1) / 2) * gap;
    const px = x + Math.cos(dir) * o, pz = z + Math.sin(dir) * o;
    const p: FixedProp = { kind, x: px, z: pz, rot: L.faceRoad(px, pz), variant: k / n };
    L.add(p);
    return p;
  });
}

/** Clusters round an arc about (cx, cz) at radius r, centred on angle a0 (rad, from +x towards +z),
 *  facing out of the arc to the road round it. */
function arcClusters(L: Layout, cx: number, cz: number, r: number, a0: number, count: number): FixedProp[] {
  const n = Math.ceil(count / 10);
  const step = 5.1 / r;
  return Array.from({ length: n }, (_, k) => {
    const kind = count - k * 10 >= 10 ? 'crowd' : 'crowd-5';
    const a = a0 + (k - (n - 1) / 2) * step;
    const p: FixedProp = { kind, x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r, rot: Math.atan2(Math.cos(a), Math.sin(a)), variant: k / n };
    L.add(p);
    return p;
  });
}

/** The Paseo's tree rows: [from s, to s, trunks' distance from the centre line (m)]. */
export const PASEO_TREES: [number, number, number, number][] = [[66, 242, 24, 14], [462, 486, 18.6, 12], [690, 834, 18.6, 12]];
/** The fountains' basins on the tower plazas, either side of the boulevard (their jets: art/fx.ts). */
export const BASINS: [number, number][] = [[-44, -1738], [44, -1738]];

interface Built { props: FixedProp[]; groups: CrowdGroup[] }
let built: Built | null = null;

/** Build both routes' tracks (reusing the one given) and lay out the city's furniture once. */
function layout(track?: Track): Built {
  if (built) return built;
  // the fabric's two tracks (built once and shared), in ROUTE_ORDER
  const tracks = fabricTracks(track);
  const fabric = fabricLayout(track);
  const L = new Layout(tracks);
  const P = 0, A = 1; // madrid-paseo, madrid-anillo
  const groups: CrowdGroup[] = [];

  // the tribunas first (start both sides of the grid, the finish on the beach), their crowds on the tiers
  const startW = stand(L, -24, -1826), startE = stand(L, 24, -1826), finish = stand(L, -1405, 815);
  groups.push({ name: 'start west', figures: 40, props: onStand(L, startW, [[0, 0], [0, 1], [-1, 0], [1, 0]]) });
  groups.push({ name: 'start east', figures: 40, props: onStand(L, startE, [[0, 0], [0, 1], [-1, 0], [1, 0]]) });
  groups.push({ name: 'finish beach', figures: 60, props: onStand(L, finish, [[-1, 0], [-1, 1], [0, 0], [0, 1], [1, 0], [1, 1]]) });
  // the street groups (CITY.md 8.4)
  const along = Math.PI / 2; // clusters in a line along z
  groups.push({ name: 'R1 Gemelas steps', figures: 30, props: clusters(L, -24, -1545, 30, along) });
  groups.push({ name: 'gate north plaza', figures: 50, props: clusters(L, -29, -1025, 50, along, 5.6) });
  groups.push({ name: 'gate south plaza', figures: 50, props: clusters(L, -29, -778, 50, along, 5.6) });
  groups.push({ name: 'beach jets', figures: 30, props: clusters(L, -1405, 600, 30, along) });
  groups.push({ name: 'circuit start west', figures: 40, props: clusters(L, -298, -990, 40, along) });
  groups.push({ name: 'circuit start east', figures: 40, props: clusters(L, -262, -990, 40, along) });
  groups.push({ name: 'Diosa island', figures: 35, props: arcClusters(L, LM.diosa.x, LM.diosa.z, 29.2, Math.PI / 4, 35) });
  groups.push({ name: 'Jinetes north edge', figures: 35, props: clusters(L, -800, -72, 35, 0) });
  // the Puente's north parapet: thirty on the deck, the group spanning the run-off below like an arch
  const deck: FixedProp = {
    kind: 'crowd-deck', x: PROMENADE.x, z: PUENTE.z - PUENTE.deckW / 2 + 0.8, y: PUENTE.deckY, rot: Math.PI, radius: 20, height: 2,
    arch: { half: 20, clear: 0, post: 0.3 },
  };
  L.add(deck);
  groups.push({ name: 'Puente deck', figures: 30, props: [deck] });

  // lamps: the Báculo on the avenues and the Ronda, the Farol Villa on the plazas and the beach
  // side of the promenade, the Baliza between those, bollards round the Glorieta and the Diosa
  L.line(P, 'lamp-villa', 0, 200, 24, [1, -1]); // the tower plazas round the start
  L.line(P, 'lamp-baculo', 200, 490, 30, [1, -1]); // the Gran Paseo north, under Las Gemelas
  L.line(P, 'bollard', 490, 690, 8, [1, -1], false); // the Glorieta's kerbs
  L.line(P, 'lamp-baculo', 690, 2000, 30, [1, -1]); // the Gran Paseo, the Ronda, the Gran Paseo south
  L.line(P, 'bollard', 2000, 2115, 6, [1, -1], false); // the Diosa's kerbs
  L.line(P, 'lamp-villa', 2840, 2940, 24, [1, -1]); // the Plaza de los Jinetes' walks
  L.line(P, 'lamp-villa', 3570, 4452, 20, [-1], false); // the promenade's beach side
  L.line(P, 'lamp-baliza', 3570, 4452, 20, [-1], false, 10); // the river bollards, 10 m out of step
  L.line(A, 'lamp-baculo', 0, 650, 30, [1, -1]); // the Paseo de los Tilos
  L.line(A, 'lamp-villa', 650, 960, 24, [1, -1]); // the Avenida de las Torres between the towers
  L.line(A, 'lamp-baculo', 960, 2494, 30, [1, -1]); // the shared Gran Paseo (lined already), the Coso, the Tilos
  // the plaza rings: 8 on the Diosa's island at r 28 and 10 on its outer pavement at r 64; 6 round the globe
  const D = LM.diosa;
  for (let k = 0; k < 8; k++) { const a = ((k + 0.5) / 8) * Math.PI * 2; L.ringPost('lamp-villa', D.x + Math.cos(a) * 28, D.z + Math.sin(a) * 28); }
  for (let k = 0; k < 10; k++) { const a = -0.25 + (k / 9) * (Math.PI / 2 + 0.5); L.ringPost('lamp-villa', D.x + Math.cos(a) * 64, D.z + Math.sin(a) * 64); }
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; L.ringPost('lamp-villa', LM.globo.x + Math.cos(a) * 20, LM.globo.z + Math.sin(a) * 20); }

  // kiosks, two a plaza; metro mouths on the Gran Paseo; bus shelters
  const kiosks: [number, number][] = [
    [-34, -1700], [34, -1690], // the tower plazas
    [16, -1236], [16, -1308], // the Glorieta's island
    [22, 40], [-20, 76], // the Diosa's pavements
    [-780, -60], [-830, -50], // the Plaza de los Jinetes
    [-1400, 700], [-1398, 760], // the beach
    [34, -560], [-34, -540], // the Plaza de la Columna
  ];
  for (const [x, z] of kiosks) L.settle('kiosk', x, z);
  for (const [x, z] of [[-22, -1120], [22, -1180], [-22, -320], [22, -250], [-22, -150], [22, -110]] as [number, number][]) L.settle('metro', x, z);
  for (const [x, z] of [[-298, -1150], [-262, -1300], [-150, -706], [-90, -744], [22, -1080], [-22, -420], [24, -660], [-1410, 470]] as [number, number][]) L.settle('shelter', x, z);

  // pennants: the start and the tower plazas, the Plaza de la Columna, the finish, the circuit's line
  L.line(P, 'pennant', 0, 200, 24, [1, -1], false, 6);
  L.line(A, 'pennant', 650, 960, 24, [1, -1], false, 6);
  L.line(P, 'pennant', 4040, 4130, 15, [-1], false, 5);
  L.line(A, 'pennant', 2400, 2494, 16, [1, -1], false);
  L.line(A, 'pennant', 0, 80, 16, [1, -1], false);
  for (const z of [-590, -565, -540, -515]) for (const x of [-26, 26]) L.settle('pennant', x, z, 6);

  // the Paseo's boulevard from the grid to La Caldera: plane trees each side, level pairs every 12 m
  // (14 m on the tower plazas) with benches in their shade; none beside a ramp's flight (the Paseo's R1, s 255-375 under the
  // sky-bridge, and the Anillo's over the rail cutting, z -1531 to -1411), nor round the Glorieta.
  // Wide on the tower plazas (24 m, behind the pennants and the start's stands), on the pavement's
  // back edge south of them (18.6 m: the crowns 5 m off the corridor).
  for (const [from, to, off, every] of PASEO_TREES) L.avenue(P, from, to, every, off);
  for (const [x, z] of BASINS) L.basin(x, z);
  // two kiosks under the trees: after the cutting and on the way down to La Caldera
  L.settle('kiosk', -31, -1418, 10);
  L.settle('kiosk', 31, -1118, 10);

  // the fabric's churches as check-only props: check-world holds them to the tall-prop rule
  for (const c of fabric.churches) L.out.push({ kind: 'church', x: c.x, z: c.z, y: c.y, rot: c.yaw, radius: 22, height: 48.6 });

  built = { props: L.out, groups };
  return built;
}

/** The crowd groups (12, 480 figures), for the tests and the art. */
export function crowdGroups(track?: Track): CrowdGroup[] {
  return layout(track).groups;
}

/** The base height of a footprint as the placer takes it (the lowest of five points, less 0.12). */
function baseY(t: Track, x: number, z: number, r: number) {
  const k = Math.min(r, 6) * 0.75;
  return Math.min(t.terrainHeight(x, z), t.terrainHeight(x + k, z), t.terrainHeight(x - k, z), t.terrainHeight(x, z + k), t.terrainHeight(x, z - k)) - 0.12;
}

/** Furniture at exact spots: the same set on both routes. Tribunas and the crowds on their tiers
 *  carry their heights (the stand's base, plus the tier). */
export function furnitureFixed(track: Track): FixedProp[] {
  const { props } = layout(track);
  const stands = props.filter((p) => p.kind === 'tribuna');
  const standY = new Map(stands.map((p) => [p, baseY(track, p.x, p.z, FURNITURE_SIZES.tribuna.radius)]));
  return props.map((p) => {
    if (p.kind === 'tribuna') return { ...p, y: standY.get(p) };
    if (p.kind === 'crowd-row') {
      // the module it stands on: the nearest one
      let best = stands[0], d = Infinity;
      for (const s of stands) { const e = Math.hypot(s.x - p.x, s.z - p.z); if (e < d) { d = e; best = s; } }
      return { ...p, y: (standY.get(best) ?? 0) + tribunaTier(Math.round((p.variant ?? 0) * 4)).y };
    }
    return { ...p };
  });
}

/** Furniture the placer searches for: none (everything is laid out against both routes above). */
export function furnitureWants(_track: Track): PropWant[] {
  return [];
}
