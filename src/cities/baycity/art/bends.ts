// Hydrangea Bends' dress and the parks' iron fences (CITY.md 8.4 and 7.1; LANDMARKS 6.1 and 6.3;
// Tier 1b), Lantern only (Fogline never comes within D0 of them).
//
// The Bends (Lantern 2,192-2,600, the garden block x 236-364, z -192 to -72): clipped hedges
// 0.9 x 1.1 m edging the beds along every leg; brick-capped retaining walls 0.6-1.4 m on the inside
// of each bend; pedestrian steps 2.4 m wide down both sides of the block (x 237.3-239.7 and
// 360.3-362.7: sloped flights painted with treads, about 30 triangles per 10 m of fall) with a
// hedge on the street side. Everything keeps the corridor + 4 m of both routes (12.35 m from the
// centreline on the legs, more on the widened bends): the steps are trimmed where a bend comes
// near, so their strips stay out of NO_SCATTER. One district, L0 within D0.
//
// The fences (iron, `bay-cut`'s railing cell): round Painted Row Park (the lawn south of Ridge
// Street, x -60 to 150, z -60 to 40, inset 2 m, a gate in each side) and the Old Reservoir's lawn
// (behind the crowd by the gatehouse, z -22, its sides down to a front rail 2.5 m outside the rim;
// the gatehouse is left open and nothing comes within 13.1 m of the glide line, the coping's gap).

import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { Kit, type V3 } from './kit';
import { ATLAS_CELL } from './atlas';
import { D0, type DistrictDef } from './district';
import { corridors } from './corridor';
import { keepOutChecks } from '../lots';
import { lampPosts } from '../lamps';
import { GRID_HOLES } from '../region';
import { RESERVOIR, glideLineDistance } from './heights';

export const BENDS = { from: 2180, to: 2612, block: GRID_HOLES[0], stepX: [238.5, 361.5], stepW: 2.4 };
export const HEDGE = { w: 0.9, h: 1.1, colour: '#7a9a58' };
export const WALL = { min: 0.6, max: 1.4, t: 0.45, cap: 0.12, body: '#b3a58c', capColour: '#9a5040' };
export const STEPS = { colour: '#a39d94', cheek: '#b8b0a2', seg: 3 };
export const FENCE = { h: 1.2, colour: '#2f3438', seg: 3, gate: 3.2 };
/** Painted Row Park's fence line (the park's hole inset 2 m) and the reservoir lawn's. */
export const PARK_FENCE = { x0: -58, x1: 148, z0: -58, z1: 38 };
export const LAWN_FENCE = { x0: -234, x1: -156, back: -22, rimOut: 2.5, gatehouse: [-201, -189] as [number, number] };

type Ground = (x: number, z: number) => number;
/** A run of points along the ground (x, z), each with its own extra height (walls). */
type Run = [number, number][];

const inBlock = (x: number, z: number, pad = 0) => {
  const b = BENDS.block;
  return x > b.x0 + pad && x < b.x1 - pad && z > b.z0 + pad && z < b.z1 - pad;
};

/** Whether a point is free for the dress: the corridor + 4 m of both routes plus `half` (the
 *  part's half-width), off the check entries (crowd stands too) and 1.2 m off lamp posts. */
function freeFor(t: Track) {
  const C = corridors(t);
  const checks = keepOutChecks();
  const posts = lampPosts(t);
  return (x: number, z: number, half: number) => {
    if (C.margin(x, z) < half) return false;
    for (const c of checks) if (Math.hypot(c.x - x, c.z - z) < c.r + half) return false;
    for (const p of posts) if (Math.hypot(p.x - x, p.z - z) < (p.radius ?? 0.3) + half + 1.2) return false;
    return true;
  };
}

/** The Bends' hedge and wall lines: both sides of the route through the block, at the corridor
 *  + 4 m plus the part's half-width; the inside of a bend gets a wall, the rest hedges. */
export function bendLines(t: Track): { hedges: Run[]; walls: Run[] } {
  const free = freeFor(t);
  const hedges: Run[] = [], walls: Run[] = [];
  for (const side of [-1, 1] as const) {
    let cur: Run | null = null, curWall = false;
    const flush = () => { if (cur && cur.length >= 3) (curWall ? walls : hedges).push(cur); cur = null; };
    for (let s = BENDS.from; s <= BENDS.to; s += 1) {
      const i = Math.round(s / t.ds) % t.n;
      // the inside of a bend: the side the road's points 16 m either way lean to
      const a = (i - 8 + t.n) % t.n, b = (i + 8) % t.n;
      const lean = ((t.x[a] + t.x[b]) / 2 - t.x[i]) * t.rx[i] + ((t.z[a] + t.z[b]) / 2 - t.z[i]) * t.rz[i];
      const wall = Math.abs(lean) > 0.6 && Math.sign(lean) === side;
      const half = wall ? (WALL.t + 0.12) / 2 : HEDGE.w / 2;
      const off = t.halfW[i] + t.shoulder + 4 + half + 0.15;
      const x = t.x[i] + t.rx[i] * side * off, z = t.z[i] + t.rz[i] * side * off;
      const ok = inBlock(x, z, half) && free(x, z, half);
      if (!ok || (cur && wall !== curWall)) flush();
      if (!ok) continue;
      if (cur && cur.length) {
        const [px, pz] = cur[cur.length - 1];
        if (Math.hypot(px - x, pz - z) > 3) flush();
      }
      if (!cur) { cur = []; curWall = wall; }
      // thin the run: a point every ~3 m, its last point always the latest
      if (cur.length >= 2) {
        const [qx, qz] = cur[cur.length - 2];
        if (Math.hypot(qx - x, qz - z) < 2.8) { cur[cur.length - 1] = [x, z]; continue; }
      }
      cur.push([x, z]);
    }
    flush();
  }
  return { hedges, walls };
}

/** The steps' runs down both sides of the block: z ranges where the whole 2.4 m flight (and its
 *  hedge on the street side) keeps the corridor + 4 m. */
export function stepRuns(t: Track): { x: number; z0: number; z1: number }[] {
  const free = freeFor(t);
  const out: { x: number; z0: number; z1: number }[] = [];
  const b = BENDS.block;
  for (const x of BENDS.stepX) {
    const inner = x < 300 ? 1 : -1; // the hedge's side (toward the street)
    let start: number | null = null, last = 0;
    for (let z = b.z1 - 1; z >= b.z0 + 1; z -= 0.5) {
      const ok = [-BENDS.stepW / 2, BENDS.stepW / 2].every((dx) => free(x + dx, z, 0.05)) && free(x + inner * (BENDS.stepW / 2 + 0.6), z, HEDGE.w / 2);
      if (ok) { if (start === null) start = z; last = z; }
      if ((!ok || z - 0.5 < b.z0 + 1) && start !== null) {
        if (start - last >= 4) out.push({ x, z0: start, z1: last });
        start = null;
      }
    }
  }
  return out;
}

/** A hedge (or a wall body) along a run: outer, top and inner faces (and the ends), on the ground. */
function strip(k: Kit, run: Run, g: Ground, w: number, height: (x: number, z: number, i: number) => number, base = -0.25, ends = true) {
  const st: { l: V3; r: V3; L: V3; R: V3 }[] = [];
  for (let i = 0; i < run.length; i++) {
    const [x, z] = run[i];
    const [ax, az] = run[Math.max(0, i - 1)], [bx, bz] = run[Math.min(run.length - 1, i + 1)];
    let dx = bx - ax, dz = bz - az;
    const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
    const rx = dz, rz = -dx; // the right of the run's heading
    const y = g(x, z), h = height(x, z, i);
    st.push({
      l: [x - rx * w / 2, y + base, z - rz * w / 2], r: [x + rx * w / 2, y + base, z + rz * w / 2],
      L: [x - rx * w / 2, y + h, z - rz * w / 2], R: [x + rx * w / 2, y + h, z + rz * w / 2],
    });
  }
  for (let i = 0; i + 1 < st.length; i++) {
    const a = st[i], b = st[i + 1];
    k.quad(a.r, b.r, b.R, a.R); // right face
    k.quad(b.l, a.l, a.L, b.L); // left face
    k.quad(a.R, b.R, b.L, a.L); // top
  }
  if (ends && st.length > 1) {
    const a = st[0], b = st[st.length - 1];
    k.quad(a.l, a.r, a.R, a.L);
    k.quad(b.r, b.l, b.L, b.R);
  }
}

/** A retaining wall's height at a point: 0.6 m where the bed is level with the street side, up to
 *  1.4 m where the ground falls across it. */
function wallHeight(g: Ground, run: Run) {
  return (x: number, z: number, i: number) => {
    const [ax, az] = run[Math.max(0, i - 1)], [bx, bz] = run[Math.min(run.length - 1, i + 1)];
    let dx = bx - ax, dz = bz - az;
    const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
    const fall = Math.abs(g(x + dz * 2, z - dx * 2) - g(x - dz * 2, z + dx * 2));
    return Math.min(WALL.max, Math.max(WALL.min, 0.6 + fall * 0.5));
  };
}

/** The Bends' geometry (L0): hedges, walls and steps on the track's ground. */
export function bendsKit(t: Track): Kit {
  const k = new Kit();
  const g: Ground = (x, z) => t.terrainHeight(x, z);
  const { hedges, walls } = bendLines(t);
  k.paint(ATLAS_CELL.hedge, HEDGE.colour);
  for (const run of hedges) strip(k, run, g, HEDGE.w, () => HEDGE.h);
  for (const run of walls) {
    const h = wallHeight(g, run);
    k.paint(ATLAS_CELL.stone, WALL.body);
    strip(k, run, g, WALL.t, h, -0.3);
    k.paint(ATLAS_CELL.brick, WALL.capColour);
    strip(k, run, g, WALL.t + 0.12, (x, z, i) => h(x, z, i) + WALL.cap, 0, true);
  }
  // the steps: sloped flights (the stoop cell's treads run across them) with low cheeks, and a
  // hedge on the street side
  for (const r of stepRuns(t)) {
    const n = Math.max(1, Math.round((r.z0 - r.z1) / STEPS.seg));
    const hw = BENDS.stepW / 2;
    const pts: { z: number; y: number }[] = [];
    for (let j = 0; j <= n; j++) {
      const z = r.z0 + ((r.z1 - r.z0) * j) / n;
      pts.push({ z, y: Math.max(g(r.x - hw, z), g(r.x + hw, z)) + 0.12 });
    }
    k.paint(ATLAS_CELL.stoop, STEPS.colour);
    for (let j = 0; j < n; j++) {
      const a = pts[j], b = pts[j + 1];
      k.quad([r.x - hw, a.y, a.z], [r.x + hw, a.y, a.z], [r.x + hw, b.y, b.z], [r.x - hw, b.y, b.z]);
    }
    k.paint(ATLAS_CELL.stone, STEPS.cheek);
    for (let j = 0; j < n; j++) {
      const a = pts[j], b = pts[j + 1];
      for (const sx of [-1, 1]) {
        const x = r.x + sx * (hw + 0.1);
        const ga = g(x, a.z) - 0.3, gb = g(x, b.z) - 0.3;
        if (sx > 0) k.quad([x, ga, a.z], [x, gb, b.z], [x, b.y + 0.2, b.z], [x, a.y + 0.2, a.z]);
        else k.quad([x, gb, b.z], [x, ga, a.z], [x, a.y + 0.2, a.z], [x, b.y + 0.2, b.z]);
      }
    }
    const inner = r.x < 300 ? 1 : -1, hx = r.x + inner * (hw + 0.6);
    const run: Run = pts.map((p) => [hx, p.z]);
    k.paint(ATLAS_CELL.hedge, HEDGE.colour);
    strip(k, run, g, HEDGE.w, () => HEDGE.h);
  }
  return k;
}

// ------------------------------------------------------------------------------------ fences

/** Fence lines as polylines (x, z), gates left open. */
export function fenceLines(): { park: Run[]; lawn: Run[] } {
  const P = PARK_FENCE, gate = FENCE.gate / 2;
  const mx = (P.x0 + P.x1) / 2, mz = (P.z0 + P.z1) / 2;
  const park: Run[] = [
    [[P.x0, P.z0], [mx - gate, P.z0]], [[mx + gate, P.z0], [P.x1, P.z0]],
    [[P.x1, P.z0], [P.x1, mz - gate]], [[P.x1, mz + gate], [P.x1, P.z1]],
    [[P.x1, P.z1], [mx + gate, P.z1]], [[mx - gate, P.z1], [P.x0, P.z1]],
    [[P.x0, P.z1], [P.x0, mz + gate]], [[P.x0, mz - gate], [P.x0, P.z0]],
  ];
  // the reservoir's lawn: the back behind the crowd, the sides, and a front rail outside the rim
  const W = LAWN_FENCE, R = RESERVOIR;
  const rimZ = (x: number) => R.z + (R.rz + W.rimOut) * Math.sqrt(Math.max(0, 1 - ((x - R.x) / (R.rx + W.rimOut)) ** 2));
  const lx = (W.x0 + W.x1) / 2;
  const lawn: Run[] = [
    [[W.x0, W.back], [lx - gate, W.back]], [[lx + gate, W.back], [W.x1, W.back]],
    [[W.x0, rimZ(W.x0)], [W.x0, W.back]], [[W.x1, W.back], [W.x1, rimZ(W.x1)]],
  ];
  for (const [a, b] of [[W.x0, W.gatehouse[0]], [W.gatehouse[1], W.x1]]) {
    const run: Run = [];
    const n = Math.ceil((b - a) / 2);
    for (let j = 0; j <= n; j++) { const x = a + ((b - a) * j) / n; run.push([x, rimZ(x)]); }
    lawn.push(run);
  }
  return { park, lawn };
}

/** The fences' geometry: railing cards 1.2 m tall, cut every ~3 m to follow the ground, the parts
 *  that would come within the corridor + 4 m or 13.1 m of the reservoir's glide left out. */
export function fenceKit(t: Track): Kit {
  const k = new Kit();
  const C = corridors(t);
  k.paint(ATLAS_CELL.railing, FENCE.colour);
  const { park, lawn } = fenceLines();
  for (const run of [...park, ...lawn]) {
    for (let i = 0; i + 1 < run.length; i++) {
      const [ax, az] = run[i], [bx, bz] = run[i + 1];
      const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / FENCE.seg));
      for (let j = 0; j < n; j++) {
        const x0 = ax + ((bx - ax) * j) / n, z0 = az + ((bz - az) * j) / n, x1 = ax + ((bx - ax) * (j + 1)) / n, z1 = az + ((bz - az) * (j + 1)) / n;
        if (C.margin(x0, z0) < 0.1 || C.margin(x1, z1) < 0.1) continue;
        if (glideLineDistance(x0, z0) < RESERVOIR.gapHalf + 0.5 || glideLineDistance(x1, z1) < RESERVOIR.gapHalf + 0.5) continue;
        const y0 = t.terrainHeight(x0, z0), y1 = t.terrainHeight(x1, z1);
        k.card([x0, y0 + FENCE.h / 2 - 0.05, z0], [x1, y1 + FENCE.h / 2 - 0.05, z1], FENCE.h, [0, 1, 0]);
      }
    }
  }
  return k;
}

/** Lantern's Tier 1b dress: the Bends (solid) and the fences (cut), each a district at L0 within D0. */
export function bendsDefs(track: Track): DistrictDef[] {
  if (track.def.id !== 'baycity-lantern') return [];
  const b = BENDS.block;
  const bends = bendsKit(track).build();
  const out: DistrictDef[] = [{
    name: 'bends', centre: [(b.x0 + b.x1) / 2, 72, (b.z0 + b.z1) / 2], radius: 85,
    lods: [{ solid: bends }], near: (p) => [D0[p.name]], shadows: 'never',
  }];
  // both fences in one cut district (a single draw within reach of either)
  const fk = fenceKit(track).build();
  const P = PARK_FENCE, W = LAWN_FENCE;
  out.push({
    name: 'fences', centre: [((P.x0 + P.x1) / 2 + (W.x0 + W.x1) / 2) / 2, 62, ((P.z0 + P.z1) / 2 + W.back) / 2], radius: 190,
    lods: [{ cut: fk }], near: (p) => [D0[p.name]], shadows: 'never',
  });
  return out;
}

/** The Bends and the fences: landmarkExtras builds their districts (from bendsDefs), nothing here. */
export function bendsExtras(_track: Track, _ctx: ExtrasContext): CityExtra[] {
  return [];
}
