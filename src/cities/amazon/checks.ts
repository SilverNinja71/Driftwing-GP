// The check-only fixed props (CITY.md 7.2): every landmark the district meshes draw gets FixedProps
// that scripts/check-world.ts holds to the rules (arches, water, landmarks near glide lines), that
// keep trees and searched props off it, and that give the TV planner its bands. buildProps draws
// nothing for these kinds. Pure TS (no three.js).

import type { Track } from '../../world/track';
import type { FixedProp } from '../types';
import {
  BRINK_ANCHORS, FALLS, HOLLOW, JAGUARS, MOTHER, PLATFORM_TRUNKS, ROOT_FINS, SENTINEL, SUN_TERRACE, TURNSTILE,
  CAIMAN_CROSSING, SANDBARS,
} from './places';

/** Footprint radius and height (m) of each check kind at scale 1. */
export const CHECK_SIZES: Record<string, { radius: number; height: number }> = {
  'falls-lip': { radius: FALLS.lip.r, height: FALLS.top },
  'mother-tree': { radius: MOTHER.buttress, height: 98.4 },
  turnstile: { radius: TURNSTILE.buttress, height: TURNSTILE.height },
  sentinel: { radius: SENTINEL.buttress, height: SENTINEL.height },
  'brink-anchor': { radius: 2.8, height: 30 },
  'platform-trunk': { radius: 3, height: 45 },
  'sun-terrace': { radius: 28, height: 28.5 },
  jaguar: { radius: 2.5, height: 8 },
  'hollow-arch': { radius: HOLLOW.outer, height: 20 },
  'liana-arch': { radius: 14, height: 30 },
  'leap-pole': { radius: 0.3, height: 9 },
  'lily-pole': { radius: 0.3, height: 6 },
  'leap-block': { radius: 1.3, height: 2 },
  'leap-crowd': { radius: 0.6, height: 1.8 },
  'root-fin': { radius: 1, height: 6 },
  'root-hop-root': { radius: 0.9, height: 3 },
  caiman: { radius: 1.2, height: 0.5 },
};

/** The kinds buildProps never draws (the district meshes and extras draw them). */
export const CHECK_KINDS: ReadonlySet<string> = new Set(Object.keys(CHECK_SIZES));

/** The Hollow's arch: the beam's half span (post centres), its underside over the base, the post's
 *  half thickness (CITY.md 7.2). */
export const HOLLOW_ARCH = { half: 15.1, clear: 16, post: 0.4, every: 6 };
/** The Lianas' arches: nine, 34 m apart from sprint s 3,130; posts 2.85 m beyond the wall line. */
export const LIANA_ARCH = { from: 3130, every: 34, count: 9, beyond: 2.85, post: 1.7, clear: 13, height: 30 };
/** The gates' poles and the Leap's lip dress, laterally from the road's centre at the lip (+ right). */
export const GATE_DRESS = {
  poles: [-13.7, 18.2],
  blocks: { north: { lats: [-15.0, -17.5], xs: [46, 51, 56] }, south: { lats: [19.5, 22.0], xs: [57, 61, 65] } },
  crowd: { lats: [20, 22.4, 24.8, 21.2, 23.6, 26], xs: [40, 43, 46, 49, 52, 55] },
};

/** Yaw that turns a prop's local +x across the road towards its right at sample i. */
const across = (t: Track, i: number) => Math.atan2(-t.rz[i], t.rx[i]);
const sampleAt = (t: Track, s: number) => t.idx(Math.round(s / t.ds));
/** The sample nearest a world x on the stretch of road near a gate's lip (the Leap runs east). */
function nearX(t: Track, from: number, x: number) {
  let best = from, d = Infinity;
  for (let k = -30; k <= 30; k++) {
    const i = t.idx(from + k);
    const e = Math.abs(t.x[i] - x);
    if (e < d) { d = e; best = i; }
  }
  return best;
}
/** A small deterministic jitter in -1..1. */
const jit = (k: number, salt: number) => {
  const v = Math.sin(k * 12.9898 + salt * 78.233) * 43758.5453;
  return (v - Math.floor(v)) * 2 - 1;
};

/** The discs of a root fin: one per 4 m of its length, r 1. */
export function finDiscs(f: { x: number; z: number; yaw: number; len: number }): [number, number][] {
  const ux = Math.cos(f.yaw), uz = -Math.sin(f.yaw), n = Math.max(2, Math.round(f.len / 4) + 1);
  const out: [number, number][] = [];
  for (let k = 0; k < n; k++) {
    const a = -f.len / 2 + (f.len * k) / (n - 1);
    out.push([f.x + ux * a, f.z + uz * a]);
  }
  return out;
}

/** The caimans' check discs: one at each sandbar's basking spot (P5 places the animals). The falls
 *  pool's lie far under the Leap's glide line. The Caiman Steps pool's sandbar lies wholly under the
 *  Canopy Stair's deck (in plan, inside the corridor), so it gets no check disc: its caimans swim. */
export const CAIMAN_SPOTS: { x: number; z: number; underGlide?: boolean }[] = [
  { x: (CAIMAN_CROSSING.caimans.x0 + CAIMAN_CROSSING.caimans.x1) / 2, z: (CAIMAN_CROSSING.caimans.z0 + CAIMAN_CROSSING.caimans.z1) / 2 },
  { x: SANDBARS[0].x, z: SANDBARS[0].z },
  { x: SANDBARS[1].x, z: SANDBARS[1].z },
  { x: SANDBARS[4].x, z: SANDBARS[4].z, underGlide: true },
  { x: SANDBARS[5].x, z: SANDBARS[5].z },
];

/** Every check entry for a route. Entries laid out for both routes come on both; the placer leaves
 *  out any that crowds a route's road where it bends away (none should: the test checks). */
export function checkProps(t: Track): FixedProp[] {
  const out: FixedProp[] = [];
  const id = t.def.id;
  const sprint = id === 'amazon-canopy', circuit = id === 'amazon-varzea';
  // the falls' lip: five discs standing in the plateau river
  for (const x of FALLS.lip.xs) out.push({ kind: 'falls-lip', x, z: FALLS.lip.z, y: 0, rot: 0, water: true });
  // the giants, the ruins and the anchors
  out.push({ kind: 'mother-tree', x: MOTHER.x, z: MOTHER.z, rot: MOTHER.yaw });
  out.push({ kind: 'turnstile', x: TURNSTILE.x, z: TURNSTILE.z, rot: 0 });
  out.push({ kind: 'sentinel', x: SENTINEL.x, z: SENTINEL.z, rot: SENTINEL.yaw });
  for (const a of BRINK_ANCHORS) out.push({ kind: 'brink-anchor', x: a.x, z: a.z, rot: 0 });
  for (const p of PLATFORM_TRUNKS) out.push({ kind: 'platform-trunk', x: p.x, z: p.z, rot: 0 });
  out.push({ kind: 'sun-terrace', x: SUN_TERRACE.x, z: SUN_TERRACE.z, rot: SUN_TERRACE.yaw });
  for (const j of JAGUARS) out.push({ kind: 'jaguar', x: j.x, z: j.z, rot: j.yaw });
  // the Hollow: seven arches along its axis, on the road's height there
  for (let x = HOLLOW.x1; x >= HOLLOW.x0 - 0.01; x -= HOLLOW_ARCH.every) {
    const i = t.nearestGlobal(x, HOLLOW.z);
    out.push({
      kind: 'hollow-arch', x, z: HOLLOW.z, y: t.y[i], rot: Math.PI / 2, height: 20, radius: HOLLOW.outer,
      arch: { half: HOLLOW_ARCH.half, clear: HOLLOW_ARCH.clear, post: HOLLOW_ARCH.post },
    });
  }
  // the Lianas: nine curtains across the sprint
  if (sprint) {
    for (let k = 0; k < LIANA_ARCH.count; k++) {
      const i = sampleAt(t, LIANA_ARCH.from + LIANA_ARCH.every * k);
      const half = t.wallOffset(i) + LIANA_ARCH.beyond + LIANA_ARCH.post;
      out.push({
        kind: 'liana-arch', x: t.x[i], z: t.z[i], y: t.y[i], rot: across(t, i), height: LIANA_ARCH.height, radius: half + LIANA_ARCH.post,
        arch: { half, clear: LIANA_ARCH.clear, post: LIANA_ARCH.post },
      });
    }
  }
  // the gates' poles, and the Leap's lip dress: blocks and its crowd
  if (t.gates[0]) {
    const g = t.gates[0];
    const kind = sprint ? 'leap-pole' : 'lily-pole';
    for (const lat of GATE_DRESS.poles) {
      const p = t.pointAt(g.launch, lat);
      // Lily Lagoon's poles stand on the old jetty's piles, in the flooded forest's water
      out.push({ kind, x: p.x, z: p.z, rot: 0, water: circuit || undefined });
    }
    if (sprint) {
      let k = 0;
      for (const row of [GATE_DRESS.blocks.north, GATE_DRESS.blocks.south]) {
        for (const lat of row.lats) {
          for (const x of row.xs) {
            const i = nearX(t, g.launch, x);
            const p = t.pointAt(i, lat);
            const size = 1.2 + 0.8 * (0.5 + 0.5 * jit(k, 3));
            out.push({ kind: 'leap-block', x: p.x + jit(k, 1), z: p.z + jit(k, 2), rot: jit(k, 4) * Math.PI, radius: size * Math.SQRT1_2, height: 2 });
            k++;
          }
        }
      }
      GATE_DRESS.crowd.xs.forEach((x, n) => {
        const p = t.pointAt(nearX(t, g.launch, x), GATE_DRESS.crowd.lats[n]);
        out.push({ kind: 'leap-crowd', x: p.x, z: p.z, rot: 0 });
      });
    }
  }
  // Buttress Alley's root fins and the Hollow's butt flanges (both routes drive the alley)
  for (const f of ROOT_FINS) {
    if (f.onShell) continue;
    for (const [x, z] of finDiscs(f)) out.push({ kind: 'root-fin', x, z, rot: f.yaw, height: f.h });
  }
  // the Root Hop's root, where it meets the ground either side of the circuit's kicker
  if (circuit) {
    const i = sampleAt(t, 732);
    for (const side of [-1, 1]) {
      const p = t.pointAt(i, side * (t.halfW[i] + t.shoulder + 5.5));
      out.push({ kind: 'root-hop-root', x: p.x, z: p.z, rot: across(t, i) });
    }
  }
  // the caimans' basking spots
  for (const c of CAIMAN_SPOTS) out.push({ kind: 'caiman', x: c.x, z: c.z, rot: 0, underGlide: c.underGlide });
  return out;
}
