// La Caldera's frame (CITY.md 6.2): the façade ellipse, the saddle rim, the plaza, the bowl's
// tiers, the two portals and the vomitorio slot under the flight line. Pure maths (no three.js), so
// the builder and the clearance test read the same numbers. Every flight-line number comes from
// CALDERA_LINE and CALDERA_LINE_CIRCUIT, never literals, so the stadium follows the line.

import { CALDERA, CALDERA_LINE, CALDERA_LINE_CIRCUIT, calderaRim } from '../../places';
import { madridHeight } from '../../land';
import { glideShape } from '../../../../world/track';

export interface GateLine {
  start: readonly [number, number, number];
  target: readonly [number, number, number];
  apex: number;
}

export const CX = CALDERA.x, CZ = CALDERA.z, AX = CALDERA.ax, AZ = CALDERA.az;
export const PITCH_Y = CALDERA.pitchY;
/** the lines the stadium is built round: both routes' design lines */
export const DESIGN_LINES: readonly GateLine[] = [CALDERA_LINE, CALDERA_LINE_CIRCUIT];

/** A gate line at plan (x, z): the lateral plan distance to the segment, its t and its height there. */
export function lineNear(x: number, z: number, l: GateLine) {
  const [ax, ay, az] = l.start, [bx, by, bz] = l.target;
  const dx = bx - ax, dz = bz - az;
  const t = ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz);
  const tc = Math.max(0, Math.min(1, t));
  const lat = Math.hypot(x - ax - dx * tc, z - az - dz * tc);
  return { lat, t, y: ay + (by - ay) * tc + l.apex * glideShape(tc) };
}

/** The slot's ceiling at (x, z): vertices within `half` of a design line stay `under` below it. */
export function slotCap(x: number, z: number, lines: readonly GateLine[] = DESIGN_LINES, half = CALDERA.slot.half) {
  let cap = Infinity;
  for (const l of lines) {
    const g = lineNear(x, z, l);
    if (g.t > 0 && g.t < 1 && g.lat < half) cap = Math.min(cap, g.y - CALDERA.slot.under);
  }
  return cap;
}

export const rimH = calderaRim;

/** plaza level just outside the façade, sampled 6 % out (LANDMARKS plazaAt) */
export function plazaAt(x: number, z: number) {
  const dx = x - CX, dz = z - CZ, e = Math.hypot(dx / AX, dz / AZ) || 1;
  return madridHeight(CX + (dx / e) * 1.06, CZ + (dz / e) * 1.06);
}

/** a point on the façade ellipse at parameter phi (0 north, clockwise from above: +x east), moved `off` along the outward normal */
export function ell(phi: number, off = 0) {
  const x0 = AX * Math.sin(phi), z0 = -AZ * Math.cos(phi);
  let nx = Math.sin(phi) / AX, nz = -Math.cos(phi) / AZ;
  const l = Math.hypot(nx, nz); nx /= l; nz /= l;
  return { x: CX + x0 + nx * off, z: CZ + z0 + nz * off, nx, nz, tx: -nz, tz: nx };
}

/** ell() moved inwards, but never closer in x to a portal's centre than the façade point itself
 *  (so the piers' faces stay a plane at the opening's edge, 20.6 m from the portal's centre) */
export function ellIn(phi: number, off: number) {
  const e0 = ell(phi), e = ell(phi, off);
  const p = portalAt(e0.z);
  const d0 = Math.abs(e0.x - p.x);
  if (d0 < p.half + 8 && Math.abs(e.x - p.x) < d0) e.x = e0.x;
  return e;
}

/** polar direction th (0 north, clockwise) */
export const dirOf = (th: number) => ({ x: Math.sin(th), z: -Math.cos(th) });
/** polar angle of a plan point about the centre */
export const thetaOf = (x: number, z: number) => Math.atan2(x - CX, -(z - CZ));
/** distance from the centre to the façade along th */
export const rFace = (th: number) => 1 / Math.hypot(Math.sin(th) / AX, Math.cos(th) / AZ);
/** the front row: a superellipse round the pitch, 40 m out at the sides, 54.7 m at the ends */
export const rFront = (th: number) => 1 / Math.pow(Math.pow(Math.abs(Math.sin(th)) / 40, 4) + Math.pow(Math.abs(Math.cos(th)) / 54.7, 4), 0.25);
/** the fins' inward offset from the ellipse at height fraction t (bellies 1.6 m at mid-height) */
export const belly = (t: number) => -4.3 + 3.0 * Math.sin(Math.PI * (0.15 + 0.75 * t));

/** the portal at an end (z < centre: north) */
export const portalAt = (z: number) => (z < CZ ? CALDERA.north : CALDERA.south);
export const CORNER = 3;

/** Height above the plaza below which the end wall is open at x (0 = no opening): 11.2 m, corners r 3. */
export function portalTop(x: number, z: number) {
  const p = portalAt(z);
  const d = Math.abs(x - p.x);
  if (d >= p.half) return 0;
  const edge = p.half - CORNER;
  if (d <= edge) return p.clear;
  return p.clear - CORNER + Math.sqrt(Math.max(0, CORNER * CORNER - (d - edge) ** 2));
}

/** Ellipse parameters round the ring: N even steps plus 1 m steps across each portal and its exact edges. */
export function ringPhis(N: number) {
  const out: number[] = [];
  for (let i = 0; i < N; i++) out.push((i / N) * Math.PI * 2);
  const toPhi = (x: number, north: boolean) => {
    const a = Math.asin(Math.max(-1, Math.min(1, (x - CX) / AX)));
    return north ? (a + Math.PI * 2) % (Math.PI * 2) : Math.PI - a;
  };
  for (const p of [CALDERA.north, CALDERA.south]) {
    const north = p === CALDERA.north;
    const xs: number[] = [];
    for (let x = Math.ceil(p.x - p.half - 3); x <= p.x + p.half + 3; x += 1) xs.push(x);
    for (const s of [-1, 1]) xs.push(p.x + s * p.half, p.x + s * (p.half - 0.02), p.x + s * (p.half - CORNER));
    for (const x of xs) out.push(toPhi(x, north));
  }
  out.sort((a, b) => a - b);
  const res: number[] = [];
  for (const v of out) if (!res.length || v - res[res.length - 1] > 1e-4) res.push(v);
  if (Math.PI * 2 - res[res.length - 1] > 1e-4) res.push(Math.PI * 2);
  else res[res.length - 1] = Math.PI * 2;
  return res;
}

/** Polar angles round the bowl: N even steps, denser (every `fine` rad) across both ends' slots. */
export function bowlThetas(N: number, fine: number) {
  const out: number[] = [];
  for (let i = 0; i < N; i++) out.push((i / N) * Math.PI * 2);
  const span = 0.36; // about 20 deg either side of north and south
  for (const c of [0, Math.PI]) for (let a = -span; a <= span + 1e-9; a += fine) out.push((c + a + Math.PI * 2) % (Math.PI * 2));
  out.sort((a, b) => a - b);
  const res: number[] = [];
  for (const v of out) if (!res.length || v - res[res.length - 1] > 1e-4) res.push(v);
  res.push(Math.PI * 2);
  return res;
}

export interface Tier { ok: boolean; r0: number; y0: number; r1: number; y1: number }
/** One tier's section at polar angle th: 0 lower (all round), 1 middle (rim >= 24), 2 upper (rim >= 40). */
export function tierAt(th: number, which: 0 | 1 | 2): Tier {
  const rf = rFace(th), r0 = rFront(th), d = dirOf(th);
  const xf = CX + d.x * rf, zf = CZ + d.z * rf;
  const py = plazaAt(xf, zf), H = rimH(xf - CX);
  const rL = Math.min(r0 + 23, rf - 6);
  if (which === 0) return { ok: true, r0, y0: PITCH_Y + 1.0, r1: rL, y1: py - 0.3 };
  const rM0 = rL - 5, rM1 = Math.min(rM0 + 17, rf - 5.5);
  const sideOk = (r: number) => Math.abs(d.x * r) >= CALDERA.standsFrom;
  if (which === 1) return { ok: H >= 24 && sideOk(rM0), r0: rM0, y0: py + 4.5, r1: rM1, y1: py + 4.5 + 0.62 * (rM1 - rM0) };
  const rU0 = rM0 + 9, rU1 = Math.min(rU0 + 16, rf - 3.8), yU0 = py + 23.5;
  return { ok: H >= 40 && sideOk(rU0), r0: rU0, y0: yU0, r1: rU1, y1: Math.min(py + H - 6, yU0 + 0.72 * (rU1 - rU0)) };
}

/** The lower tier's surface height at a plan point (for cards and the tifo). */
export function lowerTierY(x: number, z: number) {
  const th = thetaOf(x, z), r = Math.hypot(x - CX, z - CZ);
  const t = tierAt(th, 0);
  const u = Math.max(0, Math.min(1, (r - t.r0) / (t.r1 - t.r0)));
  return t.y0 + (t.y1 - t.y0) * u;
}

/** The contract's dive limit under the line at t (CITY.md 6.1): 0 before t 0.35. */
export function diveDepth(t: number) {
  if (t < 0.35) return 0;
  const s = Math.max(0, Math.min(1, (t - 0.8) / 0.15));
  return 6 * (1 - s * s * (3 - 2 * s));
}

/** TV-camera blockers (CITY.md 6.7): stand circles round the sides, one circle per portal pier. */
export function calderaBands() {
  const out: { x: number; z: number; r: number; y0: number; y1: number }[] = [];
  for (let k = 0; k < 24; k++) {
    const phi = ((k + 0.5) / 24) * Math.PI * 2;
    const e = ell(phi, -12);
    if (Math.abs(e.x - CX) < 36) continue; // the ends: the portal sectors stay open
    out.push({ x: e.x, z: e.z, r: 12, y0: PITCH_Y, y1: plazaAt(e.x, e.z) + rimH(e.x - CX) });
  }
  for (const p of [CALDERA.north, CALDERA.south]) for (const s of [-1, 1]) {
    const x = p.x + s * (p.half + 4);
    const z = CZ + Math.sign(p.z - CZ) * AZ * Math.sqrt(Math.max(0, 1 - ((x - CX) / AX) ** 2)) * 0.97;
    out.push({ x, z, r: 4, y0: plazaAt(x, z), y1: plazaAt(x, z) + 18 });
  }
  return out;
}
