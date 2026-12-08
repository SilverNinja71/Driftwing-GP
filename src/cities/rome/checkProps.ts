// What check-world sees of Rome (CITY.md 6.2): every landmark's footprint covered by check-only
// circles (each at most 12 m across its radius, reaching at most ~1 m past the footprint), the arch
// props over the road, the river piers, the palazzi and the lamp posts. Rome's art draws all of
// these itself (EXTRA_KINDS); the engine's prop builder only sees the street furniture.
// Pure TS (no three.js).

import type { Track } from '../../world/track';
import type { FixedProp } from '../types';
import { hash2 } from '../../core/rng';
import {
  APPARATO, AQUEDUCT_ARCH, FABRICIO_UNDERPASS, FLIGHTS, LANDMARKS_AT, TUNNEL, VEXILLA_S, VEXILLUM,
  type ArchAt, type Footprint, type Landmark, inside, landmarkAt, outline,
} from './places';
import { BASINS, HILLS, ellR, inVittorianoCut } from './terrain';
import { biomeAt } from './land';

/** Clearance kept beyond the engine's 4 m (placeProps drops anything under 4.5). */
const KEEP = 4.6;
const GLIDE_HALF = 8.6;

/** Distance (m) from (x, z) to the drivable corridor's edge (negative inside it). */
export function roadGap(t: Track, x: number, z: number): number {
  const i = t.nearestGlobal(x, z);
  if (i < 0) return Infinity;
  let best = Infinity;
  const segs = t.closed ? t.n : t.n - 1;
  for (let s = i - 3; s <= i + 2; s++) {
    const a = t.closed ? ((s % t.n) + t.n) % t.n : s;
    if (a < 0 || a >= segs) continue;
    const b = (a + 1) % t.n;
    const ax = t.x[a], az = t.z[a], dx = t.x[b] - ax, dz = t.z[b] - az;
    const l2 = dx * dx + dz * dz;
    const u = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
    const edge = t.halfW[a] + (t.halfW[b] - t.halfW[a]) * u + t.shoulder;
    best = Math.min(best, Math.hypot(x - ax - dx * u, z - az - dz * u) - edge);
  }
  return best;
}

/** Distance (m) in plan from (x, z) to the nearest wing-gate glide line. */
export function glideLineDist(t: Track, x: number, z: number): number {
  let best = Infinity;
  for (const g of t.gates) {
    const ax = g.start[0], az = g.start[2], dx = g.target[0] - ax, dz = g.target[2] - az;
    const l2 = dx * dx + dz * dz;
    const u = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
    best = Math.min(best, Math.hypot(x - ax - dx * u, z - az - dz * u));
  }
  return best;
}

/** Can a plain prop of this radius and height stand here (the engine's and check-world's rules)? */
export function legal(t: Track, x: number, z: number, r: number, h: number): boolean {
  if (roadGap(t, x, z) - r < KEEP) return false;
  const gd = glideLineDist(t, x, z) - r;
  if (gd - GLIDE_HALF < KEEP) return false;
  if (h > 10 && gd < 28.6 + 0.4) return false;
  return true;
}

const wet = (t: Track, x: number, z: number) => {
  const w = t.def.land.waterAt(x, z);
  return w !== null && t.terrainHeight(x, z) < w;
};

/** Circles covering a footprint: a band of circles along the outline (centred inside it, each
 *  reaching `tol` past it), a grid of bigger circles that fit inside for the interior, then small
 *  circles for any point of a 1 m raster still uncovered. None reaches more than `tol` past the
 *  outline; none is over `maxR`. */
const CIRCLES = new Map<string, [number, number, number][]>();
export function footprintCircles(lm: Landmark, tol = 1.0, maxR = 12): [number, number, number][] {
  // the same for every track: worked out once per landmark
  const key = `${lm.kind}:${lm.x}:${lm.z}:${tol}:${maxR}`;
  let c = CIRCLES.get(key);
  if (!c) CIRCLES.set(key, (c = circlesOf(lm, tol, maxR)));
  return c;
}
function circlesOf(lm: Landmark, tol: number, maxR: number): [number, number, number][] {
  const f = lm.footprint;
  if (f.shape === 'circ' && f.r <= maxR) return [[lm.x, lm.z, f.r]];
  const ext = f.shape === 'circ' ? f.r : f.shape === 'rect' ? Math.hypot(f.w, f.d) / 2 : Math.max(f.rx, f.rz);
  const rim = outline(lm, 1);
  const edgeDist = (x: number, z: number) => {
    let d = Infinity;
    for (const [px, pz] of rim) { const q = (px - x) ** 2 + (pz - z) ** 2; if (q < d) d = q; }
    return Math.sqrt(d);
  };
  const out: [number, number, number][] = [];
  const fit = (x: number, z: number, want: number) => {
    if (!inside(lm, x, z)) return 0;
    return Math.min(want, maxR, edgeDist(x, z) + tol - 0.1);
  };
  // the band: inset 5 m along the outline every 6 m, and a small circle at each corner
  const rb = 6, inset = rb - tol;
  const minHalf = f.shape === 'circ' ? f.r : f.shape === 'rect' ? Math.min(f.w, f.d) / 2 : Math.min(f.rx, f.rz);
  const k = Math.min(inset, minHalf * 0.98);
  const shrunk: Footprint = f.shape === 'circ' ? { shape: 'circ', r: f.r - k }
    : f.shape === 'rect' ? { ...f, w: f.w - 2 * k, d: f.d - 2 * k } : { ...f, rx: f.rx - k, rz: f.rz - k };
  for (const [cx, cz] of outline({ ...lm, footprint: shrunk }, 6)) {
    const r = fit(cx, cz, rb);
    if (r > 0.5) out.push([cx, cz, r]);
  }
  // the interior: square cells covered by their circumcircles, halved until they fit
  const rec = (x: number, z: number, side: number) => {
    const r = (side / 2) * Math.SQRT2;
    if (edgeDist(x, z) > r + 1 && !inside(lm, x, z)) return;
    if (inside(lm, x, z) && r <= maxR && edgeDist(x, z) + tol - 0.1 >= r) { out.push([x, z, r]); return; }
    if (side <= 4) return;
    const q = side / 4;
    rec(x - q, z - q, side / 2); rec(x + q, z - q, side / 2); rec(x - q, z + q, side / 2); rec(x + q, z + q, side / 2);
  };
  let side = 16;
  while (side < ext * 2) side *= 2;
  rec(lm.x, lm.z, side);
  // anything left on a 1 m raster (and the outline itself)
  const covered = (x: number, z: number) => out.some(([cx, cz, r]) => (x - cx) ** 2 + (z - cz) ** 2 <= r * r);
  const pts: [number, number][] = [...rim];
  for (let x = Math.floor(lm.x - ext); x <= lm.x + ext; x += 1) for (let z = Math.floor(lm.z - ext); z <= lm.z + ext; z += 1) {
    if (inside(lm, x + 0.5, z + 0.5)) pts.push([x + 0.5, z + 0.5]);
  }
  for (const [x, z] of pts) {
    if (covered(x, z)) continue;
    // a circle on the point itself, reaching tol past the outline
    out.push([x, z, Math.min(maxR, edgeDist(x, z) + tol - 0.1)]);
  }
  return out;
}

export interface CheckBuild { props: FixedProp[]; dropped: { kind: string; x: number; z: number; why: string }[] }

/** The landmarks' check circles for a track, legal ones only (the dropped ones are reported). */
const BUILT = new WeakMap<Track, CheckBuild>();
export function landmarkCircles(t: Track): CheckBuild {
  let b = BUILT.get(t);
  if (!b) BUILT.set(t, (b = buildCircles(t)));
  return b;
}
function buildCircles(t: Track): CheckBuild {
  const props: FixedProp[] = [];
  const dropped: CheckBuild['dropped'] = [];
  for (const lm of LANDMARKS_AT) {
    footprintCircles(lm).forEach(([x, z, r], k) => {
      const isWet = wet(t, x, z);
      if (isWet && !lm.water) { dropped.push({ kind: lm.kind, x, z, why: 'water' }); return; }
      if (!isWet && !legal(t, x, z, r, lm.height)) { dropped.push({ kind: lm.kind, x, z, why: 'clearance' }); return; }
      if (isWet && (roadGap(t, x, z) - r < KEEP)) { dropped.push({ kind: lm.kind, x, z, why: 'clearance' }); return; }
      props.push({
        kind: lm.kind, x, z, y: lm.y ?? t.terrainHeight(x, z) - 0.1, rot: 0, variant: (k % 997) / 997,
        radius: r, height: lm.height, water: isWet || undefined,
      });
    });
  }
  return { props, dropped };
}

const archProp = (a: ArchAt, y = a.y): FixedProp => ({
  kind: a.kind, x: a.x, z: a.z, y, rot: a.rot, radius: a.radius, height: a.height, arch: { ...a.arch },
});

/** The arch props over the road: the festival arch at the gate, the aqueduct's road arch, the
 *  bridge's underpass and the six festival cloths across the Fori. */
export function arches(t: Track): FixedProp[] {
  const out = [archProp(APPARATO), archProp(AQUEDUCT_ARCH), archProp(FABRICIO_UNDERPASS)];
  for (let k = 0; k < VEXILLA_S.length; k++) {
    const p = { x: 0, z: 0 };
    const i = t.nearestGlobal(...vexXZ(k, p));
    out.push({ kind: VEXILLUM.kind, x: p.x, z: p.z, y: t.y[i], rot: VEXILLUM.rot, radius: VEXILLUM.radius, height: VEXILLUM.height, arch: { ...VEXILLUM.arch } });
  }
  return out;
}
function vexXZ(k: number, p: { x: number; z: number }): [number, number] {
  const s = 120 + 40 * [0, 1, 2, 6, 7, 8][k];
  const ang = (115 * Math.PI) / 180;
  p.x = 95 + Math.sin(ang) * s; p.z = 85 - Math.cos(ang) * s;
  return [p.x, p.z];
}

/** Is road metre s of this track inside the tunnel's cut (no lamps, props or crowds)? */
export function inTunnelSpan(t: Track, s: number): boolean {
  const c = t.def.id === 'rome-trionfi' ? TUNNEL.cut.trionfi : TUNNEL.cut.anello;
  return s >= c.from && s <= c.to;
}

/** Palazzo footprint: a 24 x 24 m block's half diagonal is 17 m; the rows use 13.6 m (22 x 16). */
export const PALAZZO = { radius: 13.6, height: 22 };

/** The palazzi (CITY.md 7.1, LANDMARKS 6.2): rows of 3-6 along the quarter's streets, facades
 *  parallel to the road, A or B by hash. Over 10 m tall, so 28.6 m from glide lines. */
export function palazzi(t: Track): FixedProp[] {
  const out: FixedProp[] = [];
  const r = PALAZZO.radius;
  const n = t.closed ? t.n : t.raceEnd + 1;
  const step = Math.max(1, Math.round(30 / t.ds));
  const clear = (x: number, z: number) => {
    for (const o of out) if (Math.hypot(o.x - x, o.z - z) < 2 * r + 1.5) return false;
    return true;
  };
  for (let i = 0; i < n; i += step) {
    for (const side of [1, -1]) {
      const edge = t.halfW[i] + t.shoulder;
      for (const extra of [KEEP + 1, 34, 64, 96]) {
        const o = edge + r + extra;
        const x = t.x[i] + t.rx[i] * o * side, z = t.z[i] + t.rz[i] * o * side;
        if (biomeAt(x, z) !== 'quarter') continue;
        if (openGround(x, z)) continue;
        if (inVittorianoCut(x, z, r + 6)) continue;
        if (landmarkAt(x, z, r + 6)) continue;
        if (!legal(t, x, z, r, PALAZZO.height)) continue;
        if (flightClear(x, z) < r + 22) continue;
        if (wet(t, x, z)) continue;
        // level ground under it, and not over an embankment
        const hs = [t.terrainHeight(x, z), t.terrainHeight(x + r * 0.7, z), t.terrainHeight(x - r * 0.7, z), t.terrainHeight(x, z + r * 0.7), t.terrainHeight(x, z - r * 0.7)];
        const lo = Math.min(...hs), hi = Math.max(...hs);
        if (hi - lo > 4 || lo < 4) continue;
        if (!clear(x, z)) continue;
        const v = hash2(Math.round(x), Math.round(z));
        out.push({
          kind: v < 0.55 ? 'rome-palazzo-a' : 'rome-palazzo-b', x, z, y: lo - 0.15,
          rot: Math.atan2(-t.rx[i] * side, -t.rz[i] * side), variant: hash2(Math.round(z), Math.round(x)),
          radius: r, height: PALAZZO.height,
        });
      }
    }
  }
  return out;
}

/** Ground kept free of palazzi so the ancient city reads: the hills' slopes, the Circus's banks and
 *  San Gregorio between the Palatine and the Celian (pines and ruins there, not blocks). */
function openGround(x: number, z: number) {
  for (const h of HILLS) if (ellR(x, z, h.x, h.z, h.rx, h.rz, h.rot) < 1.0) return true;
  const c = BASINS[0];
  if (ellR(x, z, c.x, c.z, c.rx, c.rz, c.rot) < 1.5) return true;
  return x > 380 && x < 520 && z > 540 && z < 860;
}

/** Plan distance to the nearest ramp or gate flight segment (the world-space FLIGHTS). */
function flightClear(x: number, z: number) {
  let best = Infinity;
  for (const f of FLIGHTS) {
    const ax = f.from[0], az = f.from[2], dx = f.to[0] - ax, dz = f.to[2] - az;
    const l2 = dx * dx + dz * dz;
    const u = Math.max(-0.2, Math.min(1.2, ((x - ax) * dx + (z - az) * dz) / l2));
    best = Math.min(best, Math.hypot(x - ax - dx * u, z - az - dz * u));
  }
  return best;
}

/** Cast-iron lamp posts on the right, at s = 15 + 30k (the road shader's pools fall under them),
 *  skipping the tunnel, water, footprints and any spot a rule forbids. 14.2 m out (not 13.7: the
 *  engine keeps 4.5 m from the corridor's edge, 9.1 m out at width 13). */
export const LAMP = { off: 14.2, every: 30, first: 15, height: 5, radius: 0.35, head: 4.6 };
export function lampPosts(t: Track): FixedProp[] {
  const out: FixedProp[] = [];
  const end = t.closed ? t.length : t.sAt(t.raceEnd);
  const put = (s: number, side: 1 | -1) => {
    if (inTunnelSpan(t, s)) return;
    const i = t.idx(Math.round(s / t.ds));
    const o = (t.halfW[i] + t.shoulder + LAMP.off - 9.1) * side;
    const x = t.x[i] + t.rx[i] * o, z = t.z[i] + t.rz[i] * o;
    if (wet(t, x, z)) return;
    if (landmarkAt(x, z, 1.5)) return;
    if (!legal(t, x, z, LAMP.radius, LAMP.height)) return;
    if (out.some((p) => Math.hypot(p.x - x, p.z - z) < 8)) return;
    out.push({ kind: 'rome-lamppost', x, z, y: t.terrainHeight(x, z) - 0.05, rot: Math.atan2(-t.rx[i] * side, -t.rz[i] * side), radius: LAMP.radius, height: LAMP.height });
  };
  for (let s = LAMP.first; s < end; s += LAMP.every) put(s, 1);
  // Piazza Venezia: a ring of lamps round the outside of the hairpin, so its line shows at night
  const pv = t.def.id === 'rome-trionfi' ? PV_LAMPS.trionfi : PV_LAMPS.anello;
  for (let s = pv.from; s <= pv.to; s += PV_LAMPS.every) put(s, -1);
  return out;
}

/** Where the hairpin's extra lamps stand (both routes' s), on the left, round the bend's outside. */
export const PV_LAMPS = { anello: { from: 2850, to: 3010 }, trionfi: { from: 1247, to: 1407 }, every: 16 };

/** Where the lamp heads hang (for the night glows): one per lamp post. */
export function lampHeads(t: Track): [number, number, number][] {
  return lampPosts(t).map((p) => [p.x, (p.y ?? 0) + LAMP.head, p.z]);
}

/** Kinds Rome's own extras draw (the engine's prop builder skips them). */
export const EXTRA_KINDS: string[] = [
  ...new Set([
    ...LANDMARKS_AT.map((l) => l.kind), APPARATO.kind, AQUEDUCT_ARCH.kind, FABRICIO_UNDERPASS.kind, VEXILLUM.kind,
    'rome-palazzo-a', 'rome-palazzo-b',
  ]),
];

/** Every fixed prop check-world holds Rome to on a track. */
export function checkProps(t: Track): FixedProp[] {
  return [...landmarkCircles(t).props, ...arches(t)];
}
