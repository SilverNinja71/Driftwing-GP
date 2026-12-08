// Madrid's look core: the Kit every landmark builds with (ported from the prototypes' helpers),
// the district definition, and the one extra that shows all seven districts with distance LOD
// (by the camera's distance to each district's bounding box, 10 % hysteresis) and casts their
// shadows from a cheap proxy on the scenery shadow layer.

import * as THREE from 'three';
import type { Atmosphere } from '../../../render/tod';
import type { BandLike } from '../../../game/tvCams';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { SCENERY_SHADOW_LAYER } from '../../../world/scenery';
import { cellRect, tileA, type AtlasId } from './atlas';
import { M_CITY, M_CROWD, M_GLOW, ensureAtlasA, ensureAtlasC, ensureAtlasD } from './materials';
import { madridView } from './view';

export type Lod = 0 | 1 | 2;
export type MatId = 'city' | 'glow' | 'crowd';
export type DistrictId = 'D1' | 'D2' | 'D3' | 'D4' | 'D5' | 'D6' | 'D7';

/** How a piece is painted. */
export interface Paint {
  /** material class: MAT.* for 'city', GLOW.* for 'glow', CROWD.* for 'crowd' */
  cls: number;
  /** atlas cell: CELL_A.* for 'city', CELL_C.* for 'glow', CELL_D.* for 'crowd' */
  cell: number;
  /** which material (default 'city') */
  mat?: MatId;
  /** multiplies the atlas colour (sRGB colour; default white) */
  tint?: THREE.ColorRepresentation;
  /** multiplies the tint (emissive strength for glow; default 1) */
  power?: number;
  /** metres per tile [across, up]; default: the cell's own (tileA) for atlas A, [4, 4] otherwise */
  tile?: [number, number];
  /** 0..255: which windows light, copper variation, crowd wave angle (default: hashed from the position) */
  seed?: number;
  /** variant id for instanced meshes (default 0) */
  variant?: number;
  /** darkening at the foot of the piece (0..1, default 0.18 for city, 0 otherwise) */
  ao?: number;
}

/** Where a piece goes: a matrix, or [x, y, z, yaw?]. */
export type At = THREE.Matrix4 | readonly [number, number, number, number?];

/** The district builder's toolbox. Every shape is in world metres; `at` moves it after building. */
export interface Kit {
  /** add any geometry (indexed or not) with a material, class and cell; `m` moves it */
  add(mat: MatId, geo: THREE.BufferGeometry, cls: number, cell: number, m?: THREE.Matrix4, paint?: Partial<Paint>): void;
  /** a box standing on y = 0 (base centre at the origin) */
  box(w: number, h: number, d: number, p: Paint, at?: At): void;
  /** a vertical prism from a plan polygon [x, z][] (either winding), from y0 up h */
  prism(poly: readonly (readonly [number, number])[], y0: number, h: number, p: Paint, at?: At): void;
  /** a cylinder or frustum standing on y = 0 */
  cylinder(rTop: number, rBottom: number, h: number, seg: number, p: Paint, at?: At, open?: boolean): void;
  /** a lathe of [r, y] points round the y axis */
  lathe(pts: readonly (readonly [number, number])[], seg: number, p: Paint, at?: At, arc?: number): void;
  /** a torus in the xy plane (rotate with `at`) */
  torus(R: number, r: number, radial: number, tubular: number, p: Paint, at?: At, arc?: number): void;
  /** a tube through points */
  tube(pts: readonly THREE.Vector3[], r: number, segs: number, radial: number, p: Paint, at?: At): void;
  /** a fan polygon from points (convex or star-shaped from the first point) */
  fan(pts: readonly THREE.Vector3[], p: Paint, at?: At): void;
  /** a surface through rows of points, two triangles per cell */
  grid(rows: readonly (readonly THREE.Vector3[])[], p: Paint, at?: At): void;
  /** a card: a w x h quad facing +z, bottom centre at the origin (crowds, signs, halos) */
  quad(w: number, h: number, p: Paint, at?: At): void;
  /** triangles so far (all materials, or one) */
  tris(mat?: MatId): number;
}

export interface DistrictDef {
  id: DistrictId;
  /** fills one LOD; bounds come from the geometry */
  build(lod: Lod, kit: Kit): void;
  /** the LOD whose 'city' geometry casts the shadow (default 2) */
  shadowLod?: Lod;
  update?(time: number, atm: Atmosphere, camera: THREE.Camera): void;
  /** TV-camera blockers */
  bands?: BandLike[];
}

// ---------------------------------------------------------------------------------------------
// the Kit

const ATLAS_OF: Record<MatId, AtlasId> = { city: 'A', glow: 'C', crowd: 'D' };

interface Chunk {
  pos: number[]; nor: number[]; uv: number[]; col: number[];
  cell: number[]; tile: number[]; mat: number[]; seed: number[]; vari: number[];
}
const newChunk = (): Chunk => ({ pos: [], nor: [], uv: [], col: [], cell: [], tile: [], mat: [], seed: [], vari: [] });

const _m = new THREE.Matrix4(), _n = new THREE.Matrix3(), _c = new THREE.Color();
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _d = new THREE.Vector3(), _e = new THREE.Vector3(), _f = new THREE.Vector3();
const _rect = [0, 0, 0, 0];

function toMatrix(at: At | undefined, out: THREE.Matrix4) {
  if (!at) return out.identity();
  if (at instanceof THREE.Matrix4) return out.copy(at);
  out.makeRotationY(at[3] ?? 0);
  return out.setPosition(at[0], at[1], at[2]);
}

/** a stable 0..255 seed from a position */
function seedAt(x: number, z: number) {
  const h = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453;
  return Math.floor((h - Math.floor(h)) * 256) & 255;
}

export class MadridKit implements Kit {
  private chunks: Record<MatId, Chunk> = { city: newChunk(), glow: newChunk(), crowd: newChunk() };

  add(mat: MatId, geo: THREE.BufferGeometry, cls: number, cell: number, m?: THREE.Matrix4, paint: Partial<Paint> = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const P = g.getAttribute('position') as THREE.BufferAttribute;
    const N = g.getAttribute('normal') as THREE.BufferAttribute | undefined;
    const n = P.count - (P.count % 3);
    if (!n) return;
    const ch = this.chunks[mat];
    const M = m ?? _m.identity();
    _n.getNormalMatrix(M);
    cellRect(ATLAS_OF[mat], cell, _rect);
    const tile = paint.tile ?? (mat === 'city' ? tileA(cell) : [4, 4]);
    _c.set(paint.tint ?? 0xffffff).multiplyScalar(paint.power ?? 1);
    const ao = paint.ao ?? (mat === 'city' ? 0.18 : 0);
    const variant = paint.variant ?? 0;
    // transformed positions, and the piece's base height (uv.y is the height above it)
    const start = ch.pos.length;
    let y0 = Infinity;
    for (let i = 0; i < n; i++) {
      _a.fromBufferAttribute(P, i).applyMatrix4(M);
      ch.pos.push(_a.x, _a.y, _a.z);
      if (_a.y < y0) y0 = _a.y;
    }
    const seed = paint.seed ?? seedAt(ch.pos[start], ch.pos[start + 2]);
    // tiles start at each face's own edge: per face direction, the least u (and plan v) of this piece
    const uvStart = ch.uv.length;
    const faceKey: string[] = [];
    for (let t = 0; t < n; t += 3) {
      const o = start + t * 3;
      _a.fromArray(ch.pos, o); _b.fromArray(ch.pos, o + 3); _d.fromArray(ch.pos, o + 6);
      _e.subVectors(_d, _a);
      _f.subVectors(_b, _a).cross(_e).normalize();
      // metres along the face: plan coordinates on flat faces, along-the-wall and height on walls
      const flat = Math.abs(_f.y) > 0.7;
      let tx = _f.z, tz = -_f.x;
      const tl = Math.hypot(tx, tz) || 1;
      tx /= tl; tz /= tl;
      faceKey.push(flat ? 'flat' : `${Math.round(tx * 50)},${Math.round(tz * 50)}`);
      for (let k = 0; k < 3; k++) {
        const x = ch.pos[o + k * 3], y = ch.pos[o + k * 3 + 1], z = ch.pos[o + k * 3 + 2];
        if (flat) ch.uv.push(x, z);
        else ch.uv.push(x * tx + z * tz, y - y0);
        if (N) {
          _b.fromBufferAttribute(N, t + k).applyMatrix3(_n).normalize();
          ch.nor.push(_b.x, _b.y, _b.z);
        } else ch.nor.push(_f.x, _f.y, _f.z);
        const shade = ao > 0 ? 1 - ao * (1 - Math.min(1, (y - y0) / 3)) : 1;
        ch.col.push(_c.r * shade, _c.g * shade, _c.b * shade);
        ch.cell.push(_rect[0], _rect[1], _rect[2], _rect[3]);
        ch.tile.push(tile[0], tile[1]);
        ch.mat.push(cls);
        ch.seed.push(seed);
        ch.vari.push(variant);
      }
    }
    const lo = new Map<string, [number, number]>();
    for (let f = 0; f < faceKey.length; f++) {
      const m0 = lo.get(faceKey[f]) ?? [Infinity, Infinity];
      for (let k = 0; k < 3; k++) {
        const i = uvStart + (f * 3 + k) * 2;
        m0[0] = Math.min(m0[0], ch.uv[i]); m0[1] = Math.min(m0[1], ch.uv[i + 1]);
      }
      lo.set(faceKey[f], m0);
    }
    for (let f = 0; f < faceKey.length; f++) {
      const key = faceKey[f], m0 = lo.get(key)!;
      for (let k = 0; k < 3; k++) {
        const i = uvStart + (f * 3 + k) * 2;
        ch.uv[i] -= m0[0];
        if (key === 'flat') ch.uv[i + 1] -= m0[1];
      }
    }
    if (g !== geo) g.dispose();
  }

  private put(geo: THREE.BufferGeometry, p: Paint, at?: At) {
    this.add(p.mat ?? 'city', geo, p.cls, p.cell, toMatrix(at, _m), p);
    geo.dispose();
  }

  box(w: number, h: number, d: number, p: Paint, at?: At) {
    this.put(new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), p, at);
  }
  prism(poly: readonly (readonly [number, number])[], y0: number, h: number, p: Paint, at?: At) {
    let area = 0;
    for (let i = 0; i < poly.length; i++) {
      const [x0, z0] = poly[i], [x1, z1] = poly[(i + 1) % poly.length];
      area += x0 * -z1 - x1 * -z0;
    }
    const pts = poly.map(([x, z]) => new THREE.Vector2(x, -z));
    if (area < 0) pts.reverse();
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: h, bevelEnabled: false, curveSegments: 1 });
    g.rotateX(-Math.PI / 2).translate(0, y0, 0);
    this.put(g, p, at);
  }
  cylinder(rTop: number, rBottom: number, h: number, seg: number, p: Paint, at?: At, open = false) {
    this.put(new THREE.CylinderGeometry(rTop, rBottom, h, seg, 1, open).translate(0, h / 2, 0), p, at);
  }
  lathe(pts: readonly (readonly [number, number])[], seg: number, p: Paint, at?: At, arc = Math.PI * 2) {
    this.put(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(0.001, r), y)), seg, 0, arc), p, at);
  }
  torus(R: number, r: number, radial: number, tubular: number, p: Paint, at?: At, arc = Math.PI * 2) {
    this.put(new THREE.TorusGeometry(R, r, radial, tubular, arc), p, at);
  }
  tube(pts: readonly THREE.Vector3[], r: number, segs: number, radial: number, p: Paint, at?: At) {
    this.put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.slice()), segs, r, radial, false), p, at);
  }
  fan(pts: readonly THREE.Vector3[], p: Paint, at?: At) {
    const pos: number[] = [];
    for (let i = 1; i + 1 < pts.length; i++) for (const q of [pts[0], pts[i], pts[i + 1]]) pos.push(q.x, q.y, q.z);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    this.put(g, p, at);
  }
  grid(rows: readonly (readonly THREE.Vector3[])[], p: Paint, at?: At) {
    const R = rows.length, C = rows[0]?.length ?? 0;
    const pos: number[] = [], idx: number[] = [];
    for (const r of rows) for (const q of r) pos.push(q.x, q.y, q.z);
    for (let i = 0; i + 1 < R; i++) for (let j = 0; j + 1 < C; j++) {
      const a = i * C + j, b = a + 1, c = a + C, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    this.put(g, p, at);
  }
  quad(w: number, h: number, p: Paint, at?: At) {
    this.put(new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0), { tile: [w, h], ...p }, at);
  }

  tris(mat?: MatId) {
    let v = 0;
    for (const k of Object.keys(this.chunks) as MatId[]) if (!mat || mat === k) v += this.chunks[k].pos.length / 3;
    return v / 3;
  }

  /** The merged geometry for one material (null when empty). */
  geometry(mat: MatId): THREE.BufferGeometry | null {
    const c = this.chunks[mat];
    const n = c.pos.length / 3;
    if (!n) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(c.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(c.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(c.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(c.col, 3));
    const cell = new Uint16Array(c.cell.length);
    for (let i = 0; i < cell.length; i++) cell[i] = Math.round(c.cell[i] * 65535);
    g.setAttribute('aCell', new THREE.BufferAttribute(cell, 4, true));
    g.setAttribute('aTile', new THREE.Float32BufferAttribute(c.tile, 2));
    g.setAttribute('aMat', new THREE.BufferAttribute(new Uint8Array(c.mat), 1));
    g.setAttribute('aSeed', new THREE.BufferAttribute(new Uint8Array(c.seed), 1));
    g.setAttribute('aVar', new THREE.BufferAttribute(new Uint8Array(c.vari), 1));
    g.computeBoundingBox();
    g.computeBoundingSphere();
    return g;
  }

  /** Bounds of everything added so far. */
  bounds(out = new THREE.Box3()) {
    out.makeEmpty();
    for (const k of Object.keys(this.chunks) as MatId[]) {
      const p = this.chunks[k].pos;
      for (let i = 0; i < p.length; i += 3) out.expandByPoint(_a.set(p[i], p[i + 1], p[i + 2]));
    }
    return out;
  }
}

export function createKit(): MadridKit { return new MadridKit(); }

// ---------------------------------------------------------------------------------------------
// LOD (the pure part)

/** Which LODs Tier 1 builds. */
export const BUILT_LODS: readonly Lod[] = [0, 2];
export const HYSTERESIS = 0.1;

/** LOD edges from the preset's scenery distance: LOD0 within 0.6 x, LOD1 within 2 x. */
export function lodEdges(sceneryDistance: number): [number, number] {
  return [0.6 * sceneryDistance, 2 * sceneryDistance];
}

/** With LOD1 not built (Medium and up), LOD0 shows out to this share of the way from the LOD0
 *  edge to the LOD1 edge (845 m on Medium), LOD2 beyond: the far districts' detail is sub-pixel
 *  there, and LOD0 all the way to the LOD1 edge kept every landmark in full in most views. */
export const NO_LOD1_SPAN = 0.5;

/**
 * The LOD to show at a distance, given the one showing now. A coarser LOD switches in once the
 * distance passes its edge x 1.1; a finer one switches back once it is inside the edge again.
 * With LOD1 not built, it shows LOD0 out to NO_LOD1_SPAN of the way to the LOD1 edge (Medium and
 * up) or LOD2 from the LOD0 edge (Low).
 */
export function pickLod(dist: number, current: Lod, sceneryDistance: number, low: boolean, built: readonly Lod[] = BUILT_LODS): Lod {
  const has1 = built.includes(1);
  let [e0, e1] = lodEdges(sceneryDistance);
  if (!has1) {
    if (low) e1 = e0; else e0 = e1 = e0 + (e1 - e0) * NO_LOD1_SPAN;
  }
  // the level wanted with hysteresis round the current one
  const want = (d: number): Lod => (d <= e0 ? 0 : d <= e1 ? 1 : 2);
  let level = want(dist);
  if (level > current) {
    // moving out: only once past the edge by the hysteresis
    level = want(dist / (1 + HYSTERESIS));
    if (level < current) level = current;
  }
  if (!has1 && level === 1) level = low ? 2 : 0;
  if (!built.includes(level)) level = built.reduce((b, l) => (Math.abs(l - level) < Math.abs(b - level) ? l : b), built[0]);
  return level;
}

// ---------------------------------------------------------------------------------------------
// the districts' extra

interface Built {
  def: DistrictDef;
  box: THREE.Box3;
  lods: Map<Lod, THREE.Group>;
  avail: Lod[];
  shown: Lod;
  shadow: THREE.Mesh | null;
}

const MATS: Record<MatId, THREE.Material> = { city: M_CITY, glow: M_GLOW, crowd: M_CROWD };

/** Build one district at one LOD: one mesh per material that has geometry. */
export function buildDistrictLod(def: DistrictDef, lod: Lod) {
  const kit = createKit();
  def.build(lod, kit);
  const group = new THREE.Group();
  group.name = `madrid-${def.id}-lod${lod}`;
  const geos: Partial<Record<MatId, THREE.BufferGeometry>> = {};
  for (const mat of ['city', 'glow', 'crowd'] as MatId[]) {
    const g = kit.geometry(mat);
    if (!g) continue;
    geos[mat] = g;
    const mesh = new THREE.Mesh(g, MATS[mat]);
    mesh.name = `${group.name}-${mat}`;
    mesh.receiveShadow = mat === 'city';
    mesh.castShadow = false;
    group.add(mesh);
  }
  return { group, geos, tris: kit.tris() };
}

/** All the districts as one extra: every LOD built at load, switched per frame, shadows from a proxy. */
export function districtsExtra(defs: DistrictDef[], ctx: ExtrasContext): CityExtra {
  const low = ctx.preset.name === 'low';
  const aniso = ctx.renderer ? Math.min(ctx.preset.name === 'ultra' ? 8 : ctx.preset.name === 'high' ? 4 : 1, ctx.renderer.capabilities.getMaxAnisotropy()) : 1;
  ensureAtlasA(low, aniso);
  const root = new THREE.Group();
  root.name = 'madrid-districts';
  const built: Built[] = [];
  const owned: THREE.BufferGeometry[] = [];
  for (const def of defs) {
    const lods = new Map<Lod, THREE.Group>();
    const box = new THREE.Box3();
    let shadow: THREE.Mesh | null = null;
    const shadowLod = def.shadowLod ?? 2;
    const wanted = new Set<Lod>([...BUILT_LODS, shadowLod]);
    for (const lod of wanted) {
      const b = buildDistrictLod(def, lod);
      for (const g of Object.values(b.geos)) { owned.push(g); box.union(g.boundingBox!); }
      if (lod === shadowLod && b.geos.city) {
        shadow = new THREE.Mesh(b.geos.city, M_CITY);
        shadow.name = `madrid-${def.id}-shadow`;
        shadow.castShadow = true;
        shadow.receiveShadow = false;
        shadow.layers.set(SCENERY_SHADOW_LAYER);
        shadow.visible = ctx.shadows;
        root.add(shadow);
      }
      if (!BUILT_LODS.includes(lod)) continue;
      if (!b.group.children.length) continue;
      b.group.visible = false;
      lods.set(lod, b.group);
      root.add(b.group);
    }
    if (!lods.size && !shadow) continue;
    built.push({ def, box, lods, avail: [...lods.keys()], shown: 2, shadow });
  }
  // start each district at the LOD its first frame will pick
  let frames = 0;
  const camPos = new THREE.Vector3();
  const update = (time: number, atm: Atmosphere, camera: THREE.Camera) => {
    // atlases C and D after the first frame, one per frame
    frames++;
    if (frames === 2) ensureAtlasC();
    else if (frames === 3) ensureAtlasD();
    camPos.setFromMatrixPosition(camera.matrixWorld);
    const sd = ctx.preset.sceneryDistance;
    // for the props, which the engine updates without the camera
    madridView.pos.copy(camPos);
    madridView.sceneryDistance = sd;
    madridView.seen = true;
    for (const b of built) {
      const d = b.box.distanceToPoint(camPos);
      const avail = b.avail;
      const next = avail.length ? pickLod(d, frames === 1 ? (avail.includes(0) ? 0 : avail[0]) : b.shown, sd, low, avail) : b.shown;
      if (next !== b.shown || frames === 1) {
        for (const [l, g] of b.lods) g.visible = l === next;
        b.shown = next;
      }
      b.def.update?.(time, atm, camera);
    }
  };
  return {
    object: root,
    update,
    setShadows(on: boolean) { for (const b of built) if (b.shadow) b.shadow.visible = on; },
    dispose() { for (const g of owned) g.dispose(); root.clear(); madridView.seen = false; },
    bands: defs.flatMap((d) => d.bands ?? []),
  };
}
