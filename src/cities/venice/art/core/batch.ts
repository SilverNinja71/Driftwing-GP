// The ArchBatch (CITY.md §6.3, §6.5): every static piece in the atlas material, baked per instance
// (matrix applied, tint multiplied into the vertex colour, flood row written) and merged per 160 m cell
// into one LOD0 and one LOD1 mesh. The cell's LOD switches in the extra's update() with 10 % hysteresis.
// Next to it: the shadow proxies (each caster's LOD2, or LOD1, merged per cell, on layer 7 only) and
// the skyline sectors (LOD2 of skyline pieces and the far silhouettes, merged per 1 km, in the skyline
// haze material, drawn only beyond the scenery distance). No BatchedMesh: one path on every browser.
// Packed attributes, about 28 bytes a vertex: position f32x3, normal i8x3 (normalized), uv f32x2 (m),
// color u8x3 (normalized), aCellFlood u8x2 (atlas cell, flood row); indices kept.

import * as THREE from 'three';
import type { ArchPiece, FloodDef, Preset } from '../contract';
import { mergeKeep } from './kit';
import { FLOOD_ROWS } from './material';

/** world/scenery.ts's SCENERY_SHADOW_LAYER (7), copied: importing it would loop back through the
 *  city art registry. The tests hold them equal. */
export const SHADOW_LAYER = 7;
export const CELL_SIZE = 160;
export const SECTOR_SIZE = 1000;
export const HYSTERESIS = 0.1;

/** LANDMARKS §12: landmark LOD0 radius and the scenery distance (LOD1's limit), by preset. */
export const LOD_TABLE: Record<Preset, { lod0: number; scenery: number }> = {
  low: { lod0: 133, scenery: 380 },
  medium: { lod0: 228, scenery: 650 },
  high: { lod0: 298, scenery: 850 },
  ultra: { lod0: 385, scenery: 1100 },
};

/** A piece's LOD0 radius and LOD1 limit: fabric 0.6 x the scenery distance, the rest the landmark
 *  radius; LOD1 to the scenery distance; `lodAt` overrides both. */
export function lodRadii(p: Pick<ArchPiece, 'kind' | 'lodAt'>, preset: Preset): [number, number] {
  if (p.lodAt) return [p.lodAt[0], p.lodAt[1]];
  const t = LOD_TABLE[preset];
  return [p.kind === 'fabric' ? 0.6 * t.scenery : t.lod0, t.scenery];
}

/** The next LOD (0, 1, or 2 = hidden) of a cell at distance d, with a hysteresis band of `h` (total)
 *  round each switch distance: a cell keeps its level inside the band. */
export function nextLod(cur: number, d: number, r0: number, r1: number, h = HYSTERESIS): number {
  const lo = 1 - h / 2, hi = 1 + h / 2;
  if (d <= r0 * lo) return 0;
  if (d < r0 * hi) return cur === 0 ? 0 : 1;
  if (d <= r1 * lo) return 1;
  if (d < r1 * hi) return cur === 2 ? 2 : 1;
  return 2;
}

/** The flood rows' data: column i, row 0 = colour (linear) and strength, row 1 = y0, y1, falloff. */
export function writeFlood(data: Float32Array, row: number, f: FloodDef, baseY: number) {
  const c = new THREE.Color(f.colour);
  data.set([c.r, c.g, c.b, f.strength], row * 4);
  data.set([baseY + f.y0, baseY + f.y1, f.falloff, 0], (FLOOD_ROWS + row) * 4);
}

const _m3 = new THREE.Matrix3();
const _v = new THREE.Vector3();
const _c = new THREE.Color();

/** One instance of a piece's geometry, baked and packed. `posOnly` keeps only positions (proxies). */
export function bake(g: THREE.BufferGeometry, matrix: THREE.Matrix4, tint: THREE.Color | null, flood: number, posOnly = false): THREE.BufferGeometry {
  const out = new THREE.BufferGeometry();
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  const n = p.count;
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    _v.fromBufferAttribute(p, i).applyMatrix4(matrix);
    pos[i * 3] = _v.x; pos[i * 3 + 1] = _v.y; pos[i * 3 + 2] = _v.z;
  }
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  if (g.index) out.setIndex(new THREE.BufferAttribute((g.index.array as Uint16Array | Uint32Array).slice(), 1));
  const flip = matrix.determinant() < 0;
  if (flip) {
    // keep the front faces outward under a mirror
    if (!out.index) out.setIndex([...Array(n).keys()]);
    const ia = out.index!.array as Uint16Array | Uint32Array;
    for (let i = 0; i < ia.length; i += 3) { const t = ia[i + 1]; ia[i + 1] = ia[i + 2]; ia[i + 2] = t; }
  }
  if (posOnly) return out;
  const nn = g.getAttribute('normal') as THREE.BufferAttribute | undefined;
  const uv = g.getAttribute('uv') as THREE.BufferAttribute | undefined;
  const col = g.getAttribute('color') as THREE.BufferAttribute | undefined;
  const cell = g.getAttribute('aCell') as THREE.BufferAttribute | undefined;
  const nor = new Int8Array(n * 3);
  _m3.getNormalMatrix(matrix);
  for (let i = 0; i < n; i++) {
    if (nn) _v.fromBufferAttribute(nn, i).applyMatrix3(_m3).normalize(); else _v.set(0, 1, 0);
    nor[i * 3] = Math.round(_v.x * 127); nor[i * 3 + 1] = Math.round(_v.y * 127); nor[i * 3 + 2] = Math.round(_v.z * 127);
  }
  const uvs = uv ? new Float32Array(uv.array as ArrayLike<number>) : new Float32Array(n * 2);
  const cols = new Uint8Array(n * 3);
  const tr = tint ? tint.r : 1, tg = tint ? tint.g : 1, tb = tint ? tint.b : 1;
  for (let i = 0; i < n; i++) {
    const r = col ? col.getX(i) : 1, gg = col ? col.getY(i) : 1, b = col ? col.getZ(i) : 1;
    cols[i * 3] = Math.round(Math.min(1, r * tr) * 255);
    cols[i * 3 + 1] = Math.round(Math.min(1, gg * tg) * 255);
    cols[i * 3 + 2] = Math.round(Math.min(1, b * tb) * 255);
  }
  const pack = new Uint8Array(n * 2);
  for (let i = 0; i < n; i++) { pack[i * 2] = cell ? Math.round(cell.getX(i)) : 0; pack[i * 2 + 1] = flood; }
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3, true));
  out.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  out.setAttribute('color', new THREE.BufferAttribute(cols, 3, true));
  out.setAttribute('aCellFlood', new THREE.BufferAttribute(pack, 2));
  return out;
}

/** A packed vertex's atlas cell and flood row. */
export function readPacked(g: THREE.BufferGeometry, i: number): { cell: number; flood: number } {
  const a = g.getAttribute('aCellFlood') as THREE.BufferAttribute;
  return { cell: a.getX(i), flood: a.getY(i) };
}

/** Bytes held by a geometry's attributes and index. */
export function geometryBytes(g: THREE.BufferGeometry): number {
  let b = g.index ? g.index.array.byteLength : 0;
  for (const k of Object.keys(g.attributes)) b += (g.attributes[k] as THREE.BufferAttribute).array.byteLength;
  return b;
}

export interface BatchReport {
  cells: number;
  sectors: number;
  proxies: number;
  /** vertices the pieces' instances bring, per LOD (0, 1) and in the skyline */
  pieceVerts: [number, number, number];
  /** vertices in the merged meshes, per LOD (0, 1) and in the skyline */
  mergedVerts: [number, number, number];
  triangles: [number, number, number];
  floodRows: number;
  /** merged buffers (attributes + indices), bytes: the cells, the proxies, the skyline, and all */
  bytes: { cells: number; proxies: number; skyline: number; total: number };
}

interface Cell { cx: number; cz: number; r0: number; r1: number; lod: number; meshes: [THREE.Mesh | null, THREE.Mesh | null]; proxy: THREE.Mesh | null; box: THREE.Box3 }
interface Sector { mesh: THREE.Mesh; box: THREE.Box3 }

export interface BatchOptions {
  preset: Preset;
  shadows: boolean;
  /** half-size of the preset's shadow box round the car (m) */
  shadowExtent: number;
  material: THREE.Material;
  skylineMaterial: THREE.Material;
  proxyMaterial: THREE.Material;
  floodData: Float32Array;
  /** skyline: nothing drawn nearer than this (m); written here */
  skyNear: { value: number };
}

export interface ArchBatch {
  group: THREE.Group;
  report: BatchReport;
  cells: Cell[];
  /** per frame: the LOD switch, the proxies near the camera, the skyline sectors past the scenery */
  update(camera: THREE.Camera): void;
  setShadows(on: boolean): void;
  dispose(): void;
}

const key = (x: number, z: number, s: number) => `${Math.floor(x / s)},${Math.floor(z / s)}`;

export function buildBatch(pieces: ArchPiece[], skyline: ArchPiece[], o: BatchOptions): ArchBatch {
  const group = new THREE.Group();
  group.name = 'venice-arch';
  const cellGroup = new THREE.Group(); cellGroup.name = 'venice-arch-cells';
  const proxyGroup = new THREE.Group(); proxyGroup.name = 'venice-arch-proxies';
  const skyGroup = new THREE.Group(); skyGroup.name = 'venice-skyline';
  group.add(cellGroup, proxyGroup, skyGroup);
  const t = LOD_TABLE[o.preset];
  o.skyNear.value = t.scenery * 0.9;

  interface Bin { l0: THREE.BufferGeometry[]; l1: THREE.BufferGeometry[]; sh: THREE.BufferGeometry[]; r0: number; r1: number }
  const bins = new Map<string, Bin>();
  const sky = new Map<string, THREE.BufferGeometry[]>();
  const report: BatchReport = { cells: 0, sectors: 0, proxies: 0, pieceVerts: [0, 0, 0], mergedVerts: [0, 0, 0], triangles: [0, 0, 0], floodRows: 0, bytes: { cells: 0, proxies: 0, skyline: 0, total: 0 } };
  let row = 0;
  const names = new Set<string>();
  const centre = new THREE.Vector3();
  const tint = new THREE.Color();

  const addSky = (g: THREE.BufferGeometry, m: THREE.Matrix4, tn: THREE.Color | null) => {
    if (!g.boundingBox) g.computeBoundingBox();
    g.boundingBox!.getCenter(centre).applyMatrix4(m);
    const k = key(centre.x, centre.z, SECTOR_SIZE);
    let list = sky.get(k);
    if (!list) sky.set(k, (list = []));
    list.push(bake(g, m, tn, 0));
    report.pieceVerts[2] += g.getAttribute('position').count;
  };

  for (const p of pieces) {
    if (names.has(p.name)) console.warn(`Venice ArchBatch: piece name ${p.name} used twice`);
    names.add(p.name);
    const [g0, g1, g2] = p.lods;
    if (!g0.boundingBox) g0.computeBoundingBox();
    const [r0, r1] = lodRadii(p, o.preset);
    const shadowGeo = p.shadow === 'lod2' ? (g2 ?? g1 ?? g0) : p.shadow === 'lod1' ? (g1 ?? g0) : null;
    for (const inst of p.instances) {
      g0.boundingBox!.getCenter(centre).applyMatrix4(inst.matrix);
      const k = key(centre.x, centre.z, CELL_SIZE);
      let bin = bins.get(k);
      if (!bin) bins.set(k, (bin = { l0: [], l1: [], sh: [], r0: 0, r1: 0 }));
      // a hero's cell switches at the hero's radius: the largest in the cell wins
      bin.r0 = Math.max(bin.r0, r0); bin.r1 = Math.max(bin.r1, r1);
      const tn = inst.tint ? tint.set(inst.tint) : null;
      let fr = 0;
      // on Low only the windows and the Campanile light up
      if (inst.flood && (o.preset !== 'low' || p.name === 'BT')) {
        if (row < FLOOD_ROWS - 1) { fr = ++row; writeFlood(o.floodData, fr, inst.flood, inst.matrix.elements[13]); }
        else console.warn('Venice ArchBatch: out of flood rows');
      }
      bin.l0.push(bake(g0, inst.matrix, tn, fr));
      report.pieceVerts[0] += g0.getAttribute('position').count;
      if (g1) { bin.l1.push(bake(g1, inst.matrix, tn, fr)); report.pieceVerts[1] += g1.getAttribute('position').count; }
      if (shadowGeo) bin.sh.push(bake(shadowGeo, inst.matrix, null, 0, true));
      if (p.skyline) addSky(g2 ?? g1 ?? g0, inst.matrix, tn);
    }
  }
  for (const p of skyline) {
    const g = p.lods[2] ?? p.lods[1] ?? p.lods[0];
    for (const inst of p.instances) addSky(g, inst.matrix, inst.tint ? tint.set(inst.tint) : null);
  }
  report.floodRows = row;

  const cells: Cell[] = [];
  const sectors: Sector[] = [];
  const meshOf = (list: THREE.BufferGeometry[], mat: THREE.Material, name: string) => {
    if (list.length === 0) return null;
    const geo = mergeKeep(list);
    for (const g of list) g.dispose();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = name;
    mesh.matrixAutoUpdate = false;
    return mesh;
  };
  for (const [k, bin] of bins) {
    const m0 = meshOf(bin.l0, o.material, `cell:${k}:lod0`);
    const m1 = meshOf(bin.l1, o.material, `cell:${k}:lod1`);
    const px = meshOf(bin.sh, o.proxyMaterial, `cell:${k}:proxy`);
    const box = new THREE.Box3();
    for (const m of [m0, m1, px]) if (m) box.union(m.geometry.boundingBox!);
    const c = box.getCenter(new THREE.Vector3());
    const cell: Cell = { cx: c.x, cz: c.z, r0: bin.r0, r1: bin.r1, lod: 0, meshes: [m0, m1], proxy: px, box };
    for (const [i, m] of [m0, m1].entries()) {
      if (!m) continue;
      m.receiveShadow = o.shadows;
      m.castShadow = false;
      m.visible = i === 0;
      cellGroup.add(m);
      report.mergedVerts[i] += m.geometry.getAttribute('position').count;
      report.triangles[i] += m.geometry.index!.count / 3;
      report.bytes.cells += geometryBytes(m.geometry);
    }
    if (px) {
      px.layers.set(SHADOW_LAYER);
      px.castShadow = o.shadows;
      px.receiveShadow = false;
      px.visible = false;
      proxyGroup.add(px);
      report.proxies++;
      report.bytes.proxies += geometryBytes(px.geometry);
    }
    cells.push(cell);
  }
  for (const [k, list] of sky) {
    const m = meshOf(list, o.skylineMaterial, `sector:${k}`)!;
    m.receiveShadow = false;
    m.castShadow = false;
    skyGroup.add(m);
    sectors.push({ mesh: m, box: m.geometry.boundingBox!.clone() });
    report.mergedVerts[2] += m.geometry.getAttribute('position').count;
    report.triangles[2] += m.geometry.index!.count / 3;
    report.bytes.skyline += geometryBytes(m.geometry);
  }
  report.cells = cells.length;
  report.sectors = sectors.length;
  report.bytes.total = report.bytes.cells + report.bytes.proxies + report.bytes.skyline;
  group.updateMatrixWorld(true);

  let shadows = o.shadows;
  const reach = o.shadowExtent + 20;
  return {
    group, report, cells,
    update(camera) {
      const x = camera.position.x, z = camera.position.z;
      for (let i = 0; i < cells.length; i++) {
        const c = cells[i];
        const l = nextLod(c.lod, Math.hypot(c.cx - x, c.cz - z), c.r0, c.r1);
        if (l !== c.lod) {
          c.lod = l;
          if (c.meshes[0]) c.meshes[0].visible = l === 0;
          if (c.meshes[1]) c.meshes[1].visible = l === 1;
        }
        if (c.proxy) {
          const b = c.box;
          c.proxy.visible = shadows && b.max.x > x - reach && b.min.x < x + reach && b.max.z > z - reach && b.min.z < z + reach;
        }
      }
      const near = o.skyNear.value;
      for (let i = 0; i < sectors.length; i++) {
        const b = sectors[i].box;
        const fx = Math.max(Math.abs(b.min.x - x), Math.abs(b.max.x - x)), fz = Math.max(Math.abs(b.min.z - z), Math.abs(b.max.z - z));
        sectors[i].mesh.visible = fx * fx + fz * fz > near * near;
      }
    },
    setShadows(on) {
      shadows = on;
      for (const c of cells) {
        for (const m of c.meshes) if (m) m.receiveShadow = on;
        if (c.proxy) { c.proxy.castShadow = on; if (!on) c.proxy.visible = false; }
      }
    },
    dispose() {
      group.traverse((ob) => { if ((ob as THREE.Mesh).isMesh) (ob as THREE.Mesh).geometry.dispose(); });
    },
  };
}
