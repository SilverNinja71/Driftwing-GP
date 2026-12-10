// Rome's street furniture as pure lists (CITY.md 7.2-7.3, 7.6): the lamp posts and their heads
// (from checkProps.ts, so check-world holds them), the furniture the placer searches ground for,
// the pictogram signs and the cats' perches. Pure TS (no three.js).

import type { Track } from '../../world/track';
import type { FixedProp, PropWant } from '../types';
import { hash2 } from '../../core/rng';
import { arches, inTunnelSpan, lampPosts, legal, palazzi, roadGap } from './checkProps';
import { CROWD_GROUPS, LANDMARKS_AT, TUNNEL, inside, landmarkAt } from './places';

export { lampPosts, lampHeads, LAMP } from './checkProps';

// ---------- where furniture never stands ----------

/** The white monument's steps and the piazza in front of them (CITY.md 7.2). */
export function inStepsZone(x: number, z: number, grow = 0): boolean {
  if (x >= -70 - grow && x <= 70 + grow && z >= 94 - grow && z <= 230 + grow) return true;
  return Math.abs(x) < 30 + grow && z >= 60 - grow && z <= 100 + grow;
}

/** The churches (their fronts and doors): the twin domes by the column, the church on the hill,
 *  the church on the Bocca piazza and the island's church. */
const CHURCHES = ['rome-lm-dome-loreto', 'rome-lm-dome-nome-maria', 'rome-lm-aracoeli', 'rome-lm-cosmedin', 'rome-lm-island'];
const CHURCH_AT = LANDMARKS_AT.filter((l) => CHURCHES.includes(l.kind));
/** metres kept round a church's footprint: its door and the steps before it */
const CHURCH_KEEP = 14;
export function atChurchDoor(x: number, z: number, grow = 0): boolean {
  for (const c of CHURCH_AT) if (inside(c, x, z, CHURCH_KEEP + grow)) return true;
  // the hill church's long stair, running west from its facade, and the ground at its foot
  return x >= -200 - grow && x <= -150 + grow && z >= 172 - grow && z <= 200 + grow;
}

/** Within the tunnel's cut (35 m either side of the line over the cut's span). */
export function inTunnelCut(t: Track, x: number, z: number, grow = 0): boolean {
  const c = t.def.id === 'rome-trionfi' ? TUNNEL.cut.trionfi : TUNNEL.cut.anello;
  const lim = (TUNNEL.cut.half + grow) ** 2;
  const i0 = Math.max(0, Math.floor(c.from / t.ds)), i1 = Math.min(t.n - 1, Math.ceil(c.to / t.ds));
  for (let i = i0; i <= i1; i++) {
    const dx = t.x[i] - x, dz = t.z[i] - z;
    if (dx * dx + dz * dz < lim) return true;
  }
  return false;
}

/** Beside the road from 30 m before the gate's kick to 40 m past its landing (the gap it flies). */
export function inGateGap(t: Track, x: number, z: number): boolean {
  const i = t.nearestGlobal(x, z);
  for (const g of t.gates) {
    const a = g.kickFrom - Math.round(30 / t.ds), b = g.land + Math.round(40 / t.ds);
    if (i >= a && i <= b) return true;
  }
  return false;
}

/** In a visible crowd's block, with 4 m round it (LANDMARKS 6.2). */
export function inCrowd(x: number, z: number, grow = 0): boolean {
  for (const c of CROWD_GROUPS) {
    // the block's long axis: its front (+z) faces (sin yaw, cos yaw), so the axis is (cos yaw, -sin yaw)
    const ax = Math.cos(c.yaw), az = -Math.sin(c.yaw);
    const dx = x - c.x, dz = z - c.z;
    const along = Math.abs(dx * ax + dz * az), across = Math.abs(-dx * az + dz * ax);
    if (along < c.len / 2 + 4 + grow && across < c.ranks + 4 + grow) return true;
  }
  return false;
}

/** Can furniture stand anywhere within `r` of (x, z)? */
export function furnitureFree(t: Track, x: number, z: number, r: number): boolean {
  if (inStepsZone(x, z, r) || atChurchDoor(x, z, r) || inTunnelCut(t, x, z, r) || inCrowd(x, z, r)) return false;
  if (inGateGap(t, x, z)) return false;
  if (landmarkAt(x, z, r + 1.5)) return false;
  // dry, and at street level (not at the foot of an embankment or on a quay's wall)
  const i = t.nearestGlobal(x, z);
  if (i < 0) return false;
  for (const [ox, oz] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) {
    const px = x + ox, pz = z + oz;
    const h = t.terrainHeight(px, pz);
    const w = t.def.land.waterAt(px, pz);
    if (w !== null && h < w + 0.5) return false;
    if (Math.abs(h - t.y[i]) > 1.5) return false;
  }
  return true;
}

// ---------- the wants ----------

/** Sizes the placer uses (kit.ts holds the same). */
const NASONE_R = 0.4, BOLLARD_R = 0.35;
/** furniture stands this far past the corridor's edge (the engine keeps 4.5 m plus the radius) */
const NASONE_OFF = 5.4, BOLLARD_OFF = 5.2;
const REACH = 3;

/** Bollard rows (paracarri) at piazza edges: near the row's middle (world) and how many. The row
 *  runs along the road on the side the point is on. */
const BOLLARD_ROWS: { x: number; z: number; n: number }[] = [
  { x: -48, z: 8, n: 10 }, // Piazza Venezia, west edge
  { x: 48, z: -6, n: 10 }, // Piazza Venezia, east edge
  { x: 486, z: 506, n: 8 }, // by the fountain's stump, south of the arena
  { x: 512, z: 543, n: 6 }, // the Arch's piazza
  { x: 808, z: 476, n: 12 }, // Piazza del Colosseo, east (Via Labicana's mouth)
  { x: 700, z: 610, n: 8 }, // Piazza del Colosseo, south-east
  { x: 456, z: 795, n: 8 }, // Porta Capena
  { x: -60, z: 612, n: 9 }, // the Bocca piazza, north edge
  { x: 186, z: 128, n: 7 }, // the start's piazza by the column
];

/** Clear of the palazzi and lamp posts by the placer's 1.5 m gap, anywhere within r. */
function clearOfFixed(fixed: FixedProp[], x: number, z: number, r: number) {
  for (const f of fixed) if (Math.hypot(f.x - x, f.z - z) < (f.radius ?? 0) + r + 1.6) return false;
  return true;
}

const sideOf = (t: Track, i: number, x: number, z: number) => ((x - t.x[i]) * t.rx[i] + (z - t.z[i]) * t.rz[i] >= 0 ? 1 : -1);

/** Nasoni every 80-120 m (nudged to the sharpest corner just ahead) and bollard rows at the piazza
 *  edges, for the placer to find ground for. Never on the corridor, in the gate's gap, in the
 *  tunnel's cut, on or before the monument's steps, at a church door or in a crowd. */
export function furnitureWants(t: Track): PropWant[] {
  const out: PropWant[] = [];
  const end = t.closed ? t.length - 40 : t.sAt(t.raceEnd) - 20;
  const look = Math.round(30 / t.ds);
  // the palazzi and lamp posts stand first: furniture finds the gaps between them
  const fixed = [...palazzi(t), ...lampPosts(t)];
  const free = (x: number, z: number, r: number) => clearOfFixed(fixed, x, z, r) && furnitureFree(t, x, z, r);
  // nasoni: one every 80-120 m, at the sharpest bend of the next 30 m that has room (a street corner)
  let k = 0;
  for (let s = 40; s < end; s += 80 + 40 * hash2(k * 17 + 3, 911), k++) {
    if (inTunnelSpan(t, s)) continue;
    const i0 = t.idx(Math.round(s / t.ds));
    const order: number[] = [];
    for (let j = 0; j <= look; j++) order.push(t.idx(i0 + j));
    order.sort((a, b) => Math.abs(t.curv[b]) - Math.abs(t.curv[a]));
    let placed = false;
    for (const i of order) {
      const outside = t.curv[i] > 0 ? -1 : 1; // the outside of the bend (+ curv turns right)
      const first = hash2(k, 4242) < 0.5 || Math.abs(t.curv[i]) > 0.004 ? outside : -outside;
      for (const sd of [first, -first]) {
        const o = t.halfW[i] + t.shoulder + NASONE_OFF + NASONE_R;
        const x = t.x[i] + t.rx[i] * o * sd, z = t.z[i] + t.rz[i] * o * sd;
        if (roadGap(t, x, z) < NASONE_OFF) continue;
        if (!free(x, z, REACH + NASONE_R)) continue;
        out.push({ kind: 'rome-nasone', at: [x, z], reach: REACH, ground: 'land', maxRoad: NASONE_OFF + REACH + 1, facing: 'road', level: 0.6 });
        placed = true;
        break;
      }
      if (placed) break;
    }
  }
  // bollard rows: one want per bollard, so they stand in a line
  for (const row of BOLLARD_ROWS) {
    const c = t.nearestGlobal(row.x, row.z);
    if (c < 0 || Math.hypot(t.x[c] - row.x, t.z[c] - row.z) > 40) continue;
    if (!t.closed && c > t.raceEnd) continue;
    const sd = sideOf(t, c, row.x, row.z);
    const step = Math.max(1, Math.round(2.4 / t.ds));
    for (let b = 0; b < row.n; b++) {
      const i = t.idx(Math.round(c + (b - (row.n - 1) / 2) * step));
      const o = t.halfW[i] + t.shoulder + BOLLARD_OFF + BOLLARD_R;
      const x = t.x[i] + t.rx[i] * o * sd, z = t.z[i] + t.rz[i] * o * sd;
      if (roadGap(t, x, z) < BOLLARD_OFF) continue;
      if (!free(x, z, 1 + BOLLARD_R)) continue;
      out.push({ kind: 'rome-bollard', at: [x, z], reach: 1, ground: 'land', maxRoad: BOLLARD_OFF + 2, facing: 'road', level: 0.6 });
    }
  }
  // what the earlier wants may take (their search reach round them), so the café sets and the
  // scooters keep the placer's gap from wherever those end up
  const taken: [number, number, number][] = out.map((w) => [w.at[0], w.at[1], (w.kind === 'rome-nasone' ? NASONE_R : BOLLARD_R) + w.reach]);
  // the arch props over the road stand first in the placer too (the cloths' poles reach 17.5 m)
  const spans = arches(t);
  const spot = (x: number, z: number, r: number) => {
    if (roadGap(t, x, z) < r + STREET_KEEP || !legal(t, x, z, r + 0.4, 3)) return false;
    if (!free(x, z, r + 0.5) || !clearOfFixed(spans, x, z, r + 0.5)) return false;
    // level under it (the placer's 0.6 m across the footprint)
    const hs = [t.terrainHeight(x, z), t.terrainHeight(x + r, z), t.terrainHeight(x - r, z), t.terrainHeight(x, z + r), t.terrainHeight(x, z - r)];
    if (Math.max(...hs) - Math.min(...hs) > 0.5) return false;
    for (const [tx, tz, tr] of taken) if (Math.hypot(tx - x, tz - z) < tr + r + 1.7) return false;
    return true;
  };
  out.push(...umbrellaWants(t, spot, taken));
  out.push(...scooterWants(t, spot, taken));
  return out;
}

// ---------- café umbrellas and scooters (CITY.md 7.2, Tier 1b) ----------

/** Sizes the placer uses (kit.ts holds the same). */
const UMBRELLA_R = 1.6, SCOOTER_R = 1.0;
/** metres past the corridor's edge a café set or a scooter keeps at least (the engine keeps 4.5 + r) */
const STREET_KEEP = 5.0;
/** centre to centre: the placer keeps its 1.5 m gap between any two props */
const UMBRELLA_STEP = 2 * UMBRELLA_R + 1.7, SCOOTER_STEP = 2 * SCOOTER_R + 1.7;

/** The café piazzas (CITY.md 7.2): Piazza Venezia's west side and the Ghetto's piazzas. Each is a
 *  centre the group gathers round (world), the most sets it takes and how far it may spread. */
export const CAFE_PIAZZAS: { name: string; x: number; z: number; n: number; spread: number }[] = [
  { name: 'Piazza Venezia, west', x: -96, z: 52, n: 8, spread: 22 },
  { name: 'Piazza Venezia, south-west', x: -74, z: -40, n: 6, spread: 20 },
  { name: 'the Ghetto, by the portico', x: -150, z: 226, n: 8, spread: 20 },
  { name: 'the Ghetto, the fountain piazza', x: -214, z: 266, n: 6, spread: 16 },
];

type SpotOk = (x: number, z: number, r: number) => boolean;

/** Café sets in groups of 4-10 round each café piazza: the free spots nearest its centre on a 2 m
 *  grid, each at least the placer's gap from the others. A piazza with room for fewer than 4 gets
 *  none. One want per set (reach 1), so the group keeps its shape. */
function umbrellaWants(t: Track, ok: SpotOk, taken: [number, number, number][]): PropWant[] {
  const out: PropWant[] = [];
  for (const p of CAFE_PIAZZAS) {
    const c = t.nearestGlobal(p.x, p.z);
    if (c < 0 || Math.hypot(t.x[c] - p.x, t.z[c] - p.z) > 60) continue;
    if (!t.closed && c > t.raceEnd) continue;
    const cand: [number, number, number][] = [];
    for (let gx = -p.spread; gx <= p.spread; gx += 2) for (let gz = -p.spread; gz <= p.spread; gz += 2) {
      const d = Math.hypot(gx, gz);
      if (d <= p.spread) cand.push([p.x + gx, p.z + gz, d]);
    }
    cand.sort((a, b) => a[2] - b[2]);
    const mine: [number, number][] = [];
    for (const [x, z] of cand) {
      if (mine.length >= Math.min(10, p.n)) break;
      if (mine.some(([mx, mz]) => Math.hypot(mx - x, mz - z) < UMBRELLA_STEP)) continue;
      if (!ok(x, z, UMBRELLA_R + 1)) continue;
      mine.push([x, z]);
    }
    if (mine.length < 4) continue;
    for (const [x, z] of mine) {
      taken.push([x, z, UMBRELLA_R + 1]);
      out.push({ kind: 'rome-umbrella', at: [x, z], reach: 1, ground: 'land', facing: 'road', level: 0.6 });
    }
  }
  return out;
}

/** Scooters in rows of 3-6 against the palazzi of the first row along the road: parked side by side
 *  beside the block's front corner, noses to the road, past the palazzo's check circle. About half
 *  the palazzi get a row (by hash). */
function scooterWants(t: Track, ok: SpotOk, taken: [number, number, number][]): PropWant[] {
  const out: PropWant[] = [];
  const pals = palazzi(t);
  for (const p of pals) {
    const r = p.radius ?? 13.6;
    if (roadGap(t, p.x, p.z) > r + 8) continue; // not the first row
    if (hash2(Math.round(p.x * 7), Math.round(p.z * 7) + 5) > 0.5) continue;
    const fx = Math.sin(p.rot), fz = Math.cos(p.rot), ax = Math.cos(p.rot), az = -Math.sin(p.rot);
    const side = hash2(Math.round(p.z * 5), Math.round(p.x * 5)) < 0.5 ? 1 : -1;
    let row: [number, number][] = [];
    for (const sd of [side, -side]) {
      for (const dz of [9, 11, 7]) {
        const u0 = Math.sqrt(Math.max(0, (r + SCOOTER_R + 3.3) ** 2 - dz * dz));
        const got: [number, number][] = [];
        for (let k = 0; k < 6; k++) {
          const u = (u0 + k * SCOOTER_STEP) * sd;
          const x = p.x + fx * dz + ax * u, z = p.z + fz * dz + az * u;
          if (pals.some((q) => q !== p && Math.hypot(q.x - x, q.z - z) < (q.radius ?? 13.6) + SCOOTER_R + 3.3)) break;
          if (!ok(x, z, SCOOTER_R + 1)) break;
          got.push([x, z]);
        }
        if (got.length > row.length) row = got;
        if (row.length >= 3) break;
      }
      if (row.length >= 3) break;
    }
    if (row.length < 3) continue;
    for (const [x, z] of row) {
      taken.push([x, z, SCOOTER_R + 1]);
      out.push({ kind: 'rome-scooter', at: [x, z], reach: 1, ground: 'land', facing: p.rot, level: 0.6 });
    }
  }
  return out;
}

// ---------- signs and cats (CITY.md 7.3, 7.6; Tier 1b) ----------

/** The pictograms, in `picture` order, and their colours (CITY.md 7.3). No lettering anywhere. */
export const PICTOGRAMS = [
  { name: 'cup', colour: '#fff0d8' },
  { name: 'fork and knife', colour: '#ff4a3a' },
  { name: 'cone', colour: '#ff7ab8' },
  { name: 'loaf', colour: '#ffb040' },
  { name: 'wine glass', colour: '#4aff9a' },
  { name: 'green cross', colour: '#3cff6a' },
] as const;

/** A sign panel: its size, its centre's height over the palazzo's base (just over a shop door's
 *  arch, under the ground floor's top at 4.4 m), how far out of the front it stands, where the
 *  front is (half the palazzo's 14.8 m depth, art/fabric.ts PALAZZO_DIMS) and the door's x (a third
 *  of the narrower variant's width). */
export const SIGN = { w: 0.84, h: 0.56, y: 4.02, out: 0.1, front: 7.4, door: 6.4, max: 24 };

export interface SignSpot { x: number; y: number; z: number; rot: number; picture: number }

/** Shop and café signs (CITY.md 7.3, ATMOSPHERE 9.3): a pictogram panel over a shop door of the
 *  palazzi in the first row along the road, facing the road. The west quarter's palazzi (Piazza
 *  Venezia's west side, the theatre's street, the Ghetto and the Forum Boarium) come first, then
 *  the rest by hash; at most 24, one per palazzo. */
export function signs(t: Track): SignSpot[] {
  const pals = palazzi(t).filter((p) => roadGap(t, p.x, p.z) < (p.radius ?? 13.6) + 8);
  const key = (p: FixedProp) => (p.x < 0 ? 0 : 1) + hash2(Math.round(p.x * 3), Math.round(p.z * 3) + 77);
  pals.sort((a, b) => key(a) - key(b));
  const out: SignSpot[] = [];
  for (const p of pals) {
    if (out.length >= SIGN.max) break;
    const h = hash2(Math.round(p.z * 3), Math.round(p.x * 3) + 41);
    const fx = Math.sin(p.rot), fz = Math.cos(p.rot), ax = Math.cos(p.rot), az = -Math.sin(p.rot);
    const u = h < 0.5 ? -SIGN.door : SIGN.door, f = SIGN.front + SIGN.out;
    out.push({
      x: p.x + fx * f + ax * u, y: (p.y ?? t.terrainHeight(p.x, p.z)) + SIGN.y, z: p.z + fz * f + az * u,
      rot: p.rot, picture: Math.floor(hash2(Math.round(p.x * 5), Math.round(p.z * 5) + 9) * PICTOGRAMS.length) % PICTOGRAMS.length,
    });
  }
  return out;
}

/** Where cats sit on the ruins (CITY.md 7.6): [x, z, yaw], each on a fallen block at the fora basins'
 *  edges or in the ruins by the theatre, at least 6 m from either route's corridor edge (and clear of
 *  the footprints, the steps, the church doors and the water). 24 of them. */
export const CAT_SPOTS: [number, number, number][] = [
  [262.0, 136.1, 0.19], // Fora of Augustus and Nerva
  [246.7, 106.3, 4.74], // Fora of Augustus and Nerva
  [343.5, 174.9, 2.54], // Fora of Augustus and Nerva
  [253.8, 96.3, 5.65], // Fora of Augustus and Nerva
  [258.4, 120.1, 2.76], // Fora of Augustus and Nerva
  [363.8, 176.2, 4.26], // Fora of Augustus and Nerva
  [273.3, 208.9, 2.59], // Forum of Caesar
  [193.4, 157.8, 5.93], // Forum of Caesar
  [264.5, 205.3, 5.67], // Forum of Caesar
  [204.4, 161.3, 5.60], // Forum of Caesar
  [187.4, 190.8, 0.14], // Forum of Caesar
  [173.9, 181.3, 2.66], // Forum of Caesar
  [217.7, 92.3, 4.71], // Trajan's Forum
  [204.6, 81.5, 0.38], // Trajan's Forum
  [184.6, 79.9, 5.72], // Trajan's Forum
  [195.1, 81.7, 2.90], // Trajan's Forum
  [171.3, 72.0, 1.90], // Trajan's Forum
  [143.2, 54.9, 5.71], // Trajan's Forum
  [-133.4, 383.4, 3.12], // theatre
  [-103.0, 295.4, 1.81], // theatre
  [-117.2, 391.5, 2.60], // theatre
  [-148.2, 300.3, 1.90], // theatre
  [-149.7, 315.5, 5.18], // theatre
  [-145.6, 382.7, 3.15], // theatre
];
