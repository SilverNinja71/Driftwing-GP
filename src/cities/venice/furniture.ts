// Venice's street and campo props (CITY.md §10.5, LANDMARKS §10): their sizes, the ones the placer
// searches for and the ones at exact spots. Pure TS (no three.js). P6's file; art/nature/props.ts
// draws them.
//
// Everything here stands at an exact spot: café sets in front of the Portici Nord, at Campo dei Remi
// and on the Zattere's café pontoons (ZP), two café orchestra stands, wellheads in Campo dei Remi and
// Campo San Polo, market stalls (an awning over crates) round the Pescheria, on the Molo and on the
// Riva, Campo dei Remi's four plane trees and the Giardini del Molo's two rows. A spot that would
// crowd a route's corridor or a Volo line is left out on that route, so every list passes CLEAR.
// Lamp posts are road dress (lamps.ts, P1), not props.

import type { Track } from '../../world/track';
import type { FixedProp, PropWant } from '../types';
import { clearItemOf, type ClearItem } from './checks';
import { CLEAR, LM, OPEN_ZONES, VOLO_LINES, voloDist, type Zone } from './places';

/** Footprint radius and height (m) of each kind at scale 1. All stay under 10 m, so the tall rules
 *  never apply to them. */
export const FURNITURE_SIZES: Record<string, { radius: number; height: number }> = {
  'cafe-set': { radius: 1.2, height: 1.0 },
  'cafe-stand': { radius: 3.6, height: 3.4 },
  wellhead: { radius: 1.4, height: 1.6 },
  stall: { radius: 1.8, height: 2.9 },
  crates: { radius: 0.8, height: 0.9 },
  'plane-tree': { radius: 3.2, height: 9.5 },
};

/** The kinds furniture.ts places (art/nature/props.ts draws each). */
export const FURNITURE_KINDS: readonly string[] = Object.keys(FURNITURE_SIZES);

/** The Zattere café pontoons' deck height (m over the sea plane): the café sets on them stand here. */
export const ZP_DECK_Y = 0.55;
/** ZP: the Zattere café pontoons (CITY.md §9.3), 80 x 12 m at (-480, 210). */
export const ZP = { x0: -520, x1: -440, z0: 204, z1: 216 };

/** Extra metres kept beyond the rules, as the engine's placer keeps. */
const MARGIN = 0.5;

const zone = (name: string) => OPEN_ZONES.find((o) => o.name === name) as Zone;

/** Searched props: none. Every Venice prop stands at an exact spot. */
export function furnitureWants(_track: Track): PropWant[] {
  return [];
}

/** Deterministic 0..1 from a position. */
function vary(x: number, z: number) {
  const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453;
  return s - Math.floor(s);
}

const at = (kind: string, x: number, z: number, rot: number, extra: Partial<FixedProp> = {}): FixedProp => ({
  kind, x, z, rot, radius: FURNITURE_SIZES[kind].radius * (extra.scale ?? 1), height: FURNITURE_SIZES[kind].height * (extra.scale ?? 1), ...extra,
});

/** Café sets in front of the Portici Nord (about 120 in three rows), and the two orchestra stands. */
function portici(out: FixedProp[]) {
  const front = LM.PN.z + LM.PN.d / 2; // the arcade's face onto the Piazza
  const stands = [-150, -86];
  for (const x of stands) out.push(at('cafe-stand', x, front + 4.4, Math.PI));
  for (let r = 0; r < 3; r++) {
    const z = front + 2.2 + r * 3.6;
    for (let x = LM.PN.x - LM.PN.w / 2 + 4; x <= LM.PN.x + LM.PN.w / 2 - 3; x += 3.2) {
      const xx = x + (r % 2) * 1.6;
      if (stands.some((s) => Math.abs(xx - s) < 6)) continue;
      out.push(at('cafe-set', xx, z, vary(xx, z) * Math.PI));
    }
  }
}

/** Campo dei Remi: the wellhead in the middle, four plane trees at the corners, café sets between. */
function remi(out: FixedProp[]) {
  const o = zone('Campo dei Remi');
  const cx = (o.x0 + o.x1) / 2, cz = (o.z0 + o.z1) / 2;
  out.push(at('wellhead', cx, cz, 0.3));
  const trees: [number, number][] = [[o.x0 + 5, o.z0 + 5], [o.x1 - 5, o.z0 + 5], [o.x0 + 5, o.z1 - 5], [o.x1 - 5, o.z1 - 5]];
  for (const [x, z] of trees) out.push(at('plane-tree', x, z, vary(x, z) * 6.28, { scale: 0.92 + vary(z, x) * 0.08 }));
  for (let x = o.x0 + 12; x <= o.x1 - 12; x += 4) {
    for (const z of [o.z0 + 4, o.z1 - 4]) out.push(at('cafe-set', x, z, vary(x, z) * Math.PI));
  }
}

/** Campo San Polo's wellhead. */
function sanPolo(out: FixedProp[]) {
  const o = zone('Campo San Polo');
  out.push(at('wellhead', (o.x0 + o.x1) / 2, (o.z0 + o.z1) / 2 + 8, 0.7));
}

/** The Zattere café pontoons: two rows of café sets on the deck. */
function zattere(out: FixedProp[]) {
  for (let x = ZP.x0 + 4; x <= ZP.x1 - 4; x += 4) {
    for (const z of [ZP.z0 + 4, ZP.z1 - 3]) out.push(at('cafe-set', x, z, vary(x, z) * Math.PI, { water: true, y: ZP_DECK_Y }));
  }
}

/** A market stall (an awning over a trestle of crates) with a stack of crates beside it. */
function stall(out: FixedProp[], x: number, z: number, rot: number) {
  out.push(at('stall', x, z, rot));
  const c = Math.cos(rot), s = Math.sin(rot);
  out.push(at('crates', x + c * 2.7, z - s * 2.7, rot + 0.4));
}

/** The Pescheria's stalls along its long sides, the Molo's in front of the Giardini, the Riva's
 *  souvenir stalls in front of the Prigioni and the riva's palazzi. */
function stalls(out: FixedProp[]) {
  const mk = LM.MK;
  for (let k = 0; k < 7; k++) {
    const x = mk.x - mk.w / 2 + 8 + k * ((mk.w - 16) / 6);
    stall(out, x, mk.z - mk.d / 2 - 3.6, Math.PI);
    stall(out, x, mk.z + mk.d / 2 + 3.6, 0);
  }
  for (let x = -160; x <= -80; x += 16) stall(out, x, 105.4, 0);
  for (let x = 168; x <= 330; x += 18) stall(out, x, 104.6, 0);
}

/** The Giardini del Molo's two rows of planes, the pavilion's front left open. */
function giardini(out: FixedProp[]) {
  const g = LM.GR;
  for (const z of [g.z - g.d / 2 + 6, g.z + g.d / 2 - 6]) {
    for (let x = g.x - g.w / 2 + 8; x <= g.x + g.w / 2 - 8; x += 12) {
      if (Math.abs(x - g.x) < 14) continue;
      out.push(at('plane-tree', x, z, vary(x, z) * 6.28, { scale: 0.85 + vary(z, x) * 0.15 }));
    }
  }
}

/** Every spot, before the per-route clearance filter. */
export function furnitureSpots(): FixedProp[] {
  const out: FixedProp[] = [];
  portici(out);
  remi(out);
  sanPolo(out);
  zattere(out);
  stalls(out);
  giardini(out);
  return out;
}

/** Does this spot keep CLEAR on this route: off every Volo line by 12.6 m and the corridor by 4 m,
 *  with half a metre to spare? */
function keeps(track: Track, f: FixedProp) {
  const r = f.radius ?? 0;
  for (const l of VOLO_LINES) if (voloDist(l, f.x, f.z) - r < CLEAR.glide + MARGIN) return false;
  for (let i = 0; i < track.n; i++) {
    const gap = Math.hypot(track.x[i] - f.x, track.z[i] - f.z) - track.halfW[i] - track.shoulder - r;
    if (gap < CLEAR.corridor + MARGIN) return false;
  }
  return true;
}

/** The props at exact spots on this route. */
export function furnitureFixed(track: Track): FixedProp[] {
  return furnitureSpots().filter((f) => keeps(track, f));
}

/** Everything furniture.ts places, for the clearance rules. */
export function clearItems(track: Track): ClearItem[] {
  return furnitureFixed(track).map((f) => clearItemOf(f, `${f.kind}`));
}
