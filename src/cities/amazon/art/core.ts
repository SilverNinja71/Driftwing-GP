// The Amazon's look core: the Kit every art module builds with, the Part a landmark is, the district
// merger with its LOD manager, and the named atlas cells. Every static built thing is a Part in one of
// seven districts; a district is merged into one mesh per material per LOD (three LODs), so a district
// in view costs two draws (solid and leaf) plus its share of the one glow draw (CITY.md section 3.4).

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import type { BandLike } from '../../../game/tvCams';
import type { QualityName } from '../../../core/save';
import { amzMaterials } from './materials';
import { DISTRICTS } from '../places';

export type Lod = 0 | 1 | 2;
export type MatId = 'solid' | 'leaf';
export type DistrictId = 'start' | 'creek' | 'stair' | 'plateau' | 'causeway' | 'finish' | 'lagoon';
export type LodClass = 'hero' | 'large' | 'small';
export type GlowKind = 'flame' | 'halo' | 'fungus' | 'eye' | 'window';

/** A colour by the triangle's centre and face normal, in the part's own frame (before `m`). */
export type ColFn = (x: number, y: number, z: number, nx: number, ny: number, nz: number) => string;

export interface PartOpts {
  /** the atlas cell (`CELL`); default `CELL.plain` for solid, `CELL.leafFill` for leaf */
  cell?: number;
  /** 0 rigid; 0..1 leaves, ropes and lianas */
  sway?: number;
  /** an emissive cell (row 4 of `amz-emit`), 0 for none */
  glow?: number;
  /** the vertex colour (sRGB hex), or a colour per triangle; default white */
  tint?: string | ColFn;
  /** placed by this matrix after colouring (the Kit's own `at` matrix is applied after it) */
  m?: THREE.Matrix4;
  /** moss on faces whose normal y is over this (LANDMARKS 2.5: 0.55, statues 0.7) */
  moss?: number;
  /** 'world': uv in metres from the world position (the default for solid and for blobs);
   *  'keep': the geometry's own 0..1 uv over the whole cell (cards, streamers) */
  uv?: 'world' | 'keep';
}

/** A helper's options: PartOpts plus which material (default solid; cards default leaf). */
export interface ShapeOpts extends PartOpts { mat?: MatId }

type V3 = [number, number, number];
/** box(o, w, h, d, x, y, z, ry, rx, rz): a box centred at (x, y, z) */
export type BoxArgs = [o: ShapeOpts, w: number, h: number, d: number, x?: number, y?: number, z?: number, ry?: number, rx?: number, rz?: number];
/** cylinder(o, rTop, rBottom, h, segments, x, y, z, open): standing on y */
export type CylArgs = [o: ShapeOpts, rt: number, rb: number, h: number, seg: number, x?: number, y?: number, z?: number, open?: boolean];
/** lathe(o, [r, y] profile, segments) */
export type LatheArgs = [o: ShapeOpts, pts: [number, number][], seg: number];
/** tube(o, path, radius per point, sides, cap) */
export type TubeArgs = [o: ShapeOpts, path: THREE.Vector3[], radii: number[], sides: number, cap?: boolean];
/** blob(o, icosphere detail, radii, centre, lump, flat underside) */
export type BlobArgs = [o: ShapeOpts, detail: number, r: V3, at: V3, lump: number, flat?: number];
/** fin(o, azimuth, r0, reach, height, meander, thickness at trunk, at tip, K sections) */
export type FinArgs = [o: ShapeOpts, az: number, r0: number, R: number, h: number, meander: number, t0: number, t1: number, K: number];
/** cards(o, centre, radii, count, size, rand): leaf cards over an ellipsoid's upper and outer surface */
export type CardArgs = [o: ShapeOpts, at: V3, r: V3, n: number, size: number, rand: () => number];
/** sag(a, b, dip, steps): the points of a hanging rope or liana (nothing is added) */
export type SagArgs = [a: THREE.Vector3, b: THREE.Vector3, dip: number, steps: number];
/** prism(o, plan polygon CCW from above as [x, z], base y, height, batter) */
export type PrismArgs = [o: ShapeOpts, poly: [number, number][], y0: number, h: number, batter?: number];

export interface Kit {
  /** the quality preset the build is for (Low drops fringe cards, bromeliads, moss cards...) */
  readonly preset: QualityName;
  /** geometry is consumed (merged, then disposed) */
  add(mat: MatId, geo: THREE.BufferGeometry, o?: PartOpts): void;
  box(...a: BoxArgs): void;
  cylinder(...a: CylArgs): void;
  lathe(...a: LatheArgs): void;
  tube(...a: TubeArgs): void;
  blob(...a: BlobArgs): void;
  fin(...a: FinArgs): void;
  cards(...a: CardArgs): void;
  sag(...a: SagArgs): THREE.Vector3[];
  prism(...a: PrismArgs): void;
  glow(kind: GlowKind, at: THREE.Vector3, size: number): void;
  tris(mat?: MatId): number;
  /** a placement for every later add (applied after each part's own `m`); null for none */
  at(m: THREE.Matrix4 | null): void;
}

export interface Part {
  id: string;
  district: DistrictId;
  cls: LodClass;
  /** the routes this part serves (default: every route) */
  routes?: string[];
  /** use LOD1 where the district shows LOD2 */
  keepLod1?: boolean;
  build(lod: Lod, kit: Kit, track: Track): void;
  /** the TV planner's bands */
  bands?: BandLike[];
}

/** Named cells. `amz-atlas` (8 x 8): row 0 bark and wood, 1 stone, 2 boats and houses, 3 creatures and
 *  rock, 4 the glowing cells (also `amz-emit`), 5 patterns. `amz-leafs` (4 x 4) cells are `leaf*`. */
export const CELL: Record<string, number> = {
  kapok: 0, fig: 1, log: 2, endGrain: 3, plank: 4, oldPlank: 5, rope: 6, thatch: 7,
  laterite: 8, sandstone: 9, rubble: 10, moss: 11, frieze: 12, disc: 13, statue: 14, pavers: 15,
  hull: 16, stripe: 17, hammock: 18, painted: 19, window: 20, tin: 21, canvas: 22, driftwood: 23,
  scutes: 24, belly: 25, lilyVeins: 26, lilyRim: 27, cliff: 28, wetRock: 29, mud: 30, fungus: 31,
  flame: 32, lantern: 33, eyeshine: 34, glowFungus: 35, windowGlow: 36, eyeStone: 37, floats: 38, corner: 39,
  petroSpiral: 40, petroRings: 41, streamerA: 42, streamerB: 43, waterline: 44, plain: 45,
  leafKapok: 0, leafFig: 1, leafHeart: 2, leafFern: 3,
  leafBromeliad: 4, leafMoss: 5, leafFill: 6, leafFringe: 7,
  leafHeliconia: 8, leafLily: 9, leafStreamer: 10, leafFloss: 11,
};

/** Metres per tile of a solid cell (default 2). */
export const CELL_TILE: Record<number, number> = {
  [0]: 3, [1]: 2.5, [2]: 2, [3]: 0.6, [4]: 1.5, [5]: 1.5, [6]: 0.4, [7]: 1.5,
  [8]: 2.4, [9]: 2.4, [10]: 2, [11]: 2, [12]: 3, [13]: 3, [14]: 2, [15]: 3,
  [24]: 1, [25]: 1, [28]: 4, [29]: 3, [30]: 3, [42]: 1.5, [43]: 1.5,
};

/** Every static Part merged by district, with LOD, shadows and the glow draw: one CityExtra. */
export function districtsExtra(parts: Part[], track: Track, ctx: ExtrasContext): CityExtra {
  return buildDistricts(parts, track, ctx);
}

// Small shared helpers for every package's recipes.

/** A hash of up to three numbers, 0..1. */
export function hash(x: number, y = 0, z = 0) {
  const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453;
  return s - Math.floor(s);
}
/** A seeded random number generator, 0..1. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Points along a limb: from p0 heading out at azimuth az, rising at e0 then levelling to e1. */
export function limbPath(p0: THREE.Vector3, az: number, len: number, e0: number, e1: number, steps: number, droop = 0) {
  const out = [p0.clone()];
  const p = p0.clone();
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const e = e0 + (e1 - e0) * Math.min(1, t * 1.6) - droop * t * t;
    const d = len / steps;
    p.x += Math.cos(az) * Math.cos(e) * d; p.z += Math.sin(az) * Math.cos(e) * d; p.y += Math.sin(e) * d;
    out.push(p.clone());
  }
  return out;
}

/** A matrix placing a local frame at (x, y, z), turned by yaw about y, scaled (sx across, sy up). */
export function placeAt(x: number, y: number, z: number, yaw = 0, sx = 1, sy = sx) {
  return new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw),
    new THREE.Vector3(sx, sy, sx),
  );
}

// ---------------------------------------------------------------------------------------------
// The Kit: ported from lm/geo.ts. Every add is coloured per triangle in its own frame, placed, given
// uv (metres in tiles, or its own 0..1) and its cell, sway and glow, then kept for the merge.

/** The layer only the sun's shadow camera draws (SCENERY_SHADOW_LAYER in world/scenery.ts; not
 *  imported, because scenery.ts imports every city's art). */
const SHADOW_LAYER = 7;
const MOSS = '#55703a', MOSS_DARK = '#3f5a2a';

interface Chunk { pos: Float32Array; nor: Float32Array; col: Float32Array; uv: Float32Array; cell: number; sway: number; glow: number }
export interface GlowSpot { kind: GlowKind; x: number; y: number; z: number; size: number }

const tmpC = new THREE.Color(), tmpN = new THREE.Matrix3();
/** Parsed colours (linear r, g, b) by their sRGB string: the Kit colours every face, often with the
 *  same few strings (load time). */
const RGB = new Map<string, [number, number, number]>();
function rgbOf(s: string): [number, number, number] {
  let c = RGB.get(s);
  if (!c) RGB.set(s, (c = [tmpC.set(s).r, tmpC.g, tmpC.b]));
  return c;
}
const eA = new THREE.Vector3(), eB = new THREE.Vector3(), eN = new THREE.Vector3(), eP = new THREE.Vector3();

/** The Kit a Part builds into: one per district per LOD (and one per test). */
export class MergeKit implements Kit {
  readonly chunks: Record<MatId, Chunk[]> = { solid: [], leaf: [] };
  readonly glows: GlowSpot[] = [];
  private place: THREE.Matrix4 | null = null;
  constructor(readonly preset: QualityName = 'medium') {}

  at(m: THREE.Matrix4 | null) { this.place = m ? m.clone() : null; }

  add(mat: MatId, geo: THREE.BufferGeometry, o: PartOpts = {}) {
    if (!geo.getAttribute('normal')) geo.computeVertexNormals();
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (g !== geo) geo.dispose();
    const p = g.getAttribute('position') as THREE.BufferAttribute;
    const n = g.getAttribute('normal') as THREE.BufferAttribute;
    const uvIn = g.getAttribute('uv') as THREE.BufferAttribute | undefined;
    const count = p.count - (p.count % 3);
    const pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), col = new Float32Array(count * 3), uv = new Float32Array(count * 2);
    const tint = o.tint ?? '#ffffff';
    const fixed = typeof tint === 'string' ? rgbOf(tint) : null;
    const pa = p.array, ps = p.itemSize === 3 && !(p as unknown as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute && !p.normalized;
    // colours, in the part's own frame (only a function tint or moss needs each face's centre and normal)
    for (let t = 0; t < count; t += 3) {
      let c = fixed;
      if (o.moss !== undefined || !fixed) {
        eA.fromBufferAttribute(p, t + 1).sub(eP.fromBufferAttribute(p, t));
        eB.fromBufferAttribute(p, t + 2).sub(eP);
        eN.crossVectors(eA, eB).normalize();
        const cx = ps ? (pa[t * 3] + pa[t * 3 + 3] + pa[t * 3 + 6]) / 3 : (p.getX(t) + p.getX(t + 1) + p.getX(t + 2)) / 3;
        const cy = ps ? (pa[t * 3 + 1] + pa[t * 3 + 4] + pa[t * 3 + 7]) / 3 : (p.getY(t) + p.getY(t + 1) + p.getY(t + 2)) / 3;
        const cz = ps ? (pa[t * 3 + 2] + pa[t * 3 + 5] + pa[t * 3 + 8]) / 3 : (p.getZ(t) + p.getZ(t + 1) + p.getZ(t + 2)) / 3;
        if (o.moss !== undefined && eN.y > o.moss) c = rgbOf(hash(cx * 0.7, cy * 0.7, cz * 0.7) > 0.5 ? MOSS : MOSS_DARK);
        else if (typeof tint === 'function') c = rgbOf(tint(cx, cy, cz, eN.x, eN.y, eN.z));
      }
      const r = c![0], g = c![1], b = c![2];
      for (let k = 0, j = t * 3; k < 3; k++, j += 3) { col[j] = r; col[j + 1] = g; col[j + 2] = b; }
    }
    // placement
    let m: THREE.Matrix4 | null = o.m ?? null;
    if (this.place) m = m ? this.place.clone().multiply(m) : this.place;
    if (m) tmpN.getNormalMatrix(m);
    for (let i = 0; i < count; i++) {
      eP.fromBufferAttribute(p, i);
      eN.fromBufferAttribute(n, i);
      if (m) { eP.applyMatrix4(m); eN.applyMatrix3(tmpN).normalize(); }
      const j = i * 3;
      pos[j] = eP.x; pos[j + 1] = eP.y; pos[j + 2] = eP.z;
      nor[j] = eN.x; nor[j + 1] = eN.y; nor[j + 2] = eN.z;
    }
    // uv: metres over the cell's tile from the world position, by the face's main axis; or kept
    const cell = o.cell ?? (mat === 'solid' ? CELL.plain : CELL.leafFill);
    const mode = o.uv ?? (mat === 'leaf' && uvIn ? 'keep' : 'world');
    if (mode === 'keep' && uvIn) {
      for (let i = 0; i < count; i++) {
        uv[i * 2] = Math.min(0.998, Math.max(0.002, uvIn.getX(i)));
        uv[i * 2 + 1] = Math.min(0.998, Math.max(0.002, uvIn.getY(i)));
      }
    } else {
      const tile = mat === 'solid' ? (CELL_TILE[cell] ?? 2) : 4;
      for (let t = 0; t < count; t += 3) {
        eA.set(pos[t * 3 + 3] - pos[t * 3], pos[t * 3 + 4] - pos[t * 3 + 1], pos[t * 3 + 5] - pos[t * 3 + 2]);
        eB.set(pos[t * 3 + 6] - pos[t * 3], pos[t * 3 + 7] - pos[t * 3 + 1], pos[t * 3 + 8] - pos[t * 3 + 2]);
        eN.crossVectors(eA, eB);
        const ax = Math.abs(eN.x), ay = Math.abs(eN.y), az = Math.abs(eN.z);
        for (let k = 0; k < 3; k++) {
          const j = (t + k) * 3, x = pos[j], y = pos[j + 1], z = pos[j + 2];
          let u: number, v: number;
          if (ay >= ax && ay >= az) { u = x; v = z; } else if (ax >= az) { u = z; v = y; } else { u = x; v = y; }
          uv[(t + k) * 2] = u / tile; uv[(t + k) * 2 + 1] = v / tile;
        }
      }
    }
    g.dispose();
    this.chunks[mat].push({ pos, nor, col, uv, cell, sway: o.sway ?? 0, glow: o.glow ?? 0 });
  }

  box(o: ShapeOpts, w: number, h: number, d: number, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) {
    const g = new THREE.BoxGeometry(w, h, d);
    if (rz) g.rotateZ(rz);
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    this.add(o.mat ?? 'solid', g.translate(x, y, z), o);
  }
  cylinder(o: ShapeOpts, rt: number, rb: number, h: number, seg: number, x = 0, y = 0, z = 0, open = false) {
    this.add(o.mat ?? 'solid', new THREE.CylinderGeometry(rt, rb, h, seg, 1, open).translate(x, y + h / 2, z), o);
  }
  lathe(o: ShapeOpts, pts: [number, number][], seg: number) {
    this.add(o.mat ?? 'solid', latheGeo(pts, seg), o);
  }
  tube(o: ShapeOpts, path: THREE.Vector3[], radii: number[], sides: number, cap = false) {
    this.add(o.mat ?? 'solid', tubeGeo(path, radii, sides, cap), o);
  }
  blob(o: ShapeOpts, detail: number, r: [number, number, number], at: [number, number, number], lump: number, flat = 1) {
    this.add(o.mat ?? 'solid', blobGeo(detail, r, at, lump, flat), { uv: 'world', ...o });
  }
  fin(o: ShapeOpts, az: number, r0: number, R: number, h: number, meander: number, t0: number, t1: number, K: number) {
    this.add(o.mat ?? 'solid', finGeo(az, r0, R, h, meander, t0, t1, K), o);
  }
  /** Single-sided cards (the leaf material is double-sided). Low draws none (LANDMARKS 3.2). */
  cards(o: ShapeOpts, at: [number, number, number], r: [number, number, number], n: number, size: number, rand: () => number) {
    const gs = cardGeos(at, r, n, size, rand);
    if (this.preset === 'low') { gs.forEach((g) => g.dispose()); return; }
    for (const g of gs) this.add(o.mat ?? 'leaf', g, { cell: CELL.leafKapok, uv: 'keep', ...o });
  }
  sag(a: THREE.Vector3, b: THREE.Vector3, dip: number, steps: number) { return sagPath(a, b, dip, steps); }
  prism(o: ShapeOpts, poly: [number, number][], y0: number, h: number, batter = 0) {
    this.add(o.mat ?? 'solid', prismGeo(poly, y0, h, batter), o);
  }
  glow(kind: GlowKind, at: THREE.Vector3, size: number) {
    eP.copy(at);
    if (this.place) eP.applyMatrix4(this.place);
    this.glows.push({ kind, x: eP.x, y: eP.y, z: eP.z, size });
  }
  tris(mat?: MatId) {
    let n = 0;
    for (const k of ['solid', 'leaf'] as const) if (!mat || mat === k) for (const c of this.chunks[k]) n += c.pos.length / 9;
    return n;
  }
  /** One merged geometry per material (null when empty), every attribute a world-space array. */
  merge(mat: MatId): THREE.BufferGeometry | null {
    const list = this.chunks[mat];
    let verts = 0;
    for (const c of list) verts += c.pos.length / 3;
    if (!verts) return null;
    const pos = new Float32Array(verts * 3), nor = new Float32Array(verts * 3), col = new Float32Array(verts * 3);
    const uv = new Float32Array(verts * 2), cell = new Float32Array(verts), sway = new Float32Array(verts), glow = new Float32Array(verts);
    let o = 0;
    for (const c of list) {
      const nv = c.pos.length / 3;
      pos.set(c.pos, o * 3); nor.set(c.nor, o * 3); col.set(c.col, o * 3); uv.set(c.uv, o * 2);
      cell.fill(c.cell, o, o + nv); sway.fill(c.sway, o, o + nv); glow.fill(c.glow, o, o + nv);
      o += nv;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setAttribute('aCell', new THREE.BufferAttribute(cell, 1));
    g.setAttribute('aSway', new THREE.BufferAttribute(sway, 1));
    g.setAttribute('aGlow', new THREE.BufferAttribute(glow, 1));
    g.computeBoundingSphere();
    g.computeBoundingBox();
    return g;
  }
  /** The bounding box of everything added so far. */
  bbox(mat?: MatId) {
    const b = new THREE.Box3();
    for (const k of ['solid', 'leaf'] as const) if (!mat || mat === k) for (const c of this.chunks[k]) {
      for (let i = 0; i < c.pos.length; i += 3) b.expandByPoint(eP.set(c.pos[i], c.pos[i + 1], c.pos[i + 2]));
    }
    return b;
  }
}

// The shapes (lm/geo.ts, ported).

export function latheGeo(pts: [number, number][], seg: number) {
  return new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(0.001, r), y)), seg);
}

/** A lumpy blob: an icosphere pushed in and out; `flat` squashes the underside (cumulus crowns). */
export function blobGeo(detail: number, r: [number, number, number], at: [number, number, number], lump: number, flat = 1) {
  const g = new THREE.IcosahedronGeometry(1, detail);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 1 + (hash(Math.round(x * 97) + at[0], Math.round(y * 97) + at[1], Math.round(z * 97) + at[2]) - 0.5) * lump;
    const yy = y < 0 ? y * flat : y;
    p.setXYZ(i, x * k * r[0] + at[0], yy * k * r[1] + at[1], z * k * r[2] + at[2]);
  }
  g.computeVertexNormals();
  return g;
}

/** A tube along a path with a radius per point, `sides` round, on parallel-transported frames. */
export function tubeGeo(path: THREE.Vector3[], radii: number[], sides: number, cap = false) {
  const n = path.length;
  const pos: number[] = [], idx: number[] = [];
  const T: THREE.Vector3[] = [];
  for (let i = 0; i < n; i++) T.push(new THREE.Vector3().subVectors(path[Math.min(n - 1, i + 1)], path[Math.max(0, i - 1)]).normalize());
  const N = new THREE.Vector3(0, 1, 0);
  if (Math.abs(N.dot(T[0])) > 0.9) N.set(1, 0, 0);
  N.sub(T[0].clone().multiplyScalar(N.dot(T[0]))).normalize();
  const B = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    if (i > 0) N.sub(eA.copy(T[i]).multiplyScalar(N.dot(T[i]))).normalize();
    B.crossVectors(T[i], N);
    const r = radii[Math.min(i, radii.length - 1)];
    for (let k = 0; k < sides; k++) {
      const a = (k / sides) * Math.PI * 2;
      v.copy(path[i]).addScaledVector(N, Math.cos(a) * r).addScaledVector(B, Math.sin(a) * r);
      pos.push(v.x, v.y, v.z);
    }
  }
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < sides; k++) {
    const a = i * sides + k, b = i * sides + ((k + 1) % sides), c = (i + 1) * sides + k, d = (i + 1) * sides + ((k + 1) % sides);
    idx.push(a, c, b, b, c, d);
  }
  if (cap) {
    const e = pos.length / 3;
    pos.push(path[n - 1].x, path[n - 1].y, path[n - 1].z);
    for (let k = 0; k < sides; k++) idx.push((n - 1) * sides + k, e, (n - 1) * sides + ((k + 1) % sides));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** A plank-buttress fin: a thin sinuous wall from the trunk (r0) out to reach R at azimuth az, height
 *  h at the trunk falling to the ground with a concave edge; t0/t1 thickness at trunk/tip. */
export function finGeo(az: number, r0: number, R: number, h: number, meander: number, t0: number, t1: number, K: number) {
  const pos: number[] = [], idx: number[] = [];
  const dir = new THREE.Vector3(Math.cos(az), 0, Math.sin(az)), perp = new THREE.Vector3(-Math.sin(az), 0, Math.cos(az));
  for (let i = 0; i < K; i++) {
    const u = i / (K - 1);
    const d = r0 + (R - r0) * u;
    const c = dir.clone().multiplyScalar(d).addScaledVector(perp, meander * Math.sin(Math.PI * u * 1.25));
    const top = h * Math.pow(1 - u, 1.9) + 0.35;
    const t = (t0 + (t1 - t0) * u) / 2;
    const sl = meander * Math.cos(Math.PI * u * 1.25) * Math.PI * 1.25 / (R - r0);
    const side = perp.clone().addScaledVector(dir, -sl).normalize();
    const L = c.clone().addScaledVector(side, -t), Rr = c.clone().addScaledVector(side, t);
    pos.push(L.x, -0.8, L.z, L.x, top - t * 0.8, L.z, c.x, top, c.z, Rr.x, top - t * 0.8, Rr.z, Rr.x, -0.8, Rr.z);
  }
  for (let i = 0; i < K - 1; i++) for (let k = 0; k < 4; k++) {
    const a = i * 5 + k, b = a + 1, c = a + 5, d = a + 6;
    idx.push(a, c, b, b, c, d);
  }
  const e = (K - 1) * 5;
  idx.push(e, e + 1, e + 4, e + 1, e + 3, e + 4, e + 1, e + 2, e + 3);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Leaf cards over an ellipsoid's upper and outer surface, single-sided, uv 0..1. */
export function cardGeos(at: [number, number, number], r: [number, number, number], n: number, size: number, rand: () => number) {
  const gs: THREE.BufferGeometry[] = [];
  for (let k = 0; k < n; k++) {
    const az = rand() * Math.PI * 2, el = -0.15 + rand() * 1.1;
    const nx = Math.cos(az) * Math.cos(el), ny = Math.sin(el), nz = Math.sin(az) * Math.cos(el);
    const q = new THREE.PlaneGeometry(size * (0.8 + rand() * 0.4), size * (0.6 + rand() * 0.3));
    q.rotateX(-0.25 - rand() * 0.5);
    q.rotateY(-az + Math.PI / 2);
    q.translate(at[0] + nx * r[0] * 0.92, at[1] + ny * r[1] * 0.92, at[2] + nz * r[2] * 0.92);
    gs.push(q);
  }
  return gs;
}

/** A hanging rope or liana: a sag between a and b (a free hang when b is below a). */
export function sagPath(a: THREE.Vector3, b: THREE.Vector3, dip: number, steps: number) {
  const out: THREE.Vector3[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const p = a.clone().lerp(b, t);
    p.y -= dip * 4 * t * (1 - t);
    out.push(p);
  }
  return out;
}

/** A vertical prism from a plan polygon (CCW from above, [x, z]), base y0, height h; `batter` leans
 *  the walls in by that many metres at the top. */
export function prismGeo(poly: [number, number][], y0: number, h: number, batter = 0) {
  const shape = new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x, -z)));
  const g = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false, curveSegments: 4 });
  g.rotateX(-Math.PI / 2).translate(0, y0, 0);
  if (batter) {
    const p = g.getAttribute('position') as THREE.BufferAttribute;
    let cx = 0, cz = 0;
    for (const [x, z] of poly) { cx += x; cz += z; }
    cx /= poly.length; cz /= poly.length;
    for (let i = 0; i < p.count; i++) {
      const t = (p.getY(i) - y0) / h;
      const dx = p.getX(i) - cx, dz = p.getZ(i) - cz, d = Math.hypot(dx, dz) || 1;
      p.setX(i, p.getX(i) - (dx / d) * batter * t);
      p.setZ(i, p.getZ(i) - (dz / d) * batter * t);
    }
    g.computeVertexNormals();
  }
  return g;
}

// ---------------------------------------------------------------------------------------------
// Districts: merged meshes per material per LOD, the LOD manager, shadows and the glow draw.

/** Each district's bounds, x0, x1, z0, z1 (CITY.md 3.4; `DISTRICTS` in places.ts). */
export const DISTRICT_BOUNDS = Object.fromEntries(
  Object.entries(DISTRICTS).map(([k, b]) => [k, [b.x0, b.x1, b.z0, b.z1]]),
) as Record<DistrictId, [number, number, number, number]>;
export const DISTRICT_IDS = Object.keys(DISTRICT_BOUNDS) as DistrictId[];

/** LOD thresholds as shares of the scenery distance D, and their hysteresis. */
export const LOD_NEAR = 0.45, LOD_FAR = 1.5, LOD_HYST = 0.1, LOD_EVERY = 0.25, MAX_CASTERS = 2;

/** The LOD a part builds when its district shows `lod` (null: not drawn). */
export function partLod(p: Part, lod: Lod): Lod | null {
  if (p.cls === 'small') return lod === 0 ? 0 : null;
  if (lod === 2 && p.keepLod1) return 1;
  return lod;
}

/** The next LOD for a district `d` metres away (to its bounds), from `cur` (null: no hysteresis). */
export function nextLod(cur: Lod | null, d: number, D: number): Lod {
  const n = LOD_NEAR * D, f = LOD_FAR * D;
  if (cur === null) return d < n ? 0 : d < f ? 1 : 2;
  const up = 1 + LOD_HYST, down = 1 - LOD_HYST;
  let l: Lod = cur;
  if (l === 0 && d > n * up) l = 1;
  if (l === 1 && d > f * up) l = 2;
  if (l === 2 && d < f * down) l = 1;
  if (l === 1 && d < n * down) l = 0;
  return l;
}

/** Metres from (x, z) to a district's bounds (0 inside). */
export function distToBounds(id: DistrictId, x: number, z: number) {
  const [x0, x1, z0, z1] = DISTRICT_BOUNDS[id];
  const dx = Math.max(x0 - x, 0, x - x1), dz = Math.max(z0 - z, 0, z - z1);
  return Math.hypot(dx, dz);
}

interface District {
  id: DistrictId;
  lods: THREE.Group[];
  shadow: THREE.Group | null;
  lod: Lod | null;
  casting: boolean;
}

const GLOW_COLOUR: Record<GlowKind, string> = {
  flame: '#ff8a3a', halo: '#ffc070', fungus: '#7cf0a0', eye: '#ff9a40', window: '#ffcf7a',
};
const camPos = new THREE.Vector3();

function buildDistricts(parts: Part[], track: Track, ctx: ExtrasContext): CityExtra {
  const preset = ctx.preset.name;
  const D = ctx.preset.sceneryDistance;
  const shadowReach = ctx.preset.shadowExtent;
  const mats = amzMaterials();
  const object = new THREE.Group();
  object.name = 'amz-districts';
  const geos: THREE.BufferGeometry[] = [];
  const glows: GlowSpot[] = [];
  const bands: BandLike[] = [];
  const route = track.def.id;
  const mine = parts.filter((p) => !p.routes || p.routes.includes(route));
  for (const p of mine) if (p.bands) bands.push(...p.bands);
  const districts: District[] = [];
  for (const id of DISTRICT_IDS) {
    const list = mine.filter((p) => p.district === id);
    if (!list.length) continue;
    const d: District = { id, lods: [], shadow: null, lod: null, casting: false };
    const lodGeo: (THREE.BufferGeometry | null)[][] = [];
    for (const L of [0, 1, 2] as Lod[]) {
      const kit = new MergeKit(preset);
      for (const p of list) {
        const pl = partLod(p, L);
        if (pl === null) continue;
        kit.at(null);
        p.build(pl, kit, track);
      }
      if (L === 0) glows.push(...kit.glows);
      const g = new THREE.Group();
      g.name = `${id}-lod${L}`;
      g.visible = false;
      const pair: (THREE.BufferGeometry | null)[] = [];
      for (const m of ['solid', 'leaf'] as const) {
        const geo = kit.merge(m);
        pair.push(geo);
        if (!geo) continue;
        geos.push(geo);
        const mesh = new THREE.Mesh(geo, m === 'solid' ? mats.solid : mats.leaf);
        mesh.name = `${id}-lod${L}-${m}`;
        mesh.castShadow = false;
        mesh.receiveShadow = ctx.shadows;
        g.add(mesh);
      }
      lodGeo.push(pair);
      d.lods.push(g);
      object.add(g);
    }
    // the shadow-only copy of LOD1, seen by the sun's shadow camera alone
    if (lodGeo[1].some((g) => g)) {
      const sg = new THREE.Group();
      sg.name = `${id}-shadow`;
      sg.visible = false;
      lodGeo[1].forEach((geo, k) => {
        if (!geo) return;
        const mesh = new THREE.Mesh(geo, k === 0 ? mats.solid : mats.leaf);
        mesh.castShadow = true;
        mesh.receiveShadow = false;
        mesh.layers.set(SHADOW_LAYER);
        sg.add(mesh);
      });
      d.shadow = sg;
      object.add(sg);
    }
    districts.push(d);
  }
  // the one glow draw: camera-facing quads, scaled by the night
  if (glows.length) {
    const n = glows.length;
    const pos = new Float32Array(n * 12), corner = new Float32Array(n * 8), size = new Float32Array(n * 4), col = new Float32Array(n * 12);
    const idx: number[] = [];
    const cs = [-1, -1, 1, -1, 1, 1, -1, 1];
    glows.forEach((s, i) => {
      tmpC.set(GLOW_COLOUR[s.kind]);
      for (let k = 0; k < 4; k++) {
        pos.set([s.x, s.y, s.z], (i * 4 + k) * 3);
        corner.set([cs[k * 2], cs[k * 2 + 1]], (i * 4 + k) * 2);
        size[i * 4 + k] = s.size;
        col.set([tmpC.r, tmpC.g, tmpC.b], (i * 4 + k) * 3);
      }
      idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aCorner', new THREE.BufferAttribute(corner, 2));
    g.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setIndex(idx);
    geos.push(g);
    const mesh = new THREE.Mesh(g, mats.glow);
    mesh.name = 'amz-glow';
    mesh.frustumCulled = false;
    mesh.renderOrder = 2;
    object.add(mesh);
  }
  let shadowsOn = ctx.shadows;
  let last = -Infinity;
  const apply = (x: number, z: number) => {
    for (const d of districts) {
      const lod = nextLod(d.lod, distToBounds(d.id, x, z), D);
      if (lod !== d.lod) {
        if (d.lod !== null) d.lods[d.lod].visible = false;
        d.lods[lod].visible = true;
        d.lod = lod;
      }
    }
    // shadows: the nearest districts within the shadow box's reach, at most two
    const near = shadowsOn
      ? districts.filter((d) => d.shadow && distToBounds(d.id, x, z) <= shadowReach)
        .sort((a, b) => distToBounds(a.id, x, z) - distToBounds(b.id, x, z)).slice(0, MAX_CASTERS)
      : [];
    for (const d of districts) {
      d.casting = near.includes(d);
      if (d.shadow) d.shadow.visible = d.casting;
    }
  };
  return {
    object,
    bands,
    update(time, _atm, camera) {
      // every quarter second (and at once if time jumps back, as after a restart)
      if (time - last < LOD_EVERY && time >= last) return;
      last = time;
      camera.getWorldPosition(camPos);
      apply(camPos.x, camPos.z);
    },
    setShadows(on) {
      shadowsOn = on;
      for (const d of districts) for (const g of d.lods) g.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).receiveShadow = on; });
      last = -Infinity;
    },
    dispose() {
      for (const g of geos) g.dispose();
      mats.dispose();
    },
  };
}
