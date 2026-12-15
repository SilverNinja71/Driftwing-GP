// Small helpers for drawing stand-in landmarks from boxes, cylinders and gables, merged into one
// geometry with a colour per triangle, plus the shape every city's props build returns.

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export type Colour = THREE.ColorRepresentation | ((x: number, y: number, z: number) => THREE.ColorRepresentation);
export interface Piece { geo: THREE.BufferGeometry; colour: Colour }

const tmpC = new THREE.Color();

/** Merge pieces into one geometry with a colour per triangle (picked at its centre). */
export function merge(pieces: Piece[]): THREE.BufferGeometry {
  const geos = pieces.map(({ geo, colour }) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (geo !== g) geo.dispose();
    for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    g.clearGroups();
    const p = g.getAttribute('position') as THREE.BufferAttribute;
    const col = new Float32Array(p.count * 3);
    for (let t = 0; t + 2 < p.count; t += 3) {
      const cx = (p.getX(t) + p.getX(t + 1) + p.getX(t + 2)) / 3;
      const cy = (p.getY(t) + p.getY(t + 1) + p.getY(t + 2)) / 3;
      const cz = (p.getZ(t) + p.getZ(t + 1) + p.getZ(t + 2)) / 3;
      tmpC.set(typeof colour === 'function' ? colour(cx, cy, cz) : colour);
      for (let k = 0; k < 3; k++) col.set([tmpC.r, tmpC.g, tmpC.b], (t + k) * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return g;
  });
  const merged = mergeGeometries(geos)!;
  geos.forEach((g) => g.dispose());
  merged.computeBoundingSphere();
  return merged;
}

export const box = (w: number, h: number, d: number, x: number, y: number, z: number, ry = 0, rx = 0) => {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rx) g.rotateX(rx);
  if (ry) g.rotateY(ry);
  return g.translate(x, y, z);
};
export const cyl = (rt: number, rb: number, h: number, seg: number, x: number, y: number, z: number) =>
  new THREE.CylinderGeometry(rt, rb, h, seg).translate(x, y, z);

/** A gable roof: a triangular prism, its ridge along z (or along x when turned). */
export function gable(w: number, h: number, len: number, x: number, y: number, z: number, turned = false) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false }).translate(0, 0, -len / 2);
  if (turned) g.rotateY(Math.PI / 2);
  return g.translate(x, y, z);
}

/** The same surface seen from inside: winding and normals flipped (parasol undersides). */
export function inside(g: THREE.BufferGeometry) {
  g.scale(1, 1, -1);
  const n = g.getAttribute('normal') as THREE.BufferAttribute;
  for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
  return g;
}

export interface PropsBuild {
  group: THREE.Group;
  /** Per frame: animation, and how lit the night is (0 day .. 1 night). */
  update(time: number, lights: number): void;
  setShadows(on: boolean): void;
  /** Swap in any baked models and pictures this build has (public/models, public/art). Safe to
   *  call once, any time. */
  loadBaked(): Promise<void>;
  dispose(): void;
}

