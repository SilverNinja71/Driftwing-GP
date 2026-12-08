// The `heights` district (CITY.md 7.1 and 7.2; LANDMARKS 5.5-5.8): the Old Reservoir's gatehouse
// and brick coping, Lantern Hill's lantern, the Tower Hill lookout and Grand Hill's two hotels.
//
// The coping leaves a 26.2 m gap centred on the circuit's glide line (no segment within 13.1 m of
// it): the glide's clearance there is the thinnest in the city. No signs on the hotels.

import { at } from './kit';
import { ATLAS_CELL } from './atlas';
import { LM } from '../places';
import { bayHeight } from '../region';
import { PAL, LIGHT, parts, sbox, hip, lathe, face, type Parts, type Light } from './landmarks';

/** The Old Reservoir: the rim ellipse the coping follows, and the circuit's glide line over it
 *  (lip to landing, x z; the test checks it against the route's gate). */
export const RESERVOIR = { x: -195.6, z: -80, rx: 45.6, rz: 35.6, segments: 48, glide: [-303.2, -75.5, -77.9, -80] as const, gapHalf: 13.1 };

/** distance from (x, z) to the glide's line (lip to landing) */
export function glideLineDistance(x: number, z: number): number {
  const [ax, az, bx, bz] = RESERVOIR.glide;
  const dx = bx - ax, dz = bz - az;
  const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - ax - u * dx, z - az - u * dz);
}

/** The coping's segments as [x0, z0, x1, z1], those near the glide left out. */
export function copingSegments(): [number, number, number, number][] {
  const { x, z, rx, rz, segments: n, gapHalf } = RESERVOIR;
  const o: [number, number, number, number][] = [];
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
    const x0 = x + Math.cos(a0) * rx, z0 = z + Math.sin(a0) * rz, x1 = x + Math.cos(a1) * rx, z1 = z + Math.sin(a1) * rz;
    let near = Infinity;
    for (let t = 0; t <= 1.0001; t += 0.1) near = Math.min(near, glideLineDistance(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t));
    if (near <= gapHalf + 0.6) continue; // the band is 0.6 m thick
    o.push([x0, z0, x1, z1]);
  }
  return o;
}

/** The reservoir: the gatehouse (brick, 6 x 5.6 x 6 m, a hipped slate roof, 8 m) and the rim's
 *  coping (a brick band on the ground, its outer face and top). */
function reservoir(p: Parts, lod: 0 | 1): void {
  const k = p.solid;
  const { x: X, z: Z, y: Y } = LM.gatehouse;
  k.paint(ATLAS_CELL.brick, PAL.brick);
  sbox(k, 6, 5.6 + 1, 6, X, Y - 1, Z);
  k.paint(ATLAS_CELL.slateRoof, PAL.slate);
  hip(k, X, Y + 5.6, Z, 7, 7, 2.4);
  if (lod === 1) return;
  k.paint(ATLAS_CELL.lampGlass, PAL.lamp, [0, 1], 1);
  sbox(k, 0.3, 0.45, 0.3, X + 3.15, Y + 3.3, Z);
  k.light = [0, 0]; k.surf = 0;
  const { x: cx, z: cz } = RESERVOIR;
  k.paint(ATLAS_CELL.brick, PAL.brickDk);
  for (const [x0, z0, x1, z1] of copingSegments()) {
    // the band's inner edge 0.6 m in
    const i0 = inward(x0, z0, cx, cz), i1 = inward(x1, z1, cx, cz);
    const y0 = bayHeight(x0, z0), y1 = bayHeight(x1, z1);
    face(k, [[x0, y0 - 0.4, z0], [x1, y1 - 0.4, z1], [x1, y1 + 0.6, z1], [x0, y0 + 0.6, z0]], [cx, y0, cz]);
    face(k, [[x0, y0 + 0.6, z0], [x1, y1 + 0.6, z1], [i1[0], y1 + 0.6, i1[1]], [i0[0], y0 + 0.6, i0[1]]], [cx, y0 - 50, cz]);
  }
}
function inward(x: number, z: number, cx: number, cz: number): [number, number] {
  const d = Math.hypot(x - cx, z - cz) || 1;
  return [x - ((x - cx) / d) * 0.6, z - ((z - cz) / d) * 0.6];
}

/** Lantern Hill's lantern (LANDMARKS 5.6): a stone base in two steps, a 9.2 m cast-iron column, a
 *  capital, four arm lanterns (L0), the big glazed head and an iron cap; 14.5 m in all. */
function lantern(p: Parts, lod: 0 | 1): void {
  const k = p.solid;
  const { x: X, z: Z, y: Y } = LM.lantern;
  k.paint(ATLAS_CELL.stone, PAL.stone);
  sbox(k, 3.2, 1.6 + 0.6, 3.2, X, Y - 0.6, Z);
  sbox(k, 2.2, 0.8, 2.2, X, Y + 1.6, Z);
  k.paint(ATLAS_CELL.plain, PAL.iron);
  k.cylinder(X, Y + 2.4, Z, 0.5, 0.32, 9.2, lod ? 6 : 8, true);
  k.cylinder(X, Y + 11.6, Z, 0.5, 0.8, 0.7, 8);
  if (lod === 0) for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2, ax = X + Math.cos(a) * 1.6, az = Z + Math.sin(a) * 1.6;
    k.paint(ATLAS_CELL.plain, PAL.iron);
    k.beam([X, Y + 10.5, Z], [ax, Y + 11.3, az], 0.12, 0.12);
    k.paint(ATLAS_CELL.lampGlass, PAL.lamp, [0, 1], 1);
    sbox(k, 0.5, 0.7, 0.5, ax, Y + 10.55, az);
  }
  k.paint(ATLAS_CELL.lampGlass, PAL.lamp, [0, 1], 1);
  k.prism([{ y: Y + 12.3, cx: X, cz: Z, w: 1.1, d: 1.1 }, { y: Y + 13.6, cx: X, cz: Z, w: 1.5, d: 1.5 }], 0.3, false);
  k.light = [0, 0]; k.surf = 0;
  k.paint(ATLAS_CELL.plain, PAL.iron);
  hip(k, X, Y + 13.6, Z, 1.9, 1.9, 0.9);
}

/** The Tower Hill lookout (LANDMARKS 5.7): a plain round stone tower (not fluted), a corbelled
 *  gallery, a glazed lantern room and a copper dome; top y 120.5. Its shaft is flooded softly from
 *  the base at night and the lantern room glows. */
function lookout(p: Parts, lod: 0 | 1): void {
  const k = p.solid;
  const { x: X, z: Z, y: Y } = LM.lookout;
  const n = lod ? 12 : 16;
  k.paint(ATLAS_CELL.stone, PAL.stone);
  k.cylinder(X, Y - 1.5, Z, 8, 7.5, 3.5, n);
  k.floodRange = [Y + 2, Y + 40];
  k.paint(ATLAS_CELL.stone, PAL.pale, [0, 0.6]);
  k.cylinder(X, Y + 2, Z, 6.0, 5.6, 38, n, true);
  k.floodRange = null;
  k.paint(ATLAS_CELL.stone, PAL.stone);
  k.cylinder(X, Y + 40, Z, 5.6, 7.0, 2.2, n);
  k.cylinder(X, Y + 42.2, Z, 7.0, 7.0, 1.0, n);
  k.paint(ATLAS_CELL.lampGlass, PAL.lamp, [0, 1], 1);
  k.cylinder(X, Y + 43.2, Z, 4.4, 4.4, 4.2, n, true);
  k.light = [0, 0]; k.surf = 0;
  k.paint(ATLAS_CELL.verdigris, PAL.verdigris);
  lathe(k, X, Y + 47.4, Z, [[4.8, 0], [4.2, 1.0], [2.4, 2.0], [0, 2.6]], n);
}

/** Grand Hill's two hotels (LANDMARKS 5.8): warm stone bodies 40 x 25 m (45 and 60 m tall, the
 *  second turned 7 degrees), a white cornice, a steep slate mansard and, at L0, 14 dormers each.
 *  Windows lit at night (weight 0.65); no names, signs or flags. */
export const HOTELS: { x: number; z: number; h: number; yaw: number }[] = [
  { x: LM.hotelA.x, z: LM.hotelA.z, h: 45, yaw: 0 },
  { x: LM.hotelB.x, z: LM.hotelB.z, h: 60, yaw: 0.12 },
];
/** A hotel's base (1 m under the lowest ground of its footprint); its mansard starts h - 6.8 m up. */
export function hotelBase(i: number): number {
  const { x, z, yaw } = HOTELS[i];
  let g = Infinity;
  for (const dx of [-21, 0, 21]) for (const dz of [-13, 0, 13]) g = Math.min(g, bayHeight(x + dx * Math.cos(yaw) + dz * Math.sin(yaw), z - dx * Math.sin(yaw) + dz * Math.cos(yaw)));
  return g - 1;
}
function hotels(p: Parts, lod: 0 | 1): void {
  const k = p.solid;
  for (const [i, { x, z, h, yaw }] of HOTELS.entries()) {
    const y = hotelBase(i);
    k.transform(at(x, 0, z, yaw));
    k.paint(ATLAS_CELL.facadeC, PAL.hotel, [0.65, 0]); // arched windows, 3 m bays, 3.4 m floors
    sbox(k, 40, h - 8, 25, 0, y, 0);
    k.paint(ATLAS_CELL.stone, PAL.white);
    sbox(k, 41, 1.2, 26, 0, y + h - 8, 0);
    k.paint(ATLAS_CELL.slateRoof, PAL.slate);
    hip(k, 0, y + h - 6.8, 0, 40, 25, 7, 18);
    if (lod === 0) {
      k.paint(ATLAS_CELL.trim, PAL.white, [0.65, 0]);
      for (let i = -3; i <= 3; i++) for (const s of [-1, 1]) sbox(k, 2.2, 2.4, 1.6, i * 5, y + h - 6, s * 11.6);
    }
    k.light = [0, 0];
    k.transform(null);
  }
}

/** The heights district's geometry at a level. */
export function heightsParts(lod: 0 | 1): Parts {
  const p = parts();
  reservoir(p, lod); lantern(p, lod); lookout(p, lod); hotels(p, lod);
  return p;
}

/** The heights' lights: the lantern's 6 m head halo and its four arm lamps, the gatehouse lamp
 *  (1.2 m) and the lookout's lantern room. */
export function heightsLights(): Light[] {
  const L = LM.lantern, G = LM.gatehouse, K = LM.lookout;
  const o: Light[] = [{ x: L.x, y: L.y + 12.95, z: L.z, size: 6, colour: LIGHT.lantern }];
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    o.push({ x: L.x + Math.cos(a) * 1.6, y: L.y + 10.9, z: L.z + Math.sin(a) * 1.6, size: 1.3, colour: LIGHT.lantern });
  }
  o.push({ x: G.x + 3.3, y: G.y + 3.5, z: G.z, size: 1.2, colour: LIGHT.lamp });
  o.push({ x: K.x, y: K.y + 45.3, z: K.z, size: 5, colour: LIGHT.lantern });
  return o;
}
