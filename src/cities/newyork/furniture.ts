// Street furniture positions (P2; CITY.md 6.3 and 8.3, LANDMARKS 6, ATMOSPHERE 9.1 and 9.6): lamps
// along both race roads, the ten signals, hydrants, parked cars and cabs, the canyon work zone, the
// tow trucks and Cedar Lane's cab queues, the steam trench, the two grandstands, subway entrances
// and the Ropewalk canyon's awnings. Merged into the L0 tiles by art/street.ts.
//
// The city is the same on both routes: every piece is placed from both tracks in a fixed order, in
// world positions (a lamp of the second route that lands on one of the first is dropped), then
// each load keeps what stands near its own road. Every piece is tested against BOTH corridors, both
// glide lines and both routes' ramp flight zones as it is placed; audit/street.ts re-checks it all.

import { Track, glideShape } from '../../world/track';
import { rampFlightZones, type FlightZone } from '../../world/placements';
import { mulberry32 } from '../../core/rng';
import { clamp, lerp } from '../../core/math';
import { ROUTES, ROUTE_ORDER } from './routes';
import { nyNaturalHeight } from './land';
import { CROWD_GROUPS, EL, PLACES, STEAM_VENTS } from './places';

export type FurnitureKind =
  | 'lamp' | 'bracket' | 'signal' | 'hydrant' | 'car' | 'taxi'
  | 'sawhorse' | 'compressor' | 'worklight' | 'drum'
  | 'towtruck' | 'plates' | 'trench' | 'stack' | 'stand' | 'kiosk' | 'awning';

/** Lamp types (ATMOSPHERE 9.1, fictional names). */
export const LAMP = { crookneck: 0, harbour: 1, twin: 2, cobra: 3 } as const;

export interface Furniture {
  kind: FurnitureKind;
  x: number; z: number;
  /** base height (the ground under it in this load) */
  y: number;
  /** yaw (rad, atan2 convention): local +z looks along (sin rot, cos rot). Street pieces face the
   *  road (+z towards it); pieces laid along the road (cars, trucks, stands) run along local +z. */
  rot: number;
  variant?: number;
  /** footprint: half size across local z (`r`, with `len` the half size along local z) */
  r: number;
  len: number;
  /** height above the base */
  top: number;
  /** the tip of an arm or head reaching towards the road: world plan position and underside y */
  reach?: { x: number; z: number; y: number };
  /** grandstands: rows */
  rows?: number;
}

/** Road-space margins (CITY.md 8.3). */
export const MARGIN = 0.5;
/** Lamp posts outside flight zones: lat ±(halfW + shoulder + 0.8). */
const LAMP_OUT = 0.8;
/** Lamp posts inside a flight zone: lat ±(halfW + 2.5). */
const LAMP_FLIGHT = 2.5;
const LAMP_STEP = 30;

/** Lamp zones by route (ATMOSPHERE 9.2, the sprint's metres +250): from, to, type. */
const LAMP_ZONES: Record<string, [number, number, number][]> = {
  'newyork-rainlight': [
    [0, 502, LAMP.crookneck], [502, 686, LAMP.harbour], [686, 1092, LAMP.crookneck], [1092, 1306, LAMP.harbour],
    [1306, 1634, LAMP.crookneck], [1686, 2180, LAMP.crookneck], [2180, 3328, LAMP.twin], [3328, 3726, LAMP.cobra],
  ],
  'newyork-lumen': [
    [136, 380, LAMP.cobra], [380, 728, LAMP.crookneck], [1110, 1440, LAMP.cobra], [1440, 1675, LAMP.harbour],
    [1689, 2189, LAMP.cobra], [2189, 2277, LAMP.twin], [2277, 2675, LAMP.cobra],
  ],
};
/** Head height and arm reach (from the post towards the road) by lamp type. */
export const LAMP_HEAD = [
  { h: 7.5, arm: 0.8 }, // crookneck
  { h: 4.2, arm: 0 }, // harbour post
  { h: 5.5, arm: 0 }, // twin-globe (cross bar along the road)
  { h: 9.0, arm: 2.4 }, // cobra
];

/** ATMOSPHERE 9.6's ten crossings (pole positions); the first two are Cedar Lane's (always red). The fifth,
 *  (-960, 140), falls inside the east theatres' footprint: its pole stands at Lantern Avenue's kerb. */
export const SIGNALS: [number, number][] = [
  [-850, 290], [-830, 310], [-668, 290], [-612, 640], [-989.5, 140],
  [-1000, 285], [-282, 640], [312, -470], [420, 150], [560, 190],
];
export const SIGNAL_HEAD_Y = 5.5;
const SIGNAL_ARM = 4;

/** Lumen Square is lit by its screens: no lamps here. */
const SQUARE = { x0: -1000, x1: -760, z0: -60, z1: 60 };

// --------------------------------------------------------------------------------------------
// the roads' geometry, shared by placement and the audit

export interface RoadSet {
  tracks: Track[];
  zones: FlightZone[][];
}

export function roadSet(tracks: Track[]): RoadSet {
  return { tracks, zones: tracks.map((t) => rampFlightZones(t.def)) };
}

/** Where (x, z) lies against a track: nearest sample, lateral offset, plan distance from the centre
 *  line, the corridor half width there, the road's height and whether it is a deck. */
export function against(t: Track, x: number, z: number) {
  const i = t.nearestGlobal(x, z);
  const p = t.project(x, z, i);
  const cx = lerp(t.x[p.a], t.x[p.b], p.f), cz = lerp(t.z[p.a], t.z[p.b], p.f);
  const d = Math.hypot(x - cx, z - cz);
  return {
    i, a: p.a, lat: p.lat, d,
    halfW: t.halfW[p.a], corridor: t.halfW[p.a] + t.shoulder,
    roadY: t.roadY(p.a, p.b, p.f, clamp(p.lat, -t.halfW[p.a], t.halfW[p.a])),
    s: lerp(p.a, p.a + 1, p.f) * t.ds,
    bridge: !!(t.bridge[p.a] || t.bridge[p.b]),
  };
}

export function inZone(zones: FlightZone[], s: number, lap: number) {
  for (const z of zones) {
    if (s >= z.from && s <= z.to) return true;
    if (lap > 0 && s + lap >= z.from && s + lap <= z.to) return true;
  }
  return false;
}

/** The world points a footprint is tested at: its centre and its rectangle's outline (local x
 *  within ±r, local z within ±len), at most 0.75 m apart. */
export function footprintPoints(f: Pick<Furniture, 'x' | 'z' | 'rot' | 'len' | 'r'>): [number, number][] {
  const s = Math.sin(f.rot), c = Math.cos(f.rot);
  const P = (lx: number, lz: number): [number, number] => [f.x + lx * c + lz * s, f.z - lx * s + lz * c];
  const out: [number, number][] = [[f.x, f.z]];
  const nx = Math.max(1, Math.ceil((2 * f.r) / 0.75)), nz = Math.max(1, Math.ceil((2 * f.len) / 0.75));
  for (let k = 0; k <= nx; k++) { const lx = -f.r + (2 * f.r * k) / nx; out.push(P(lx, -f.len), P(lx, f.len)); }
  for (let k = 1; k < nz; k++) { const lz = -f.len + (2 * f.len * k) / nz; out.push(P(-f.r, lz), P(f.r, lz)); }
  return out;
}

/** Height of a glide line over (x, z) and its plan distance, for each glide on the set's tracks. */
export function glideClear(rs: RoadSet, x: number, z: number, topY: number): boolean {
  for (const t of rs.tracks) {
    for (const g of t.gates) {
      const dx = g.target[0] - g.start[0], dz = g.target[2] - g.start[2];
      const L2 = dx * dx + dz * dz || 1;
      const u = clamp(((x - g.start[0]) * dx + (z - g.start[2]) * dz) / L2, 0, 1);
      const px = g.start[0] + dx * u, pz = g.start[2] + dz * u;
      if (Math.hypot(x - px, z - pz) >= 12.6) continue;
      const ly = lerp(g.start[1], g.target[1], u) + g.apex * glideShape(u);
      if (ly - topY < 10) return false;
    }
  }
  return true;
}

/**
 * Every rule a piece must keep (empty = fine): its footprint at least MARGIN beyond both corridors
 * (and beyond halfW + 2.5 by a flight zone); its reach never over a flight zone's asphalt below
 * road + 16, never over any asphalt below road + 5.5 (and signals never over it at all); clear of
 * both glide lines (12.6 m in plan unless 10 m under the line).
 */
export function pieceProblems(rs: RoadSet, f: Furniture): string[] {
  const out: string[] = [];
  const name = `${f.kind} at (${f.x.toFixed(1)}, ${f.z.toFixed(1)})`;
  rs.tracks.forEach((t, k) => {
    const lap = t.closed ? t.n * t.ds : 0;
    for (const [px, pz] of footprintPoints(f)) {
      const a = against(t, px, pz);
      if (a.d > 80) continue;
      const zone = inZone(rs.zones[k], a.s, lap);
      const need = Math.max(a.corridor + MARGIN, zone ? a.halfW + LAMP_FLIGHT : 0);
      if (a.d < need - 1e-6) { out.push(`${name} ${a.d.toFixed(2)} m from ${t.def.id}'s centre at s ${a.s.toFixed(0)} (want ${need.toFixed(2)})`); break; }
    }
    if (f.reach) {
      const a = against(t, f.reach.x, f.reach.z);
      if (a.d < a.halfW) {
        const zone = inZone(rs.zones[k], a.s, lap);
        if (f.kind === 'signal') out.push(`${name}: signal arm over ${t.def.id}'s asphalt at s ${a.s.toFixed(0)}`);
        else if (zone && f.reach.y < a.roadY + 16) out.push(`${name}: over ${t.def.id}'s asphalt in a flight zone at s ${a.s.toFixed(0)}`);
        else if (f.reach.y < a.roadY + 5.5) out.push(`${name}: low over ${t.def.id}'s asphalt at s ${a.s.toFixed(0)}`);
      }
    }
  });
  if (!glideClear(rs, f.x, f.z, f.y + f.top)) out.push(`${name} within 12.6 m of a glide line and less than 10 m under it`);
  return out;
}

// --------------------------------------------------------------------------------------------
// placement

const inRect = (x: number, z: number, cx: number, cz: number, w: number, d: number, pad: number) =>
  Math.abs(x - cx) <= w / 2 + pad && Math.abs(z - cz) <= d / 2 + pad;

/** Inside a named footprint, a crowd or under the El's deck. */
function blocked(x: number, z: number, pad: number, crowds = true) {
  for (const p of PLACES) if (inRect(x, z, p.x, p.z, p.w, p.d, pad)) return true;
  if (crowds) for (const c of CROWD_GROUPS) if (!c.onFerry && inRect(x, z, c.x, c.z, c.w, c.d, pad)) return true;
  if (x > EL.colX[0] - 3 - pad && x < EL.colX[1] + 3 + pad && z > EL.z0 && z < EL.z1) return true;
  return false;
}

interface Placed { f: Furniture; rad: number }

class Placer {
  out: Placed[] = [];
  private grid = new Map<string, Placed[]>();
  constructor(readonly rs: RoadSet) {}

  private key(x: number, z: number) { return `${Math.floor(x / 20)},${Math.floor(z / 20)}`; }

  /** Is another piece within `gap` of this one's bounding circle (of `kinds`, or any)? */
  near(x: number, z: number, rad: number, gap: number, kinds?: FurnitureKind[]) {
    const gx = Math.floor(x / 20), gz = Math.floor(z / 20);
    for (let i = gx - 1; i <= gx + 1; i++) for (let j = gz - 1; j <= gz + 1; j++) {
      for (const p of this.grid.get(`${i},${j}`) ?? []) {
        if (kinds && !kinds.includes(p.f.kind)) continue;
        if (Math.hypot(p.f.x - x, p.f.z - z) < p.rad + rad + gap) return true;
      }
    }
    return false;
  }

  /** Add a piece if it keeps every rule (returns it, or null). */
  add(f: Omit<Furniture, 'y'>, opt: { gap?: number; crowds?: boolean; land?: boolean; reachUp?: number } = {}): Furniture | null {
    const full: Furniture = { ...f, y: 0, reach: f.reach && { ...f.reach } };
    const rad = Math.hypot(f.r, f.len);
    if (opt.land !== false && nyNaturalHeight(f.x, f.z) < 3.5) return null;
    if (blocked(f.x, f.z, rad, opt.crowds ?? true)) return null;
    if (opt.gap !== undefined && this.near(f.x, f.z, rad, opt.gap)) return null;
    // the base height for the problems' glide test: the nearer road's level
    full.y = this.baseY(f.x, f.z);
    if (full.reach) full.reach.y = full.y + (opt.reachUp ?? 0);
    if (pieceProblems(this.rs, full).length) return null;
    const p = { f: full, rad };
    const k = this.key(f.x, f.z);
    let arr = this.grid.get(k);
    if (!arr) this.grid.set(k, (arr = []));
    arr.push(p);
    this.out.push(p);
    return full;
  }

  baseY(x: number, z: number) {
    let best = Infinity, y = nyNaturalHeight(x, z);
    for (const t of this.rs.tracks) {
      const a = against(t, x, z);
      if (a.d < best && a.d < a.corridor + 6 && !a.bridge) { best = a.d; y = a.roadY; }
    }
    return y;
  }
}

/** A point `lat` across track t at road metre s, the inward yaw and the along-road yaw. */
function onRoad(t: Track, s: number, lat: number) {
  const i = t.closed ? t.idx(Math.round(s / t.ds)) : clamp(Math.round(s / t.ds), 0, t.n - 1);
  const p = t.pointAt(i, lat);
  const sg = lat >= 0 ? 1 : -1;
  return {
    i, x: p.x, z: p.z,
    inYaw: Math.atan2(-sg * t.rx[i], -sg * t.rz[i]),
    alongYaw: Math.atan2(t.tx[i], t.tz[i]),
    halfW: t.halfW[i], corridor: t.halfW[i] + t.shoulder, bridge: !!t.bridge[i],
  };
}

function reachFrom(x: number, z: number, yaw: number, d: number, y: number) {
  return { x: x + Math.sin(yaw) * d, z: z + Math.cos(yaw) * d, y };
}

function lampType(id: string, s: number): number {
  for (const [a, b, ty] of LAMP_ZONES[id] ?? []) if (s >= a && s < b) return ty;
  return -1;
}

function placeLamps(P: Placer, t: Track, zones: FlightZone[]) {
  const end = t.closed ? t.n * t.ds : t.raceEnd * t.ds;
  const lap = t.closed ? t.n * t.ds : 0;
  for (const side of [1, -1] as const) {
    for (let s = side > 0 ? 0 : LAMP_STEP / 2; s < end; s += LAMP_STEP) {
      const ty = lampType(t.def.id, s);
      if (ty < 0) continue;
      const base = onRoad(t, s, 0);
      if (base.bridge) continue;
      const zone = inZone(zones, s, lap);
      const lat = side * (zone ? Math.max(base.halfW + LAMP_FLIGHT, base.corridor + MARGIN) : base.corridor + LAMP_OUT);
      const q = onRoad(t, s, lat);
      if (q.x > SQUARE.x0 && q.x < SQUARE.x1 && q.z > SQUARE.z0 && q.z < SQUARE.z1) continue;
      if (P.near(q.x, q.z, 0.4, 14, ['lamp'])) continue; // the other route's lamp is already here
      const head = LAMP_HEAD[ty];
      // in a flight zone the arm stops short of the asphalt; elsewhere it overhangs the shoulder
      const arm = zone ? Math.min(head.arm, LAMP_FLIGHT - 1) : head.arm;
      const reachY = head.h - (ty === LAMP.cobra ? 0.35 : 0.6);
      P.add({
        kind: 'lamp', x: q.x, z: q.z, rot: q.inYaw, variant: ty, r: 0.28, len: 0, top: head.h + 0.4,
        reach: arm > 0 ? reachFrom(q.x, q.z, q.inYaw, arm, 0) : undefined,
      }, { reachUp: reachY });
    }
  }
}

/** Iron Avenue's lamps: brackets bolted to every second El column (the column is the post). */
function placeBrackets(P: Placer, t: Track) {
  if (t.def.id !== 'newyork-lumen') return;
  for (let k = 0; ; k++) {
    const z = EL.z0 + k * EL.colStep;
    if (z > EL.z1) break;
    // the circuit's Iron Avenue run (s 728-1,066), clear of its corners
    if (z < 335 || z > 590) continue;
    const west = k % 2 === 0;
    const x = west ? EL.colX[0] : EL.colX[1];
    const yaw = west ? Math.PI / 2 : -Math.PI / 2;
    const f: Furniture = {
      kind: 'bracket', x, z, y: P.baseY(x, z), rot: yaw, r: 0.5, len: 0, top: 7, reach: reachFrom(x, z, yaw, 1.8, 0),
    };
    f.reach!.y = f.y + 6.2;
    if (pieceProblems(P.rs, f).length) continue;
    P.out.push({ f, rad: 0.5 });
  }
}

function placeSignals(P: Placer) {
  SIGNALS.forEach(([sx, sz], n) => {
    // push the pole out of every corridor (some crossings' points sit on a curve)
    let x = sx, z = sz;
    for (let it = 0; it < 4; it++) {
      for (const t of P.rs.tracks) {
        const a = against(t, x, z);
        const want = a.corridor + MARGIN + 0.8;
        if (a.d < want) {
          const cx = t.x[a.a], cz = t.z[a.a];
          let dx = x - cx, dz = z - cz;
          const L = Math.hypot(dx, dz);
          if (L < 0.01) { dx = t.rx[a.a]; dz = t.rz[a.a]; } else { dx /= L; dz /= L; }
          x = cx + dx * want; z = cz + dz * want;
        }
      }
    }
    // the arm runs along the cross street: straight away from the nearest race road
    let best = Infinity, out = 0;
    for (const t of P.rs.tracks) {
      const a = against(t, x, z);
      if (a.d < best) { best = a.d; out = Math.atan2(x - t.x[a.a], z - t.z[a.a]); }
    }
    P.add({
      kind: 'signal', x, z, rot: out, variant: n < 2 ? 1 : 0, r: 0.3, len: 0, top: 6.6,
      reach: reachFrom(x, z, out, SIGNAL_ARM, 0),
    }, { crowds: false, land: false, reachUp: SIGNAL_HEAD_Y - 0.6 });
  });
}

/** The canyon work zone (sprint s 205-250, both sidewalks). */
function placeWorks(P: Placer, t: Track) {
  if (t.def.id !== 'newyork-rainlight') return;
  for (const side of [1, -1] as const) {
    const L = (s: number, d: number) => onRoad(t, s, side * (onRoad(t, s, 0).corridor + MARGIN + d));
    for (let s = 205; s <= 250; s += 7.5) {
      const q = L(s, 0.35);
      P.add({ kind: 'drum', x: q.x, z: q.z, rot: q.inYaw, r: 0.32, len: 0, top: 1.0 }, { crowds: false });
    }
    for (const s of [209, 224, 239]) {
      const q = L(s + (side > 0 ? 0 : 4), 1.2);
      P.add({ kind: 'sawhorse', x: q.x, z: q.z, rot: q.alongYaw, r: 0.35, len: 0.8, top: 1.1 }, { crowds: false });
    }
    const c = L(side > 0 ? 214 : 217, 1.9);
    if (side > 0) P.add({ kind: 'compressor', x: c.x, z: c.z, rot: c.alongYaw, r: 0.8, len: 1.4, top: 1.5 }, { crowds: false });
    const w = L(side > 0 ? 220 : 212, 1.4);
    P.add({ kind: 'worklight', x: w.x, z: w.z, rot: w.inYaw, r: 0.7, len: 0, top: 6.2, reach: reachFrom(w.x, w.z, w.inYaw, 0.5, 0) }, { crowds: false, reachUp: 5.6 });
  }
}

/** The tow trucks beside the tow plates (circuit s 490). */
function placeTow(P: Placer, t: Track) {
  if (t.def.id !== 'newyork-lumen') return;
  for (const side of [1, -1] as const) {
    const b = onRoad(t, 490, 0);
    const lat = Math.max(b.halfW + 3, b.corridor + MARGIN + 1.3);
    const q = onRoad(t, 490 + side * 2, side * lat);
    // the bed's low end points back along the road towards the plates' approach
    P.add({ kind: 'towtruck', x: q.x, z: q.z, rot: q.alongYaw, r: 1.25, len: 5.6, top: 3.4 }, { crowds: false });
  }
}

/** Cedar Lane's two cab queues, waiting at the red (x -840; z 268-283 and 318-333). */
function placeCabQueues(P: Placer) {
  for (const [z0, z1, yaw] of [[268, 283, 0], [318, 333, Math.PI]] as const) {
    for (const lx of [-841.7, -838.3]) {
      for (let k = 0; k < 3; k++) {
        const z = z0 + 2.5 + k * 5;
        void z1;
        P.add({ kind: 'taxi', x: lx, z, rot: yaw, variant: 1, r: 0.95, len: 2.45, top: 1.9 }, { crowds: false });
      }
    }
  }
}

/** The steam-main trench by the steam plates (circuit s 1,140-1,200) and the stack at vent #14. */
function placeTrench(P: Placer, t: Track) {
  if (t.def.id !== 'newyork-lumen') return;
  const v = STEAM_VENTS.find((s) => s.stack)!;
  const sideOf = (x: number, z: number) => (against(t, x, z).lat >= 0 ? 1 : -1);
  const trenchSide = sideOf(v.x, v.z);
  const mid = onRoad(t, 1170, 0);
  const q = onRoad(t, 1170, trenchSide * (mid.corridor + MARGIN + 1.6));
  P.add({ kind: 'trench', x: q.x, z: q.z, rot: q.alongYaw, r: 1.5, len: 22, top: 1.1 }, { crowds: false });
  for (const s of [1146, 1194]) {
    const p = onRoad(t, s, -trenchSide * (mid.corridor + MARGIN + 1.3));
    P.add({ kind: 'plates', x: p.x, z: p.z, rot: p.alongYaw, r: 0.9, len: 1.6, top: 0.5 }, { crowds: false });
  }
  for (const side of [1, -1] as const) {
    for (let s = 1140; s <= 1200; s += 6) {
      const d = onRoad(t, s, side * (mid.corridor + MARGIN + 0.35));
      P.add({ kind: 'drum', x: d.x, z: d.z, rot: d.inYaw, r: 0.32, len: 0, top: 1.0 }, { gap: 0.2, crowds: false });
    }
  }
  P.add({ kind: 'stack', x: v.x, z: v.z, rot: 0, r: 0.4, len: 0, top: 3.0 }, { crowds: false });
}

/** The grandstands: the finish's pair (40 m, five rows) and the start's on the loading dock. */
function placeStands(P: Placer) {
  for (const sz of [-1, 1] as const) {
    // local +z runs along the road (x), the rows rise away from it (local +x, (cos rot, -sin rot))
    P.add({ kind: 'stand', x: -880, z: sz * 17, rot: sz > 0 ? -Math.PI / 2 : Math.PI / 2, variant: 0, rows: 5, r: 3, len: 20, top: 4.2 }, { crowds: false });
  }
  P.add({ kind: 'stand', x: 770, z: -464, rot: -Math.PI / 2, variant: 1, rows: 3, r: 3, len: 20, top: 4.0 }, { crowds: false });
}

/** Subway entrances (railings and two cream globes) at a few corners. */
function placeKiosks(P: Placer, t: Track) {
  const spots: Record<string, [number, number][]> = {
    'newyork-rainlight': [[120, 1], [760, -1], [1500, 1]],
    'newyork-lumen': [[200, -1], [620, 1], [1300, -1], [2500, 1]],
  };
  for (const [s, side] of spots[t.def.id] ?? []) {
    for (let k = 0; k < 4; k++) {
      const b = onRoad(t, s + k * 9, 0);
      if (b.bridge) continue;
      const q = onRoad(t, s + k * 9, side * (b.corridor + MARGIN + 2.0));
      if (P.add({ kind: 'kiosk', x: q.x, z: q.z, rot: q.alongYaw, r: 1.3, len: 2.0, top: 2.8 }, { gap: 0.6 })) break;
    }
  }
}

/** Hydrants (every 60-80 m, alternate sides) and parked cars and cabs along the kerbs. */
function placeKerbs(P: Placer, t: Track, rnd: () => number) {
  const end = t.closed ? t.n * t.ds : t.raceEnd * t.ds;
  let side: 1 | -1 = 1;
  for (let s = 20 + rnd() * 30; s < end; s += 60 + rnd() * 20) {
    const b = onRoad(t, s, 0);
    side = side > 0 ? -1 : 1;
    if (b.bridge) continue;
    const q = onRoad(t, s, side * (b.corridor + MARGIN + 0.45));
    if (P.near(q.x, q.z, 0.3, 1.6, ['lamp', 'signal'])) continue;
    P.add({ kind: 'hydrant', x: q.x, z: q.z, rot: q.inYaw, r: 0.25, len: 0, top: 0.9 }, { gap: 0.4 });
  }
  for (const sd of [1, -1] as const) {
    for (let s = 8; s < end; s += 6.5) {
      if (rnd() > 0.32) { s += rnd() * 10; continue; }
      const b = onRoad(t, s, 0);
      if (b.bridge) continue;
      const q = onRoad(t, s, sd * (b.corridor + MARGIN + 1.75));
      // parked on the street's level only (no quays, slopes or water)
      const nat = nyNaturalHeight(q.x, q.z);
      if (Math.abs(nat - t.y[q.i]) > 0.6) continue;
      const taxi = rnd() < 0.35;
      P.add({ kind: taxi ? 'taxi' : 'car', x: q.x, z: q.z, rot: q.alongYaw + (rnd() < 0.5 ? 0 : Math.PI), variant: Math.floor(rnd() * 6), r: 0.95, len: 2.45, top: 1.6 }, { gap: 0.5 });
    }
  }
}

/** Awnings over the Ropewalk canyon's shopfronts (sprint s 0-500, the building line). */
function placeAwnings(P: Placer, t: Track, rnd: () => number) {
  if (t.def.id !== 'newyork-rainlight') return;
  for (const side of [1, -1] as const) {
    for (let s = 6; s < 500; s += 7) {
      if (rnd() < 0.4) continue;
      const b = onRoad(t, s, 0);
      const q = onRoad(t, s, side * (b.corridor + 4.0 - 0.75));
      P.add({ kind: 'awning', x: q.x, z: q.z, rot: q.inYaw, variant: Math.floor(rnd() * 4), r: 2.9, len: 0.75, top: 3.6 }, { gap: 0.1, crowds: false });
    }
  }
}

// --------------------------------------------------------------------------------------------

let CACHE: { key: string; all: Furniture[]; rs: RoadSet } | null = null;
let OWN: Record<string, Track> | null = null;

function ownTracks(): Record<string, Track> {
  if (!OWN) OWN = Object.fromEntries(Object.entries(ROUTES).map(([id, r]) => [id, new Track(r())]));
  return OWN;
}

/** Every piece of the city (both roads' furniture), world positions; base y from the roads. */
export function allFurniture(tracks: Record<string, Track> = ownTracks()): { all: Furniture[]; rs: RoadSet } {
  const list = ROUTE_ORDER.map((id) => tracks[id]).filter(Boolean);
  const key = list.map((t) => `${t.def.id}:${t.n}`).join('|');
  if (CACHE && CACHE.key === key && CACHE.rs.tracks.every((t, k) => t === list[k])) return CACHE;
  const rs = roadSet(list);
  const P = new Placer(rs);
  const rnd = mulberry32(8031);
  // set pieces first, then the lamps, then what fills in around them
  placeStands(P);
  for (const t of list) { placeWorks(P, t); placeTow(P, t); placeTrench(P, t); }
  placeCabQueues(P);
  placeSignals(P);
  list.forEach((t, k) => { placeLamps(P, t, rs.zones[k]); placeBrackets(P, t); });
  for (const t of list) { placeKiosks(P, t); placeAwnings(P, t, rnd); }
  for (const t of list) placeKerbs(P, t, rnd);
  CACHE = { key, all: P.out.map((p) => p.f), rs };
  return CACHE;
}

/** The furniture a route's load shows: every piece within `reach` m of its road, set on the
 *  ground of that load. `tracks` are both routes' tracks (built once per page load). */
export function furniture(track: Track, tracks?: Record<string, Track>, reach = 360): Furniture[] {
  const set = tracks ?? { ...ownTracks(), [track.def.id]: track };
  const { all } = allFurniture(set);
  const out: Furniture[] = [];
  for (const f of all) {
    const i = track.nearestGlobal(f.x, f.z);
    if (Math.hypot(track.x[i] - f.x, track.z[i] - f.z) > reach) continue;
    // stand on this load's ground (the road's carving near its own road, the land elsewhere)
    const y = f.kind === 'bracket' ? f.y : track.terrainHeight(f.x, f.z, i);
    out.push({ ...f, y, reach: f.reach && { ...f.reach, y: f.reach.y - f.y + y } });
  }
  return out;
}
