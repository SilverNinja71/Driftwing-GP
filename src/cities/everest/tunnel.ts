// The cave on the sprint, as pure data (CITY.md 6): the shell's section along the road, how deep a
// point is inside it, the replay cameras' bands, and CAVE_VIEW, which the cave extra writes each frame
// for the others to read. Pure TS (no three.js): the tests, the cave's art and its light share it.
//
// The shell is swept along the sprint's built centreline. At road metre s its cross-section is a
// curve over the road from the left floor to the right floor (CITY.md 6.4):
//   - the rock bore (s 3254-3324): a horseshoe 22 x 10 m;
//   - the Blue Cathedral (3324-3610): a vault 60-94 m wide and 27-47 m tall, uneven;
//   - the exit passage (3610-3660): blending to the Sky Gate's pointed opening, 34 x 25 m, centred
//     on the arch (2 m west of the road).
// Each side is clamped to the carved floor (CARVE_ZONES), so the vault springs from flat ground and
// stays clear of the trench walls; shellRing then keeps every vertex 0.3 m over the carved ground and
// 1.5 m under the natural ground.

import { Track } from '../../world/track';
import type { BandLike } from '../../game/tvCams';
import { Simplex } from '../../core/rng';
import { ARCH, CARVE_ZONES, TUNNEL } from './places';
import { ROUTES } from './routes';
import { groundHeight } from './terrain';

export type SectionName = 'bore' | 'cathedral' | 'exit' | 'outside';

const PI = Math.PI;
const PORTAL = TUNNEL.portal; // 3254
const MOUTH = TUNNEL.mouth; // 3660
const BORE_END = TUNNEL.sections[0].to; // 3324
const EXIT_FROM = TUNNEL.sections[2].from; // 3610
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Which section of the cave road metre s lies in. */
export function section(s: number): SectionName {
  for (const sec of TUNNEL.sections) if (s >= sec.from && s < sec.to) return sec.name;
  return 'outside';
}

// ---------------------------------------------------------------- the cave's road (the built track)

/** The sprint's samples round the cave, copied from the built track. s = s0 + i * ds. */
interface CaveLine {
  s0: number; ds: number; n: number; track: Track;
  x: Float32Array; y: Float32Array; z: Float32Array;
  rx: Float32Array; rz: Float32Array; tx: Float32Array; tz: Float32Array;
}
let line: CaveLine | null = null;
const LINE_FROM = 3200, LINE_TO = 3720;

/** Use the game's own sprint track for the cave's centreline (saves building a second one). */
export function setCaveTrack(track: Track) {
  if (track.def.id !== TUNNEL.route || line?.track === track) return;
  line = makeLine(track);
  archLat = NaN;
}

/** The sprint's built track (made once on first use when the game gave none). */
export function caveTrack(): Track {
  return caveLine().track;
}

function caveLine(): CaveLine {
  if (!line) line = makeLine(new Track(ROUTES[TUNNEL.route]()));
  return line;
}

function makeLine(t: Track): CaveLine {
  const i0 = Math.max(0, Math.floor(LINE_FROM / t.ds)), i1 = Math.min(t.n - 1, Math.ceil(LINE_TO / t.ds));
  const cut = (a: Float32Array) => a.slice(i0, i1 + 1);
  return {
    s0: i0 * t.ds, ds: t.ds, n: i1 - i0 + 1, track: t,
    x: cut(t.x), y: cut(t.y), z: cut(t.z), rx: cut(t.rx), rz: cut(t.rz), tx: cut(t.tx), tz: cut(t.tz),
  };
}

/** A point on the cave's road: its centre, its right (rx, rz) and its heading (tx, tz). */
export interface RoadFrame { x: number; y: number; z: number; rx: number; rz: number; tx: number; tz: number }

export const newFrame = (): RoadFrame => ({ x: 0, y: 0, z: 0, rx: 1, rz: 0, tx: 0, tz: -1 });

/** The road's frame at metre s (interpolated between samples); fills and returns `out`. */
export function roadFrame(s: number, out: RoadFrame = newFrame()): RoadFrame {
  const L = caveLine();
  const f = Math.min(L.n - 1.001, Math.max(0, (s - L.s0) / L.ds));
  const a = Math.floor(f), b = a + 1, t = f - a;
  out.x = L.x[a] + (L.x[b] - L.x[a]) * t;
  out.y = L.y[a] + (L.y[b] - L.y[a]) * t;
  out.z = L.z[a] + (L.z[b] - L.z[a]) * t;
  const rx = L.rx[a] + (L.rx[b] - L.rx[a]) * t, rz = L.rz[a] + (L.rz[b] - L.rz[a]) * t;
  const rl = Math.hypot(rx, rz) || 1;
  out.rx = rx / rl; out.rz = rz / rl;
  const tx = L.tx[a] + (L.tx[b] - L.tx[a]) * t, tz = L.tz[a] + (L.tz[b] - L.tz[a]) * t;
  const tl = Math.hypot(tx, tz) || 1;
  out.tx = tx / tl; out.tz = tz / tl;
  return out;
}

// ---------------------------------------------------------------- the shell's section

const noise = new Simplex(4410);

/** The carved floor's flat half-width at s (E5's carve zones as Track.computeCarve works them out,
 *  from the road's own edge of 10.8 m). */
export function floorHalf(s: number): number {
  const edge = 7 + 2.6 + 1.2;
  let e = edge;
  for (const z of CARVE_ZONES) {
    if (z.floor === undefined || z.side === 'right' || z.side === 'left') continue;
    const zw = 1 - smooth(0, 10, Math.max(z.from - s, s - z.to, 0));
    if (zw <= 0) continue;
    e = Math.max(e, edge + (Math.max(edge, z.floor) - edge) * zw);
  }
  return e;
}

/** How far inside the carved floor's edge the shell's foot stays. The terrain mesh's cells (3.9 m
 *  on Medium, 5.8 m on Low) smear the trench's vertical walls inward by up to a cell, so the vault
 *  and the exit passage keep 4.5 m clear of them; the bore is too narrow to. */
function floorMargin(s: number) {
  return s < BORE_END ? 0.3 : 4.5;
}

/** The arch's centre across the road at the mouth (negative: left, i.e. west). */
let archLat = NaN;
function archOffset() {
  if (Number.isNaN(archLat)) {
    const f = roadFrame(MOUTH);
    archLat = (ARCH.x - f.x) * f.rx + (ARCH.z - f.z) * f.rz;
  }
  return archLat;
}

/** The shell's cross-section at one road metre. */
export interface ShellSlice {
  /** the profile's centre across the road (m; negative is left) */
  cu: number;
  /** half-widths left and right of cu, clamped to the carved floor */
  hL: number; hR: number;
  /** how far either side of the road's centre the foot may reach (the floor's clamp) */
  F: number;
  /** height over the road at the crown */
  H: number;
  /** the superellipse's exponents across and up */
  p: number; q: number;
  /** how far the lower vault sags inward (the cathedral's skirts) */
  sag: number;
  /** 0 in the bore and the cathedral, rising to 1 at the mouth (the exit passage's blend) */
  k: number;
  /** the bulges' strength (0 in the bore) */
  bulge: number;
}

export const newSlice = (): ShellSlice => ({ cu: 0, hL: 0, hR: 0, F: 0, H: 0, p: 1, q: 1, sag: 0, k: 0, bulge: 0 });

/** The shell's section at s (fills and returns `out`). Outside the cave every size is 0. */
export function shellSlice(s: number, out: ShellSlice = newSlice()): ShellSlice {
  if (s < PORTAL || s > MOUTH) {
    out.cu = 0; out.hL = 0; out.hR = 0; out.F = 0; out.H = 0; out.p = 1; out.q = 1; out.sag = 0; out.k = 0; out.bulge = 0;
    return out;
  }
  let hw: number;
  if (s < BORE_END) {
    hw = 11.2; out.H = 10.2; out.p = 0.55; out.q = 0.4; out.sag = 0; out.k = 0; out.bulge = 0; out.cu = 0;
  } else {
    const d = s - BORE_END;
    const hwC = 37 + 7 * Math.sin(0.021 * d) + 3 * noise.noise(s * 0.02, 1);
    const HC = 37 + 7 * Math.sin(0.017 * d + 1.2) + 3 * noise.noise(s * 0.02, 7);
    const k = s < EXIT_FROM ? 0 : Math.min(1, (s - EXIT_FROM) / (MOUTH - EXIT_FROM));
    hw = (1 - k) * hwC + k * ARCH.halfWidth;
    out.H = (1 - k) * HC + k * ARCH.height;
    out.p = 0.7 * (1 - k) + 1 * k;
    out.q = 0.55 * (1 - k) + 0.75 * k;
    out.sag = (1 - k) * 2.5;
    out.k = k;
    out.bulge = (1 - k) * 2.2;
    out.cu = k * archOffset();
  }
  // the narrowest floor within 6 m either way: where E5 widens or narrows the trench (s 3314-3324,
  // 3610-3620) the terrain mesh's wall cells reach a few metres along the road as well as across
  let fl = Infinity;
  for (let d = -6; d <= 6; d += 3) fl = Math.min(fl, floorHalf(Math.min(MOUTH, Math.max(PORTAL, s + d))));
  out.F = fl - floorMargin(s);
  out.hL = Math.min(hw, out.F + out.cu);
  out.hR = Math.min(hw, out.F - out.cu);
  return out;
}

const tmpSlice = newSlice();

/** The shell's half-width (m) at road metre s: the mean of its two sides (0 outside the cave). */
export function shellHalfWidth(s: number): number {
  const sl = shellSlice(s, tmpSlice);
  return (sl.hL + sl.hR) / 2;
}

/** The shell's height over the road (m) at road metre s (0 outside the cave). */
export function shellHeight(s: number): number {
  return shellSlice(s, tmpSlice).H;
}

/** Point i of m + 1 round the section at s, from the left floor (i 0) to the right (i m), as
 *  [across, up] metres from the road's centre, bulges included. */
export function sectionPoint(s: number, sl: ShellSlice, i: number, m: number, out: [number, number]): [number, number] {
  const a = PI * (1 - i / m);
  const c = Math.cos(a), si = Math.max(0, Math.sin(a));
  const sx = Math.sign(c) * Math.pow(Math.abs(c), sl.p);
  const sy = Math.pow(si, sl.q);
  const b = sl.bulge ? sl.bulge * noise.noise(s * 0.05, a * 2.3) : 0;
  const u = sl.cu + ((sx < 0 ? sl.hL : sl.hR) + b) * sx;
  out[0] = Math.min(sl.F, Math.max(-sl.F, u));
  out[1] = Math.max(0, (sl.H + b) * sy - sl.sag * (1 - si));
  return out;
}

/** The vault's height over the road at `u` metres across (bulges left out): 0 beyond the walls. */
export function ceilingAt(sl: ShellSlice, u: number): number {
  const du = u - sl.cu;
  const hs = du < 0 ? sl.hL : sl.hR;
  if (hs <= 0) return 0;
  const r = Math.abs(du) / hs;
  if (r >= 1) return 0;
  const c = Math.pow(r, 1 / sl.p);
  const si = Math.sqrt(Math.max(0, 1 - c * c));
  return Math.max(0, sl.H * Math.pow(si, sl.q) - sl.sag * (1 - si));
}

// ---------------------------------------------------------------- the shell's rings in the world

/** Points a ring at LOD0 and LOD1, by section (CITY.md 6.4). */
export const RING_POINTS = { bore: [11, 9], vault: [27, 19] } as const;
/** Metres between rings at LOD0 and LOD1. */
export const RING_STEP = [4, 6] as const;

const ringPt: [number, number] = [0, 0];
const ringF = newFrame();
const ringSlice = newSlice();

/** The world positions of the shell's ring at s with `pts` points (xyz into `out`, 3 per point),
 *  each kept at least 0.3 m over the carved ground and 1.5 m under the natural ground. `asBore`
 *  forces the bore's section (the end wall at s 3324 joins both). */
export function shellRing(s: number, pts: number, out: Float32Array, track: Track = caveTrack(), asBore = false): Float32Array {
  const sl = shellSlice(asBore ? Math.min(s, BORE_END - 1e-6) : Math.min(MOUTH, Math.max(PORTAL, s)), ringSlice);
  const f = roadFrame(s, ringF);
  const m = pts - 1;
  for (let i = 0; i <= m; i++) {
    sectionPoint(s, sl, i, m, ringPt);
    const u = ringPt[0], v = ringPt[1];
    const x = f.x + f.rx * u, z = f.z + f.rz * u;
    const carved = track.terrainHeight(x, z); // as the terrain mesh finds it
    const nat = groundHeight(x, z);
    const y = Math.min(Math.max(f.y - 0.4 + v, carved + 0.31), nat - 1.51); // a centimetre spare for float32
    out[i * 3] = x; out[i * 3 + 1] = y; out[i * 3 + 2] = z;
  }
  return out;
}

// ---------------------------------------------------------------- inside or outside

let depthHint = -1;

/** The cave-line sample nearest (x, z), walking from `hint` (a full search when that ends far off). */
function nearestSample(x: number, z: number, hint: number) {
  const L = caveLine();
  let best = 0, bd = Infinity;
  if (hint >= 0 && hint < L.n) {
    best = hint;
    bd = (L.x[hint] - x) ** 2 + (L.z[hint] - z) ** 2;
    for (let moved = true; moved;) {
      moved = false;
      if (best > 0) {
        const d = (L.x[best - 1] - x) ** 2 + (L.z[best - 1] - z) ** 2;
        if (d < bd) { bd = d; best--; moved = true; continue; }
      }
      if (best < L.n - 1) {
        const d = (L.x[best + 1] - x) ** 2 + (L.z[best + 1] - z) ** 2;
        if (d < bd) { bd = d; best++; moved = true; }
      }
    }
    if (bd < 30 * 30) return best;
  }
  for (let j = 0; j < L.n; j++) {
    const d = (L.x[j] - x) ** 2 + (L.z[j] - z) ** 2;
    if (d < bd) { bd = d; best = j; }
  }
  return best;
}

/** Where a point sits against the cave's road: road metre s, metres across u (right +), metres
 *  over the road's centre v, and the sample i. Filled by `locate`. */
export const LOCATED = { s: 0, u: 0, v: 0, i: 0 };

/** Fill LOCATED for a point, searching from the last point's sample. */
export function locate(x: number, y: number, z: number) {
  const L = caveLine();
  const i = nearestSample(x, z, depthHint);
  depthHint = i;
  const along = (x - L.x[i]) * L.tx[i] + (z - L.z[i]) * L.tz[i];
  const j = along >= 0 ? Math.min(L.n - 1, i + 1) : Math.max(0, i - 1);
  const f = Math.min(1, Math.abs(along) / L.ds);
  LOCATED.i = i;
  LOCATED.s = L.s0 + i * L.ds + along;
  LOCATED.u = (x - L.x[i]) * L.rx[i] + (z - L.z[i]) * L.rz[i];
  LOCATED.v = y - (L.y[i] + (L.y[j] - L.y[i]) * f);
  return LOCATED;
}

/** How many metres inside the shell (x, y, z) is; 0 or less outside (bulges left out). */
export function caveDepth(x: number, y: number, z: number): number {
  const p = locate(x, y, z);
  return depthAt(p.s, p.u, p.v);
}

/** The same, from road metre s, metres across and metres over the road's centre. */
export function depthAt(s: number, u: number, v: number): number {
  const ends = Math.min(s - PORTAL, MOUTH - s);
  if (ends < -0.5) return ends;
  const sl = shellSlice(Math.min(MOUTH, Math.max(PORTAL, s)), tmpSlice);
  const du = u - sl.cu;
  const side = (du < 0 ? sl.hL : sl.hR) - Math.abs(du);
  const top = ceilingAt(sl, u) - v;
  return Math.min(ends, side, top, v + 0.5);
}

/** Does the straight line from a to b stay inside the shell at all 12 points between them
 *  (CITY.md 6.7)? */
export function lineInside(ax: number, ay: number, az: number, bx: number, by: number, bz: number): boolean {
  for (let k = 1; k <= 12; k++) {
    const t = k / 13;
    if (caveDepth(ax + (bx - ax) * t, ay + (by - ay) * t, az + (bz - az) * t) <= 0) return false;
  }
  return true;
}

/** The two openings' centres: the portal (the bore's middle) and the mouth (the arch's middle). */
export function openings() {
  const p = roadFrame(PORTAL), m = roadFrame(MOUTH);
  return {
    portal: { x: p.x, y: p.y + 5, z: p.z },
    mouth: { x: ARCH.x, y: m.y + 12, z: ARCH.z },
  };
}

/** The glow cone's strength by the camera's distance d from the arch's centre (CITY.md 6.8): 0 within
 *  25 m, full past 60 m, so the chase camera never flies through a screen-filling additive layer.
 *  `out` is how far the camera stands out of the mountain past the arch: from inside the cave the
 *  cone would veil the doorway and the summit, so it shows only from 15 m outside. */
export function coneAlpha(d: number, out = Infinity): number {
  return smooth(25, 60, d) * smooth(0, 15, out);
}

// ---------------------------------------------------------------- replay cameras

/** Shapes the replay cameras can't see through, keeping them inside the shell (CITY.md 6.9): wall
 *  bands every 8 m just outside each wall, and lid bands every 12 m from the crown up to the ground. */
export function tunnelBands(track: Track): BandLike[] {
  if (track.def.id !== TUNNEL.route) return [];
  setCaveTrack(track);
  const out: BandLike[] = [];
  const f = newFrame(), sl = newSlice();
  for (let s = PORTAL; s <= MOUTH; s += 8) {
    roadFrame(s, f);
    shellSlice(s, sl);
    for (const side of [-1, 1]) {
      const u = sl.cu + side * ((side < 0 ? sl.hL : sl.hR) + 1);
      out.push({ x: f.x + f.rx * u, z: f.z + f.rz * u, r: 4.5, y0: f.y - 2, y1: f.y + sl.H + 2 });
    }
  }
  for (let s = PORTAL; s <= MOUTH; s += 12) {
    roadFrame(s, f);
    shellSlice(s, sl);
    const x = f.x + f.rx * sl.cu, z = f.z + f.rz * sl.cu;
    out.push({ x, z, r: Math.max(sl.hL, sl.hR) + 2, y0: f.y + sl.H, y1: groundHeight(x, z) + 2 });
  }
  return out;
}

/** What the cave extra decided this frame (CITY.md 6.7): whether the outside is hidden, and the
 *  outside's fog and sun before the cave light blended them (plain numbers, so this stays pure). */
export const CAVE_VIEW = {
  hideOutside: false,
  outside: { valid: false, r: 0, g: 0, b: 0, fogDensity: 0, sunIntensity: 0 },
};
