// Shared furniture: the balcony, the Rift Bridge, lamp posts, cairns, banner poles and kicker dress (CITY.md 8).
// P5b. Pure TS (no three.js): the placer, scripts/check-world.ts, the tests and art/furniture.ts read it.
//
// Spots come from the route plan, the land and places.ts, never from a built Track, so the art draws
// the same furniture whichever route is raced. The exception is lampPosts(track): each route has its
// own posts (CITY.md 8.5), measured on its track.

import type { Track } from '../../../world/track';
import type { FixedProp, PropWant } from '../../types';
import { rampFlightZones } from '../../../world/placements';
import { BALCONY, GATES, LM, RIFT_BRIDGE } from '../places';
import { sprintY } from '../profile';
import { EVEREST_LAND } from '../land';
import { sacredFixed, SIZES as SACRED_SIZES } from './sacred';
import { villageFixed, SIZES as VILLAGE_SIZES } from './village';
import { caveFixed, SIZES as CAVE_SIZES } from './cave';
import { campFixed, SIZES as CAMP_SIZES } from './camp';
import { iceFixed, sprintNearest, PLACER_GAP, GLIDE_HALF, SIZES as ICE_SIZES } from './ice';

/** Every kind this group places: check-only (its zone draws it; buildProps draws nothing). */
export const FURNITURE_KINDS: string[] = [
  'balcony', 'rift-tower', 'rift-bridge', 'line-pole', 'flood-pole', 'tarn-stand',
];

/** Footprint radius and height (m) of each kind. */
export const SIZES: Record<string, { radius: number; height: number }> = {
  // drawn by buildProps (INSTANCED_PROP_KINDS)
  'lamp-post': { radius: 0.35, height: 3.9 },
  'cairn': { radius: 0.8, height: 2.9 },          // 1.4 m of stones and a prayer stick to 2.9 m; scaled
  'banner-pole': { radius: 0.25, height: 6.4 },
  // check-only (zones)
  'balcony': { radius: 3, height: 7.2 },          // LANDMARKS 10.1: 5.1 m from the corridor at radius 3
  'rift-tower': { radius: 2, height: 5.4 },
  'rift-bridge': { radius: 3, height: 2 },        // the deck's middle, over the rift
  'line-pole': { radius: 0.3, height: 6 },
  'flood-pole': { radius: 0.6, height: 9.5 },
  'tarn-stand': { radius: 4.5, height: 3 },
};

/** Kinds the engine places that buildProps draws, one InstancedMesh each: lamp posts, cairns and
 *  banner poles. Disjoint from every group's check-only kinds. */
export const INSTANCED_PROP_KINDS: string[] = ['lamp-post', 'cairn', 'banner-pole'];

// ---------------------------------------------------------------- the Sky Gate balcony (LANDMARKS 10.1)

/** The balcony: its check footprint (LM), the drawn deck's centre (its road-side edge on the
 *  footprint's nearest point to the road), the direction away from the road (ux, uz), along it
 *  (vx, vz), the road's and the deck's heights (road + 6 m) and its yaw (local +z away from the road). */
export function balconySpec() {
  const p = sprintNearest(BALCONY.x, BALCONY.z);
  let ux = BALCONY.x - p.x, uz = BALCONY.z - p.z;
  const l = Math.hypot(ux, uz);
  ux /= l; uz /= l;
  const off = -SIZES.balcony.radius + BALCONY.d / 2;
  const roadY = sprintY(p.s);
  return {
    x: BALCONY.x, z: BALCONY.z,
    cx: BALCONY.x + ux * off, cz: BALCONY.z + uz * off,
    ux, uz, vx: -uz, vz: ux,
    roadY, deckY: roadY + BALCONY.up,
    yaw: Math.atan2(ux, uz),
  };
}

// ---------------------------------------------------------------- the Rift Bridge (LANDMARKS 10.2)

const RIM_Y = 250;
/** Where the ground at x first stands above the rift's rim height, walking from z outward (dir ±1). */
function rimAt(x: number, z: number, dir: 1 | -1) {
  for (let k = 0; k < 80; k += 0.25) if (EVEREST_LAND.height(x, z + dir * k) > RIM_Y) return z + dir * k;
  return z + dir * 80;
}

/** The Rift Bridge: its towers on the rims (south, north) with the deck's height at each, its span
 *  and sag (1/14), and the two flag lines' poles, 2 m back from the rims. */
export function riftSpec() {
  const mid = (RIFT_BRIDGE.z0 + RIFT_BRIDGE.z1) / 2;
  const x = RIFT_BRIDGE.x;
  const sRim = rimAt(x, mid, 1), nRim = rimAt(x, mid, -1);
  const sZ = sRim + 2.2, nZ = nRim - 2.2;
  const south = { x, z: sZ, y: EVEREST_LAND.height(x, sZ) };
  const north = { x, z: nZ, y: EVEREST_LAND.height(x, nZ) };
  const span = south.z - north.z;
  const lines = RIFT_BRIDGE.flagLines.map((lx) => {
    const s = rimAt(lx, mid, 1) + 2, n = rimAt(lx, mid, -1) - 2;
    return { x: lx, south: { x: lx, z: s, y: EVEREST_LAND.height(lx, s) }, north: { x: lx, z: n, y: EVEREST_LAND.height(lx, n) } };
  });
  return { x, south, north, span, sag: (RIFT_BRIDGE.sag / RIFT_BRIDGE.span) * span, lines };
}

// ---------------------------------------------------------------- the finish floods (LANDMARKS 10.4, CITY.md 8.6)

/** The two flood poles beside the finish gantry: 3 m past its line, the corridor's edge + 4.6 m
 *  either side, their lamps turned back down the road toward the cars coming in. */
export function floodSpec() {
  const g = LM.finishGantry;
  const p = sprintNearest(g.x, g.z);
  const fx = Math.cos(p.a), fz = Math.sin(p.a);
  const rx = -fz, rz = fx;
  const lat = 7 + 2.6 + 4.6 + SIZES['flood-pole'].radius;
  return [-1, 1].map((side) => ({
    x: p.x + fx * 3 + rx * lat * side,
    z: p.z + fz * 3 + rz * lat * side,
    side,
    // local +z toward the road's centre, and back down it
    yaw: Math.atan2(-rx * side - fx * 0.8, -rz * side - fz * 0.8),
  }));
}

// ---------------------------------------------------------------- the tarn (LANDMARKS 11)

/** The Tarn stand (its front toward the Tarn Gate's lip) and the three tarn cairns, each with its
 *  6 m pole, on the south shore. */
export function tarnSpec() {
  const st = LM.tarnStand;
  const g = GATES[2];
  return {
    // the stand's front is its local -z
    stand: { x: st.x, z: st.z, yaw: Math.atan2(st.x - g.launch[0], st.z - g.launch[1]) },
    cairns: [
      { x: -217, z: -814, scale: 1.25 },
      { x: -193, z: -814.5, scale: 1.4 },
      { x: -205, z: -826, scale: 1.1 },
    ].map((c, i) => ({ ...c, pole: { x: c.x + 1.1, z: c.z - 0.7 }, yaw: i * 1.9 })),
  };
}

/** The group's props at exact spots (check-only, plus the tarn's cairns, which buildProps draws). */
export function furnitureFixed(track: Track): FixedProp[] {
  void track;
  const out: FixedProp[] = [];
  const b = balconySpec();
  out.push({ kind: 'balcony', x: b.x, z: b.z, rot: b.yaw, y: b.roadY });
  const r = riftSpec();
  out.push({ kind: 'rift-tower', x: r.south.x, z: r.south.z, rot: 0, y: r.south.y - 2 });
  out.push({ kind: 'rift-tower', x: r.north.x, z: r.north.z, rot: 0, y: r.north.y - 2 });
  out.push({ kind: 'rift-bridge', x: r.x, z: (r.south.z + r.north.z) / 2, rot: 0, y: Math.min(r.south.y, r.north.y) - r.sag - 1 });
  for (const l of r.lines) for (const p of [l.south, l.north]) out.push({ kind: 'line-pole', x: p.x, z: p.z, rot: 0 });
  for (const f of floodSpec()) out.push({ kind: 'flood-pole', x: f.x, z: f.z, rot: f.yaw });
  const t = tarnSpec();
  out.push({ kind: 'tarn-stand', x: t.stand.x, z: t.stand.z, rot: t.stand.yaw });
  for (const c of t.cairns) {
    out.push({ kind: 'cairn', x: c.x, z: c.z, rot: c.yaw, scale: c.scale });
    out.push({ kind: 'line-pole', x: c.pole.x, z: c.pole.z, rot: 0 });
  }
  return out;
}

/** Props the placer searches for. */
export function wants(track: Track): PropWant[] {
  void track;
  return [];
}

// ---------------------------------------------------------------- lamp posts (CITY.md 8.5)

/** CITY.md 8.5's lamp zones: route, road metres from and to, spacing (m), sides (+1 right, -1 left). */
export const LAMP_ZONES: { route: string; from: number; to: number; every: number; sides: (1 | -1)[] }[] = [
  { route: 'everest-windhorse', from: 0, to: 200, every: 18, sides: [1, -1] },
  { route: 'everest-windhorse', from: 1016, to: 1316, every: 24, sides: [1] },
  { route: 'everest-windhorse', from: 4180, to: 4300, every: 16, sides: [1, -1] },
  { route: 'everest-basecamp', from: 1950, to: 2117, every: 24, sides: [1] },
  { route: 'everest-basecamp', from: 0, to: 200, every: 24, sides: [1] },
];

/** Metres from the corridor's edge to a lamp post's footprint. */
export const LAMP_GAP = 4.6;

/** A kind's size from any Everest group (kit.ts merges them; importing it here would be a cycle). */
function sizeOf(kind: string) {
  return SIZES[kind] ?? ICE_SIZES[kind] ?? CAMP_SIZES[kind] ?? SACRED_SIZES[kind] ?? VILLAGE_SIZES[kind] ?? CAVE_SIZES[kind];
}

/** Gap (m) from (x, z) to the track's corridor edge, from its samples (exact enough within 30 m). */
function corridorGap(track: Track, x: number, z: number) {
  let best = Infinity;
  track.forEachSampleNear(x, z, 40, (i) => {
    const d = Math.hypot(track.x[i] - x, track.z[i] - z) - track.halfW[i] - track.shoulder;
    if (d < best) best = d;
  });
  return best;
}

/** Gap (m) from (x, z) to the track's glide bands. */
function glideGap(track: Track, x: number, z: number) {
  let best = Infinity;
  for (const g of track.gates) {
    const ax = g.start[0], az = g.start[2], dx = g.target[0] - ax, dz = g.target[2] - az;
    const l2 = dx * dx + dz * dz;
    const t = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
    best = Math.min(best, Math.hypot(x - (ax + dx * t), z - (az + dz * t)) - GLIDE_HALF);
  }
  return best;
}

/** Lamp posts along the route's lamp zones, at the corridor's edge + 4.6 m, facing the road (CITY.md
 *  8.5). A spot within 4 m of another fixed prop's footprint, in a glide band or in a ramp's flight
 *  span is skipped. Each route gets only its own posts. */
export function lampPosts(track: Track): FixedProp[] {
  const zones = LAMP_ZONES.filter((z) => z.route === track.def.id);
  if (!zones.length) return [];
  const r = SIZES['lamp-post'].radius;
  const others = [
    ...sacredFixed(track), ...villageFixed(track), ...caveFixed(track),
    ...campFixed(track), ...iceFixed(track), ...furnitureFixed(track),
  ].map((f) => ({ x: f.x, z: f.z, r: f.radius ?? (sizeOf(f.kind)?.radius ?? 1) * (f.scale ?? 1) }));
  const L = track.length;
  const flights = rampFlightZones(track.def);
  const inFlight = (s: number) => flights.some((f) => {
    if (!track.closed) return s >= f.from && s <= f.to;
    const d = (((s - f.from) % L) + L) % L;
    return d <= f.to - f.from;
  });
  const out: FixedProp[] = [];
  for (const zn of zones) {
    for (let s = zn.from; s < zn.to; s += zn.every) {
      if (inFlight(s)) continue;
      const i = track.idx(Math.round(s / track.ds));
      if (track.inShortcut(i)) continue;
      for (const side of zn.sides) {
        const lat = (track.halfW[i] + track.shoulder + LAMP_GAP + r) * side;
        const x = track.x[i] + track.rx[i] * lat, z = track.z[i] + track.rz[i] * lat;
        if (corridorGap(track, x, z) - r < PLACER_GAP) continue;
        if (glideGap(track, x, z) - r < PLACER_GAP) continue;
        if (others.some((o) => Math.hypot(o.x - x, o.z - z) - o.r < 4)) continue;
        // the post's front (+z, its arm and lantern) turns to the road
        out.push({ kind: 'lamp-post', x, z, rot: Math.atan2(-track.rx[i] * side, -track.rz[i] * side) });
      }
    }
  }
  return out;
}
