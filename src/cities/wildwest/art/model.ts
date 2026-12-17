// Model: parts (geometry + atlas cell) merged into one geometry per material (CITY.md §4, §9.1).
//
// API:
//   const m = new Model('saloon');
//   m.add(geo | geo[], cell, o?)   o: { tile?: [mu, mv]   metres per repeat of the cell: the uv is projected
//                                                          from the part's own faces (walls: u along the wall,
//                                                          v up; roofs: u along the ridge, v up the slope),
//                                         repeat?: [ru, rv] scale the geometry's own uv instead (the default
//                                                          when no tile: uv 0..1 = one copy of the cell;
//                                                          use it for cylinders, lathes and wheels),
//                                         glow?: '#ffb060'  glows by this colour at night where the cell's
//                                                          alpha is low (glass cells F14, F15, F40),
//                                         cutout?: true     alpha-tested part (F24–F26: balusters, pickets,
//                                                          spokes, laundry): drawn by `ww.cutout`,
//                                         strata?: true     rock whose cell the arch shader picks per fragment
//                                                          from world height (R10 / R11 / R12, atlas.ts
//                                                          STRATA; the cell given is ignored): opaque only }
//   m.addModel(other, matrix?)     copy another model's parts in (placed by matrix: geo.ts mat4())
//   m.triangles()                  triangles in all parts (what §9.3's ceilings count)
//   m.bake({ cutoutAsOpaque? })    -> { opaque, cutout? }: merged BufferGeometries with position, normal,
//                                  uv, aTile (4 half floats) and aGlow (3 normalised bytes), indexed.
//                                  zone.ts bakes for you; call bake() yourself only for a non-zone mesh.
// The model keeps references to the geometries it was given (they are read, never changed, at bake).
import * as THREE from 'three';
import { cellRect, isCellId, type CellId } from './atlas';
import { triCount } from './geo';

export interface PartOptions {
  tile?: [number, number];
  repeat?: [number, number];
  glow?: string;
  cutout?: boolean;
  strata?: boolean;
}

interface Part {
  geo: THREE.BufferGeometry;
  cell: CellId;
  tile?: [number, number];
  repeat?: [number, number];
  glow: [number, number, number];
  cutout: boolean;
  strata: boolean;
}

export interface Baked {
  opaque: THREE.BufferGeometry;
  cutout?: THREE.BufferGeometry;
}

const NO_GLOW: [number, number, number] = [0, 0, 0];

/** A glow colour as linear bytes (emissive light is added in linear space). */
function glowBytes(c?: string): [number, number, number] {
  if (!c) return NO_GLOW;
  const col = new THREE.Color(c); // three converts the sRGB string to linear
  const b = (x: number) => Math.max(0, Math.min(255, Math.round(x * 255)));
  return [b(col.r), b(col.g), b(col.b)];
}

export class Model {
  parts: Part[] = [];
  constructor(public name = 'model') {}

  add(geo: THREE.BufferGeometry | THREE.BufferGeometry[], cell: CellId, o: PartOptions = {}): this {
    if (!isCellId(cell)) throw new Error(`wildwest Model ${this.name}: no atlas cell ${cell}`);
    const glow = glowBytes(o.glow);
    if (o.strata && o.cutout) throw new Error(`wildwest Model ${this.name}: a strata part cannot be a cut-out`);
    for (const g of Array.isArray(geo) ? geo : [geo]) {
      this.parts.push({ geo: g, cell, tile: o.tile, repeat: o.repeat, glow, cutout: !!o.cutout, strata: !!o.strata });
    }
    return this;
  }

  /** Copy another model's parts in, moved by `matrix` when given. */
  addModel(m: Model, matrix?: THREE.Matrix4): this {
    for (const p of m.parts) this.parts.push({ ...p, geo: matrix ? p.geo.clone().applyMatrix4(matrix) : p.geo });
    return this;
  }

  triangles(): number {
    let n = 0;
    for (const p of this.parts) n += triCount(p.geo);
    return n;
  }

  /** Merge into one opaque geometry and (unless cutoutAsOpaque, or there are none) one cut-out geometry. */
  bake(o: { cutoutAsOpaque?: boolean } = {}): Baked {
    const opaque = this.parts.filter((p) => o.cutoutAsOpaque || !p.cutout);
    const cut = o.cutoutAsOpaque ? [] : this.parts.filter((p) => p.cutout);
    const out: Baked = { opaque: merge(opaque, `${this.name}`) };
    if (cut.length) out.cutout = merge(cut, `${this.name}-cutout`);
    return out;
  }
}

/** Project a part's uv (in repeats) from its faces: per triangle, u along the horizontal line in the face,
 *  v across it (up the wall, up the slope). Returns a non-indexed copy with the uv set. */
function projectUv(src: THREE.BufferGeometry, tile: [number, number]) {
  const g = src.index ? src.toNonIndexed() : src.clone();
  const pos = g.getAttribute('position');
  const uv = new Float32Array(pos.count * 2);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const n = new THREE.Vector3(), t = new THREE.Vector3(), bt = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i + 2 < pos.count; i += 3) {
    a.fromBufferAttribute(pos, i); b.fromBufferAttribute(pos, i + 1); c.fromBufferAttribute(pos, i + 2);
    n.subVectors(c, b).cross(t.subVectors(a, b)).normalize();
    if (n.lengthSq() < 0.5) n.set(0, 1, 0);
    t.crossVectors(up, n);
    if (t.lengthSq() < 1e-4) t.set(1, 0, 0); // a level face
    else t.normalize();
    bt.crossVectors(n, t).normalize();
    for (let k = 0; k < 3; k++) {
      const p = k === 0 ? a : k === 1 ? b : c;
      uv[(i + k) * 2] = p.dot(t) / tile[0];
      uv[(i + k) * 2 + 1] = p.dot(bt) / tile[1];
    }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

function merge(parts: Part[], name: string): THREE.BufferGeometry {
  const prepared = parts.map((p) => {
    let g = p.tile ? projectUv(p.geo, p.tile) : p.geo;
    if (!g.getAttribute('normal')) {
      if (g === p.geo) g = g.clone();
      g.computeVertexNormals();
    }
    return { p, g };
  });
  let verts = 0, idx = 0;
  for (const { g } of prepared) {
    const n = g.getAttribute('position').count;
    verts += n;
    idx += g.index ? g.index.count : n;
  }
  const pos = new Float32Array(verts * 3), nor = new Float32Array(verts * 3), uv = new Float32Array(verts * 2);
  const tile = new Uint16Array(verts * 4), glow = new Uint8Array(verts * 3);
  const index = verts > 65535 ? new Uint32Array(idx) : new Uint16Array(idx);
  const half = THREE.DataUtils.toHalfFloat;
  let vo = 0, io = 0;
  for (const { p, g } of prepared) {
    const P = g.getAttribute('position'), N = g.getAttribute('normal'), U = g.getAttribute('uv');
    const n = P.count;
    const [ru, rv] = p.repeat ?? [1, 1];
    const r = cellRect(p.cell);
    // a strata part says so by a negative cell width (the arch shader reads the sign)
    const h0 = half(r[0]), h1 = half(r[1]), h2 = half(p.strata ? -r[2] : r[2]), h3 = half(r[3]);
    for (let i = 0; i < n; i++) {
      const v = vo + i;
      pos[v * 3] = P.getX(i); pos[v * 3 + 1] = P.getY(i); pos[v * 3 + 2] = P.getZ(i);
      nor[v * 3] = N.getX(i); nor[v * 3 + 1] = N.getY(i); nor[v * 3 + 2] = N.getZ(i);
      if (U) {
        const k = p.tile ? 1 : 0; // projected uv is already in repeats
        uv[v * 2] = U.getX(i) * (k ? 1 : ru); uv[v * 2 + 1] = U.getY(i) * (k ? 1 : rv);
      }
      tile[v * 4] = h0; tile[v * 4 + 1] = h1; tile[v * 4 + 2] = h2; tile[v * 4 + 3] = h3;
      glow[v * 3] = p.glow[0]; glow[v * 3 + 1] = p.glow[1]; glow[v * 3 + 2] = p.glow[2];
    }
    if (g.index) {
      const I = g.index;
      for (let i = 0; i < I.count; i++) index[io++] = I.getX(i) + vo;
    } else {
      for (let i = 0; i < n; i++) index[io++] = vo + i;
    }
    if (g !== p.geo) g.dispose();
    vo += n;
  }
  const out = new THREE.BufferGeometry();
  out.name = name;
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.setAttribute('aTile', new THREE.Float16BufferAttribute(tile, 4));
  out.setAttribute('aGlow', new THREE.BufferAttribute(glow, 3, true));
  out.setIndex(new THREE.BufferAttribute(index, 1));
  out.computeBoundingBox();
  out.computeBoundingSphere();
  return out;
}
