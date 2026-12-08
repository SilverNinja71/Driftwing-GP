// The bay city's landmarks, part one (CITY.md section 7; LANDMARKS section 5, ported from
// docs/cities/baycity/lm/landmarks.ts onto the look core's Kit). This module builds the `west`
// district (the Brick Fort, the headland viewpoint and the Rotunda) and assembles it with
// `heights` (heights.ts) and `island` (island.ts): one merged mesh per material per level each,
// switched by district(). Their lights go into the track's glow batch.
//
// Every district is built for both routes: each stands where both can see it, and a district
// beyond its last switch distance is hidden and costs nothing.
//
// No lettering, numbers or emblems: the fort's pennant is plain red.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { QualityPreset } from '../../../render/quality';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { Kit, type V3 } from './kit';
import { ATLAS_CELL } from './atlas';
import { district, packDistricts, canBatch, type DistrictDef, type DistrictExtra } from './district';
import { glowFor } from './glow';
import { LM } from '../places';
import { bayHeight } from '../region';
import { heightsParts, heightsLights } from './heights';
import { islandParts, islandLights } from './island';
import { beamExtras } from './beam';
import { waterfrontDef } from './waterfront';
import { skylineDefs } from './skyline';
import { paintedRowDefs } from './paintedRow';
import { bendsDefs } from './bends';

// ---------------------------------------------------------------- shared helpers

/** The landmarks' palette (CITY.md 3.1). */
export const PAL = {
  brick: '#9a5040', brickDk: '#7a3d31', stone: '#cdbfa6', sand: '#d9bd94', slate: '#59606a', verdigris: '#6f9c8a',
  dome: '#c98f5d', concrete: '#c4bcae', timber: '#7b6650', iron: '#2f3438', glass: '#9fb8c4', white: '#efece4',
  lamp: '#ffd08a', window: '#ffcf8a', red: '#c23a2c', pale: '#d8cdb8', hotel: '#d9cbb0',
} as const;

/** Light colours for the glow batch. */
export const LIGHT = { lamp: '#ffc48a', lantern: '#ffd08a', beacon: '#fff4d6' } as const;

/** One geometry per material for a level of detail. */
export interface Parts { solid: Kit; cut: Kit }
export const parts = (): Parts => ({ solid: new Kit(), cut: new Kit() });

/** A light for the glow batch: a halo `size` metres across, blinking when `blink` is set. */
export interface Light { x: number; y: number; z: number; size: number; colour: string; blink?: { period: number; on: number; phase: number } }

/** A box standing on y (no base face). */
export function sbox(k: Kit, w: number, h: number, d: number, x: number, y: number, z: number, yaw = 0): Kit {
  return k.box(x, y + h / 2, z, w, h, d, yaw, false);
}

/** A polygon wound so it faces away from `c` (whatever order the points come in). */
export function face(k: Kit, pts: V3[], c: V3): Kit {
  let nx = 0, ny = 0, nz = 0, mx = 0, my = 0, mz = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    nx += (a[1] - b[1]) * (a[2] + b[2]); ny += (a[2] - b[2]) * (a[0] + b[0]); nz += (a[0] - b[0]) * (a[1] + b[1]);
    mx += a[0]; my += a[1]; mz += a[2];
  }
  mx /= pts.length; my /= pts.length; mz /= pts.length;
  const out = nx * (mx - c[0]) + ny * (my - c[1]) + nz * (mz - c[2]);
  return k.poly(out >= 0 ? pts : pts.slice().reverse());
}

/** A hipped (or pyramid, ridge 0) roof on a w x d base at (x, y, z), rising h; ridge along x. */
export function hip(k: Kit, x: number, y: number, z: number, w: number, d: number, h: number, ridge = 0): Kit {
  const hw = w / 2, hd = d / 2, r = Math.min(ridge, w) / 2;
  const A: V3 = [x - hw, y, z - hd], B: V3 = [x + hw, y, z - hd], C: V3 = [x + hw, y, z + hd], D: V3 = [x - hw, y, z + hd];
  const c: V3 = [x, y + h * 0.3, z];
  if (r < 1e-3) {
    const P: V3 = [x, y + h, z];
    face(k, [A, B, P], c); face(k, [B, C, P], c); face(k, [C, D, P], c); face(k, [D, A, P], c);
  } else {
    const R0: V3 = [x - r, y + h, z], R1: V3 = [x + r, y + h, z];
    face(k, [A, B, R1, R0], c); face(k, [C, D, R0, R1], c); face(k, [B, C, R1], c); face(k, [D, A, R0], c);
  }
  return k;
}

/** A lathe: a profile [radius, height][] turned round (x, y, z), `sides` round. Each step faces
 *  to its right (a rising step faces out, an inward step up, a falling step in, an outward step
 *  down); a radius of ~0 closes to a point. */
export function lathe(k: Kit, x: number, y: number, z: number, prof: [number, number][], sides: number): Kit {
  const ring = (r: number, h: number): V3[] => {
    const o: V3[] = [];
    for (let i = 0; i < sides; i++) { const a = (i / sides) * Math.PI * 2; o.push([x + Math.sin(a) * r, y + h, z + Math.cos(a) * r]); }
    return o;
  };
  for (let j = 0; j < prof.length - 1; j++) {
    const a = ring(prof[j][0], prof[j][1]);
    const [r1, h1] = prof[j + 1];
    if (r1 < 1e-3) {
      const p: V3 = [x, y + h1, z];
      for (let i = 0; i < sides; i++) k.poly([a[i], a[(i + 1) % sides], p]);
    } else {
      const b = ring(r1, h1);
      for (let i = 0; i < sides; i++) { const i2 = (i + 1) % sides; k.quad(a[i], a[i2], b[i2], b[i]); }
    }
  }
  return k;
}

/** A flat band (one quad) on a vertical face from (x0, z0) to (x1, z1), y to y + h, facing away
 *  from (cx, cz). */
export function band(k: Kit, x0: number, z0: number, x1: number, z1: number, y: number, h: number, cx: number, cz: number): Kit {
  return face(k, [[x0, y, z0], [x1, y, z1], [x1, y + h, z1], [x0, y + h, z0]], [cx, y + h / 2, cz]);
}

// ---------------------------------------------------------------- west: the Brick Fort

/** The Brick Fort under the bridge's south side span (LANDMARKS 5.3): casemate walls 50 x 80 m,
 *  14 m tall, four corner bastions, tier lines, a parapet and a 14 m mast with a plain red pennant.
 *  Its walls run down to y -10: the north side stands in the strait, the south in the bluff. */
export function brickFort(p: Parts, lod: 0 | 1): void {
  const k = p.solid;
  const { x: X, z: Z, y: Y } = LM.fort;
  const H = 14, B = -10, top = Y + H;
  k.paint(ATLAS_CELL.brick, PAL.brick);
  sbox(k, 6, top - B, 80, X - 22, B, Z); sbox(k, 6, top - B, 80, X + 22, B, Z);
  sbox(k, 38, top - B, 6, X, B, Z - 37); sbox(k, 38, top - B, 6, X, B, Z + 37);
  k.paint(ATLAS_CELL.brick, PAL.brickDk);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) sbox(k, 11, top + 1.5 - B, 11, X + sx * 25, B, Z + sz * 40);
  if (lod === 0) {
    // two stone tier lines on the outer faces, and the parapet
    k.paint(ATLAS_CELL.stone, PAL.stone);
    for (const h of [4.6, 9.2]) {
      band(k, X - 25.05, Z - 34.5, X - 25.05, Z + 34.5, Y + h, 0.5, X, Z);
      band(k, X + 25.05, Z - 34.5, X + 25.05, Z + 34.5, Y + h, 0.5, X, Z);
      band(k, X - 19.5, Z - 40.05, X + 19.5, Z - 40.05, Y + h, 0.5, X, Z);
      band(k, X - 19.5, Z + 40.05, X + 19.5, Z + 40.05, Y + h, 0.5, X, Z);
    }
    // the casemates' gun embrasures: two tiers of dark openings on every outer face (the walls
    // read as a fort, not a box), between and above the tier lines
    k.paint(ATLAS_CELL.plain, '#2b211d');
    for (const h of [6.3, 10.9]) {
      for (let dz = -30; dz <= 30; dz += 5) for (const sx of [-1, 1]) band(k, X + sx * 25.08, Z + dz - 0.6, X + sx * 25.08, Z + dz + 0.6, Y + h, 1.7, X, Z);
      for (let dx = -15; dx <= 15; dx += 5) for (const sz of [-1, 1]) band(k, X + dx - 0.6, Z + sz * 40.08, X + dx + 0.6, Z + sz * 40.08, Y + h, 1.7, X, Z);
    }
    k.paint(ATLAS_CELL.brick, PAL.brickDk);
    sbox(k, 1, 1.2, 69, X - 24.5, top, Z); sbox(k, 1, 1.2, 69, X + 24.5, top, Z);
    sbox(k, 39, 1.2, 1, X, top, Z - 39.5); sbox(k, 39, 1.2, 1, X, top, Z + 39.5);
    // the flag mast (white, 14 m) and its plain red pennant: no emblem
    k.paint(ATLAS_CELL.plain, PAL.white);
    k.cylinder(X + 22, top, Z - 30, 0.2, 0.13, 14, 5, true);
    k.paint(ATLAS_CELL.plain, PAL.red);
    const px = X + 22, py = top + 12.2, pz = Z - 30;
    const a: V3 = [px, py + 1.6, pz], b: V3 = [px + 3.6, py + 0.8, pz + 0.3], c: V3 = [px, py, pz];
    k.poly([a, b, c]); k.poly([c, b, a]);
    // the six terrace lanterns' glass, on the long walls' walks
    k.paint(ATLAS_CELL.lampGlass, PAL.lamp, [0, 1], 1);
    for (const l of fortLanterns()) sbox(k, 0.6, 0.8, 0.6, l.x, top, l.z);
    k.light = [0, 0]; k.surf = 0;
  } else {
    k.paint(ATLAS_CELL.plain, PAL.white);
    k.cylinder(X + 22, top, Z - 30, 0.2, 0.13, 14, 3, true);
  }
}

/** the fort's six terrace lanterns (along the long walls' walks) */
export function fortLanterns(): Light[] {
  const { x: X, z: Z, y: Y } = LM.fort;
  const o: Light[] = [];
  for (const sx of [-1, 1]) for (const dz of [-25, 0, 25]) o.push({ x: X + sx * 20, y: Y + 14 + 0.5, z: Z + dz, size: 2.4, colour: LIGHT.lamp });
  return o;
}

// ---------------------------------------------------------------- west: the headland viewpoint

/** The headland viewpoint (LANDMARKS 5.16): a stone terrace cut into the slope beside the sprint's
 *  start straight, a retaining wall along its uphill (far) edge, three coin telescopes turned
 *  toward the bridge. */
export function viewpoint(p: Parts, lod: 0 | 1): void {
  const k = p.solid;
  const { x: X, z: Z, y: Y } = LM.viewpoint;
  const B = 112;
  k.paint(ATLAS_CELL.stone, PAL.stone);
  sbox(k, 30, Y - B, 12, X, B, Z);
  // the retaining wall: 0.9 m over the terrace, or 0.3 m over the slope behind it
  const n = lod === 0 ? 6 : 2, top: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const x = -15 + (30 * i) / n;
    let g = -Infinity;
    for (const dz of [-6, -7]) for (const dx of [-2.5, 0, 2.5]) g = Math.max(g, bayHeight(X + Math.max(-15, Math.min(15, x + dx)), Z + dz));
    top.push([x, Math.max(Y + 0.9, g + 0.3) - B]);
  }
  k.transform(new THREE.Matrix4().makeTranslation(X, B, Z - 6.3));
  k.plate([[15, 0], ...top.reverse(), [-15, 0]], 0.6);
  k.transform(null);
  if (lod === 0) {
    // the telescopes look toward the bridge's south tower
    const yaw = Math.atan2(-1640 - X, -830 - Z);
    k.paint(ATLAS_CELL.plain, PAL.iron);
    for (const dx of [-8, 0, 8]) {
      k.cylinder(X + dx, Y, Z - 3.5, 0.16, 0.12, 1.25, 5, true);
      k.box(X + dx, Y + 1.45, Z - 3.5, 0.45, 0.35, 0.8, yaw);
    }
  }
}

// ---------------------------------------------------------------- west: the Rotunda

/** The Rotunda (LANDMARKS 5.4): a generic Doric ring and dome, top at y 51; flooded warm from its
 *  base at night. */
export function rotunda(p: Parts, lod: 0 | 1): void {
  const k = p.solid;
  const { x: X, z: Z, y: Y } = LM.rotunda;
  const r = lod ? 16 : 24, cols = lod ? 12 : 20;
  k.floodRange = [Y, Y + 42];
  k.paint(ATLAS_CELL.stone, PAL.stone, [0, 0.9]);
  k.cylinder(X, Y - 4, Z, 21.5, 21, 5.6, r, false); // the stylobate, its top 1.6 m up
  k.paint(ATLAS_CELL.plain, PAL.sand, [0, 0.9]);
  for (let i = 0; i < cols; i++) {
    const a = (i / cols) * Math.PI * 2;
    k.cylinder(X + Math.cos(a) * 19, Y + 1.6, Z + Math.sin(a) * 19, 0.9, 0.75, 11, lod ? 4 : 6, true);
  }
  k.paint(ATLAS_CELL.stone, PAL.sand, [0, 0.9]);
  // the entablature ring: its outer face and roof, and at L0 the ceiling, inner face and soffit
  lathe(k, X, Y + 12.6, Z, lod ? [[20.2, 0], [20.2, 2.6], [12.5, 2.6]] : [[20.2, 0], [20.2, 2.6], [12.5, 2.6], [18.6, 2.6], [18.6, 0], [20.2, 0]], r);
  // the drum, cornice, dome, lantern and cap
  k.cylinder(X, Y + 15.2, Z, 12.5, 12.5, 7.8, r, true);
  k.paint(ATLAS_CELL.stone, PAL.stone, [0, 0.9]);
  lathe(k, X, Y + 23, Z, [[12.5, 0], [13.2, 0], [13.2, 0.8], [12.6, 0.8]], r);
  k.paint(ATLAS_CELL.dome, PAL.dome, [0, 0.9]);
  lathe(k, X, Y + 23.8, Z, lod ? [[12.6, 0], [11.3, 5.2], [7.2, 9.6], [1.6, 11.6]] : [[12.6, 0], [12.3, 2.6], [11.3, 5.2], [9.6, 7.6], [7.2, 9.6], [4.2, 11], [1.6, 11.6]], r);
  k.paint(ATLAS_CELL.stone, PAL.sand, [0, 0.9]);
  k.cylinder(X, Y + 35.4, Z, 1.6, 1.6, 1.6, lod ? 6 : 8);
  k.paint(ATLAS_CELL.dome, PAL.dome, [0, 0.9]);
  lathe(k, X, Y + 37, Z, [[1.9, 0], [0, 1.0]], lod ? 6 : 8);
  k.floodRange = null;
  k.light = [0, 0];
}

/** The west district's geometry at a level (the fort, the viewpoint and the Rotunda). */
export function westParts(lod: 0 | 1): Parts {
  const p = parts();
  brickFort(p, lod); viewpoint(p, lod); rotunda(p, lod);
  return p;
}

/** The west district's lights. */
export function westLights(): Light[] { return fortLanterns(); }

// ---------------------------------------------------------------- assembly

/** The switch distances: `hero` districts keep L0 to 0.9 D1, the rest to 0.45 D1; L1 shows out
 *  to `far` (at least D1). */
export function landmarkNear(p: QualityPreset, hero: boolean, far: number): number[] {
  return [(hero ? 0.9 : 0.45) * p.sceneryDistance, Math.max(p.sceneryDistance, far)];
}

/** A landmark district's definition: L0 and L1 from `build`, its bounding sphere from L0. */
export function landmarkDef(name: string, build: (lod: 0 | 1) => Parts, hero: boolean, far: number, shadows: 'near' | 'never'): DistrictDef {
  const lods = ([0, 1] as const).map((l) => {
    const p = build(l);
    return { solid: p.solid.triangles ? p.solid.build() : undefined, cut: p.cut.triangles ? p.cut.build() : undefined };
  });
  const box = new THREE.Box3();
  for (const g of [lods[0].solid, lods[0].cut]) if (g) box.union(g.boundingBox!);
  const s = box.getBoundingSphere(new THREE.Sphere());
  return {
    name, centre: [s.center.x, s.center.y, s.center.z], radius: s.radius, lods, shadows,
    near: (q: QualityPreset) => landmarkNear(q, hero, far),
  };
}

/** A landmark district: L0 and L1 from `build`, its bounding sphere from L0. */
export function landmarkDistrict(name: string, build: (lod: 0 | 1) => Parts, hero: boolean, far: number, shadows: 'near' | 'never', ctx: ExtrasContext): DistrictExtra {
  const lods = ([0, 1] as const).map((l) => {
    const p = build(l);
    return { solid: p.solid.triangles ? p.solid.build() : undefined, cut: p.cut.triangles ? p.cut.build() : undefined };
  });
  const box = new THREE.Box3();
  for (const g of [lods[0].solid, lods[0].cut]) if (g) box.union(g.boundingBox!);
  const s = box.getBoundingSphere(new THREE.Sphere());
  return district({
    name, centre: [s.center.x, s.center.y, s.center.z], radius: s.radius, lods, shadows,
    near: (q: QualityPreset) => landmarkNear(q, hero, far),
  }, ctx);
}

/** Add lights to the track's glow batch. */
export function addLights(track: Track, lights: Light[]): void {
  const g = glowFor(track);
  for (const l of lights) g.halo(l.x, l.y, l.z, l.size, l.colour, l.blink);
}

/** The city's landmark districts for a route, their lights, and the lighthouse beam (Medium and
 *  up). In the city's batch (multi-draw) every one's solid parts are packed (each culled and
 *  levelled on its own); without it west, heights and the waterfront (seen together from the
 *  waterfront) are packed into one mesh (CITY.md 12.5; each keeps its own levels) and the island,
 *  the skyline, Painted Row and on Lantern the Bends, each seen from fewer places, stay districts of
 *  their own. Cut parts (the island's, the mast, the fences) are always districts of their own. */
export function landmarkExtras(track: Track, ctx: ExtrasContext): CityExtra[] {
  addLights(track, [...westLights(), ...heightsLights(), ...islandLights()]);
  const defs: DistrictDef[] = [
    landmarkDef('west', westParts, false, 1300, 'near'),
    landmarkDef('heights', heightsParts, false, 1300, 'near'),
    waterfrontDef(track),
  ];
  const rest: DistrictDef[] = [
    landmarkDef('island', islandParts, true, 2400, 'never'),
    ...skylineDefs(track), ...bendsDefs(track), ...paintedRowDefs(track),
  ];
  if (canBatch(ctx)) return [...packDistricts('landmarks', [...defs, ...rest], ctx), ...beamExtras(track, ctx)];
  return [
    ...packDistricts('landmarks', defs, ctx),
    ...rest.map((d) => district(d, ctx)),
    ...beamExtras(track, ctx),
  ];
}
