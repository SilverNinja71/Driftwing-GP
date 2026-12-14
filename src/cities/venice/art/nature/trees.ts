// Venice's scenery shapes (CITY.md §10.1, ATMOSPHERE §3.1): one broadleaf tree, a clipped shrub and a
// block of Istrian stone (trees.ts says why the last two). Plane, lime, fig and
// poplar differ only by the placer's scale and by `sceneryColour`'s tint. The crown is four lumpy
// blobs on a 7-sided trunk with three branches (392 triangles); the simple one is two blobs on a
// 5-sided trunk (60).

import * as THREE from 'three';
import { mulberry32 } from '../../../../core/rng';
import { C, blob, trunk, assemble, posHash, type Part } from '../../../../world/treeShapes';

const BARK = C('#a39a80'), BARK_MOTTLE = C('#7d7563');
const CANOPY = '#56703a';

/** The broadleaf at scale 1: about 10 m tall, its crown 3 m in radius. */
function broadleaf(lod: number): THREE.BufferGeometry {
  const rng = mulberry32(431 + lod * 17);
  const parts: Part[] = [];
  if (lod) {
    // 5 sides, 2 segments: 20 triangles
    parts.push({ geo: new THREE.CylinderGeometry(0.2, 0.34, 3.4, 5, 2, true).translate(0, 1.7, 0), colour: BARK, sway: 0, shade: [0.7, 1] });
  } else {
    parts.push({ geo: trunk(3.6, 0.36, 0.22, 7, [0.04, -0.02], 0.2), colour: BARK, sway: 0, shade: [0.7, 1] });
    for (const a of [0.6, 2.7, 4.6]) {
      const b = new THREE.CylinderGeometry(0.08, 0.14, 2.6, 5, 1, true).translate(0, 1.3, 0);
      b.rotateZ(0.7);
      b.rotateY(a);
      b.translate(0, 3.1, 0);
      parts.push({ geo: b, colour: BARK_MOTTLE, sway: 0, shade: [0.8, 1] });
    }
  }
  // [x, y, z, radius]: a broad, slightly flat-topped crown
  const crown: [number, number, number, number][] = lod
    ? [[0, 6.9, 0, 3.0], [0.4, 5.2, -0.3, 2.6]]
    : [[0, 7.4, 0, 2.5], [-1.6, 6.0, 0.8, 2.1], [1.5, 6.1, -0.7, 2.1], [0.2, 5.4, 1.6, 1.9]];
  crown.forEach(([x, y, z, r]) => {
    const tone = C(CANOPY).offsetHSL((rng() - 0.5) * 0.02, 0, (rng() - 0.5) * 0.04);
    parts.push({ geo: blob(lod ? 0 : 1, [r * 1.08, r * 0.82, r], [x, y, z], lod ? 0.2 : 0.32), colour: tone, sway: 1, shade: [0.45, 1.08] });
  });
  return assemble(parts, new THREE.Vector3(0, 6.4, 0));
}

/** A low clipped bush (box, laurel, oleander), 1.2 m: two lumps (40 triangles), or one (8). */
function shrub(lod: number): THREE.BufferGeometry {
  const leaf = C('#4a6634');
  if (lod) {
    const g = new THREE.OctahedronGeometry(1, 0).scale(0.85, 0.58, 0.85).translate(0, 0.55, 0);
    return assemble([{ geo: g, colour: leaf, sway: 0.2, shade: [0.5, 1.05] }], new THREE.Vector3(0, 0.5, 0));
  }
  return assemble([
    { geo: blob(0, [0.78, 0.6, 0.74], [0, 0.6, 0], 0.18), colour: leaf, sway: 0.2, shade: [0.5, 1.05] },
    { geo: blob(0, [0.5, 0.42, 0.5], [0.38, 0.42, 0.3], 0.2), colour: leaf.clone().offsetHSL(0.01, 0, 0.03), sway: 0.2, shade: [0.5, 1.05] },
  ], new THREE.Vector3(0, 0.5, 0));
}

/** A weathered block of pale Istrian stone, about 1.1 x 0.55 x 0.8 m, flat on the ground (12). */
function rock(lod: number): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(1.1, 0.55, 0.8).translate(0, 0.275, 0);
  if (!lod) {
    // the top corners worn a little, the base kept flat
    const p = g.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      if (p.getY(i) < 0.1) continue;
      const k = 0.88 + posHash(p.getX(i), p.getY(i), p.getZ(i)) * 0.12;
      p.setXYZ(i, p.getX(i) * k, p.getY(i) * (0.9 + (k - 0.88)), p.getZ(i) * k);
    }
  }
  return assemble([{ geo: g, colour: C('#d8d2c2'), sway: 0, shade: [0.8, 1.04] }], null);
}

/** A scenery kind's shape at scale 1, at a level of detail (0 is the nearest). */
export function sceneryGeometry(kind: string, lod: number): THREE.BufferGeometry {
  if (kind === 'shrub') return shrub(lod ? 1 : 0);
  if (kind === 'rock') return rock(lod ? 1 : 0);
  return broadleaf(lod ? 1 : 0);
}

/** Linear multipliers of the shape's own canopy green: [r, g, b]. */
const PLANE: [number, number, number] = [1.06, 1.06, 0.94], LIME: [number, number, number] = [0.84, 0.9, 0.86];
const DRY: [number, number, number] = [1.2, 0.98, 0.7], FIG: [number, number, number] = [0.74, 0.84, 0.76];
const POPLAR: [number, number, number] = [1.04, 1.12, 1.02];

/** Per-item colour from a 0..1 tint (ATMOSPHERE §3.1): planes pale and fresh (0–0.55), limes and
 *  horse chestnuts darker (0.55–0.8, a few browning at the edges), figs deep green (0.8–0.92),
 *  poplars silvery (0.92–1); shrubs a little lighter or darker; stone blocks from white to grey.
 *  It multiplies the shape's own colours, so it sits about white. */
export function sceneryColour(kind: string, t: number, out: THREE.Color): THREE.Color {
  const j = (t * 7.3) % 1;
  if (kind === 'rock') return out.setScalar(0.86 + t * 0.2);
  if (kind === 'shrub') return out.setRGB(0.85 + t * 0.3, 0.9 + j * 0.22, 0.82 + t * 0.2);
  const c = t < 0.55 ? PLANE : t < 0.8 ? (j < 0.15 ? DRY : LIME) : t < 0.92 ? FIG : POPLAR;
  const k = 0.92 + j * 0.16;
  return out.setRGB(c[0] * k, c[1] * k, c[2] * k);
}
