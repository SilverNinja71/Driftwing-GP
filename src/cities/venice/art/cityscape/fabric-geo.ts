// A fast geometry writer for the fabric and the skyline (CITY.md §8.2, §8.4): thousands of simple
// boxes and roofs written straight into the attributes toGeometry emits (position, normal, uv in
// metres, color, aCell), with no Kit per lot. Small repeated parts (the funnel chimney, the altana)
// are Kits flattened once and stamped. P4b's file.

import * as THREE from 'three';
import { CELL_INDEX } from '../core/cells';
import type { Kit } from '../core/kit';

const _c = new THREE.Color();

/** A colour as linear RGB (as toGeometry turns a part's hex). */
export function rgb(hex: string): [number, number, number] {
  _c.set(hex);
  return [_c.r, _c.g, _c.b];
}

export const WHITE: [number, number, number] = [1, 1, 1];

/** A placement in plan: origin (x, y, z) and yaw (local +x turns to (c, -s), local +z to (s, c)). */
export interface Frame { x: number; y: number; z: number; c: number; s: number }

export const frame = (x: number, y: number, z: number, rot: number): Frame => ({ x, y, z, c: Math.cos(rot), s: Math.sin(rot) });

/** A flattened Kit: non-indexed triangles with cells and tints, ready to stamp. */
export interface Stamp { pos: Float32Array; nrm: Float32Array; uv: Float32Array; cell: Uint8Array; col: Float32Array }

export function stampOf(k: Kit): Stamp {
  let n = 0;
  for (const p of k.parts) n += p.pos.length / 3;
  const s: Stamp = { pos: new Float32Array(n * 3), nrm: new Float32Array(n * 3), uv: new Float32Array(n * 2), cell: new Uint8Array(n), col: new Float32Array(n * 3) };
  let o = 0;
  for (const p of k.parts) {
    const m = p.pos.length / 3, ci = CELL_INDEX[p.cell], c = p.col ? rgb(p.col) : WHITE;
    s.pos.set(p.pos, o * 3); s.nrm.set(p.nrm, o * 3); s.uv.set(p.uv, o * 2);
    for (let i = 0; i < m; i++) { s.cell[o + i] = ci; s.col.set(c, (o + i) * 3); }
    o += m;
  }
  return s;
}

export class GeoWriter {
  private pos: number[] = [];
  private nrm: number[] = [];
  private uv: number[] = [];
  private col: number[] = [];
  private cell: number[] = [];
  private idx: number[] = [];
  private n = 0;

  get verts() { return this.n; }
  get tris() { return this.idx.length / 3; }

  /** One vertex in world space; returns its index. */
  v(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, w: number, c: readonly number[], cell: number): number {
    this.pos.push(x, y, z); this.nrm.push(nx, ny, nz); this.uv.push(u, w); this.col.push(c[0], c[1], c[2]); this.cell.push(cell);
    return this.n++;
  }

  /** A quad in a frame's local coordinates (four corners, counter-clockwise seen from outside),
   *  with its uv per corner and one flat normal (computed). */
  quad(f: Frame, p: number[][], uv: number[][], cell: string, c: readonly number[]) {
    this.poly(f, p, uv, cell, c);
  }

  /** A flat convex polygon (3 or 4 corners) in local coordinates, fanned from its first corner. */
  poly(f: Frame, p: number[][], uv: number[][], cell: string, c: readonly number[]) {
    const ci = CELL_INDEX[cell];
    if (ci === undefined) throw new Error(`fabric: unknown atlas cell ${cell}`);
    // normal in local space from the first triangle
    const ax = p[1][0] - p[0][0], ay = p[1][1] - p[0][1], az = p[1][2] - p[0][2];
    const bx = p[2][0] - p[0][0], by = p[2][1] - p[0][1], bz = p[2][2] - p[0][2];
    let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const wnx = nx * f.c + nz * f.s, wnz = -nx * f.s + nz * f.c;
    const base = this.n;
    for (let i = 0; i < p.length; i++) {
      const [lx, ly, lz] = p[i];
      this.v(f.x + lx * f.c + lz * f.s, f.y + ly, f.z - lx * f.s + lz * f.c, wnx, ny, wnz, uv[i][0], uv[i][1], c, ci);
    }
    for (let i = 1; i < p.length - 1; i++) this.idx.push(base, base + i, base + i + 1);
  }

  /** Four walls of a box (no top, no bottom), local x half `hw`, z half `hd`, from y0 to y1 over the
   *  frame's y; uv u along each face from its left (m), v = y - vBase (m). */
  walls(f: Frame, hw: number, hd: number, y0: number, y1: number, vBase: number, cell: string, c: readonly number[], cx = 0, cz = 0) {
    const v0 = y0 - vBase, v1 = y1 - vBase;
    const faces: [number, number, number, number, number][] = [
      // [ax, az, bx, bz, length]: the face from a to b, outside on its right when seen from above... wound CCW from outside
      [-hw, hd, hw, hd, 2 * hw], [hw, hd, hw, -hd, 2 * hd], [hw, -hd, -hw, -hd, 2 * hw], [-hw, -hd, -hw, hd, 2 * hd],
    ];
    for (const [ax, az, bx, bz, L] of faces) {
      this.quad(f, [[cx + ax, y0, cz + az], [cx + bx, y0, cz + bz], [cx + bx, y1, cz + bz], [cx + ax, y1, cz + az]],
        [[0, v0], [L, v0], [L, v1], [0, v1]], cell, c);
    }
  }

  /** A flat top over a box at y. */
  top(f: Frame, hw: number, hd: number, y: number, cell: string, c: readonly number[], cx = 0, cz = 0) {
    this.quad(f, [[cx - hw, y, cz + hd], [cx + hw, y, cz + hd], [cx + hw, y, cz - hd], [cx - hw, y, cz - hd]],
      [[0, 2 * hd], [2 * hw, 2 * hd], [2 * hw, 0], [0, 0]], cell, c);
  }

  /** A hip roof over hw x hd (half sizes) from y to y + h (6 triangles, the kit's uv rule). */
  hip(f: Frame, hw: number, hd: number, y: number, h: number, cell: string, c: readonly number[]) {
    if (hd > hw) {
      // ridge along z: swap the axes through a quarter-turned frame
      const g: Frame = { x: f.x, y: f.y, z: f.z, c: -f.s, s: f.c }; // rot + 90°: c' = cos(r + π/2) = -s, s' = c
      this.hip(g, hd, hw, y, h, cell, c);
      return;
    }
    const rx = hw - hd;
    const p = [[-hw, y, -hd], [hw, y, -hd], [hw, y, hd], [-hw, y, hd], [-rx, y + h, 0], [rx, y + h, 0]];
    const uvOf = (q: number[]) => [q[0] + q[2], (q[1] - y) * 1.4];
    const tri = (a: number, b: number, d: number) => this.poly(f, [p[a], p[b], p[d]], [uvOf(p[a]), uvOf(p[b]), uvOf(p[d])], cell, c);
    // wound counter-clockwise seen from outside (the kit's order flipped to face up and out)
    tri(0, 4, 1); tri(1, 4, 5); tri(1, 5, 2); tri(2, 5, 3); tri(3, 5, 4); tri(3, 4, 0);
  }

  /** A gable roof: the ridge along local x (half length hw) at y + h, eaves at y on z = ±hd; two
   *  slopes and two gable ends (8 triangles). `endCell` paints the gable ends (default: the slopes'). */
  gable(f: Frame, hw: number, hd: number, y: number, h: number, cell: string, c: readonly number[], endCell = cell, endCol: readonly number[] = c) {
    const sl = Math.hypot(hd, h);
    this.quad(f, [[-hw, y, hd], [hw, y, hd], [hw, y + h, 0], [-hw, y + h, 0]], [[0, 0], [2 * hw, 0], [2 * hw, sl], [0, sl]], cell, c);
    this.quad(f, [[hw, y, -hd], [-hw, y, -hd], [-hw, y + h, 0], [hw, y + h, 0]], [[0, 0], [2 * hw, 0], [2 * hw, sl], [0, sl]], cell, c);
    this.poly(f, [[hw, y, hd], [hw, y, -hd], [hw, y + h, 0]], [[0, 0], [2 * hd, 0], [hd, h]], endCell, endCol);
    this.poly(f, [[-hw, y, -hd], [-hw, y, hd], [-hw, y + h, 0]], [[0, 0], [2 * hd, 0], [hd, h]], endCell, endCol);
  }

  /** A flattened kit stamped at local (lx, ly, lz) in a frame. */
  stamp(f: Frame, s: Stamp, lx: number, ly: number, lz: number) {
    const base = this.n, m = s.cell.length;
    for (let i = 0; i < m; i++) {
      const px = s.pos[i * 3] + lx, py = s.pos[i * 3 + 1] + ly, pz = s.pos[i * 3 + 2] + lz;
      const nx = s.nrm[i * 3], nz = s.nrm[i * 3 + 2];
      this.v(f.x + px * f.c + pz * f.s, f.y + py, f.z - px * f.s + pz * f.c, nx * f.c + nz * f.s, s.nrm[i * 3 + 1], -nx * f.s + nz * f.c,
        s.uv[i * 2], s.uv[i * 2 + 1], [s.col[i * 3], s.col[i * 3 + 1], s.col[i * 3 + 2]], s.cell[i]);
    }
    for (let i = 0; i < m; i++) this.idx.push(base + i);
  }

  /** The geometry, in toGeometry's layout (every attribute Float32; a 16- or 32-bit index). */
  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.pos), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(this.nrm), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(this.uv), 2));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.col), 3));
    g.setAttribute('aCell', new THREE.BufferAttribute(new Float32Array(this.cell), 1));
    g.setIndex(this.n > 65535 ? new THREE.Uint32BufferAttribute(this.idx, 1) : new THREE.Uint16BufferAttribute(this.idx, 1));
    g.computeBoundingBox();
    g.computeBoundingSphere();
    return g;
  }
}
