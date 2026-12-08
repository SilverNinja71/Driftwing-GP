// The gameplay dress's spots, footprints and lights (CITY.md §8.1-8.5, §12.2-12.4): the ranch gates,
// the kicker dress (M1-M4, M6), the gully run-up's lamps and the crowd figures. Every position is
// worked out here, from the track, and art/gameplay.ts draws exactly these. Pure TS (no three.js).
//
// - Ranch gates (§12.2): with E3 (kit.gateFrame 'none') at the engine's gantry position, 4 samples
//   before the kicker; without it 20 m before the kicker. A gate is an arch prop where the barrier
//   there isn't 'none'; otherwise its posts are plain footprints >= 4.5 m off and spanCheck() holds
//   the lintel. Posts stand at the widest wall line nearby + 2.5 m + the post (at least §8.4's ±14.0
//   at the leap and ±14.8 at the gully).
// - The handcar (Tier 1b): its home on the line by R0's tie stack and its driver (HANDCAR, HandcarDriver).
// - Declared footprints stand >= 4.5 m off the corridor; the culvert headwalls (4.4 m) and the
//   chute fence's road end (4.0 m) are undeclared and checked >= 4.0 m by selftest/gameplay.ts.

import type { Track } from '../../../world/track';
import type { FixedProp } from '../../types';
import type { Light } from '../lights';
import type { Spot } from '../places';
import { kit } from '../kit';
import { archProp, across, corridorGap, footprintCircle, sampleAt, DECLARE_GAP } from './util';
import { railAt, type RailPoint } from './rail';

export type Preset = 'low' | 'medium' | 'high' | 'ultra';

// ---------------------------------------------------------------- the ranch gates (§12.2, §8.4)

/** The gate's frame (LANDMARKS 12): posts 0.6 m across, 9.5 m tall; lintel underside 8 m; the board's
 *  bottom 6.65 m (the arch's `clear`: the rule wants 6.5 over the highest road nearby). */
export const GATE = { post: 0.3, postH: 9.5, lintel: 8, board: 6.65, boardH: 1.05, boardW: 4.2, king: 10.9, lantern: 5.6 } as const;
/** §8.4's post half spans, a floor under the computed one: the leap's, then the gully's. */
const GATE_HALF: Record<string, number> = { 'wildwest-sundown': 14.0, 'wildwest-goldspur': 14.8 };

export interface GateSpot {
  /** sample, road metre, centre on the centre line and the road's height there */
  i: number; s: number; x: number; y: number; z: number;
  /** yaw turning a local +x across the road (FixedProp.rot), and the post half span */
  rot: number; half: number;
  /** an arch prop (barrier in front of the posts) or posts only */
  arch: boolean;
}

/** Where each wing gate's ranch gate stands. `frame` defaults to the kit's (E3). */
export function gateSpots(track: Track, frame = kit.gateFrame ?? 'cantilever'): GateSpot[] {
  return track.gates.map((g) => {
    const i = frame === 'none' ? track.idx(g.kickFrom - 4) : track.idx(g.kickFrom - Math.round(20 / track.ds));
    let wall = 0;
    for (let k = -3; k <= 3; k++) wall = Math.max(wall, track.wallOffset(track.idx(i + k)));
    let half = Math.max(GATE_HALF[track.def.id] ?? 0, Math.ceil((wall + 2.5 + GATE.post + 0.1) * 10) / 10);
    const arch = track.barrierAt(i) !== 'none';
    if (!arch) half = Math.max(half, Math.ceil((wall - 0.4 + DECLARE_GAP + GATE.post + 0.2) * 10) / 10);
    return { i, s: track.sAt(i), x: track.x[i], y: track.y[i], z: track.z[i], rot: across(track, i), half, arch };
  });
}

/** A gate's post centres (world x, z), right then left as the car drives. */
export function gatePosts(g: GateSpot): [number, number][] {
  const ux = Math.cos(g.rot), uz = -Math.sin(g.rot);
  return [[g.x + ux * g.half, g.z + uz * g.half], [g.x - ux * g.half, g.z - uz * g.half]];
}

// ---------------------------------------------------------------- the kicker dress (§12.3)

/** A point `lat` m to the road's right (negative: left) of road metre s. */
export function roadPoint(track: Track, s: number, lat: number) {
  const i = sampleAt(track, s);
  return { i, x: track.x[i] + track.rx[i] * lat, z: track.z[i] + track.rz[i] * lat, y: track.y[i], yaw: Math.atan2(track.tx[i], track.tz[i]) };
}

/** The corridor's half width (asphalt plus shoulder) at road metre s. */
export const corridor = (track: Track, s: number) => track.halfW[sampleAt(track, s)] + track.shoulder;

export type DressKind = 'lantern-post' | 'lamp' | 'marker' | 'tie-stack' | 'slab' | 'talus' | 'headwall' | 'wash' | 'chute' | 'pen-gate' | 'rope';

/** One piece of dress: where, which way, how big (the art reads every field). */
export interface Dress {
  kind: DressKind;
  x: number; z: number;
  /** yaw: the piece's local +z along the road's travel (Math.atan2(tx, tz)) unless noted */
  yaw: number;
  /** half sizes along the piece's local x (across) and z (along), and its height */
  hx: number; hz: number; h: number;
  /** +1 on the road's right, -1 on its left */
  side: 1 | -1;
  /** road metre it belongs to */
  s: number;
  /** the gap to the corridor it was laid out for (m) */
  gap: number;
  /** declared as a footprint (>= 4.5 m off) */
  declare: boolean;
  /** chute / rope: the far end */
  x2?: number; z2?: number;
}

/** Which kicker is which, by route: R0 Tie-Pile, R1 Slickrock, R2 Culvert, R3 Cattle Chute. */
export const KICKERS: Record<string, string[]> = {
  'wildwest-sundown': ['R0', 'R1', 'R2'],
  'wildwest-goldspur': ['R0', 'R3'],
};

/** The culvert headwalls' inner faces (m from the centre line, LANDMARKS 10) and the pens' west rail (x). */
export const HEADWALL = 13.5;
const PENS_X = -314;
/** Where a solid piece's flat base sits: its centre's ground, sunk a little (slabs, talus, headwalls). */
export const pieceBase = (track: Track, d: Dress) => track.terrainHeight(d.x, d.z) - (d.kind === 'headwall' ? 0.2 : 0.3);

/** Stockyard Turn and Gully Corner's outsides (loop s, GAMEPLAY 7.11): the markers' runs. */
const MARKER_RUNS: [from: number, to: number][] = [[486, 534], [842, 882]];
/** The gully run-up's lamps (L10): loop s, on the right. */
const GULLY_LAMPS = [892, 906, 920];

function piece(track: Track, kind: DressKind, s: number, side: 1 | -1, gap: number, o: { hx: number; hz: number; h: number; declare?: boolean; along?: number }): Dress {
  const lat = side * (corridor(track, s) + gap);
  const p = roadPoint(track, s + (o.along ?? 0), lat);
  return { kind, x: p.x, z: p.z, yaw: p.yaw, hx: o.hx, hz: o.hz, h: o.h, side, s, gap, declare: o.declare ?? gap >= DECLARE_GAP };
}

/** Every piece of kicker and corner dress on a route. */
export function dress(track: Track): Dress[] {
  const out: Dress[] = [];
  const ramps = track.def.ramps ?? [];
  const names = KICKERS[track.def.id] ?? [];
  ramps.forEach((r, k) => {
    const name = names[k];
    if (r.kind !== 'kicker') return;
    const from = r.s - (r.len ?? 16);
    // M6: two lanterns on posts, either side of the kicker's foot
    for (const side of [1, -1] as const) out.push(piece(track, 'lantern-post', from, side, 5.0, { hx: 0.1, hz: 0.1, h: 2.9 }));
    if (name === 'R0') {
      // M1: a planked stack of fresh ties on the north verge, towards the railway (the right)
      out.push(piece(track, 'tie-stack', r.s - 30, 1, 7.5, { hx: 1.45, hz: 2.2, h: 1.25 }));
    } else if (name === 'R1') {
      // M2: two slickrock slabs and six talus blocks, the ledge's own rock either side of the wash
      out.push(piece(track, 'slab', r.s - 6, -1, 9, { hx: 4, hz: 9, h: 1.3 }));
      out.push(piece(track, 'slab', r.s + 4, 1, 8.5, { hx: 3.5, hz: 7, h: 1.1 }));
      const talus: [number, 1 | -1, number, number][] = [[-22, -1, 6, 0.9], [-12, 1, 7, 1.1], [14, -1, 7.5, 0.8], [20, 1, 5.5, 1.0], [-28, 1, 9, 0.7], [26, -1, 10, 1.2]];
      for (const [ds, side, gap, sz] of talus) out.push(piece(track, 'talus', r.s + ds, side, gap + sz, { hx: sz, hz: sz, h: sz * 1.1 }));
    } else if (name === 'R2') {
      // M3: dry-stone culvert headwalls at ±13.5 m (4.4 m off: undeclared) and the wash bed beyond them
      const c = corridor(track, r.s);
      for (const side of [1, -1] as const) {
        out.push(piece(track, 'headwall', r.s, side, HEADWALL + 0.6 - c, { hx: 0.6, hz: 3.4, h: 2.3, declare: false }));
        out.push(piece(track, 'wash', r.s, side, HEADWALL + 1.2 + 14 - c, { hx: 14, hz: 1.6, h: 0, declare: false }));
      }
    } else if (name === 'R3') {
      // M4: the slatted chute fence from the pens (left) towards the kicker, ending 4.0 m off, and a pen gate
      const s = r.s - 10;
      const a = piece(track, 'chute', s, -1, 4.0, { hx: 0.7, hz: 0, h: 1.6, declare: false });
      const i = sampleAt(track, s);
      const lat = (PENS_X - track.x[i]) / track.rx[i]; // where the pens' west rail crosses the road's normal
      const b = roadPoint(track, s, lat);
      out.push({ ...a, x2: b.x, z2: b.z });
      out.push(piece(track, 'pen-gate', s - 7, -1, Math.abs(lat) - corridor(track, s) - 1.5, { hx: 1.6, hz: 0.1, h: 1.6 }));
    }
  });
  if (track.def.id === 'wildwest-goldspur') {
    // M6: reflective marker posts on the outside (right) of Stockyard Turn and Gully Corner
    for (const [a, b] of MARKER_RUNS) for (let s = a; s <= b; s += (b - a) / 4) out.push(piece(track, 'marker', s, 1, 5.0, { hx: 0.09, hz: 0.09, h: 1.2 }));
    // the gully run-up's lamps (L10), right, 5.2 m off the corridor
    for (const s of GULLY_LAMPS) out.push(piece(track, 'lamp', s, 1, 5.2, { hx: 0.09, hz: 0.09, h: 4.2 }));
  }
  // the gully crowd's rope line (§8.1): posts 1.1 m every 3 m along the box's road side
  if (track.def.id === 'wildwest-goldspur') {
    const c = BOXES.gully;
    out.push({ kind: 'rope', x: c.x - c.hx - 1, z: c.z - c.hz - 1, x2: c.x + c.hx + 1, z2: c.z - c.hz - 1, yaw: 0, hx: 0.05, hz: 0.05, h: 1.1, side: -1, s: 0, gap: Infinity, declare: true });
  }
  return out;
}

// ---------------------------------------------------------------- the crowd figures (§12.4)

/** A spectator box: centre, half sizes (x, z) and the deck height under the figures. */
interface Box { x: number; z: number; hx: number; hz: number; deck?: number }
const BOXES = {
  startW: { x: -15.6, z: 42, hx: 0.9, hz: 11, deck: 0.6 },
  startE: { x: 15.6, z: 42, hx: 0.9, hz: 11, deck: 0.6 },
  depotYard: { x: 90, z: -212, hx: 6, hz: 2.5 },
  depotPlatform: { x: 46, z: -228.6, hx: 2.5, hz: 0.9, deck: 0.9 },
  mine: { x: -1177, z: -600, hx: 4, hz: 3 },
  eastRim: { x: -1540, z: -532, hx: 5, hz: 3 },
  westRim: { x: -1805, z: -590, hx: 6, hz: 3 },
  finish: { x: -3236, z: -530, hx: 7, hz: 2.5 },
  gully: { x: -282, z: 244, hx: 6, hz: 3 },
  farRim: { x: -96, z: 238, hx: 5, hz: 1.6 },
  pensN: { x: -315.8, z: -86, hx: 0.5, hz: 6 },
  pensS: { x: -315.8, z: -46, hx: 0.5, hz: 5 },
} satisfies Record<string, Box>;

/** Figures per group and preset (GAMEPLAY 4.2): [low, medium]; High and Ultra are Medium × 1.7 and
 *  × 2.2, held to 200 and 260 per route. */
type Group = 'start' | 'depot' | 'tieGang' | 'slabs' | 'mine' | 'eastRim' | 'westRim' | 'headwalls' | 'finish' | 'pens' | 'gully' | 'farRim' | 'church';
export const FIGURES: Record<string, [Group, low: number, medium: number][]> = {
  'wildwest-sundown': [['start', 16, 40], ['depot', 0, 8], ['tieGang', 0, 6], ['slabs', 0, 4], ['mine', 0, 6], ['eastRim', 8, 18], ['westRim', 8, 14], ['headwalls', 0, 4], ['finish', 8, 16]],
  'wildwest-goldspur': [['start', 16, 40], ['depot', 0, 8], ['tieGang', 0, 6], ['pens', 0, 10], ['gully', 8, 16], ['farRim', 8, 10], ['church', 8, 12]],
};
export const FIGURE_CAP: Record<Preset, number> = { low: Infinity, medium: Infinity, high: 200, ultra: 260 };
const GROUP_ID: Record<Group, number> = { start: 0, depot: 1, tieGang: 2, slabs: 3, mine: 3, pens: 3, eastRim: 4, gully: 4, westRim: 5, farRim: 5, headwalls: 6, church: 6, finish: 7 };

export interface Figure { x: number; y: number; z: number; yaw: number; group: number; seed: number }

/** Figures per group for a preset, in FIGURES' order. */
export function figureCounts(id: string, preset: Preset): [Group, number][] {
  const rows = FIGURES[id] ?? [];
  const k = preset === 'high' ? 1.7 : preset === 'ultra' ? 2.2 : 1;
  let counts = rows.map(([g, low, med]) => [g, preset === 'low' ? low : Math.round(med * k)] as [Group, number]);
  const cap = FIGURE_CAP[preset], total = counts.reduce((a, [, n]) => a + n, 0);
  if (total > cap) counts = counts.map(([g, n]) => [g, Math.floor((n * cap) / total)]);
  return counts;
}

const frac = (v: number) => v - Math.floor(v);
const hash = (n: number) => frac(Math.sin(n * 127.1 + 311.7) * 43758.5453);
/** The k-th point of the R2 low-discrepancy sequence in -1..1: any prefix spreads evenly. */
const r2 = (k: number): [number, number] => [frac(0.5 + k * 0.7548776662) * 2 - 1, frac(0.5 + k * 0.5698402910) * 2 - 1];

/** Every crowd figure on a route at a preset: where it stands, facing the road. */
export function figures(track: Track, preset: Preset): Figure[] {
  const out: Figure[] = [];
  const ground = (x: number, z: number) => track.terrainHeight(x, z);
  const face = (x: number, z: number) => {
    const i = track.nearestGlobal(x, z);
    return Math.atan2(track.x[i] - x, track.z[i] - z);
  };
  const push = (g: Group, x: number, z: number, y: number, k: number, yaw = face(x, z)) =>
    out.push({ x, y, z, yaw: yaw + (hash(k * 7.3 + x) - 0.5) * 0.7, group: GROUP_ID[g], seed: hash(k * 3.1 + z * 0.37 + x * 0.11) });
  const inBox = (g: Group, b: Box, n: number, k0 = 0) => {
    for (let k = 0; k < n; k++) {
      const [u, v] = r2(k + k0);
      const x = b.x + u * b.hx, z = b.z + v * b.hz;
      push(g, x, z, ground(x, z) + (b.deck ?? 0), k + k0);
    }
  };
  const ramps = track.def.ramps ?? [];
  const names = KICKERS[track.def.id] ?? [];
  const rampS = (name: string) => ramps[names.indexOf(name)]?.s ?? 0;
  const pieces = dress(track);
  for (const [g, n] of figureCounts(track.def.id, preset)) {
    if (n <= 0) continue;
    if (g === 'start') { inBox(g, BOXES.startW, Math.ceil(n / 2)); inBox(g, BOXES.startE, Math.floor(n / 2), 50); }
    else if (g === 'depot') { const a = Math.round((n * 5) / 8); inBox(g, BOXES.depotYard, a); inBox(g, BOXES.depotPlatform, n - a, 20); }
    else if (g === 'mine') inBox(g, BOXES.mine, n);
    else if (g === 'eastRim') inBox(g, BOXES.eastRim, n);
    else if (g === 'westRim') inBox(g, BOXES.westRim, n);
    else if (g === 'finish') inBox(g, BOXES.finish, n);
    else if (g === 'gully') inBox(g, BOXES.gully, n);
    else if (g === 'farRim') inBox(g, BOXES.farRim, n);
    else if (g === 'pens') { const a = Math.ceil(n / 2); inBox(g, BOXES.pensN, a); inBox(g, BOXES.pensS, n - a, 30); }
    else if (g === 'tieGang') {
      // the section gang around their tie stack, between it and the road and on its far side
      const st = pieces.find((p) => p.kind === 'tie-stack');
      if (!st) continue;
      for (let k = 0; k < n; k++) {
        const ds = -5 + (10 * k) / Math.max(1, n - 1);
        const gap = st.gap + (k % 2 ? -2.6 : 2.8);
        const p = roadPoint(track, rampS('R0') - 30 + ds, corridor(track, rampS('R0') - 30 + ds) + gap);
        push(g, p.x, p.z, ground(p.x, p.z), k);
      }
    } else if (g === 'slabs') {
      // on the slickrock slabs' tops
      const slabs = pieces.filter((p) => p.kind === 'slab');
      for (let k = 0; k < n; k++) {
        const sl = slabs[k % slabs.length];
        const p = roadPoint(track, sl.s + (k < 2 ? -3 : 3), sl.side * (corridor(track, sl.s) + sl.gap + 0.8));
        push(g, p.x, p.z, pieceBase(track, sl) + sl.h, k);
      }
    } else if (g === 'headwalls') {
      // on the culvert headwalls' tops, two each
      const walls = pieces.filter((p) => p.kind === 'headwall');
      for (let k = 0; k < n; k++) {
        const w = walls[k % walls.length];
        const p = roadPoint(track, rampS('R2') + (k < 2 ? -1.6 : 1.6), w.side * (HEADWALL + 0.3));
        push(g, p.x, p.z, pieceBase(track, w) + w.h, k);
      }
    } else if (g === 'church') {
      // outside the churchyard's picket fence, on the road's side (D34): left of Church Corner
      for (let k = 0; k < n; k++) {
        const [u, v] = r2(k);
        const s = 1375 + u * 13;
        const p = roadPoint(track, s, -(corridor(track, s) + 7.2 + v * 1.4));
        push(g, p.x, p.z, ground(p.x, p.z), k);
      }
    }
  }
  return out;
}

// ---------------------------------------------------------------- the contract (§4)

/** The footprints: the ranch gates (arches or posts), the declared dress and the crowds that stand
 *  off the boardwalks and platforms (theirs are the town's footprints). */
export function fixed(track: Track): FixedProp[] {
  const out: FixedProp[] = [];
  for (const g of gateSpots(track)) {
    if (g.arch) out.push(archProp(track, 'ww-ranch-gate', g.s, g.half, GATE.board, GATE.post, GATE.postH));
    else for (const [x, z] of gatePosts(g)) out.push(footprintCircle('ww-ranch-gate-post', x, z, GATE.post, GATE.postH));
  }
  const KIND: Partial<Record<DressKind, string>> = {
    'lantern-post': 'ww-lamp', lamp: 'ww-lamp', marker: 'ww-dress', 'tie-stack': 'ww-tie-stack', slab: 'ww-talus', talus: 'ww-talus',
    headwall: 'ww-headwall', chute: 'ww-fence', 'pen-gate': 'ww-fence', rope: 'ww-rope-post',
  };
  for (const d of dress(track)) {
    const kind = KIND[d.kind];
    if (!kind) continue;
    if (d.kind === 'headwall' || d.kind === 'chute') {
      // undeclared where they stand 4.0-4.5 m off; their outer parts are declared so nothing grows through
      const n = d.kind === 'chute' ? 6 : 3;
      for (let k = 0; k < n; k++) {
        const r = 0.9;
        const lat = d.side * (corridor(track, d.s) + DECLARE_GAP + r + 0.05 + (d.kind === 'chute' ? k * 1.8 : 0));
        const p = roadPoint(track, d.s + (d.kind === 'headwall' ? (k - 1) * 2.6 : 0), lat);
        if (corridorGap(track, p.x, p.z, r) >= DECLARE_GAP) out.push(footprintCircle(kind, p.x, p.z, r, d.h));
      }
      continue;
    }
    if (d.kind === 'rope') {
      const n = Math.round(Math.hypot(d.x2! - d.x, d.z2! - d.z) / 3);
      for (let k = 0; k <= n; k++) out.push(footprintCircle(kind, d.x + ((d.x2! - d.x) * k) / n, d.z + ((d.z2! - d.z) * k) / n, 0.1, d.h));
      continue;
    }
    if (!d.declare) continue;
    out.push({ kind, x: d.x, z: d.z, rot: d.yaw - Math.PI / 2, radius: Math.min(d.hx, d.hz), height: Math.max(0.5, d.h) });
    // long pieces (slabs, the tie stack) get circles along their length
    const long = Math.max(d.hx, d.hz), r = Math.min(d.hx, d.hz);
    if (long > r * 1.5) {
      for (const f of [-1, 1]) {
        const p = roadPoint(track, d.s + f * (long - r), d.side * (corridor(track, d.s) + d.gap));
        out.push({ kind, x: p.x, z: p.z, rot: 0, radius: r, height: Math.max(0.5, d.h) });
      }
    }
  }
  // the crowds off the town's decks: one small circle a figure, Medium's set
  for (const f of figures(track, 'medium')) {
    if (f.group <= 1) continue; // the start's boardwalks and the depot: the town's footprints
    if (corridorGap(track, f.x, f.z, 0.4) >= DECLARE_GAP) out.push(footprintCircle('ww-crowd', f.x, f.z, 0.4, 1.9));
  }
  return out;
}

/** The gully run-up's lamps (§8.1, L10): spots for the dress and lights(). */
export function lamps(track: Track): Spot[] {
  return dress(track).filter((d) => d.kind === 'lamp').map((d) => ({ x: d.x, z: d.z, y: track.terrainHeight(d.x, d.z), rot: d.yaw, h: d.h }));
}

/** The lanterns at the kickers (M6), the gully lamps and the ranch gates' lanterns (§8.5). */
export function lights(track: Track): Light[] {
  const out: Light[] = [];
  let k = 0;
  for (const d of dress(track)) {
    if (d.kind !== 'lantern-post' && d.kind !== 'lamp') continue;
    const y = track.terrainHeight(d.x, d.z) + (d.kind === 'lamp' ? 3.9 : LANTERN_Y);
    const lx = d.kind === 'lantern-post' ? -d.side * LANTERN_ARM : 0;
    const i = sampleAt(track, d.s);
    out.push({ kind: 'post', x: d.x + track.rx[i] * lx, y, z: d.z + track.rz[i] * lx, phase: hash(++k * 5.7) * Math.PI * 2 });
  }
  for (const g of gateSpots(track)) {
    const ux = Math.cos(g.rot), uz = -Math.sin(g.rot);
    for (const [x, z] of gatePosts(g)) {
      // on the post's road side
      const toward = Math.sign((g.x - x) * ux + (g.z - z) * uz);
      out.push({ kind: 'lantern', x: x + ux * toward * 0.45, y: g.y + GATE.lantern, z: z + uz * toward * 0.45, phase: hash(++k * 5.7) * Math.PI * 2 });
    }
  }
  return out;
}

/** The kicker lanterns: hung from an arm towards the road, the glass this high over the ground. */
export const LANTERN_Y = 2.45;
export const LANTERN_ARM = 0.55;

// ---------------------------------------------------------------- the handcar (§12.3 M1, Tier 1b)

/** The section gang's handcar on the main line beside R0 (LANDMARKS M1): two men pump it slowly up and
 *  down a short beat of line near their tie stack. When the Mail comes within `warn` m (line metres) it
 *  is set off the rails onto the shoulder on the road's side, `side` m from the line's centre, and put
 *  back once the caboose is `clear` m past. Pure: art/gameplay.ts moves one matrix and one uniform. */
export const HANDCAR = {
  /** the beat's half length (m) and its period (s) */
  beat: 9, period: 64,
  /** the set-off: lateral (m from the line's centre, towards the road), the drop onto the shoulder
   *  (m below the rail top) and how long the gang takes either way (s) */
  side: 3.6, drop: 0.45, lift: 1.6,
  /** line metres ahead of the locomotive's front when it is set off, and behind it when it goes back
   *  (the train is about 58 m long) */
  warn: 150, clear: 85,
  /** the pump: strokes a second and the beam's swing (rad) */
  rate: 0.75, swing: 0.32,
} as const;

/** The handcar's home on the line: the line metre nearest R0's tie stack, and which side of the line
 *  (+1: the line's left, looking along increasing line metres) the road is on. Null where the route
 *  has no R0. */
export function handcarHome(track: Track): { m: number; toward: 1 | -1 } | null {
  const st = dress(track).find((d) => d.kind === 'tie-stack');
  if (!st) return null;
  let best = 0, bestD = Infinity;
  const p: RailPoint = { x: 0, y: 0, z: 0, dx: 0, dz: 0, seg: 0 };
  for (let m = -200; m <= 900; m += 1) {
    railAt(m, p);
    const d = Math.hypot(p.x - st.x, p.z - st.z);
    if (d < bestD) { bestD = d; best = m; }
  }
  railAt(best, p);
  // the line's left normal is (dz, -dx) in x/z; the road's side is where the stack is
  const left = (st.x - p.x) * p.dz + (st.z - p.z) * -p.dx;
  return { m: best, toward: left >= 0 ? 1 : -1 };
}

/** Should the handcar be off the line, for a handcar at line metre m and the Mail's front at mailPos? */
export const handcarOff = (m: number, mailActive: boolean, mailPos: number) =>
  mailActive && mailPos > m - HANDCAR.warn && mailPos < m + HANDCAR.clear;

/** The handcar's state, stepped each frame with the clock and the Mail's (no allocation). */
export class HandcarDriver {
  /** line metre of its middle; 0 on the rails .. 1 set off; the beat's and the pump's phases (rad) */
  m: number; off = 0; beat = 0; pump = 0;
  private lastT = NaN;
  constructor(readonly home: number) { this.m = home; }
  update(t: number, mailActive: boolean, mailPos: number) {
    const want = handcarOff(this.m, mailActive, mailPos) ? 1 : 0;
    const dt = t - this.lastT;
    this.lastT = t;
    if (!(dt >= 0 && dt < 2)) { this.off = want; return; } // the first frame, a restart, a jump: no slide
    const on = 1 - this.off;
    if (want > this.off) this.off = Math.min(1, this.off + dt / HANDCAR.lift);
    else if (want < this.off) this.off = Math.max(0, this.off - dt / HANDCAR.lift);
    // it only rolls and pumps while it is on the rails
    if (this.off === 0) {
      this.beat += (dt * 2 * Math.PI) / HANDCAR.period;
      this.m = this.home + HANDCAR.beat * Math.sin(this.beat);
    }
    this.pump += dt * 2 * Math.PI * HANDCAR.rate * on;
  }
  /** the beam's angle now (rad): it settles level while the car is set off */
  angle() { return HANDCAR.swing * Math.sin(this.pump) * (1 - this.off); }
}
