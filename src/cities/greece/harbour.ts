// The harbour: kaikia at the fishing quay and the old port, bollards, nets, taverna tables,
// awnings, the fish market's stalls and the lighthouse (CITY.md 8.2). Every spot is worked out once
// from the Helios Run's road and the ground (the same list for both routes, so the town looks the
// same whichever race is on), then cached. Pure TS (no three.js).

import type { Track } from '../../world/track';
import type { FixedProp } from '../types';
import { roadTrack, ROAD_IDS } from './roadGrid';
import { LIGHTHOUSE } from './places';

/** Footprint radius and height (m) of each kind at scale 1. */
export const HARBOUR_SIZES: Record<string, { radius: number; height: number }> = {
  /** drawn by the kaikia extra, not buildProps (water: true) */
  kaiki: { radius: 4.5, height: 4 },
  bollard: { radius: 0.4, height: 0.8 },
  nets: { radius: 1.0, height: 0.6 },
  taverna: { radius: 1.6, height: 1.0 },
  awning: { radius: 2.5, height: 2.6 },
  stall: { radius: 2.0, height: 2.0 },
  lighthouse: { radius: 3, height: 14 },
};

const fishing: [number, number][] = [
  [-340.5, 20], [-338.5, 28], [-338.5, 36], [-336.0, 44], [-337.0, 52], [-342.5, 60], [-343.0, 68],
  [-344.0, 76], [-345.0, 84], [-339.5, 92], [-339.0, 100], [-340.0, 108],
];
const oldPort: [number, number][] = [
  [-596.1, -193.9], [-585.1, -189.9], [-574.1, -185.9], [-563.1, -181.9], [-552.1, -177.9], [-541.1, -173.4],
];
/** The 18 kaikia (CITY.md 8.2): [x, z, rot], stern to the quay, all afloat. */
export const KAIKI_SPOTS: [number, number, number][] = [
  ...fishing.map(([x, z]) => [x, z, 0] as [number, number, number]),
  ...oldPort.map(([x, z]) => [x, z, 1.22] as [number, number, number]),
];
/** A kaiki's half length along its keel (m): the bow lies along local -x, the stern along +x. */
export const KAIKI_HALF = 4.4;

/** The Quay ring over the fish market (CITY.md 5.3): nothing over 2 m within 20 m of it. */
export const QUAY_RING = { x: -304.1, y: 20.2, z: 59.2, keep: 20 };

/** Harbour props keep this far beyond both corridors, and stand on ground at least this high. */
export const HARBOUR_CLEAR = 5;
export const HARBOUR_DRY = 0.5;

/** The two quays (road metres on the Helios Run, the sea on its left). */
export const QUAYS = { fishing: { from: 440, to: 640 }, oldPort: { from: 880, to: 980 } };

const HELIOS = 'greece-helios';

/** Metres from (x, z) to `track`'s drivable corridor (asphalt + shoulder), searched within 80 m
 *  (farther reads as 80+). The same measure as sceneryLayout's corridorDistance, kept here so this
 *  pure module needs no import from the world's layout (an import cycle through the city list). */
export function corridorGap(track: Track, x: number, z: number): number {
  let best = Infinity;
  const segs = track.closed ? track.n : track.n - 1;
  track.forEachSampleNear(x, z, 80, (k) => {
    for (let s = k - 1; s <= k; s++) {
      const a = s < 0 ? (track.closed ? s + track.n : -1) : s;
      if (a < 0 || a >= segs) continue;
      const b = (a + 1) % track.n;
      const ax = track.x[a], az = track.z[a], dx = track.x[b] - ax, dz = track.z[b] - az;
      const l2 = dx * dx + dz * dz;
      const f = l2 > 0 ? Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
      const gap = Math.hypot(x - ax - dx * f, z - az - dz * f) - (track.halfW[a] + (track.halfW[b] - track.halfW[a]) * f + track.shoulder);
      if (gap < best) best = gap;
    }
  });
  return Number.isFinite(best) ? best : 80;
}

/** Metres from (x, z) to the nearer of both routes' corridors. */
export function corridorBoth(x: number, z: number) {
  let best = Infinity;
  for (const id of ROAD_IDS) best = Math.min(best, corridorGap(roadTrack(id), x, z));
  return best;
}

/** Ground under the harbour: the lower of both routes' terrain (each carves beside its own road, and
 *  the prop placer reads the racing route's). */
export const harbourGround = (x: number, z: number) =>
  Math.min(roadTrack(ROAD_IDS[0]).terrainHeight(x, z), roadTrack(ROAD_IDS[1]).terrainHeight(x, z));

/** Lowest ground under a footprint (centre and four points at 0.75 r, as the prop placer reads it). */
export function footprintMin(x: number, z: number, r: number) {
  const k = r * 0.75, g = harbourGround;
  return Math.min(g(x, z), g(x + k, z), g(x - k, z), g(x, z + k), g(x, z - k));
}

/** A footprint that stands on dry quay, clear of both roads. */
function fits(x: number, z: number, r: number) {
  return footprintMin(x, z, r) >= HARBOUR_DRY + 0.05 && corridorBoth(x, z) - r >= HARBOUR_CLEAR + 0.25;
}

interface Station { x: number; z: number; ox: number; oz: number; edge: number; water: number }

/** The road at `s` on the Helios Run, its left (seaward) normal, its corridor edge and how far out
 *  from the centre line the water starts (Infinity: none within 60 m of the edge). */
function station(s: number): Station {
  const t = roadTrack(HELIOS);
  const i = t.idx(Math.round(s / t.ds));
  const ox = -t.rx[i], oz = -t.rz[i];
  const edge = t.halfW[i] + t.shoulder;
  let water = Infinity;
  for (let d = edge; d <= edge + 60; d += 0.25) {
    if (harbourGround(t.x[i] + ox * d, t.z[i] + oz * d) < 0) { water = d; break; }
  }
  return { x: t.x[i], z: t.z[i], ox, oz, edge, water };
}

/** The first lateral offset (from `want` outward, then inward) where a footprint of radius r fits,
 *  short of the water. */
function settle(st: Station, r: number, want: number): [number, number] | null {
  const lo = st.edge + HARBOUR_CLEAR + r, hi = Math.min(st.water - r - 0.3, st.edge + 45);
  const tries: number[] = [];
  for (let d = Math.max(lo, want); d <= hi; d += 0.25) tries.push(d);
  for (let d = Math.min(want, hi) - 0.25; d >= lo; d -= 0.25) tries.push(d);
  for (const d of tries) {
    const x = st.x + st.ox * d, z = st.z + st.oz * d;
    if (fits(x, z, r)) return [x, z];
  }
  return null;
}

const faceRoad = (x: number, z: number, st: Station) => Math.atan2(st.x - x, st.z - z);
/** Horizontal metres from a footprint's edge to the Quay ring. */
export const quayRingGap = (x: number, z: number, r: number) => Math.hypot(x - QUAY_RING.x, z - QUAY_RING.z) - r;

let cache: FixedProp[] | null = null;

function build(): FixedProp[] {
  const out: FixedProp[] = [];
  const put = (kind: string, x: number, z: number, rot: number, variant?: number) =>
    out.push(variant === undefined ? { kind, x, z, rot } : { kind, x, z, rot, variant });
  const taken = (x: number, z: number, r: number) =>
    out.some((o) => o.kind !== 'kaiki' && Math.hypot(o.x - x, o.z - z) < HARBOUR_SIZES[o.kind].radius + r + 0.3);
  // the kaikia, afloat (the extra draws them at sea level)
  for (const [x, z, rot] of KAIKI_SPOTS) out.push({ kind: 'kaiki', x, z, rot, y: 0, water: true });
  // bollards every 8 m along both quay edges, 1.5 m in from the water
  const bR = HARBOUR_SIZES.bollard.radius;
  for (const q of [QUAYS.fishing, QUAYS.oldPort]) {
    for (let s = q.from; s <= q.to; s += 8) {
      const st = station(s);
      if (!Number.isFinite(st.water)) continue;
      for (let d = st.water - 1.5 - bR; d >= st.water - 4.5; d -= 0.25) {
        const x = st.x + st.ox * d, z = st.z + st.oz * d;
        if (fits(x, z, bR)) { put('bollard', x, z, 0); break; }
      }
    }
  }
  // the fish market: 6 stalls in a row beside the quay, under the Quay ring (each at most 2 m tall)
  const sR = HARBOUR_SIZES.stall.radius;
  for (const s of [484, 490, 496, 502, 508, 514, 478, 520, 472, 526]) {
    if (out.filter((o) => o.kind === 'stall').length >= 6) break;
    const st = station(s);
    const p = settle(st, sR, st.edge + HARBOUR_CLEAR + sR + 0.2);
    if (p && !taken(p[0], p[1], sR)) put('stall', p[0], p[1], faceRoad(p[0], p[1], st));
  }
  // taverna tables in pairs under an awning: 10 along s 370-566, 6 at the old port
  const tR = HARBOUR_SIZES.taverna.radius, aR = HARBOUR_SIZES.awning.radius;
  const tavernas = (stations: number[], pairs: number) => {
    let made = 0;
    for (const s of stations) {
      if (made >= pairs) break;
      const st = station(s);
      const p = settle(st, aR, st.edge + HARBOUR_CLEAR + aR + 0.5);
      if (!p || taken(p[0], p[1], aR)) continue;
      const rot = faceRoad(p[0], p[1], st);
      // two tables side by side along the road, under one awning
      const ax = -st.oz, az = st.ox;
      const tables = [-1.7, 1.7].map((k) => [p[0] + ax * k, p[1] + az * k] as [number, number]);
      if (!tables.every(([x, z]) => fits(x, z, tR))) continue;
      for (const [x, z] of tables) put('taverna', x, z, rot);
      if (quayRingGap(p[0], p[1], aR) >= QUAY_RING.keep) put('awning', p[0], p[1], rot);
      made++;
    }
  };
  tavernas([372, 400, 428, 456, 540, 552, 564, 388, 416, 444], 5);
  tavernas([900, 925, 950, 975, 912, 937, 962, 890], 3);
  // nets: 8 on the fishing quay, 4 at the old port, heaped near the water
  const nR = HARBOUR_SIZES.nets.radius;
  const nets = (from: number, to: number, n: number) => {
    let placed = 0;
    for (let k = 0; placed < n && k < n * 6; k++) {
      const s = from + ((k * 0.618034) % 1) * (to - from);
      const st = station(s);
      const p = settle(st, nR, Number.isFinite(st.water) ? st.water - 3.2 : st.edge + 8);
      if (!p || taken(p[0], p[1], nR)) continue;
      put('nets', p[0], p[1], (k * 1.7) % (Math.PI * 2), ((k % 4) + 0.5) / 4);
      placed++;
    }
  };
  nets(QUAYS.fishing.from, QUAYS.fishing.to, 8);
  nets(QUAYS.oldPort.from, QUAYS.oldPort.to, 4);
  // the lighthouse on the western headland
  out.push({ kind: 'lighthouse', x: LIGHTHOUSE.x, z: LIGHTHOUSE.z, rot: Math.PI / 2 });
  return out;
}

export function harbourFixed(_track: Track): FixedProp[] {
  if (!cache) cache = build();
  return cache;
}
