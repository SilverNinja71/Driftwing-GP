// Venice's waterfront layout (CITY.md §9): the quay walls' lines (from region.ts's quayEdges, moved
// out to the engine fill's edge where the road runs along the water, §3.5), the mooring groups,
// paline, bollards and the causeway's bricole, the bridge dress for every dressed span, the
// footbridges over the rii, the static boats and the movers' paths. Everything that stands up keeps
// 12.6 m from the Volo's lines; the walls are ground-level dress and run on under them. The pontoons (kind `pontoon`, `water: true`) are the only props it registers.
// Pure TS (no three.js). The art in art/waterfront/ draws what this file lays out.

import type { Track } from '../../world/track';
import type { FixedProp, PropWant } from '../types';
import type { ClearItem } from './checks';
import { CLEAR, LM, QUAY_Y, VOLO_LINES, inLm, voloDist } from './places';
import { GRAND, RII, inCanal, isWater, naturalHeight, type Canal } from './region';
import { routeQuayEdges } from './routes';

/** Kinds the waterfront adds to kit.props.sizes (the pontoon is a check-only kind in checks.ts). */
export const WATERFRONT_SIZES: Record<string, { radius: number; height: number }> = {};

/** Venice places no searched props on the water. */
export function waterfrontWants(_track: Track): PropWant[] {
  return [];
}

// ---------- helpers ----------

/** Nearest distance from (x, z) to any Volo line. */
export function glideDist(x: number, z: number): number {
  let d = Infinity;
  for (const l of VOLO_LINES) d = Math.min(d, voloDist(l, x, z));
  return d;
}

/** A small deterministic hash in 0..1. */
export function hash2(x: number, z: number): number {
  const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453;
  return s - Math.floor(s);
}

/** Distance from (x, z) to the route's centre line, the sample and the corridor's half width there. */
function roadNear(track: Track, x: number, z: number) {
  const i = track.nearestGlobal(x, z);
  if (i < 0) return { i: 0, d: Infinity, edge: 9.6 };
  const p = track.project(x, z, i);
  const cx = track.x[p.a] + (track.x[p.b] - track.x[p.a]) * p.f, cz = track.z[p.a] + (track.z[p.b] - track.z[p.a]) * p.f;
  return { i, d: Math.max(Math.abs(p.lat), Math.hypot(x - cx, z - cz)), edge: track.halfW[i] + track.shoulder };
}

const water = (x: number, z: number) => isWater(x, z);

// ---------- quay walls (CITY.md §3.5, §9.1) ----------

/** One point of a wall's face: position, the unit normal towards the water, the coping's height,
 *  the paving's length back towards the land (to the corridor edge beside the road), and whether the
 *  face was moved out to the engine fill's edge. */
export interface QuayPt { x: number; z: number; nx: number; nz: number; top: number; pave: number; road: boolean }
/** A run of wall, and whether its water is a rio (moorings go on rii only). */
export interface QuayLine { pts: QuayPt[]; rio: boolean }

/** The wall's foot (solid from here to the coping, CITY.md §3.5) and the paving's land-side length. */
export const WALL_FOOT = -4.5;
export const PAVE = 6.5;
/** The engine fill beside the road keeps terrainHeight above 0 out to about 13 m: how far to look. */
const FILL_REACH = 16;

export interface Waterfront {
  quays: QuayLine[];
  moorings: Mooring[];
  bollards: { x: number; y: number; z: number }[];
  bricole: Bricola[];
  spans: SpanDress[];
  footbridges: Footbridge[];
  boats: Boat[];
  movers: MoverPath[];
  viaduct: { x: number; z: number; y: number; yaw: number }[];
}

const cache = new WeakMap<Track, Waterfront>();

/** Everything this file lays out for a route (computed once per track). */
export function waterfront(track: Track): Waterfront {
  let w = cache.get(track);
  if (!w) {
    const spans = spanDress(track);
    const footbridges = footbridgesFor(track);
    const quays = quayLines(track);
    const boats = staticBoats();
    w = {
      quays, spans, footbridges, boats,
      moorings: mooringsFor(track, quays, footbridges, boats),
      bollards: bollardsFor(track, quays),
      bricole: bricoleFor(track),
      movers: moverPaths(track, footbridges),
      viaduct: viaductFor(track),
    };
    cache.set(track, w);
  }
  return w;
}

/** Resample a quay edge: 2 m pieces within 40 m of the road (the fill rule needs them), 16 m elsewhere. */
function resample(track: Track, pts: [number, number][], closed: boolean): [number, number][] {
  const out: [number, number][] = [];
  const n = pts.length, segs = closed ? n : n - 1;
  for (let k = 0; k < segs; k++) {
    const [ax, az] = pts[k], [bx, bz] = pts[(k + 1) % n];
    const len = Math.hypot(bx - ax, bz - az);
    const near = Math.min(roadNear(track, ax, az).d, roadNear(track, bx, bz).d, roadNear(track, (ax + bx) / 2, (az + bz) / 2).d) < 40 + len / 2;
    const step = near ? 2 : 16;
    const m = Math.max(1, Math.ceil(len / step));
    for (let j = 0; j < m; j++) out.push([ax + ((bx - ax) * j) / m, az + ((bz - az) * j) / m]);
  }
  if (!closed) out.push(pts[n - 1]);
  return out;
}

/** The wall runs for this route: within 720 m of it, the face moved out where the road's fill
 *  holds the ground above water, cut only where it would run into the corridor off a bridge. Under
 *  the Volo too: walls are ground-level dress, exempt from the 12.6 m glide rule. */
export function quayLines(track: Track): QuayLine[] {
  const out: QuayLine[] = [];
  for (const e of routeQuayEdges()) {
    const pts = resample(track, e.pts, e.closed);
    const n = pts.length;
    let run: QuayPt[] = [];
    let rioVotes = 0;
    const flush = () => {
      if (run.length >= 2) out.push({ pts: run, rio: rioVotes > run.length / 2 });
      run = []; rioVotes = 0;
    };
    for (let k = 0; k < n; k++) {
      const [x, z] = pts[k];
      const a = pts[e.closed ? (k - 1 + n) % n : Math.max(0, k - 1)], b = pts[e.closed ? (k + 1) % n : Math.min(n - 1, k + 1)];
      const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
      // land on the left of travel, water on the right: (-dz, dx)
      const nx = -dz / l, nz = dx / l;
      const rn = roadNear(track, x, z);
      if (rn.d > 720) { flush(); continue; }
      let fx = x, fz = z, road = false;
      const bridge = track.bridge[rn.i] === 1;
      if (!bridge && rn.d < rn.edge + FILL_REACH && track.terrainHeight(x, z, rn.i) >= 0) {
        // §3.5: the face stands 0.3 m beyond where the fill first drops below the water (also where
        // the region's edge lies inside the corridor, as on the widened Molo)
        let t = 0;
        // inside the corridor only where the water lies beside the road, not ahead of it
        const across = Math.abs(nx * track.tx[rn.i] + nz * track.tz[rn.i]) < 0.5;
        if (rn.d < rn.edge && !across) { flush(); continue; }
        const maxT = rn.d < rn.edge ? 16 : 10;
        while (t < maxT && track.terrainHeight(x + nx * t, z + nz * t, rn.i) >= 0) t += 0.25;
        fx = x + nx * (t + 0.3); fz = z + nz * (t + 0.3); road = true;
        // a face that would stand on the asphalt itself is no wall
        if (roadNear(track, fx, fz).d < track.halfW[rn.i]) { flush(); continue; }
      } else if (!bridge && rn.d < rn.edge) { flush(); continue; }
      const landTop = Math.max(QUAY_Y, naturalHeight(x - nx * 1.5, z - nz * 1.5)) + 0.08;
      let pave = PAVE;
      const rf = road ? roadNear(track, fx, fz) : rn;
      if (rf.d - rf.edge < PAVE + 8) pave = Math.max(0, Math.min(road ? 14 : PAVE, rf.d - rf.edge - 0.1));
      // no Volo cut: the walls, coping and paving are ground-level road dress (top at the quay,
      // never above the road), so they run on under the glide lines (the city lead's M2 decision)
      let top = landTop;
      if (road) top = Math.max(top, track.terrainHeight(fx - nx * 0.6, fz - nz * 0.6, rn.i) + 0.05);
      const c = inCanal(x + nx * 3, z + nz * 3);
      if (c && c !== GRAND.id) rioVotes++;
      run.push({ x: fx, z: fz, nx, nz, top, pave, road });
    }
    flush();
  }
  return out;
}

// ---------- mooring groups, paline, bollards, bricole (CITY.md §9.1, ATMOSPHERE §3.4) ----------

/** A mooring group: three oak piles at (x, z) and a moored work boat alongside at (bx, bz), yaw
 *  along the quay, with a striped palina in one group in three (0 none, 1 red, 2 blue). */
export interface Mooring { x: number; z: number; yaw: number; bx: number; bz: number; boat: 'sandolo' | 'topo'; paint: number; palina: 0 | 1 | 2 }
export const MOORING_EVERY = 13;
/** Moorings line the rii within this distance of the route: about 471 groups across both routes. */
export const MOORING_REACH = 170;
/** the piles' and the boat's distance out from the face (m): the boat lies within 4 m of the quay */
const PILE_OUT = 1.8, BOAT_OUT = 3.0;

function mooringsFor(track: Track, quays: QuayLine[], feet: Footbridge[], boats: Boat[]): Mooring[] {
  const out: Mooring[] = [];
  for (const q of quays) {
    if (!q.rio) continue;
    let acc = MOORING_EVERY / 2;
    for (let k = 1; k < q.pts.length; k++) {
      const a = q.pts[k - 1], b = q.pts[k];
      const len = Math.hypot(b.x - a.x, b.z - a.z);
      let t = MOORING_EVERY - acc;
      while (t <= len) {
        const f = t / len;
        const x = a.x + (b.x - a.x) * f, z = a.z + (b.z - a.z) * f;
        const m = mooringAt(track, x, z, a.nx, a.nz, Math.atan2(-(b.z - a.z), b.x - a.x), feet, boats, out.length);
        if (m) out.push(m);
        t += MOORING_EVERY;
      }
      acc = (acc + len) % MOORING_EVERY;
    }
  }
  return out;
}

function mooringAt(track: Track, x: number, z: number, nx: number, nz: number, yaw: number, feet: Footbridge[], boats: Boat[], k: number): Mooring | null {
  const px = x + nx * PILE_OUT, pz = z + nz * PILE_OUT;
  const bx = x + nx * BOAT_OUT, bz = z + nz * BOAT_OUT;
  // the rio carries on beyond the boat, and the boat's ends are on water
  if (!water(x + nx * 5.5, z + nz * 5.5) || !water(px, pz)) return null;
  const cx = Math.cos(yaw), cz = -Math.sin(yaw);
  if (!water(bx + cx * 4, bz + cz * 4) || !water(bx - cx * 4, bz - cz * 4)) return null;
  const rn = roadNear(track, bx, bz);
  if (rn.d - rn.edge < 8 || rn.d > MOORING_REACH) return null;
  if (glideDist(bx, bz) < CLEAR.glide + 5) return null;
  if (feet.some((f) => Math.hypot(f.x - bx, f.z - bz) < f.span / 2 + 9)) return null;
  if (boats.some((b) => Math.hypot(b.x - bx, b.z - bz) < b.half + 8)) return null;
  if (inLm(LM.AS, bx, bz, 4)) return null;
  const h = hash2(x, z);
  return {
    x: px, z: pz, yaw, bx, bz, boat: h < 0.6 ? 'sandolo' : 'topo', paint: Math.floor(hash2(z, x) * 3),
    palina: k % 3 === 1 ? (h < 0.5 ? 1 : 2) : 0,
  };
}

/** Istrian bollards every 12 m along the quays within 80 m of the road (road dress). */
function bollardsFor(track: Track, quays: QuayLine[]) {
  const out: { x: number; y: number; z: number }[] = [];
  for (const q of quays) {
    let acc = 0;
    for (let k = 1; k < q.pts.length; k++) {
      const a = q.pts[k - 1], b = q.pts[k];
      const len = Math.hypot(b.x - a.x, b.z - a.z);
      let t = 12 - acc;
      while (t <= len) {
        const f = t / len;
        const x = a.x + (b.x - a.x) * f - a.nx * 0.45, z = a.z + (b.z - a.z) * f - a.nz * 0.45;
        const rn = roadNear(track, x, z);
        if (rn.d < 80 && rn.d - rn.edge > 0.6 && glideDist(x, z) >= CLEAR.glide + 0.5) out.push({ x, y: a.top + (b.top - a.top) * f, z });
        t += 12;
      }
      acc = (acc + len) % 12;
    }
  }
  return out;
}

/** A bricola: a 6 m three-pile cluster marking the causeway's channel, some with a cormorant. */
export interface Bricola { x: number; z: number; yaw: number; cormorant: boolean }

const CAUSEWAY = 'venice-causeway-arcade';
const dressed = (track: Track) => track.def.dressedSpans ?? [];

function bricoleFor(track: Track): Bricola[] {
  const out: Bricola[] = [];
  for (const d of dressed(track)) {
    if (d.dress !== CAUSEWAY) continue;
    for (let s = d.from + 12; s <= d.to - 12; s += 25) {
      const i = Math.round(s / track.ds);
      for (const side of [-1, 1]) {
        const p = track.pointAt(i, side * 45);
        if (!water(p.x, p.z) || !water(p.x + 4, p.z) || !water(p.x - 4, p.z)) continue;
        if (glideDist(p.x, p.z) < CLEAR.glide + 2) continue;
        out.push({ x: p.x, z: p.z, yaw: hash2(p.x, p.z) * 6.28, cormorant: false });
      }
    }
    // six carry a static cormorant, spread along the line
    for (let j = 0; j < 6 && out.length; j++) out[Math.floor(((j + 0.5) * out.length) / 6)].cormorant = true;
  }
  return out;
}

// ---------- bridges (CITY.md §9.2) ----------

/** One dressed span: the samples it covers, its crest (ic), the water under it as road metres
 *  either side of the crest (uA < 0 < uB), the face's half width, and the arch's springing and
 *  crown heights. The causeway arcade has no arch of its own: it lists its units' samples. */
export interface SpanDress {
  dress: string; from: number; to: number; i0: number; i1: number; ic: number;
  uA: number; uB: number; half: number; spring: number; crown: number;
  units: number[];
}

/** R2's clear height under its arch (CITY.md §9.2). */
export const R2_CLEAR = 6.5;
/** The Ponte Grande's face (and shops) reach this far from the centre line: PG is 30 m across. */
export const PG_HALF = 15;

function spanDress(track: Track): SpanDress[] {
  const out: SpanDress[] = [];
  const land = track.def.land;
  // dressed spans may lie on an open route's run-off, past the race end
  const last = track.n - 1;
  for (const d of dressed(track)) {
    const i0 = Math.max(0, Math.round(d.from / track.ds)), i1 = Math.min(last, Math.round(d.to / track.ds));
    const edge = track.halfW[i0] + track.shoulder;
    if (d.dress === CAUSEWAY) {
      const units: number[] = [];
      for (let s = d.from + 4; s <= d.to - 4; s += 8) {
        const i = Math.round(s / track.ds);
        if (track.bridge[i]) units.push(i);
      }
      out.push({ dress: d.dress, from: d.from, to: d.to, i0, i1, ic: (i0 + i1) >> 1, uA: 0, uB: 0, half: edge + 0.05, spring: 0, crown: 0, units });
      continue;
    }
    let ic = i0;
    for (let i = i0; i <= i1; i++) if (track.y[i] > track.y[ic] + 1e-3) ic = i;
    if (track.y[ic] - track.y[i0] < 0.05) ic = (i0 + i1) >> 1;
    // the water under the centre line, either side of the crest
    let a = ic, b = ic;
    while (a > i0 - 10 && a > 0 && land.height(track.x[a - 1], track.z[a - 1]) < 0) a--;
    while (b < i1 + 10 && b < last && land.height(track.x[b + 1], track.z[b + 1]) < 0) b++;
    const uA = (a - ic) * track.ds - 0.5, uB = (b - ic) * track.ds + 0.5;
    const pg = d.dress === 'venice-ponte-grande';
    const legno = d.dress === 'venice-timber-bridge';
    const crown = pg ? Math.max(R2_CLEAR, track.y[ic] - 1.0) : track.y[ic] - (legno ? 1.4 : 1.35);
    out.push({ dress: d.dress, from: d.from, to: d.to, i0, i1, ic, uA, uB, half: pg ? PG_HALF : edge + 0.05, spring: pg ? 0.6 : 0.35, crown, units: [] });
  }
  return out;
}

/** The arch's intrados height at u road metres from the crest (a segmental arc through the
 *  springings at uA and uB and the crown), or null outside the water. */
export function archY(s: SpanDress, u: number): number | null {
  if (u <= s.uA || u >= s.uB) return null;
  const c = (s.uA + s.uB) / 2, L = (s.uB - s.uA) / 2, h = Math.max(0.2, s.crown - s.spring);
  const R = (L * L + h * h) / (2 * h);
  const x = u - c;
  return s.spring + Math.sqrt(Math.max(0, R * R - x * x)) - (R - h);
}

/** A footbridge over a rio: centre, yaw of its axis (across the rio), span (the water), width, crest. */
export interface Footbridge { x: number; z: number; yaw: number; span: number; width: number; crest: number }

/** The footbridge's crest (m above the water) and its ramps onto each quay (m). */
export const FOOT_CREST = 3.3, FOOT_RAMP = 2.5;

function canalPoints(c: Canal, step: number) {
  const out: { x: number; z: number; tx: number; tz: number; hw: number }[] = [];
  for (let k = 1; k < c.pts.length; k++) {
    const [ax, az, aw] = c.pts[k - 1], [bx, bz, bw] = c.pts[k];
    const len = Math.hypot(bx - ax, bz - az), m = Math.max(1, Math.round(len / step));
    for (let j = 0; j < m; j++) {
      const f = j / m;
      out.push({ x: ax + (bx - ax) * f, z: az + (bz - az) * f, tx: (bx - ax) / len, tz: (bz - az) / len, hw: aw + (bw - aw) * f });
    }
  }
  return out;
}

function footbridgesFor(track: Track): Footbridge[] {
  const out: Footbridge[] = [];
  for (const c of RII) {
    let since = 60;
    for (const p of canalPoints(c, 6)) {
      since += 6;
      if (since < 90) continue;
      const rn = roadNear(track, p.x, p.z);
      if (rn.d - rn.edge < 25 || rn.d > 360) continue;
      if (glideDist(p.x, p.z) < CLEAR.glide + p.hw + 6) continue;
      const nx = -p.tz, nz = p.tx;
      const reach = p.hw + FOOT_RAMP;
      // both ends on the quay, the middle over the rio (and no other canal meeting here)
      if (naturalHeight(p.x + nx * reach, p.z + nz * reach) < 0 || naturalHeight(p.x - nx * reach, p.z - nz * reach) < 0) continue;
      if (inCanal(p.x + p.tx * 14, p.z + p.tz * 14) !== c.id || inCanal(p.x - p.tx * 14, p.z - p.tz * 14) !== c.id) continue;
      if (Object.values(LM).some((b) => inLm(b, p.x, p.z, 4))) continue;
      if (out.some((f) => Math.hypot(f.x - p.x, f.z - p.z) < 70)) continue;
      out.push({ x: p.x, z: p.z, yaw: Math.atan2(-nz, nx), span: p.hw * 2, width: 4.5, crest: FOOT_CREST });
      since = 0;
    }
  }
  return out;
}

/** The rail viaduct: one unit every 8 m, 25 m right of the causeway, parallel (deck y 4.0). */
export const VIADUCT_LAT = 25, VIADUCT_Y = 4.0, VIADUCT_HALF = 4.5;

function viaductFor(track: Track) {
  const out: { x: number; z: number; y: number; yaw: number }[] = [];
  for (const d of dressed(track)) {
    if (d.dress !== CAUSEWAY) continue;
    for (let s = d.from + 4; s <= d.to - 4; s += 8) {
      const i = Math.round(s / track.ds);
      const p = track.pointAt(i, VIADUCT_LAT);
      out.push({ x: p.x, z: p.z, y: VIADUCT_Y, yaw: Math.atan2(-track.tz[i], track.tx[i]) });
    }
  }
  return out;
}

/** The Ponte del Silenzio (PS2): over the Rio di Palazzo at (147, 40), its deck at y 8. */
export const SILENZIO = { x: 147, z: 40, len: 14, width: 4.4, deck: 8, h: 3.6 } as const;

// ---------- static boats (CITY.md §9.3) ----------

export type BoatType = 'gondola' | 'sandolo' | 'topo' | 'launch' | 'vaporetto' | 'pontoon' | 'ship';
/** A static boat: its type, centre, yaw (local +x is the bow), paint (0..2), group, half length,
 *  and for the flotilla's gondolas a gondolier (dropped on Low). */
export interface Boat { type: BoatType; x: number; z: number; yaw: number; paint: number; group: string; half: number; gondolier?: boolean; cafe?: boolean }

export const HALF: Record<BoatType, number> = { gondola: 5.5, sandolo: 3.8, topo: 4.5, launch: 4.5, vaporetto: 11.5, pontoon: 9, ship: 35 };
/** The pontoons: the vaporetto stops on the Riva (VP) and the Zattere's café pontoons (ZP). */
export const PONTOONS: { x: number; z: number; group: 'VP' | 'ZP' }[] = [
  { x: 254, z: 143, group: 'VP' }, { x: 278, z: 143, group: 'VP' },
  { x: -506, z: 213, group: 'ZP' }, { x: -483, z: 213, group: 'ZP' }, { x: -460, z: 213, group: 'ZP' },
];

let boatList: Boat[] | null = null;

/** Every static boat (the same on both routes). Deterministic. */
export function staticBoats(): Boat[] {
  if (boatList) return boatList;
  const out: Boat[] = [];
  const add = (type: BoatType, x: number, z: number, yaw: number, group: string, extra: Partial<Boat> = {}) =>
    out.push({ type, x, z, yaw, paint: Math.floor(hash2(x, z) * 3), group, half: HALF[type], ...extra });
  // BG: 12 gondolas moored at the Grand Canal's mouth, six against each bank, side by side
  for (let k = 0; k < 6; k++) {
    add('gondola', -352, 92 + k * 1.9, Math.PI, 'BG');
    add('gondola', -304, 92 + k * 1.9, 0, 'BG');
  }
  // VP and ZP: the pontoons, a vaporetto berthed at each stop
  for (const p of PONTOONS) {
    add('pontoon', p.x, p.z, 0, p.group, { cafe: p.group === 'ZP' });
    if (p.group === 'VP') add('vaporetto', p.x, p.z + 5.4, 0, 'VP');
  }
  // SB: spectator boats off the Piazzetta
  for (let k = 0; k < 8; k++) add('launch', -22 + k * 14, 150 + (k % 2) * 3, 0.15 * (hash2(k, 3) - 0.5), 'SB');
  for (let k = 0; k < 6; k++) add(k % 2 ? 'topo' : 'sandolo', -15 + k * 18, 165 + (k % 2) * 2, 0.3 * (hash2(k, 7) - 0.5), 'SB');
  // BF: the spectator flotilla south of the glide: launches, sandoli and gondolas with gondolieri
  for (let k = 0; k < 6; k++) add('launch', -322 + k * 13, 196, 0.2 * (hash2(k, 11) - 0.5), 'BF');
  for (let k = 0; k < 6; k++) add('sandolo', -318 + k * 12, 207, 0.3 * (hash2(k, 13) - 0.5), 'BF');
  for (let k = 0; k < 4; k++) add('gondola', -312 + k * 16, 216, 0.25 * (hash2(k, 17) - 0.5), 'BF', { gondolier: true });
  // TS: the training ship at anchor in the Bacino
  add('ship', 360, 290, 0, 'TS');
  boatList = out;
  return out;
}

// ---------- movers (CITY.md §9.3) ----------

export type MoverType = 'vaporetto' | 'gondola' | 'launch';
export const MOVER_HALF: Record<MoverType, number> = { vaporetto: 11.5, gondola: 5.5, launch: 4.5 };
/** A mover's path: a loop or a there-and-back line, how many boats run it and how fast (m/s). */
export interface MoverPath { type: MoverType; pts: [number, number][]; loop: boolean; count: number; speed: number }

function ellipse(cx: number, cz: number, rx: number, rz: number, n = 40): [number, number][] {
  const out: [number, number][] = [];
  for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2; out.push([cx + rx * Math.cos(a), cz + rz * Math.sin(a)]); }
  return out;
}

/** The fixed paths: three vaporetto loops across the Bacino and the launches' runs. */
const FIXED_PATHS: MoverPath[] = [
  { type: 'vaporetto', pts: ellipse(150, 262, 150, 58), loop: true, count: 1, speed: 6 },
  { type: 'vaporetto', pts: ellipse(-150, 302, 105, 32), loop: true, count: 1, speed: 6 },
  { type: 'vaporetto', pts: ellipse(560, 216, 125, 42), loop: true, count: 1, speed: 6 },
  { type: 'launch', pts: [[-10, 214], [-110, 226], [-205, 244]], loop: false, count: 1, speed: 7 },
  { type: 'launch', pts: [[-1000, 292], [-760, 290], [-530, 296]], loop: false, count: 2, speed: 8 },
  { type: 'launch', pts: [[-330, -25], [-331, -70], [-345, -150], [-385, -270], [-430, -350]], loop: false, count: 2, speed: 6 },
  { type: 'launch', pts: [[-1300, -890], [-1100, -855], [-880, -770]], loop: false, count: 2, speed: 7 },
];

const MOVER_TALL: Record<MoverType, number> = { vaporetto: 3.5, gondola: 2.6, launch: 2.4 };

/** Is a mover of this half length clear at (x, z): on water with room either side, clear of the
 *  Volo by 12.6 m plus its half length, off every road that isn't a high bridge, off the boats. */
function moverClear(track: Track, x: number, z: number, half: number, feet: Footbridge[], boats: Boat[], tall: number): boolean {
  if (!water(x, z) || !water(x + 2, z) || !water(x - 2, z) || !water(x, z + 2) || !water(x, z - 2)) return false;
  if (glideDist(x, z) < CLEAR.glide + half) return false;
  const rn = roadNear(track, x, z);
  if (rn.d < rn.edge + half + 2 && !(track.bridge[rn.i] && track.y[rn.i] - 1.4 > tall + 1)) return false;
  if (feet.some((f) => Math.hypot(f.x - x, f.z - z) < f.width / 2 + half + 1)) return false;
  if (boats.some((b) => Math.hypot(b.x - x, b.z - z) < b.half + half + 2)) return false;
  return true;
}

/** Points along a path every `step` m. */
export function pathSamples(p: MoverPath, step = 4): [number, number][] {
  const out: [number, number][] = [];
  const n = p.pts.length, segs = p.loop ? n : n - 1;
  for (let k = 0; k < segs; k++) {
    const [ax, az] = p.pts[k], [bx, bz] = p.pts[(k + 1) % n];
    const m = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / step));
    for (let j = 0; j < m; j++) out.push([ax + ((bx - ax) * j) / m, az + ((bz - az) * j) / m]);
  }
  if (!p.loop) out.push(p.pts[n - 1]);
  return out;
}

function moverPaths(track: Track, feet: Footbridge[]): MoverPath[] {
  const boats = staticBoats();
  const out: MoverPath[] = [];
  const nearRoute = (pts: [number, number][], r: number) => pts.some(([x, z]) => roadNear(track, x, z).d < r);
  for (const p of FIXED_PATHS) {
    if (!nearRoute(p.pts, 1200)) continue;
    const ok = pathSamples(p).every(([x, z]) => moverClear(track, x, z, MOVER_HALF[p.type], feet, boats, MOVER_TALL[p.type]));
    if (ok) out.push(p);
  }
  // gondolas with gondolieri on the rii near the route: the longest clear runs of centre line
  const runs: { pts: [number, number][]; d: number }[] = [];
  for (const c of RII) {
    let run: [number, number][] = [];
    let best = Infinity;
    const flush = () => { if (run.length * 4 >= 60) runs.push({ pts: run, d: best }); run = []; best = Infinity; };
    for (const q of canalPoints(c, 4)) {
      const rn = roadNear(track, q.x, q.z);
      if (rn.d < 450 && inCanal(q.x, q.z) === c.id && moverClear(track, q.x, q.z, MOVER_HALF.gondola, feet, boats, MOVER_TALL.gondola)) {
        run.push([q.x, q.z]); best = Math.min(best, rn.d);
      } else flush();
    }
    flush();
  }
  runs.sort((a, b) => a.d - b.d);
  for (const r of runs.slice(0, 8)) out.push({ type: 'gondola', pts: r.pts, loop: false, count: 1, speed: 1.6 });
  return out;
}

// ---------- registration and clearance ----------

/** The pontoons, check-only (kind `pontoon`, `water: true`): two circles each, along the pontoon. */
export function waterfrontFixed(_track: Track): FixedProp[] {
  const out: FixedProp[] = [];
  for (const p of PONTOONS) {
    for (const dx of [-4.5, 4.5]) out.push({ kind: 'pontoon', x: p.x + dx, z: p.z, y: 0, rot: 0, radius: 6, height: 3.2, water: true });
  }
  return out;
}

/** The Ponte Grande's shop bays and porticoes (LANDMARKS §8): along each side, 6 bays of 3.4 m
 *  stepping up each half and a 9 m portico at the crest, all between the corridor edge and PG_HALF.
 *  u: road metres from the crest; floor: its floor height; h: its height. */
export interface PgShop { u: number; side: 1 | -1; x: number; z: number; floor: number; h: number; portico: boolean; i: number; lat: number }
export const SHOP_BAY = 3.4, SHOP_H = 4.2, PORTICO_H = 9, PORTICO_LEN = 7;

export function pgShops(track: Track, s: SpanDress): PgShop[] {
  const out: PgShop[] = [];
  const edge = track.halfW[s.ic] + track.shoulder;
  const lat = (edge + PG_HALF) / 2;
  const us: { u: number; portico: boolean }[] = [{ u: 0, portico: true }];
  for (let k = 0; k < 6; k++) {
    const u = PORTICO_LEN / 2 + SHOP_BAY * (k + 0.5);
    us.push({ u, portico: false }, { u: -u, portico: false });
  }
  for (const { u, portico } of us) {
    const i = Math.max(s.i0, Math.min(s.i1, Math.round(s.ic + u / track.ds)));
    for (const side of [-1, 1] as const) {
      const p = track.pointAt(i, side * lat);
      out.push({ u, side, x: p.x, z: p.z, floor: p.y - 0.1, h: portico ? PORTICO_H : SHOP_H, portico, i, lat: side * lat });
    }
  }
  return out;
}

/** Everything waterfrontLayout.ts places, for the clearance rules: the quay faces and paving, the
 *  furniture, the bridge dress, the boats and every mover's path. */
export function clearItems(track: Track): ClearItem[] {
  const w = waterfront(track);
  const out: ClearItem[] = [];
  // the quay walls, their coping and paving are left out: ground-level road dress (top at the
  // quay, never above the road), exempt from the glide rule by the city lead's M2 decision.
  // Everything that stands up (piles, paline, bollards, bricole, boats) keeps 12.6 m.
  w.moorings.forEach((m, k) => out.push({ name: `mooring ${k}`, x: m.bx, z: m.bz, r: 4, h: m.palina ? 4.2 : 2.5 }));
  w.bollards.forEach((b, k) => out.push({ name: `bollard ${k}`, x: b.x, z: b.z, r: 0.3, h: 0.7 }));
  w.bricole.forEach((b, k) => out.push({ name: `bricola ${k}`, x: b.x, z: b.z, r: 1, h: 6 }));
  w.footbridges.forEach((f, k) => out.push({ name: `footbridge ${k}`, x: f.x, z: f.z, r: f.span / 2 + FOOT_RAMP, h: f.crest + 1 }));
  for (const s of w.spans) {
    for (let i = s.i0; i <= s.i1; i += 4) {
      for (const side of [-1, 1]) {
        const p = track.pointAt(i, side * s.half);
        out.push({ name: `${s.dress} ${i}`, x: p.x, z: p.z, r: 0.5, h: 4 });
      }
    }
    if (s.dress === 'venice-ponte-grande') {
      for (const sh of pgShops(track, s)) out.push({ name: `PG ${sh.portico ? 'portico' : 'shop'} ${sh.u.toFixed(1)}`, x: sh.x, z: sh.z, r: 2.2, h: sh.h });
    }
  }
  w.viaduct.forEach((v, k) => out.push({ name: `viaduct ${k}`, x: v.x, z: v.z, r: VIADUCT_HALF, h: VIADUCT_Y + 1 }));
  out.push({ name: 'Ponte del Silenzio', x: SILENZIO.x, z: SILENZIO.z, r: SILENZIO.len / 2, h: SILENZIO.deck + SILENZIO.h });
  for (const b of w.boats) out.push({ name: `${b.group} ${b.type}`, x: b.x, z: b.z, r: b.half, h: b.type === 'ship' ? 40 : 3.5 });
  for (const p of w.movers) for (const [x, z] of pathSamples(p, 6)) out.push({ name: `${p.type} path`, x, z, r: MOVER_HALF[p.type], h: MOVER_TALL[p.type] });
  return out;
}
