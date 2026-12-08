// Ramp flights: where a route's ramps launch a car, and the flight line each launch gets (shaped
// like a wing gate's glide, so the glide's camera, HUD, sound and replays work unchanged). The
// rings each flight can take. Pure TypeScript (no three.js).

import { RAMP, FLY, kickersOf, resolveRings, routePlacements, type RampSite, type RingPoint } from '../world/placements';
import { glideShape, type GroundHit, type Track, type WingGate } from '../world/track';
import { clamp, lerp, smoothstep } from '../core/math';

/** Where a route's ramps launch cars, per road sample: the ramp (index into the route's ramps)
 *  whose launch window covers it, or -1. A kicker launches from 2 m before its lip to 8 m past
 *  it; a crest from RAMP.crestBefore m before its top to RAMP.crestAfter m past it. */
export interface RampWindows {
  ramps: RampSite[];
  at: Int8Array;
  /** per ramp: its kicker in kickersOf(track), or -1 for a crest */
  kicker: number[];
}

const windowCache = new WeakMap<Track, RampWindows>();
const ringCache = new WeakMap<Track, RingPoint[]>();

export function rampWindows(track: Track): RampWindows {
  const hit = windowCache.get(track);
  if (hit) return hit;
  const ramps = routePlacements(track.def).ramps;
  const at = new Int8Array(track.n).fill(-1);
  const kickers = kickersOf(track).kickers;
  const kicker = ramps.map((_, k) => kickers.findIndex((q) => q.site === k));
  ramps.forEach((r, k) => {
    const from = r.kind === 'crest' ? r.s - RAMP.crestBefore : r.s - 2;
    const to = r.kind === 'crest' ? r.s + RAMP.crestAfter : r.s + 8;
    for (let i = Math.floor(from / track.ds); i * track.ds <= to; i++) {
      const j = track.closed ? track.idx(i) : i;
      if (j >= 0 && j < track.n) at[j] = k;
    }
  });
  const set = { ramps, at, kicker };
  windowCache.set(track, set);
  return set;
}

/** The route's rings in the world (those that resolve), once per track. */
export function ringsOf(track: Track): RingPoint[] {
  let rings = ringCache.get(track);
  if (!rings) {
    rings = resolveRings(track).filter((r): r is RingPoint => r !== null);
    ringCache.set(track, rings);
  }
  return rings;
}

/** How far (m) a ramp throws a car leaving it at speed v with this wing: RAMP.flight at 35 m/s,
 *  in proportion to the speed, within RAMP.minFlight..maxFlight. */
export function flightLength(site: RampSite, v: number, wingLift: number) {
  return clamp(((site.flight ?? RAMP.flight) * wingLift * v) / 35, RAMP.minFlight, RAMP.maxFlight);
}

/** Below FULL_FLIGHT m/s a ramp flight shrinks towards a real hop, so a slow car doesn't float:
 *  at RAMP.wingSpeed it is HOP_LENGTH as long (never under RAMP.minFlight) and HOP_APEX m high. */
const FULL_FLIGHT = 30;
const HOP_LENGTH = 0.6;
const HOP_APEX = 1.5;

/** A ramp flight's line, from where the car leaves the ground (x, y, z at road metres s, lat
 *  across) to a point D metres down the same road, kept over the asphalt, 0.3 m above it. */
export function rampLine(track: Track, site: RampSite, s: number, car: { x: number; y: number; z: number; lat: number; vx: number; vz: number; wingLift: number }): WingGate {
  const v = Math.hypot(car.vx, car.vz);
  const full = smoothstep(RAMP.wingSpeed, FULL_FLIGHT, v);
  const D = Math.max(RAMP.minFlight, flightLength(site, v, car.wingLift) * lerp(HOP_LENGTH, 1, full));
  const sample = (m: number) => (track.closed ? track.idx(Math.round(m / track.ds)) : clamp(Math.round(m / track.ds), 0, track.n - 1));
  const launch = sample(s), land = sample(s + D);
  const edge = Math.max(1.5, track.halfW[land] - FLY.wingHalfSpan);
  const p = track.pointAt(land, clamp(car.lat, -edge, edge));
  const start: [number, number, number] = [car.x, car.y, car.z];
  const target: [number, number, number] = [p.x, p.y + 0.3, p.z];
  const dx = target[0] - start[0], dz = target[2] - start[2];
  return {
    kickFrom: launch, launch, land, side: 1, inSide: 1, latIn: 0, latOut: 0, kickH: 0,
    start, target, bearing: Math.atan2(dx, dz), span: Math.max(1, Math.hypot(dx, dz)),
    apex: lerp(HOP_APEX, clamp(0.12 * D, 4, 10), full), minSpeed: RAMP.wingSpeed,
    holo: { from: launch, to: launch - 1 }, gaps: [],
  };
}

/** Does a car at sample i, lateral lat, leave ramp k of this route in a way that flies? (On the
 *  kicker itself for a narrow one; anywhere across the road for a full-width kicker or a crest.) */
export function onRamp(track: Track, w: RampWindows, k: number, lat: number) {
  const q = w.kicker[k];
  if (q < 0) return true;
  const kk = kickersOf(track).kickers[q];
  return kk.half < 0 || Math.abs(lat - kk.lat) <= kk.half + 0.5;
}

/** A gate's dive room: per 1/ROOM_N of its line, how far (m) a dive may take a car under the line
 *  and still pass `floor` m over the highest ground or water across the glide's corridor (the
 *  line ± FLY.gateLean, plus a metre). Looking ahead, the room shrinks by at most ROOM_RISE m per
 *  metre of line, so a diving car is already climbing back when a cliff comes up under it. */
export const ROOM_N = 100;
const ROOM_RISE = 0.25;
const roomCache = new WeakMap<WingGate, { floor: number; room: Float32Array }>();

export function gateRoom(track: Track, g: WingGate, floor: number): Float32Array {
  const hit = roomCache.get(g);
  if (hit && hit.floor === floor) return hit.room;
  const room = new Float32Array(ROOM_N + 1);
  const dx = g.target[0] - g.start[0], dz = g.target[2] - g.start[2];
  const sx = -dz / g.span, sz = dx / g.span;
  const out: GroundHit = { y: 0, nx: 0, ny: 1, nz: 0, surface: 'asphalt', onRoad: true, index: 0, lat: 0 };
  const reach = FLY.gateLean + 1;
  for (let k = 0; k <= ROOM_N; k++) {
    const t = k / ROOM_N;
    let top = -Infinity;
    for (const o of [-1, -0.5, 0, 0.5, 1]) {
      const x = g.start[0] + dx * t + sx * o * reach, z = g.start[2] + dz * t + sz * o * reach;
      top = Math.max(top, track.ground(x, z, track.nearestGlobal(x, z), out).y);
    }
    room[k] = Math.max(0, lerp(g.start[1], g.target[1], t) + g.apex * glideShape(t) - top - floor);
  }
  const step = (g.span / ROOM_N) * ROOM_RISE;
  for (let k = ROOM_N - 1; k >= 0; k--) room[k] = Math.min(room[k], room[k + 1] + step);
  roomCache.set(g, { floor, room });
  return room;
}

/** The dive room at fraction t of a line (interpolated). */
export function roomAt(room: Float32Array, t: number) {
  const u = clamp(t, 0, 1) * ROOM_N, k = Math.min(ROOM_N - 1, Math.floor(u));
  return lerp(room[k], room[k + 1], u - k);
}
