// Ramps, glowing rings and crowd spots: data each city puts on its own routes (RouteDef.ramps,
// .rings and .crowds), with the shapes, numbers and placement rules every system shares.
// Pure TypeScript (no three.js). track.ts imports this file, so imports from it are types only.

import type { RouteDef, Track } from './track';

/** A free launch. A car that crosses it at RAMP.wingSpeed or more flies a short flight down the
 *  same road, wing out; a slower car hops or rolls over it. */
export interface RampSite {
  /** metres along the road from the route's first point (Track.sAt, like driftZones): a kicker's
   *  lip, or the top of a crest */
  s: number;
  /** 'kicker': a believable ramp built on the road (a steel plate, festival planks, a stone or
   *  earth slope) that ends in a lip at s. 'crest': the road itself throws the car (a hump
   *  bridge, a hilltop); nothing is built, and a car that leaves the ground from
   *  RAMP.crestBefore m before s to RAMP.crestAfter m past it flies. */
  kind: 'kicker' | 'crest';
  /** kicker: slope length up to the lip (m, default RAMP.len) */
  len?: number;
  /** kicker: lip height above the road (m, default RAMP.h) */
  h?: number;
  /** kicker: width (m, default the asphalt's full width) */
  w?: number;
  /** kicker: centre across the road (m, + = the road's right, Track.rx; default 0) */
  lat?: number;
  /** how far down the road the flight lands at 35 m/s, before the car's wingLift (m, default
   *  RAMP.flight); real flights scale with speed, within RAMP.minFlight..maxFlight */
  flight?: number;
  /** kicker: looks only */
  style?: 'plate' | 'planks' | 'stone' | 'earth';
}

/** A glowing ring to fly through, in exactly one of four forms:
 *  - on a wing gate's glide: `gate` (index into the route's wingGates) and `t` (0..1 along it);
 *  - on a ramp's flight: `ramp` (index into the route's ramps) and `t` (0..1 along its nominal
 *    flight, see nominalFlight);
 *  - by the road: `s`, road metres inside a ramp's nominal flight;
 *  - in the world: `x`, `y`, `z` (m) and `yaw` (rad, the heading a car flies through it on, as
 *    Vehicle.heading; default along the nearest flight).
 *  `lat` (m, + = right) shifts the first three sideways off their line (default 0). */
export interface RingSite {
  gate?: number;
  ramp?: number;
  t?: number;
  s?: number;
  x?: number;
  y?: number;
  z?: number;
  yaw?: number;
  lat?: number;
  /** gate and ramp rings: metres above their line (default 0); `s` rings: metres above the road
   *  (default the nominal flight's height there) */
  up?: number;
  /** radius (m, default RING.r) */
  r?: number;
}

/** A crowd that cheers, on top of the automatic ones at the start, the finish and every gate and
 *  ramp: by the road (`s`, `side`) or at a world spot (`x`, `z`), such as a stand on a plaza. */
export interface CrowdSite {
  s?: number;
  /** +1 the road's right, -1 its left, 0 both (default 0) */
  side?: 1 | -1 | 0;
  x?: number;
  z?: number;
  /** how many people: a weight from 0.5 to 3 (default 1); the crowd's loudness never passes 1 */
  size?: number;
}

export interface Placements {
  ramps: RampSite[];
  rings: RingSite[];
  crowds: CrowdSite[];
}

/** Ramp numbers (m, m/s). A kicker's slope length and lip height; the flight length at 35 m/s;
 *  the lip speed that opens the wing; the shortest and longest flight and the highest above the
 *  road any flight goes; a crest's launch window around its top, and the speed at which every
 *  crest must throw a car (its road curvature is at least 9.81 / crestSpeed²); at most this many
 *  ramps on a route (a lap, on a circuit). */
export const RAMP = {
  len: 16, h: 1.5, flight: 70, wingSpeed: 22,
  minFlight: 30, maxFlight: 90, maxHeight: 12,
  crestBefore: 25, crestAfter: 20, crestSpeed: 45,
  perRoute: 3,
} as const;

/** Room in the air (m). wingHalfSpan: half the wing's span. gateLean: how far a player can lean a
 *  gate glide off its line (sceneryLayout's GLIDE_HALF_WIDTH is wingHalfSpan + gateLean). On a ramp
 *  flight a car leans at most to halfW - wingHalfSpan from the road's centre. ringReach: how far
 *  above or below its line a ring may sit (a flight eases towards a ring by up to this much). */
export const FLY = { wingHalfSpan: 2.6, gateLean: 6, ringReach: 4 } as const;

/** Ring numbers: radius (m); the part of a line rings may sit on (0..1 along it); at most this
 *  many rings on a route (a lap) and on one flight. */
export const RING = { r: 4.5, tMin: 0.15, tMax: 0.85, perRoute: 4, perFlight: 3 } as const;

/** Test placements by route id, for routes that have none of their own: at most one per mechanic,
 *  on the old coast routes only. A route's own placements always win. Delete an entry when its
 *  route goes. */
export const DEV: Record<string, Partial<Placements>> = {
  // Thousand Gates, Lantern Street (race m 220): a plank kicker with a ring on its flight (GAMEPLAY.md 11.6)
  'japan-gates': { ramps: [{ s: 256, kind: 'kicker', style: 'planks' }], rings: [{ ramp: 0, t: 0.5 }] },
};

/** A route's placements: its own, else the test ones, else none. */
export function routePlacements(def: RouteDef): Placements {
  const dev = DEV[def.id] ?? {};
  return {
    ramps: def.ramps ?? dev.ramps ?? [],
    rings: def.rings ?? dev.rings ?? [],
    crowds: def.crowds ?? dev.crowds ?? [],
  };
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const wrapAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** track.ts glideShape, copied: a runtime import from track.ts would be an import cycle. */
const shape = (t: number) => 16 * t * t * (1 - t) * (1 - t);
const G = 9.81;
const sample = (track: Track, s: number) => track.idx(Math.round(s / track.ds));

/** Road metres a ramp can launch a car from. */
function launchSpan(r: RampSite) {
  return r.kind === 'crest' ? { from: r.s - RAMP.crestBefore, to: r.s + RAMP.crestAfter } : { from: r.s, to: r.s };
}

/** Where ramp flights can be, for check-world and the cities' own checks (arches, landmarks):
 *  road metres from 15 m before the first launch point to 15 m past the farthest landing, across
 *  the whole road, up to `top` m above it. On a circuit, `to` can pass the lap length: wrap it. */
export interface FlightZone { from: number; to: number; top: number }
export function rampFlightZones(def: RouteDef): FlightZone[] {
  return routePlacements(def).ramps.map((r) => {
    const l = launchSpan(r);
    return { from: l.from - 15, to: l.to + RAMP.maxFlight + 15, top: RAMP.maxHeight };
  });
}

/** A flight's line, shaped like a wing gate's glide: world points (x, y, z) and the height added
 *  at the middle (track.ts glideShape). */
export interface FlightLine { start: [number, number, number]; target: [number, number, number]; apex: number }

/** A ramp's flight at 35 m/s with a neutral wing, launched at its site: what rings sit on and the
 *  checks measure. Real flights scale with the car's speed and wingLift. */
export function nominalFlight(track: Track, r: RampSite): FlightLine {
  const D = clamp(r.flight ?? RAMP.flight, RAMP.minFlight, RAMP.maxFlight);
  const lat = r.kind === 'kicker' ? r.lat ?? 0 : 0;
  const a = track.pointAt(sample(track, r.s), lat), b = track.pointAt(sample(track, r.s + D), lat);
  const lip = r.kind === 'kicker' ? r.h ?? RAMP.h : 0;
  return { start: [a.x, a.y + lip, a.z], target: [b.x, b.y + 0.3, b.z], apex: clamp(0.12 * D, 4, 10) };
}

/** The point at fraction t of a line, `lat` to its right and `up` above it, and the line's heading. */
function onLine(l: FlightLine, t: number, lat = 0, up = 0) {
  const dx = l.target[0] - l.start[0], dz = l.target[2] - l.start[2], L = Math.hypot(dx, dz) || 1;
  const fx = dx / L, fz = dz / L; // right is (-fz, fx), as Track.rx/rz
  return {
    x: l.start[0] + dx * t - fz * lat,
    y: l.start[1] + (l.target[1] - l.start[1]) * t + l.apex * shape(t) + up,
    z: l.start[2] + dz * t + fx * lat,
    yaw: Math.atan2(dx, dz),
  };
}

/** How far along a line (0..1) the point (x, z) lies, and how far to its side (m). */
function alongLine(l: FlightLine, x: number, z: number) {
  const dx = l.target[0] - l.start[0], dz = l.target[2] - l.start[2], L2 = dx * dx + dz * dz || 1;
  const px = x - l.start[0], pz = z - l.start[2];
  return { t: (px * dx + pz * dz) / L2, off: Math.abs(px * dz - pz * dx) / Math.sqrt(L2) };
}

/** Problems with one ramp on its own (empty = fine). */
function rampProblems(track: Track, r: RampSite): string[] {
  const out: string[] = [];
  const ds = track.ds, s0 = track.sAt(track.startIndex);
  const raceLen = track.closed ? track.n * ds : track.sAt(track.finishIndex) - s0;
  const l = launchSpan(r);
  const race = (s: number) => (track.closed ? s : s - s0);
  const at = (s: number) => sample(track, s);
  const each = (from: number, to: number, f: (i: number) => boolean) => {
    for (let s = from; s <= to; s += ds) if (f(at(s))) return true;
    return false;
  };
  // 1. room after the start and before the finish (this also keeps flights clear of the gantries)
  if (race(l.from) < 150) out.push(`under 150 m after the start (${Math.round(race(l.from))} m)`);
  if (race(r.s) > raceLen - 250) out.push(`under 250 m before the finish (${Math.round(raceLen - race(r.s))} m)`);
  // 2. near-straight road under the flight: at most 0.25 rad of turn over the flight
  const h0 = track.pointAt(at(l.from)).heading;
  if (each(l.from, l.to + 105, (i) => Math.abs(wrapAngle(track.pointAt(i).heading - h0)) > 0.25)) out.push('the road turns more than 0.25 rad under the flight');
  // 3. room to land
  if (each(l.from + 30, l.to + 110, (i) => track.halfW[i] < 4)) out.push('the road is under 8 m wide where flights land');
  // 4. no braking in the air: the expected arrival speed holds over the whole flight
  const v0 = Math.min(track.speed[at(r.s)], 55, !track.closed && race(r.s) < 400 ? Math.sqrt(10 * Math.max(0, race(r.s))) : Infinity);
  if (each(l.from, l.to + 110, (i) => track.speed[i] < v0 - 2)) out.push(`a car arriving at ${Math.round(v0)} m/s would have to brake in the air`);
  // 5. away from wing gates (their run-up, lip and landing)
  const lo = l.from - 15, hi = l.to + 105;
  for (const g of track.gates) {
    const a = track.sAt(g.kickFrom) - 60, b = track.sAt(g.launch) + 60, c = track.sAt(g.land) - 60, d = track.sAt(g.land) + 60;
    if ((hi > a && lo < b) || (hi > c && lo < d)) { out.push('within 60 m of a wing gate'); break; }
  }
  // 6. not in a drift zone
  for (const z of track.zones) if (l.to + 90 > z.from && l.from < z.to) { out.push(`overlaps the drift zone ${z.name}`); break; }
  // 7. a straight flight stays over the asphalt, wing and all, wherever it lands
  const lat = r.kind === 'kicker' ? r.lat ?? 0 : 0;
  for (const D of [RAMP.minFlight, 50, 70, RAMP.maxFlight]) {
    const line: FlightLine = { start: [0, 0, 0], target: [0, 0, 0], apex: 0 };
    const a = track.pointAt(at(r.s), lat), b = track.pointAt(at(r.s + D), lat);
    line.start = [a.x, 0, a.z];
    line.target = [b.x, 0, b.z];
    // the line runs through both ends at `lat`, so its distance from the road's centre is the car's
    if (each(r.s, r.s + D, (i) => alongLine(line, track.x[i], track.z[i]).off > track.halfW[i] - FLY.wingHalfSpan)) {
      out.push(`a ${D} m flight would leave the road`);
      break;
    }
  }
  // 8. the nominal flight stays within RAMP.maxHeight of the road
  const nf = nominalFlight(track, r), D = clamp(r.flight ?? RAMP.flight, RAMP.minFlight, RAMP.maxFlight);
  for (let k = 0; k <= 20; k++) {
    const p = onLine(nf, k / 20);
    if (p.y - track.y[at(r.s + (D * k) / 20)] > RAMP.maxHeight) { out.push(`the flight would pass ${RAMP.maxHeight} m above the road`); break; }
  }
  if (r.kind === 'kicker') {
    // 9. a believable kicker on the asphalt
    const len = r.len ?? RAMP.len, h = r.h ?? RAMP.h;
    if (len < 8 || len > 30) out.push(`slope length ${len} m (8 to 30)`);
    if (h < 0.5 || h > 2.5) out.push(`lip height ${h} m (0.5 to 2.5)`);
    if ((2 * h) / len > 0.35) out.push('the lip is steeper than 0.35 rad');
    if (r.w !== undefined) {
      // without w the kicker spans the asphalt wherever it stands
      const w = r.w;
      if (w < 4) out.push(`width ${w} m (at least 4)`);
      if (each(r.s - len, r.s, (i) => Math.abs(lat) + w / 2 > track.halfW[i] + 0.01)) out.push('wider than the asphalt');
    }
  } else {
    // 10. a crest: the top of a hump that throws every car arriving at the expected speed
    let kMax = 0;
    for (let s = l.from; s <= l.to; s += ds) {
      const k = (track.grade[at(s - 4)] - track.grade[at(s + 4)]) / 8;
      kMax = Math.max(kMax, k);
    }
    const vFly = kMax > 0 ? Math.sqrt(G / kMax) : Infinity, need = Math.min(RAMP.crestSpeed, v0 - 8);
    if (vFly > need) out.push(`the crest throws cars only above ${Number.isFinite(vFly) ? Math.round(vFly) : '∞'} m/s (needs ${Math.round(need)}: a sharper top)`);
    if (track.y[at(r.s)] < Math.max(track.y[at(r.s - 20)], track.y[at(r.s + 20)]) + 0.3) out.push('not the top of a hump (0.3 m above the road 20 m either side)');
  }
  return out;
}

/** Problems with a route's ramps (empty = fine): see GAMEPLAY.md, "Placing ramps and rings". */
export function validateRamps(track: Track, ramps: RampSite[] = routePlacements(track.def).ramps): string[] {
  const out: string[] = [];
  const id = track.def.id;
  if (ramps.length > RAMP.perRoute) out.push(`${id}: ${ramps.length} ramps (at most ${RAMP.perRoute})`);
  ramps.forEach((r, k) => {
    for (const p of rampProblems(track, r)) out.push(`${id} ramp ${k} (s ${r.s}): ${p}`);
    // a flight must not land on (or launch over) another ramp
    ramps.forEach((q, j) => {
      if (j <= k) return;
      const a = launchSpan(r), b = launchSpan(q);
      if (a.from - 15 < b.to + 105 && b.from - 15 < a.to + 105) out.push(`${id} ramps ${k} and ${j} overlap`);
    });
  });
  return out;
}

/** Valid lip spots for a default kicker, as runs of road metres: where a city can put one. */
export function rampSpots(track: Track): { from: number; to: number }[] {
  const runs: { from: number; to: number }[] = [];
  const end = track.closed ? track.n : track.raceEnd;
  for (let i = 0; i < end; i++) {
    const s = track.sAt(i);
    if (rampProblems(track, { s, kind: 'kicker' }).length) continue;
    const last = runs[runs.length - 1];
    if (last && s - last.to <= track.ds + 0.01) last.to = s;
    else runs.push({ from: s, to: s });
  }
  return runs;
}

/** A ring in the world: centre, facing (rad, as Vehicle.heading) and radius. */
export interface RingPoint { x: number; y: number; z: number; yaw: number; r: number }

/** Every flight line of a route that rings can sit on: wing-gate glides, then ramp flights. */
function flightLines(track: Track) {
  const ramps = routePlacements(track.def).ramps;
  const lines: { line: FlightLine; kind: 'gate' | 'ramp'; index: number }[] = [];
  track.gates.forEach((g, k) => lines.push({ line: { start: [...g.start] as [number, number, number], target: [...g.target] as [number, number, number], apex: g.apex }, kind: 'gate', index: k }));
  ramps.forEach((r, k) => lines.push({ line: nominalFlight(track, r), kind: 'ramp', index: k }));
  return { lines, ramps };
}

/** The route's rings in the world, in its order; null for a ring that can't be placed (see
 *  validateRings). */
export function resolveRings(track: Track): (RingPoint | null)[] {
  const { lines, ramps } = flightLines(track);
  return routePlacements(track.def).rings.map((ring) => {
    const r = ring.r ?? RING.r, lat = ring.lat ?? 0;
    if (ring.gate !== undefined || ring.ramp !== undefined) {
      const hit = lines.find((l) => (ring.gate !== undefined ? l.kind === 'gate' && l.index === ring.gate : l.kind === 'ramp' && l.index === ring.ramp));
      if (!hit || ring.t === undefined) return null;
      return { ...onLine(hit.line, ring.t, lat, ring.up ?? 0), r };
    }
    if (ring.s !== undefined) {
      const k = ramps.findIndex((q) => { const D = clamp(q.flight ?? RAMP.flight, RAMP.minFlight, RAMP.maxFlight); return ring.s! > q.s && ring.s! < q.s + D; });
      if (k < 0) return null;
      const q = ramps[k], D = clamp(q.flight ?? RAMP.flight, RAMP.minFlight, RAMP.maxFlight);
      const p = onLine(nominalFlight(track, q), (ring.s - q.s) / D, lat);
      const road = track.pointAt(sample(track, ring.s), (q.kind === 'kicker' ? q.lat ?? 0 : 0) + lat);
      return { ...p, y: ring.up !== undefined ? road.y + ring.up : p.y, r };
    }
    if (ring.x !== undefined && ring.y !== undefined && ring.z !== undefined) {
      let yaw = ring.yaw, best = Infinity;
      if (yaw === undefined) for (const l of lines) {
        const a = alongLine(l.line, ring.x, ring.z);
        if (a.t >= 0 && a.t <= 1 && a.off < best) { best = a.off; yaw = onLine(l.line, a.t).yaw; }
      }
      return { x: ring.x, y: ring.y, z: ring.z, yaw: yaw ?? 0, r };
    }
    return null;
  });
}

/** Problems with a route's rings (empty = fine): each in one form, on a flight a car can reach. */
export function validateRings(track: Track): string[] {
  const out: string[] = [];
  const id = track.def.id;
  const { lines, ramps } = flightLines(track);
  const rings = routePlacements(track.def).rings;
  const placed = resolveRings(track);
  const per = new Map<string, number>();
  if (rings.length > RING.perRoute) out.push(`${id}: ${rings.length} rings (at most ${RING.perRoute})`);
  rings.forEach((ring, k) => {
    const bad = (why: string) => out.push(`${id} ring ${k}: ${why}`);
    const forms = [ring.gate !== undefined, ring.ramp !== undefined, ring.s !== undefined, ring.x !== undefined || ring.y !== undefined || ring.z !== undefined].filter(Boolean).length;
    if (forms !== 1) return bad('give exactly one form: gate + t, ramp + t, s, or x, y, z');
    const p = placed[k];
    if (!p) return bad('no such gate or ramp, no t, or not inside a ramp flight');
    // which line it sits on, how far along, and how far off it
    let best: { kind: 'gate' | 'ramp'; index: number; t: number; off: number; dy: number } | null = null;
    for (const l of lines) {
      if (ring.gate !== undefined && !(l.kind === 'gate' && l.index === ring.gate)) continue;
      if (ring.ramp !== undefined && !(l.kind === 'ramp' && l.index === ring.ramp)) continue;
      const a = alongLine(l.line, p.x, p.z);
      if (a.t < 0 || a.t > 1) continue;
      if (!best || a.off < best.off) best = { kind: l.kind, index: l.index, t: a.t, off: a.off, dy: p.y - onLine(l.line, a.t).y };
    }
    if (!best) return bad('not over any flight');
    if (best.t < RING.tMin - 0.01 || best.t > RING.tMax + 0.01) bad(`at ${best.t.toFixed(2)} along its flight (${RING.tMin} to ${RING.tMax})`);
    const r = ring.r ?? RING.r;
    let lean: number = FLY.gateLean;
    if (best.kind === 'ramp') {
      // a ramp flight leans to halfW - wingHalfSpan from the road's centre; its line may be off it
      const q = ramps[best.index], D = clamp(q.flight ?? RAMP.flight, RAMP.minFlight, RAMP.maxFlight);
      const i = sample(track, q.s + best.t * D);
      lean = Math.max(1.5, track.halfW[i] - FLY.wingHalfSpan) - Math.abs(q.kind === 'kicker' ? q.lat ?? 0 : 0);
    }
    if (best.off > lean + r - 0.5) bad(`${best.off.toFixed(1)} m off its flight (at most ${(lean + r - 0.5).toFixed(1)})`);
    if (Math.abs(best.dy) > FLY.ringReach) bad(`${best.dy.toFixed(1)} m above or below its flight (at most ${FLY.ringReach})`);
    const key = `${best.kind} ${best.index}`;
    per.set(key, (per.get(key) ?? 0) + 1);
  });
  for (const [key, n] of per) if (n > RING.perFlight) out.push(`${id}: ${n} rings on ${key} (at most ${RING.perFlight})`);
  return out;
}

/** What a kicker adds to the road at one spot: height (m) and the slope along the road. */
export interface RampHit {
  h: number;
  slope: number;
}

/** The kicker under sample a + f, lateral lat (Track.ground() asks this every call, so it must be
 *  cheap: a per-sample lookup built once per track). Crests add nothing. No ramp: h = 0. */
export function rampAt(track: Track, a: number, f: number, lat: number, out: RampHit): RampHit {
  out.h = 0;
  out.slope = 0;
  const c = kickerCache.get(track) ?? buildKickers(track);
  const k = c.at[a];
  if (k === undefined || k < 0) return out;
  const r = c.kickers[k];
  let d = (a + f) * track.ds - r.from;
  if (track.closed) d -= Math.floor(d / c.loop) * c.loop;
  if (d < 0 || d >= r.len) return out; // the lip ends abruptly
  // across the road: its own width, or the asphalt's full width; bevelled sides
  const side = r.half >= 0 ? r.half - Math.abs(lat - r.lat) : track.halfW[a] - Math.abs(lat);
  if (side <= 0) return out;
  const edge = Math.min(1, side / KICKER_BEVEL);
  const t = d / r.len;
  out.h = r.h * t * t * edge;
  out.slope = ((2 * r.h * t) / r.len) * edge;
  return out;
}

/** A kicker's sides slope down over this much (m). */
export const KICKER_BEVEL = 0.3;

/** A route's kickers, resolved once: the road metres each slope starts at, its length, lip
 *  height, centre and half-width (-1: the asphalt's full width), its look, and per road sample
 *  the kicker over it (-1 for none). */
export interface KickerSet {
  kickers: { site: number; from: number; len: number; h: number; lat: number; half: number; style: NonNullable<RampSite['style']> }[];
  at: Int16Array;
  /** a circuit's length (m) */
  loop: number;
}

const kickerCache = new WeakMap<Track, KickerSet>();

/** The route's kickers (built on first use and kept with the track). */
export function kickersOf(track: Track): KickerSet {
  return kickerCache.get(track) ?? buildKickers(track);
}

function buildKickers(track: Track): KickerSet {
  const at = new Int16Array(track.n).fill(-1);
  const kickers: KickerSet['kickers'] = [];
  routePlacements(track.def).ramps.forEach((r, site) => {
    if (r.kind !== 'kicker') return;
    const len = r.len ?? RAMP.len, k = kickers.length;
    const from = r.s - len;
    kickers.push({ site, from, len, h: r.h ?? RAMP.h, lat: r.lat ?? 0, half: r.w !== undefined ? r.w / 2 : -1, style: r.style ?? 'plate' });
    // every sample whose stretch to the next one touches the slope
    for (let i = Math.floor(from / track.ds); i * track.ds < r.s; i++) {
      const j = track.closed ? track.idx(i) : i;
      if (j >= 0 && j < track.n) at[j] = k;
    }
  });
  const set: KickerSet = { kickers, at, loop: track.n * track.ds };
  kickerCache.set(track, set);
  return set;
}
