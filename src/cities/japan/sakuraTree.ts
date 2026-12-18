// The cherry tree: built from "Old Tree" (a Blender model of a gnarled cherry in full bloom; see
// CREDITS.md), baked to game weight by scripts/models/sakura/bake-tree.mjs into sakuraTree.json:
// - its bark simplified (about 390 triangles near, 70 far)
// - its blossom gathered into puffs (k-means on the model's flower cards) that fill the canopy
// - 1300 of its flower cards, grown so a few hundred carry the speckled look of thousands
// Near: bark + inner puffs + cards (about 2.4K triangles). Far: bark + eleven bigger puffs (290).
// Coloured like the reference photo: rose and pale pink, deeper inside, near-white at the tips.

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { posHash } from '../../world/treeShapes';
import DATA from './sakuraTree.json';

interface Baked { bark: { v: number[]; i: number[] }[]; puffs: number[][][]; cards: number[] }
const D = DATA as Baked;

/** sRGB hex to three's linear colour */
const C = (hex: string) => new THREE.Color(hex);
export const SAKURA_PINKS = { pale: C('#f2bcc6'), rose: C('#e3a1ae'), deep: C('#cf8697'), white: C('#f8d6dc'), bark: C('#3a2c28') };
/** the canopy's middle: soft normals point away from it (and upward), so the blossom lights like a
 *  cloud rather than a heap of facets */
const CANOPY = new THREE.Vector3(0, 4.8, 0);
/** how much the flower cards grow past the bake's size, and the puffs past theirs */
const CARD_GROW = 4.1, PUFF_GROW = [1.25, 1.35];
/** of the bake's 1300 cards, every this-many-th (the tree has to be light: hundreds stand near the road) */
const CARD_STRIDE = 2;

function finish(g: THREE.BufferGeometry, colour: (x: number, y: number, z: number) => THREE.Color, sway: number, facet: number) {
  if (g.index) g = g.toNonIndexed();
  g.deleteAttribute('uv');
  g.computeVertexNormals();
  const p = g.getAttribute('position') as THREE.BufferAttribute, n = g.getAttribute('normal') as THREE.BufferAttribute;
  const col = new Float32Array(p.count * 3), sw = new Float32Array(p.count).fill(sway);
  const v = new THREE.Vector3(), f = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    colour(x, y, z).toArray(col, i * 3);
    if (sway > 0) {
      v.set(x, y, z).sub(CANOPY);
      v.y = Math.max(v.y, 0) * 1.2;
      v.normalize();
      v.y += 0.55;
      v.normalize();
      f.set(n.getX(i), n.getY(i), n.getZ(i));
      v.multiplyScalar(1 - facet).addScaledVector(f, facet).normalize();
      n.setXYZ(i, v.x, v.y, v.z);
    }
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aSway', new THREE.BufferAttribute(sw, 1));
  return g;
}

function bark(lod: number) {
  const b = D.bark[lod];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(b.v, 3));
  g.setIndex(b.i);
  const c = new THREE.Color();
  return finish(g, (_x, y) => c.copy(SAKURA_PINKS.bark).multiplyScalar(0.75 + 0.35 * Math.min(1, y / 5)), 0, 1);
}

function puffs(lod: number) {
  const out: THREE.BufferGeometry[] = [];
  const c = new THREE.Color(), grow = PUFF_GROW[lod];
  for (const [x0, y0, z0, rx, ry, rz] of D.puffs[1]) {
    // the far tree's eleven puffs serve both levels: near, they fill the canopy behind the cards
    const x = x0 * 1.1, y = y0 + 0.2, z = z0 * 1.1;
    const g = new THREE.IcosahedronGeometry(1, 0);
    const p = g.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const a = p.getX(i), b = p.getY(i), d = p.getZ(i), k = 1 + (posHash(a + x, b + y, d + z) - 0.5) * 0.35;
      p.setXYZ(i, a * k * rx * grow + x, b * k * ry * grow + y, d * k * rz * grow + z);
    }
    out.push(finish(g, (a, b, d) => c.copy(SAKURA_PINKS.rose).lerp(SAKURA_PINKS.deep, posHash(a, b, d) * 0.6)
      .multiplyScalar(0.85 + 0.2 * Math.min(1, Math.max(0, (b - 2) / 5))), 1, 0.15));
  }
  return out;
}

function cards() {
  const c = D.cards, pos: number[] = [];
  const nrm = new THREE.Vector3(), out = new THREE.Vector3(), U = new THREE.Vector3(), V = new THREE.Vector3();
  for (let i = 0; i < c.length; i += 9 * CARD_STRIDE) {
    const m = [c[i], c[i + 1], c[i + 2]];
    U.set(c[i + 3], c[i + 4], c[i + 5]).multiplyScalar(CARD_GROW);
    V.set(c[i + 6], c[i + 7], c[i + 8]).multiplyScalar(CARD_GROW);
    const P = (su: number, sv: number) => [m[0] + U.x * su + V.x * sv, m[1] + U.y * su + V.y * sv, m[2] + U.z * su + V.z * sv];
    // one-sided, wound to face out of the canopy (no dark backs)
    nrm.crossVectors(U, V);
    out.set(m[0], m[1] - CANOPY.y, m[2]);
    if (nrm.dot(out) >= 0) pos.push(...P(-1, -1), ...P(1, -1), ...P(1, 1), ...P(-1, -1), ...P(1, 1), ...P(-1, 1));
    else pos.push(...P(-1, -1), ...P(1, 1), ...P(1, -1), ...P(-1, -1), ...P(-1, 1), ...P(1, 1));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const pick = [SAKURA_PINKS.pale, SAKURA_PINKS.white, SAKURA_PINKS.pale, SAKURA_PINKS.rose], col = new THREE.Color();
  return finish(g, (x, y, z) => col.copy(pick[Math.floor(posHash(Math.round(x * 4), Math.round(y * 4), Math.round(z * 4)) * 3.999)])
    .multiplyScalar(0.9 + 0.15 * Math.min(1, y / 7)), 1, 0.1);
}

const cache: THREE.BufferGeometry[] = [];
/** The cherry tree at scale 1 (7.5 m tall), near (0) or far (1): position, normal, colour, aSway. */
export function sakuraTree(lod: number): THREE.BufferGeometry {
  if (cache[lod]) return cache[lod].clone();
  const parts = [bark(lod), ...puffs(lod), ...(lod ? [] : [cards()])];
  const g = mergeGeometries(parts)!;
  parts.forEach((p) => p.dispose());
  g.computeBoundingSphere();
  cache[lod] = g;
  return g.clone();
}
