// Last Chance Mine and Last Chance Tunnel's fixed props, lights and lamps (CITY.md §8.1-8.5, §9.5).
// Package P4. Pure TS (no three.js): art/mine.ts builds the geometry from the same spots.
//
// The gallery (D3, §9.5): the portals at s 1,758 and 1,966 and 52 timber sets every 4 m between them stand
// at ±12.8 m and pass as arches (a `wood` barrier in front of every post, D4). The yard: headframe, hoist
// house, adit and its ore rails, carts, the tailings chute, a timber stack, a water tank, a smith's
// lean-to, the Cut's cribbing at both mouths and 5 lamps on the right. The stamp mill and the ore tramway
// are Tier 1b and not built yet, so nothing of theirs is declared.

import type { Track } from '../../../world/track';
import type { FixedProp } from '../../types';
import type { Light } from '../lights';
import { PLACE, type Spot } from '../places';
import { TUNNEL } from '../routes';
import { archProp, footprintCircle, footprintRect, sampleAt } from './util';
import { isSprint, railAt, yawOf, LINE, LINE_CUM, LINE_ZERO } from './rail';

// ---------------------------------------------------------------- the gallery

/** the portals: s, half span to the legs' centres, the cap's clearance over the corridor's edge, leg radius */
export const PORTAL = { half: 12.8, clear: 7.4, post: 0.4, height: 13.3, at: [TUNNEL.from, TUNNEL.to] as const };
/** the lagging above each portal's cap tops out under the cliff: 13.3 m (east), 11.5 m (west) over the road */
export const PORTAL_TOP = [13.3, 11.5] as const;
/** the sets: every 4 m between the portals; posts 0.45 m square at ±12.8; knees from 6.65 m; cap underside 7.225 */
export const SET = { half: 12.8, clear: 6.65, post: 0.225, capUnder: 7.225, height: 7.675, every: 4 };
export const SET_S: number[] = Array.from({ length: 52 }, (_, k) => TUNNEL.from + 2 + SET.every * k);
/** the lanterns: on the sets' posts at 5.2 m, every 24 m on both sides (18) */
export const LANTERN_S: number[] = Array.from({ length: 9 }, (_, k) => TUNNEL.from + 10 + 24 * k);
export const LANTERN_Y = 5.2;
/** the portal lanterns hang on hooks at 4.85 m, 1.1 m out in front of each leg */
export const PORTAL_LANTERN = { y: 4.85, out: 1.1 };

/** A sample's frame: centre, road height, right (unit) and forward (unit). */
export function frameAt(track: Track, s: number) {
  const i = sampleAt(track, s);
  return { i, x: track.x[i], y: track.y[i], z: track.z[i], rx: track.rx[i], rz: track.rz[i], tx: track.tx[i], tz: track.tz[i] };
}

// ---------------------------------------------------------------- the yard

const toward = (a: { x: number; z: number }, b: { x: number; z: number }) => {
  const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz);
  return { dx: dx / l, dz: dz / l, len: l };
};

/** The headframe's local -x leans toward the hoist house (its backstays and cable). */
const hf = PLACE.headframe, ho = PLACE.hoist;
const hfDir = toward(ho, hf);
export const HEADFRAME = { x: hf.x, z: hf.z, yaw: yawOf(hfDir.dx, hfDir.dz) };
export const HOIST = { x: ho.x, z: ho.z, yaw: HEADFRAME.yaw };
/** the headframe's ore bin's chute mouth (local x 6.6), where the adit's rails and the tailings chute end */
export const BIN = { x: hf.x + hfDir.dx * 6.4, z: hf.z + hfDir.dz * 6.4 };
/** the adit: a 3 × 3 m opening facing east into the yard */
export const ADIT = { x: PLACE.adit.x, z: PLACE.adit.z, yaw: 0 };
/** the ore rails (0.6 m gauge) from the adit's mouth to the bin */
export const ORE_RAILS = { from: { x: ADIT.x + 2.5, z: ADIT.z }, to: BIN };
/** the tailings chute: 30 m from beside the bin down toward the heap */
const tDir = toward(BIN, PLACE.tailings);
export const CHUTE = {
  from: { x: BIN.x + tDir.dx * 3, z: BIN.z + tDir.dz * 3 }, len: 30, dx: tDir.dx, dz: tDir.dz, yaw: yawOf(tDir.dx, tDir.dz),
  /** the trough's height over the ground at its two ends */
  top: [7.0, 4.0] as const,
};
/** carts: at the adit, two on the line, one tipped at the chute's end */
export const CARTS: { x: number; z: number; yaw: number; tipped?: boolean }[] = (() => {
  const r = toward(ORE_RAILS.from, ORE_RAILS.to), yaw = yawOf(r.dx, r.dz);
  const on = (t: number) => ({ x: ORE_RAILS.from.x + r.dx * r.len * t, z: ORE_RAILS.from.z + r.dz * r.len * t, yaw });
  const end = { x: CHUTE.from.x + CHUTE.dx * (CHUTE.len + 2.5), z: CHUTE.from.z + CHUTE.dz * (CHUTE.len + 2.5), yaw: CHUTE.yaw + 0.6, tipped: true };
  return [on(0.04), on(0.38), on(0.66), end];
})();
/** yard dress: a stack of mine timbers, a water tank on a stand, a smith's lean-to */
export const TIMBERS = { x: -1141, z: -598, yaw: 0.25 };
export const TANK = { x: -1129, z: -606, r: 1.6 };
export const LEANTO = { x: -1203, z: -591, yaw: 0.08, hx: 3, hz: 2.2 };

/** the Cut's cribbing: four crib walls, one either side of the track at each mouth, 8 m long */
export const CRIBS: { x: number; z: number; yaw: number }[] = (() => {
  const out: { x: number; z: number; yaw: number }[] = [];
  const mouths = [LINE.findIndex((p) => p.kind === 'notch'), LINE.findIndex((p, i) => i > 0 && LINE[i - 1].kind === 'notch' && p.kind !== 'notch')];
  mouths.forEach((idx, k) => {
    // line metre at the mouth, then 5 m inside the Cut
    const m = LINE_CUM[idx] - LINE_ZERO + (k === 0 ? 5 : -5);
    const p = railAt(m);
    for (const side of [-1, 1]) out.push({ x: p.x - p.dz * 4.6 * side, z: p.z + p.dx * 4.6 * side, yaw: yawOf(p.dx, p.dz) });
  });
  return out;
})();

/** The yard's 5 lamps, s 1,634 to 1,746, on the right, 5.2 m off the corridor (§8.1). */
export const YARD_LAMP_S = [1634, 1662, 1690, 1718, 1746];
export const LAMP = { h: 4.2, glass: 3.9, gap: 5.2 };

// ---------------------------------------------------------------- the contract

/** Where the area has lamps: the yard's posts (ground y), then the gallery's lanterns (glass y). */
export function lamps(track: Track): Spot[] {
  if (!isSprint(track)) return [];
  const out: Spot[] = [];
  for (const s of YARD_LAMP_S) {
    const f = frameAt(track, s);
    const off = track.halfW[f.i] + track.shoulder + LAMP.gap;
    const x = f.x + f.rx * off, z = f.z + f.rz * off;
    out.push({ x, z, y: track.terrainHeight(x, z), h: LAMP.h });
  }
  for (const s of LANTERN_S) {
    const f = frameAt(track, s);
    for (const side of [-1, 1]) {
      const o = (SET.half - SET.post - 0.25) * side;
      out.push({ x: f.x + f.rx * o, z: f.z + f.rz * o, y: f.y + LANTERN_Y, h: 0.5, rot: side });
    }
  }
  return out;
}

/** The lights: the yard's posts, the gallery's 18 lanterns, the portals' 4 and the adit's one. */
export function lights(track: Track): Light[] {
  if (!isSprint(track)) return [];
  const out: Light[] = [];
  let k = 0;
  const phase = () => ((k++ * 0.618034) % 1) * Math.PI * 2;
  const spots = lamps(track);
  YARD_LAMP_S.forEach((_, i) => out.push({ kind: 'post', x: spots[i].x, y: spots[i].y! + LAMP.glass, z: spots[i].z, phase: phase() }));
  for (const sp of spots.slice(YARD_LAMP_S.length)) out.push({ kind: 'lantern', x: sp.x, y: sp.y! - 0.3, z: sp.z, phase: phase() });
  PORTAL.at.forEach((s, pi) => {
    const f = frameAt(track, s);
    const out1 = pi === 0 ? -1 : 1; // the east portal faces back down the road, the west one ahead
    for (const side of [-1, 1]) {
      const x = f.x + f.rx * PORTAL.half * side + f.tx * PORTAL_LANTERN.out * out1;
      const z = f.z + f.rz * PORTAL.half * side + f.tz * PORTAL_LANTERN.out * out1;
      out.push({ kind: 'lantern', x, y: f.y + PORTAL_LANTERN.y, z, phase: phase() });
    }
  });
  out.push({ kind: 'lantern', x: ADIT.x + 2.2, y: track.terrainHeight(ADIT.x + 2.2, ADIT.z - 1.9) + 2.6, z: ADIT.z - 1.9, phase: phase() });
  return out;
}

/** The footprints (sprint only): both portals and the 52 sets as arches; the yard's pieces; the cribbing. */
export function fixed(track: Track): FixedProp[] {
  if (!isSprint(track)) return [];
  const out: FixedProp[] = [];
  for (const s of PORTAL.at) out.push(archProp(track, 'ww-portal', s, PORTAL.half, PORTAL.clear, PORTAL.post, PORTAL.height));
  for (const s of SET_S) out.push(archProp(track, 'ww-gallery-set', s, SET.half, SET.clear, SET.post, SET.height));
  out.push(footprintCircle('ww-headframe', HEADFRAME.x, HEADFRAME.z, 6, 23.5));
  out.push(...footprintRect('ww-hoist', HOIST.x, HOIST.z, 9, 6, HOIST.yaw, 12.5));
  out.push(footprintCircle('ww-adit', ADIT.x, ADIT.z, 1.5, 3.5));
  out.push(...footprintRect('ww-tailings', PLACE.tailings.x, PLACE.tailings.z, PLACE.tailings.hx!, PLACE.tailings.hz!, 0, 9));
  for (let u = 0; u <= CHUTE.len + 0.01; u += 7.5) out.push(footprintCircle('ww-trestle-bent', CHUTE.from.x + CHUTE.dx * u, CHUTE.from.z + CHUTE.dz * u, 1.2, 7));
  for (const c of CARTS) out.push(footprintCircle('ww-cart', c.x, c.z, 0.8, 1.3));
  out.push(...footprintRect('ww-tie-stack', TIMBERS.x, TIMBERS.z, 2.4, 1.2, TIMBERS.yaw, 1.4));
  out.push(footprintCircle('ww-tank', TANK.x, TANK.z, TANK.r + 0.3, 6.5));
  out.push(...footprintRect('ww-shed', LEANTO.x, LEANTO.z, LEANTO.hx, LEANTO.hz, LEANTO.yaw, 3.6));
  for (const c of CRIBS) out.push(...footprintRect('ww-cribbing', c.x, c.z, 4, 0.8, c.yaw, 3));
  for (const sp of lamps(track).slice(0, YARD_LAMP_S.length)) out.push(footprintCircle('ww-lamp', sp.x, sp.z, 0.2, LAMP.h));
  return out;
}
