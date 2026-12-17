// The Baker (CITY.md 3.2): merges pieces of geometry into one non-indexed buffer with the
// attributes the one Greek material reads: position, normal, uv (box-projected, metres per repeat),
// color (linear, from sRGB hex), aCell (the atlas cell) and aLit (x: window hash 0..1 or -1, y:
// floodlight 0..1). Final API from the freeze commit.

import * as THREE from 'three';

/** Atlas cells (CITY.md 3.1; LANDMARKS codes in the comments). The colour always comes from the vertex. */
export const CELL = {
  FLAT: 0,
  MARBLE: 1, // M1, M3
  MARBLE_OLD: 2, // M2
  FLUTE: 3, // M6
  ASHLAR: 4, // M4
  POROS: 5, // M5
  TRIGLYPH: 6, // M7
  PAVING: 7, // M8
  SEATS: 8, // M9
  NAXIAN: 9, // M10
  RUBBLE: 10, // S1
  WHITEWASH: 11, // W1, W2
  LANE: 12, // P1
  PLANKS: 13, // D1, D3, D4
  LOUVRES: 14, // D2
  WINDOW: 15, // G1
  DOME: 16, // R1
  TILES: 17, // R2
  STUCCO: 18, // N1-N3
  CLOISONNE: 19, // C1
  GRAIN: 20, // T1
  WEAVE: 21, // K1
  METAL: 22, // B1, I1
  HULL: 23, // H1-H4
  BLOOM: 24, // F1
  MEANDER: 25, // a key-pattern band
  CHURCH_WINDOW: 26,
} as const;
export type Cell = (typeof CELL)[keyof typeof CELL];
/** How many cells CELL names (all below 256: the atlas is 16 x 16). */
export const CELL_COUNT = Object.keys(CELL).length;

export interface BakeOpts {
  /** atlas cell (default FLAT) */
  cell?: Cell;
  /** metres per atlas repeat for the box-projected uv (default 2) */
  uvScale?: number;
  /** [window hash 0..1 or -1, floodlight 0..1] (default [-1, 0]) */
  lit?: [number, number];
  /** drop triangles that face straight down (a box's bottom) */
  noBottom?: boolean;
}

const _c = new THREE.Color();
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _d = new THREE.Vector3();
const _n = new THREE.Vector3(), _e1 = new THREE.Vector3(), _e2 = new THREE.Vector3();
const _nm = new THREE.Matrix3();

export class Baker {
  private pos: number[] = [];
  private nor: number[] = [];
  private uv: number[] = [];
  private col: number[] = [];
  private cell: number[] = [];
  private lit: number[] = [];

  /** Triangles baked so far. */
  get tris(): number {
    return this.pos.length / 9;
  }

  /** Bakes a geometry (indexed or not), moved by `m`, in one colour. */
  add(g: THREE.BufferGeometry, colour: string | THREE.Color, m?: THREE.Matrix4, o: BakeOpts = {}): void {
    const p = g.getAttribute('position') as THREE.BufferAttribute;
    const nAttr = g.getAttribute('normal') as THREE.BufferAttribute | undefined;
    const index = g.getIndex();
    const count = index ? index.count : p.count;
    if (m) _nm.getNormalMatrix(m);
    _c.set(colour);
    const flip = m ? m.determinant() < 0 : false;
    for (let k = 0; k + 2 < count; k += 3) {
      const ia = index ? index.getX(k) : k, ib0 = index ? index.getX(k + 1) : k + 1, ic0 = index ? index.getX(k + 2) : k + 2;
      // a mirroring matrix turns the winding inside out: swap two corners
      const ib = flip ? ic0 : ib0, ic = flip ? ib0 : ic0;
      _a.fromBufferAttribute(p, ia); _b.fromBufferAttribute(p, ib); _d.fromBufferAttribute(p, ic);
      if (m) { _a.applyMatrix4(m); _b.applyMatrix4(m); _d.applyMatrix4(m); }
      _n.crossVectors(_e1.subVectors(_b, _a), _e2.subVectors(_d, _a));
      if (_n.lengthSq() < 1e-14) continue;
      _n.normalize();
      if (o.noBottom && _n.y < -0.99) continue;
      if (nAttr) {
        for (const i of [ia, ib, ic]) {
          _e1.fromBufferAttribute(nAttr, i);
          if (m) _e1.applyMatrix3(_nm);
          _e1.normalize();
          this.nor.push(_e1.x, _e1.y, _e1.z);
        }
      } else {
        for (let i = 0; i < 3; i++) this.nor.push(_n.x, _n.y, _n.z);
      }
      this.push3(_a, _b, _d, _n, o);
    }
  }

  /** Bakes one triangle (counter-clockwise seen from its front), flat-shaded. */
  tri(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, colour: string | THREE.Color, o: BakeOpts = {}): void {
    _n.crossVectors(_e1.subVectors(b, a), _e2.subVectors(c, a));
    if (_n.lengthSq() < 1e-14) return;
    _n.normalize();
    if (o.noBottom && _n.y < -0.99) return;
    _c.set(colour);
    for (let i = 0; i < 3; i++) this.nor.push(_n.x, _n.y, _n.z);
    this.push3(a, b, c, _n, o);
  }

  /** Bakes one triangle with its own vertex normals (a, b, c in the order given; the caller winds it). */
  triN(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, na: THREE.Vector3, nb: THREE.Vector3, nc: THREE.Vector3, colour: string | THREE.Color, o: BakeOpts = {}): void {
    _n.crossVectors(_e1.subVectors(b, a), _e2.subVectors(c, a));
    if (_n.lengthSq() < 1e-14) return;
    _n.normalize();
    if (o.noBottom && _n.y < -0.99) return;
    _c.set(colour);
    this.nor.push(na.x, na.y, na.z, nb.x, nb.y, nb.z, nc.x, nc.y, nc.z);
    this.push3(a, b, c, _n, o);
  }

  private push3(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, n: THREE.Vector3, o: BakeOpts) {
    const s = 1 / (o.uvScale ?? 2);
    const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
    const cell = o.cell ?? CELL.FLAT;
    const lx = o.lit ? o.lit[0] : -1, ly = o.lit ? o.lit[1] : 0;
    for (const v of [a, b, c]) {
      this.pos.push(v.x, v.y, v.z);
      if (ay >= ax && ay >= az) this.uv.push(v.x * s, v.z * s);
      else if (ax >= az) this.uv.push(v.z * s, v.y * s);
      else this.uv.push(v.x * s, v.y * s);
      this.col.push(_c.r, _c.g, _c.b);
      this.cell.push(cell);
      this.lit.push(lx, ly);
    }
  }

  /** Appends a geometry another Baker made (all six attributes kept), moved by `m`. */
  append(g: THREE.BufferGeometry, m?: THREE.Matrix4): void {
    const p = g.getAttribute('position') as THREE.BufferAttribute, nr = g.getAttribute('normal') as THREE.BufferAttribute;
    const uv = g.getAttribute('uv') as THREE.BufferAttribute, col = g.getAttribute('color') as THREE.BufferAttribute;
    const cell = g.getAttribute('aCell') as THREE.BufferAttribute, lit = g.getAttribute('aLit') as THREE.BufferAttribute;
    if (m) _nm.getNormalMatrix(m);
    for (let i = 0; i < p.count; i++) {
      _a.fromBufferAttribute(p, i);
      if (m) _a.applyMatrix4(m);
      this.pos.push(_a.x, _a.y, _a.z);
      _e1.fromBufferAttribute(nr, i);
      if (m) _e1.applyMatrix3(_nm).normalize();
      this.nor.push(_e1.x, _e1.y, _e1.z);
      this.uv.push(uv.getX(i), uv.getY(i));
      this.col.push(col.getX(i), col.getY(i), col.getZ(i));
      this.cell.push(cell.getX(i));
      this.lit.push(lit.getX(i), lit.getY(i));
    }
  }

  /** The merged geometry: position, normal, uv, color, aCell, aLit. */
  geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('aCell', new THREE.Float32BufferAttribute(this.cell, 1));
    g.setAttribute('aLit', new THREE.Float32BufferAttribute(this.lit, 2));
    g.computeBoundingSphere();
    g.computeBoundingBox();
    return g;
  }
}
