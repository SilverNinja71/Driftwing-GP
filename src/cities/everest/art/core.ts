// Everest's look core: the Kit helper and its shape functions, the nine zones and their LOD, the
// city's one InstancedMesh of prayer flags and the instanced kits (CITY.md 3.4, LANDMARKS 3).
//
// How packages use it. Inside their `xxxExtras(track, ctx)` (called by art.ts's `extras`) a package:
//   - builds Kits and hands them to a zone: `zone('start').add(lod0, lod1, 'A')`;
//   - hangs prayer flags: `addFlagString(a, b)` (every string in the city ends in one InstancedMesh);
//   - declares an instanced kind once with `defineInstanced(kind, def)` and feeds it with
//     `addInstances(kind, items)`;
//   - returns its own extras for anything else.
// art.ts then calls `buildAll(track, ctx)` last: it turns everything registered into CityExtras and
// clears the registries, so the next route (or a rebuild) starts empty. Nothing here runs at import.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import type { QualityName } from '../../../core/save';
import { CELL, atlasCell, type CellName } from './atlas';
import { M_CLOTH, M_HIMAL, M_ICE } from './materials';
import { CAVE_VIEW } from '../tunnel';

const PI = Math.PI;

// ---------------------------------------------------------------- one program per material

/** Give an InstancedMesh instance colours, white where nothing tints it. Every Everest mesh is an
 *  InstancedMesh with instance colours, so each material compiles one shader program (and one shadow
 *  depth program), not one each for a Mesh, an InstancedMesh and a tinted InstancedMesh: fewer
 *  programs to compile when a race starts (DECISIONS, Load time). White multiplies nothing. */
export function whiteColours<T extends THREE.InstancedMesh>(mesh: T): T {
  if (!mesh.instanceColor) mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(mesh.instanceMatrix.count * 3).fill(1), 3);
  return mesh;
}

/** A single mesh drawn as one instance at the origin (identity matrix, white): the same shader
 *  program as the city's instanced kits. Its geometry stays in world space, as a Mesh's would. */
export function soloMesh(g: THREE.BufferGeometry, material: THREE.Material): THREE.InstancedMesh {
  return whiteColours(new THREE.InstancedMesh(g, material, 1));
}

/** Any point with x, y, z (a THREE.Vector3 fits). */
export interface Vec3 { x: number; y: number; z: number }

/** A kit's materials: A (M_HIMAL, opaque) or I (M_ICE). Cloth and glow are not merged into zones. */
export type MatId = 'A' | 'I';

// ---------------------------------------------------------------- shape helpers (ported from lm/helpers.ts and lm/kits.ts)

export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const smoother = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * t * (t * (t * 6 - 15) + 10); };
export const triCount = (g: THREE.BufferGeometry) => (g.index ? g.index.count : g.getAttribute('position').count) / 3;

export const box = (w: number, h: number, d: number, x = 0, y = 0, z = 0, ry = 0) => {
  const g = new THREE.BoxGeometry(w, h, d);
  if (ry) g.rotateY(ry);
  return g.translate(x, y, z);
};
/** a box standing on y (its base at y) */
export const sbox = (w: number, h: number, d: number, x = 0, y = 0, z = 0, ry = 0) => box(w, h, d, x, y + h / 2, z, ry);
/** a cylinder standing on y */
export const cyl = (rt: number, rb: number, h: number, seg: number, x = 0, y = 0, z = 0, open = false) =>
  new THREE.CylinderGeometry(rt, rb, h, seg, 1, open).translate(x, y + h / 2, z);
export const sphere = (r: number, ws: number, hs: number, x = 0, y = 0, z = 0, phiLen = PI * 2, thetaLen = PI) =>
  new THREE.SphereGeometry(r, ws, hs, 0, phiLen, 0, thetaLen).translate(x, y, z);
/** a cone standing on y */
export const cone = (r: number, h: number, seg: number, x = 0, y = 0, z = 0) => new THREE.ConeGeometry(r, h, seg).translate(x, y + h / 2, z);
/** a lathe of [r, y] points */
export const lathe = (pts: [number, number][], seg: number, x = 0, y = 0, z = 0) =>
  new THREE.LatheGeometry(pts.map(([r, yy]) => new THREE.Vector2(Math.max(0.001, r), yy)), seg).translate(x, y, z);
export const torus = (R: number, r: number, rs: number, ts: number, arc = PI * 2) => new THREE.TorusGeometry(R, r, rs, ts, arc);

/** a vertical prism from a plan polygon [x, z] (counter-clockwise seen from above), base y0, height h */
export function prism(poly: [number, number][], y0: number, h: number) {
  const s = new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x, -z)));
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 1 });
  g.rotateX(-PI / 2);
  return g.translate(0, y0, 0);
}
/** a surface through rows of points, two triangles per cell */
export function grid(rows: THREE.Vector3[][]) {
  const R = rows.length, Cn = rows[0].length;
  const pos: number[] = [], idx: number[] = [], uv: number[] = [];
  for (let i = 0; i < R; i++) for (let j = 0; j < Cn; j++) {
    const p = rows[i][j];
    pos.push(p.x, p.y, p.z);
    uv.push(j / Math.max(1, Cn - 1), i / Math.max(1, R - 1));
  }
  for (let i = 0; i + 1 < R; i++) for (let j = 0; j + 1 < Cn; j++) {
    const a = i * Cn + j, b = a + 1, c = a + Cn, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
/** a tube through points */
export function tube(pts: THREE.Vector3[], r: number, segs: number, radial = 8) {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), segs, r, radial, false);
}
/** a fan-able polygon from points */
export function fan(pts: THREE.Vector3[]) {
  const pos: number[] = [], idx: number[] = [];
  for (const p of pts) pos.push(p.x, p.y, p.z);
  for (let i = 1; i + 1 < pts.length; i++) idx.push(0, i, i + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
/** a battered (tapering) block: base w x d, top shrunk by `lean` m per side, standing on y0 */
export function batter(w: number, d: number, h: number, lean: number, x = 0, y0 = 0, z = 0) {
  const g = new THREE.CylinderGeometry(Math.SQRT1_2, Math.SQRT1_2, 1, 4, 1, false, PI / 4);
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const top = p.getY(i) > 0;
    const sx = p.getX(i) > 0 ? 1 : -1, sz = p.getZ(i) > 0 ? 1 : -1;
    p.setXYZ(i, sx * (w / 2 - (top ? lean : 0)), top ? h : 0, sz * (d / 2 - (top ? lean : 0)));
  }
  g.computeVertexNormals();
  return g.translate(x, y0, z);
}
/** a hip roof: eaves w x d at y0, ridge along x of length (w - d) at y0 + h (d < w) */
export function hip(w: number, d: number, h: number, x = 0, y0 = 0, z = 0) {
  const r = Math.max(0.01, (w - d) / 2);
  const pts = [V(-w / 2, 0, -d / 2), V(w / 2, 0, -d / 2), V(w / 2, 0, d / 2), V(-w / 2, 0, d / 2), V(-r, h, 0), V(r, h, 0)];
  const idx = [0, 4, 5, 0, 5, 1, 1, 5, 2, 2, 5, 4, 2, 4, 3, 3, 4, 0];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flatMap((v) => [v.x, v.y, v.z]), 3));
  g.setIndex(idx);
  const ng = g.toNonIndexed(); // flat-shaded roof planes
  ng.computeVertexNormals();
  return ng.translate(x, y0, z);
}
/** a gable roof (ridge along x) */
export function gable(w: number, d: number, h: number, x = 0, y0 = 0, z = 0) {
  const s = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, h)]);
  const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false });
  g.rotateY(PI / 2);
  return g.translate(x - w / 2, y0, z);
}

// ---------------------------------------------------------------- the Kit

/** How a part is painted. */
export interface PartOpts {
  /** atlas A cell, by name or [row, col]; default `plain` (white: the vertex colour shows) */
  cell?: CellName | readonly [number, number];
  /** how many times the cell repeats across the geometry's own 0-1 uv (default [1, 1]) */
  repeat?: readonly [number, number];
  /** 0-1: the part glows in its own colour × `lights` after dark (butter lamps, lantern glass) */
  glow?: number;
  /** 0-1: how much snow settles on its upward faces (default 1 for A, 0 for I) */
  snow?: number;
}

export interface Part { g: THREE.BufferGeometry; col: string; mat?: MatId; opts?: PartOpts }

/** A bag of coloured geometry parts in one frame of reference, merged into zones or instanced kits.
 *  Local +x is the kit's right and −z its front unless a builder says otherwise. */
export class Kit {
  parts: Part[] = [];
  constructor(public name: string) {}
  /** add a part; `mat` left out means "the material the zone or instanced kind is given" */
  add(g: THREE.BufferGeometry, col: string, mat?: MatId, opts?: PartOpts) {
    this.parts.push({ g, col, mat, opts });
    return this;
  }
  tris(mat?: MatId) {
    let n = 0;
    for (const p of this.parts) if (!mat || (p.mat ?? 'A') === mat) n += triCount(p.g);
    return n;
  }
  apply(m: THREE.Matrix4) {
    for (const p of this.parts) p.g.applyMatrix4(m);
    return this;
  }
  /** move the kit (and turn it by yaw about +y) */
  place(x: number, y: number, z: number, yaw = 0) {
    return this.apply(new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z));
  }
  /** take another kit's parts (they are shared, not copied) */
  take(k: Kit) {
    this.parts.push(...k.parts);
    return this;
  }
  /** a deep copy (geometries cloned) */
  clone(name = this.name) {
    const k = new Kit(name);
    for (const p of this.parts) k.parts.push({ g: p.g.clone(), col: p.col, mat: p.mat, opts: p.opts });
    return k;
  }
  bbox() {
    const b = new THREE.Box3();
    for (const p of this.parts) {
      p.g.computeBoundingBox();
      b.union(p.g.boundingBox!);
    }
    return b;
  }
  /** the parts of one material merged into one indexed geometry (null when there are none) */
  geometry(mat: MatId = 'A', fallback: MatId = 'A'): THREE.BufferGeometry | null {
    return mergeParts(this.parts.filter((p) => (p.mat ?? fallback) === mat), mat);
  }
}

const tmpCol = new THREE.Color();

/** Merge parts into one geometry with position, normal, uv, color, aRect, aSnow, aGlow (M_HIMAL's
 *  attributes; M_ICE reads only position and normal). */
export function mergeParts(parts: Part[], mat: MatId = 'A'): THREE.BufferGeometry | null {
  let nv = 0, ni = 0;
  for (const p of parts) {
    const n = p.g.getAttribute('position').count;
    nv += n;
    ni += p.g.index ? p.g.index.count : n;
  }
  if (!nv) return null;
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2);
  const col = new Float32Array(nv * 3), rect = new Float32Array(nv * 4), snow = new Float32Array(nv), glow = new Float32Array(nv);
  const index = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  let ov = 0, oi = 0;
  for (const p of parts) {
    const g = p.g;
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    const P = g.getAttribute('position'), N = g.getAttribute('normal'), U = g.getAttribute('uv');
    const n = P.count;
    const o = p.opts ?? {};
    const cell = o.cell === undefined ? CELL.plain : typeof o.cell === 'string' ? CELL[o.cell] : o.cell;
    const r = atlasCell(cell[0], cell[1]);
    const rx = o.repeat?.[0] ?? 1, ry = o.repeat?.[1] ?? 1;
    const sn = o.snow ?? (mat === 'A' ? 1 : 0), gl = o.glow ?? 0;
    tmpCol.set(p.col);
    for (let i = 0; i < n; i++) {
      const k = ov + i;
      pos[k * 3] = P.getX(i); pos[k * 3 + 1] = P.getY(i); pos[k * 3 + 2] = P.getZ(i);
      const ny = N.getY(i);
      nor[k * 3] = N.getX(i); nor[k * 3 + 1] = ny; nor[k * 3 + 2] = N.getZ(i);
      if (U) { uv[k * 2] = U.getX(i) * rx; uv[k * 2 + 1] = U.getY(i) * ry; }
      col[k * 3] = tmpCol.r; col[k * 3 + 1] = tmpCol.g; col[k * 3 + 2] = tmpCol.b;
      rect[k * 4] = r.u0; rect[k * 4 + 1] = r.v0; rect[k * 4 + 2] = r.u1 - r.u0; rect[k * 4 + 3] = r.v1 - r.v0;
      snow[k] = sn * smooth(0.55, 0.95, ny);
      glow[k] = gl;
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) index[oi++] = g.index.getX(i) + ov;
    else for (let i = 0; i < n; i++) index[oi++] = ov + i;
    ov += n;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.setAttribute('aRect', new THREE.BufferAttribute(rect, 4));
  out.setAttribute('aSnow', new THREE.BufferAttribute(snow, 1));
  out.setAttribute('aGlow', new THREE.BufferAttribute(glow, 1));
  out.setIndex(new THREE.BufferAttribute(index, 1));
  out.computeBoundingBox();
  out.computeBoundingSphere();
  return out;
}

// ---------------------------------------------------------------- LOD by preset (LANDMARKS 3.1)

/** Zone LOD0 → LOD1 and LOD1 → hidden distances (m), by preset. */
export const LOD_DIST: Record<QualityName, { lod1: number; hide: number }> = {
  low: { lod1: 250, hide: 1000 },
  medium: { lod1: 350, hide: 1000 },   // CITY.md 12.3 cut 6: hidden past 1 km, as on Low (P7)
  high: { lod1: 500, hide: 1500 },   // CITY.md 12.3 cut 6 on High: hidden past 1.5 km, for the High grid's share (P7)
  ultra: { lod1: 700, hide: 2500 },
};

/** Low keeps flag strings within this distance of the route, one string in two (LANDMARKS 3.1). */
export const LOW_FLAG_REACH = 400;

// ---------------------------------------------------------------- zones (LANDMARKS 3.2)

export type ZoneId = 'start' | 'pilgrim' | 'yak' | 'camp' | 'glacier' | 'stairs' | 'cave' | 'north' | 'west';

export interface ZoneDef {
  id: ZoneId;
  /** what it holds (LANDMARKS 3.2) */
  holds: string;
  /** its planned extent [x0, x1, z0, z1] (m), for the record: LOD reads the merged geometry's box */
  extent: readonly [number, number, number, number] | null;
  /** who calls zone(id).add */
  owners: string;
}

export const ZONES: Record<ZoneId, ZoneDef> = {
  start: { id: 'start', holds: 'gompa, compound wall, colonnade bays, kani gate, lodges, stands, darchor', extent: [-110, 95, -50, 85], owners: 'P4' },
  pilgrim: { id: 'pilgrim', holds: 'White Chorten, mani modules, end chortens, Chorten Corner', extent: [15, 65, -490, -90], owners: 'P4' },
  yak: { id: 'yak', holds: 'corral, black tent, cairns', extent: [100, 270, -715, -610], owners: 'P5' },
  camp: { id: 'camp', holds: 'mess domes, tent platforms, walls, puja mast, helipad, rails, stands, kicker dress', extent: [170, 335, -1230, -820], owners: 'P5' },
  glacier: { id: 'glacier', holds: 'snout cliff (I), kicker dress, hairpin chorten, crevasse platform, ladder', extent: [-250, 200, -1840, -1350], owners: 'P5' },
  stairs: { id: 'stairs', holds: 'hairpin chortens, cairns, portal frame (P2), icefall ladders', extent: [-250, 390, -2500, -1960], owners: 'P5, P2' },
  cave: { id: 'cave', holds: 'ice columns, frozen falls, the Sky Gate arch (I), kicker dress', extent: null, owners: 'P2' },
  north: { id: 'north', holds: 'balcony, Rift Bridge, flag poles, finish, col platforms, darchor (P4)', extent: [100, 320, -3310, -2895], owners: 'P5, P4' },
  west: { id: 'west', holds: 'Mani Sweep walls (P4), tarn cairns and poles, Tarn stand', extent: [-230, 90, -1050, -490], owners: 'P5, P4' },
};

interface ZoneEntry { lod0: Kit; lod1: Kit; material: MatId }
const zoneEntries = new Map<ZoneId, ZoneEntry[]>();

/** A zone's feed: `add(lod0, lod1, material)` puts both levels in the zone. `material` is what the
 *  kits' parts without their own `mat` are drawn with. The kits must already be placed in world space. */
export function zone(id: ZoneId): { add(lod0: Kit, lod1: Kit, material: MatId): void } {
  return {
    add(lod0, lod1, material) {
      let list = zoneEntries.get(id);
      if (!list) zoneEntries.set(id, (list = []));
      list.push({ lod0, lod1, material });
    },
  };
}

/** What each zone holds so far (for tests and budgets): its entries' kits by level. */
export function pendingZones(): ReadonlyMap<ZoneId, readonly { lod0: Kit; lod1: Kit; material: MatId }[]> {
  return zoneEntries;
}

/** The instanced items registered so far, by kind. */
export function pendingInstances(): ReadonlyMap<InstancedKind, readonly InstanceItem[]> {
  return instancedItems;
}

// ---------------------------------------------------------------- flags (LANDMARKS 6.4)

export interface FlagStringOpts {
  /** sag at the middle as a fraction of the length (default 0.06) */
  sag?: number;
  /** metres between flags (default 0.45) */
  spacing?: number;
  /** the string hangs on a gantry's beam: the only strings allowed over the corridor */
  gantry?: boolean;
}

export interface FlagString { a: Vec3; b: Vec3; sag: number; spacing: number; gantry: boolean }

const flagStrings: FlagString[] = [];

/** Hang a string of prayer flags between two anchors (a catenary; flags blue, white, red, green,
 *  yellow repeating). Every string in the city ends in one InstancedMesh. */
export function addFlagString(a: Vec3, b: Vec3, opts?: { sag?: number; spacing?: number; gantry?: boolean }): void {
  flagStrings.push({
    a: { x: a.x, y: a.y, z: a.z },
    b: { x: b.x, y: b.y, z: b.z },
    sag: opts?.sag ?? 0.06,
    spacing: opts?.spacing ?? 0.45,
    gantry: opts?.gantry ?? false,
  });
}

/** A single piece of cloth hung from its top edge's middle (a darchor's vertical banner): atlas F's
 *  cell, w x h metres, turned by yaw. It joins the flags' InstancedMesh (no extra draw). */
export interface Cloth { x: number; y: number; z: number; yaw: number; w: number; h: number; cell: number }

const cloths: Cloth[] = [];

/** Hang a piece of cloth (atlas F cell 5 is the darchor banner) in the flags' InstancedMesh. */
export function addCloth(c: Cloth): void {
  cloths.push({ ...c });
}

/** The cloths registered so far. */
export function pendingCloths(): readonly Cloth[] {
  return cloths;
}

/** The strings registered so far (for tests: the corridor rule and the flag count). */
export function pendingFlagStrings(): readonly FlagString[] {
  return flagStrings;
}

/** How many flags a string carries. */
export function flagsOn(s: FlagString) {
  const len = Math.hypot(s.b.x - s.a.x, s.b.y - s.a.y, s.b.z - s.a.z);
  return Math.max(1, Math.floor(len / s.spacing));
}

/** The point t (0-1) along a string, sagging. */
export function flagPoint(s: FlagString, t: number, out: Vec3 = { x: 0, y: 0, z: 0 }) {
  const len = Math.hypot(s.b.x - s.a.x, s.b.z - s.a.z, s.b.y - s.a.y);
  out.x = s.a.x + (s.b.x - s.a.x) * t;
  out.z = s.a.z + (s.b.z - s.a.z) * t;
  out.y = s.a.y + (s.b.y - s.a.y) * t - 4 * s.sag * len * t * (1 - t);
  return out;
}

/** The strings a preset keeps: Low drops those farther than LOW_FLAG_REACH from the route and one in two. */
export function flagStringsFor(strings: readonly FlagString[], preset: QualityName, track: Track | null): FlagString[] {
  if (preset !== 'low') return strings.slice();
  const out: FlagString[] = [];
  let k = 0;
  for (const s of strings) {
    if (track) {
      const mx = (s.a.x + s.b.x) / 2, mz = (s.a.z + s.b.z) / 2;
      const i = track.nearestGlobal(mx, mz);
      if (i >= 0 && Math.hypot(track.x[i] - mx, track.z[i] - mz) > LOW_FLAG_REACH) continue;
    }
    if (k++ % 2 === 0 || s.gantry) out.push(s);
  }
  return out;
}

function buildFlags(strings: FlagString[], extra: readonly Cloth[]): CityExtra | null {
  let count = extra.length;
  for (const s of strings) count += flagsOn(s);
  if (!count) return null;
  const geo = new THREE.PlaneGeometry(0.32, 0.26).translate(0, -0.13, 0); // hung from its top edge
  const cell = new Float32Array(count), phase = new Float32Array(count);
  const mesh = whiteColours(new THREE.InstancedMesh(geo, M_CLOTH(), count));
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ');
  const p = new THREE.Vector3(), p2 = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), pt: Vec3 = { x: 0, y: 0, z: 0 };
  let k = 0, seed = 1;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (const s of strings) {
    const n = flagsOn(s);
    const yaw = Math.atan2(-(s.b.z - s.a.z), s.b.x - s.a.x);
    for (let i = 0; i < n; i++) {
      flagPoint(s, (i + 0.5) / n, pt);
      e.set((rnd() * 2 - 1) * 0.14, yaw, 0);
      m.compose(p.set(pt.x, pt.y, pt.z), q.setFromEuler(e), one);
      mesh.setMatrixAt(k, m);
      cell[k] = i % 5;
      phase[k] = rnd() * PI * 2;
      k++;
    }
  }
  for (const c of extra) {
    e.set(0, c.yaw, 0);
    m.compose(p.set(c.x, c.y, c.z), q.setFromEuler(e), p2.set(c.w / 0.32, c.h / 0.26, 1));
    mesh.setMatrixAt(k, m);
    cell[k] = c.cell;
    phase[k] = rnd() * PI * 2;
    k++;
  }
  geo.setAttribute('aCell', new THREE.InstancedBufferAttribute(cell, 1));
  geo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phase, 1));
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingBox();
  mesh.computeBoundingSphere();
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.name = 'everest-flags';
  return {
    object: mesh,
    dispose() { geo.dispose(); mesh.dispose(); },
  };
}

// ---------------------------------------------------------------- instanced kits (LANDMARKS 3.3)

export type InstancedKind =
  | 'wheel' | 'domeTent' | 'aFrame' | 'barrel' | 'yak' | 'pinnacle' | 'serac'
  | 'stalactite' | 'stalagmite' | 'cairn' | 'headlamp';

export interface InstanceItem {
  x: number;
  y: number;
  z: number;
  /** turn about +y (rad) */
  yaw?: number;
  /** tilt about the kit's local x after the yaw (rad), e.g. a leaning serac */
  pitch?: number;
  /** a uniform scale, or [x, y, z] */
  scale?: number | readonly [number, number, number];
  /** a colour multiplied into the kit's own (sRGB hex), e.g. a tent's colour */
  colour?: string;
}

export interface InstancedDef {
  /** the shape at the origin (built once, when buildAll runs) */
  lod0: () => Kit;
  /** a cheaper shape past the zone LOD0 distance (re-bucketed every 0.5 s) */
  lod1?: () => Kit;
  /** default 'A' */
  material?: MatId;
  /** the cave's copy of the ice (I only) */
  cave?: boolean;
  /** casts shadows (default true for A, false for I) */
  shadows?: boolean;
  /** how many items a preset keeps (the first n; default all) */
  cap?: Partial<Record<QualityName, number>>;
}

const instancedDefs = new Map<InstancedKind, InstancedDef>();
const instancedItems = new Map<InstancedKind, InstanceItem[]>();

/** Declare an instanced kind's shape and rules (its owning package does this once, before adding). */
export function defineInstanced(kind: InstancedKind, def: InstancedDef): void {
  instancedDefs.set(kind, def);
}

/** Add items to an instanced kind: one InstancedMesh (two with an LOD1) for the whole city. */
export function addInstances(kind: InstancedKind, items: InstanceItem[]): void {
  let list = instancedItems.get(kind);
  if (!list) instancedItems.set(kind, (list = []));
  for (const it of items) list.push(it);
}

function buildInstanced(kind: InstancedKind, def: InstancedDef, all: InstanceItem[], ctx: ExtrasContext): CityExtra | null {
  const cap = def.cap?.[ctx.preset.name];
  const items = cap === undefined ? all : all.slice(0, cap);
  const n = items.length;
  if (!n) return null;
  const mat = def.material ?? 'A';
  const material = mat === 'I' ? M_ICE(def.cave ?? false) : M_HIMAL();
  const shadows = def.shadows ?? mat === 'A';
  const g0 = def.lod0().geometry(mat, mat);
  if (!g0) return null;
  const g1 = def.lod1 ? def.lod1().geometry(mat, mat) : null;
  // every item's matrix, kept for re-bucketing
  const mats = new Float32Array(n * 16);
  const xs = new Float32Array(n), ys = new Float32Array(n), zs = new Float32Array(n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ');
  const p = new THREE.Vector3(), s = new THREE.Vector3();
  const tints = items.some((it) => it.colour);
  for (let i = 0; i < n; i++) {
    const it = items[i];
    const sc = it.scale ?? 1;
    if (typeof sc === 'number') s.set(sc, sc, sc); else s.set(sc[0], sc[1], sc[2]);
    e.set(it.pitch ?? 0, it.yaw ?? 0, 0);
    m.compose(p.set(it.x, it.y, it.z), q.setFromEuler(e), s);
    m.toArray(mats, i * 16);
    xs[i] = it.x; ys[i] = it.y; zs[i] = it.z;
  }
  const make = (g: THREE.BufferGeometry, name: string) => {
    const mesh = new THREE.InstancedMesh(g, material, n);
    mesh.castShadow = shadows && ctx.shadows;
    mesh.receiveShadow = mat === 'A';
    mesh.name = name;
    if (tints) for (let i = 0; i < n; i++) mesh.setColorAt(i, tmpCol.set(items[i].colour ?? '#ffffff'));
    return whiteColours(mesh);
  };
  const near = make(g0, `everest-${kind}`);
  const far = g1 ? make(g1, `everest-${kind}-lod1`) : null;
  // put item i into slot k of a mesh
  // instance colours worked out once, so moving items between meshes allocates nothing
  const rgb = new Float32Array(tints ? n * 3 : 0);
  if (tints) for (let i = 0; i < n; i++) {
    tmpCol.set(items[i].colour ?? '#ffffff');
    rgb[i * 3] = tmpCol.r; rgb[i * 3 + 1] = tmpCol.g; rgb[i * 3 + 2] = tmpCol.b;
  }
  const put = (mesh: THREE.InstancedMesh, k: number, i: number) => {
    const dst = mesh.instanceMatrix.array as Float32Array;
    for (let j = 0; j < 16; j++) dst[k * 16 + j] = mats[i * 16 + j];
    if (tints && mesh.instanceColor) {
      const c = mesh.instanceColor.array as Float32Array;
      c[k * 3] = rgb[i * 3]; c[k * 3 + 1] = rgb[i * 3 + 1]; c[k * 3 + 2] = rgb[i * 3 + 2];
    }
  };
  const finish = (mesh: THREE.InstancedMesh, count: number) => {
    mesh.count = count;
    mesh.instanceMatrix.needsUpdate = true;
    if (tints && mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  };
  for (let i = 0; i < n; i++) put(near, i, i);
  near.computeBoundingBox();
  near.computeBoundingSphere();
  finish(near, n);
  const group = new THREE.Group();
  group.name = `everest-${kind}-kit`;
  group.add(near);
  let last = -Infinity;
  const lod1 = LOD_DIST[ctx.preset.name].lod1;
  if (far) {
    for (let i = 0; i < n; i++) put(far, i, i);
    far.computeBoundingBox();
    far.computeBoundingSphere();
    finish(far, 0);
    group.add(far);
  }
  return {
    object: group,
    update: far
      ? (time, _atm, camera) => {
          if (Math.abs(time - last) < 0.5) return;
          last = time;
          const c = camera.position, r2 = lod1 * lod1;
          let a = 0, b = 0;
          for (let i = 0; i < n; i++) {
            const d2 = (xs[i] - c.x) ** 2 + (ys[i] - c.y) ** 2 + (zs[i] - c.z) ** 2;
            if (d2 < r2) put(near, a++, i); else put(far, b++, i);
          }
          finish(near, a);
          finish(far, b);
        }
      : undefined,
    setShadows(on) {
      near.castShadow = on && shadows;
      if (far) far.castShadow = on && shadows;
    },
    dispose() {
      g0.dispose();
      g1?.dispose();
      near.dispose();
      far?.dispose();
    },
  };
}

// ---------------------------------------------------------------- building a zone

function buildZone(id: ZoneId, entries: ZoneEntry[], ctx: ExtrasContext): CityExtra | null {
  const group = new THREE.Group();
  group.name = `everest-zone-${id}`;
  const lod: THREE.InstancedMesh[][] = [[], []];
  const casters: THREE.InstancedMesh[] = [];
  const box = new THREE.Box3();
  for (const level of [0, 1] as const) {
    for (const mat of ['A', 'I'] as const) {
      const parts: Part[] = [];
      for (const en of entries) for (const p of (level ? en.lod1 : en.lod0).parts) if ((p.mat ?? en.material) === mat) parts.push(p);
      const g = mergeParts(parts, mat);
      if (!g) continue;
      const mesh = soloMesh(g, mat === 'I' ? M_ICE(id === 'cave') : M_HIMAL());
      mesh.name = `everest-zone-${id}-${mat}${level}`;
      mesh.receiveShadow = true;
      if (mat === 'A') {
        mesh.castShadow = ctx.shadows;
        casters.push(mesh);
      }
      if (g.boundingBox) box.union(g.boundingBox);
      lod[level].push(mesh);
      group.add(mesh);
    }
  }
  if (!group.children.length) return null;
  const dist = LOD_DIST[ctx.preset.name];
  let shown = -1;
  const show = (level: number) => {
    if (level === shown) return;
    shown = level;
    for (const mesh of lod[0]) mesh.visible = level === 0;
    for (const mesh of lod[1]) mesh.visible = level === 1;
  };
  show(0);
  return {
    object: group,
    update(_time, _atm, camera) {
      const d = box.distanceToPoint(camera.position);
      show(d < dist.lod1 ? 0 : d < dist.hide ? 1 : 2);
    },
    setShadows(on) {
      for (const mesh of casters) mesh.castShadow = on;
    },
    dispose() {
      for (const mesh of [...lod[0], ...lod[1]]) { mesh.geometry.dispose(); mesh.dispose(); }
      group.clear();
    },
  };
}

// ---------------------------------------------------------------- buildAll

/** Instanced kinds that live inside the cave: they stay drawn while the outside is hidden. */
const CAVE_INSTANCED: ReadonlySet<InstancedKind> = new Set<InstancedKind>(['stalactite', 'stalagmite']);

/** The extra, hidden while the camera is deep in the cave and sees neither opening (CITY.md 6.7):
 *  the cave extra writes CAVE_VIEW.hideOutside earlier in the same frame. No allocation per frame. */
function hiddenInCave(ex: CityExtra): CityExtra {
  const inner = ex.update;
  const obj = ex.object;
  ex.update = (time, atm, camera) => {
    obj.visible = !CAVE_VIEW.hideOutside;
    if (inner) inner(time, atm, camera);
  };
  return ex;
}

/** Turn everything registered (zones, flag strings, instanced kits) into CityExtras, then clear the
 *  registries. art.ts calls it after every package's `xxxExtras`. Materials are shared for the life
 *  of the page and are not disposed. */
export function buildAll(track: Track, ctx: ExtrasContext): CityExtra[] {
  const out: CityExtra[] = [];
  try {
    for (const id of Object.keys(ZONES) as ZoneId[]) {
      const entries = zoneEntries.get(id);
      if (!entries?.length) continue;
      const ex = buildZone(id, entries, ctx);
      if (ex) out.push(id === 'cave' ? ex : hiddenInCave(ex));
    }
    const flags = buildFlags(flagStringsFor(flagStrings, ctx.preset.name, track), cloths);
    if (flags) out.push(hiddenInCave(flags));
    for (const [kind, items] of instancedItems) {
      const def = instancedDefs.get(kind);
      if (!def || !items.length) continue;
      const ex = buildInstanced(kind, def, items, ctx);
      if (ex) out.push(CAVE_INSTANCED.has(kind) ? ex : hiddenInCave(ex));
    }
  } finally {
    resetRegistries();
  }
  return out;
}

/** Empty every registry (buildAll does it; tests may too). Instanced definitions stay. */
export function resetRegistries(): void {
  zoneEntries.clear();
  flagStrings.length = 0;
  cloths.length = 0;
  instancedItems.clear();
}
