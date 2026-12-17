// The bay city's plants (CITY.md 9.1, ported from ATMOSPHERE's atmo/trees.ts): the Monterey
// cypress (a short forked trunk under flat, layered "tables" of dark foliage), the blue gum (a tall,
// bent, pale trunk in peeling strips and four loose grey-green lobes), coastal scrub (four low
// mounds) and the hydrangea beds (two leaf mounds under three round flower heads). Scrub and the
// bloom heads are built white: the instance colour (sceneryColour) is their colour.

import * as THREE from 'three';
import { C, posHash, blob, trunk, assemble, type Part } from '../../../world/treeShapes';

/** A straight open limb, tilted out from the trunk and turned round it. */
function limb(len: number, r0: number, r1: number, tilt: number, yaw: number, at: [number, number, number], sides = 4) {
  const g = new THREE.CylinderGeometry(r1, r0, len, sides, 1, true);
  g.translate(0, len / 2, 0);
  g.rotateZ(tilt);
  g.rotateY(yaw);
  g.translate(at[0], at[1], at[2]);
  return g;
}

/** Monterey cypress (8.3 m): a short, thick, forked trunk and a flat-topped, layered crown. */
function cypress(lod: number) {
  const parts: Part[] = [];
  const BARK = C('#5a4d43'), LEAF = C('#2e4535');
  parts.push({ geo: trunk(4.2, 0.46, 0.3, lod ? 4 : 6, [0.08, 0.02], 0.45), colour: BARK, sway: 0, shade: [0.7, 1] });
  if (!lod) for (const [tilt, yaw] of [[0.7, 0.15], [0.6, 2.9]]) parts.push({ geo: limb(2.6, 0.22, 0.12, tilt, yaw, [0.35, 3.9, 0]), colour: BARK, sway: 0, shade: [0.8, 1] });
  // [x, y, z, rx, ry, rz, detail]: layered tables, the windward (west) side clipped short
  const tables: [number, number, number, number, number, number, number][] = lod
    ? [[0.4, 6.6, 0, 2.9, 1.3, 2.4, 0], [0.8, 8.0, -0.2, 2.0, 0.7, 1.7, 0]]
    : [[0.3, 6.4, 0.1, 2.6, 1.0, 2.3, 1], [-1.5, 5.8, 0.5, 1.5, 0.8, 1.5, 0], [1.7, 6.0, -0.6, 1.4, 0.8, 1.4, 0], [0.5, 7.7, -0.2, 2.1, 0.65, 1.8, 0]];
  for (const [x, y, z, rx, ry, rz, d] of tables) parts.push({ geo: blob(d, [rx, ry, rz], [x, y, z], 0.34), colour: LEAF, sway: 0.55, shade: [0.42, 1.08] });
  return assemble(parts, new THREE.Vector3(0.4, 6.6, 0));
}

const BARK_PALE = C('#d8d0bc'), BARK_GREY = C('#a39d90'), BARK_TAN = C('#b4936c');

/** Blue gum eucalyptus (27.6 m): a tall, slightly bent pale trunk with peeling strips and a loose,
 *  narrow grey-green crown in four lobes. */
function eucalyptus(lod: number) {
  const parts: Part[] = [];
  const WHITE = C('#ffffff');
  parts.push({ geo: trunk(lod ? 17 : 19, 0.46, 0.14, lod ? 4 : 6, [0.015, -0.01], 0.6), colour: WHITE, sway: 0, shade: [0.65, 1.05] });
  if (!lod) for (const [tilt, yaw, h] of [[0.4, 0.4, 13], [0.45, 3.3, 15.5]]) parts.push({ geo: limb(3.0, 0.16, 0.06, tilt, yaw, [0.2, h, 0]), colour: WHITE, sway: 0, shade: [0.8, 1] });
  const crowns: [number, number, number, number, number, number, string][] = lod
    ? [[0.5, 20.5, 0, 2.5, 6.8, 2.2, '#71856a']]
    : [[0.4, 15.5, 0.3, 2.1, 2.6, 1.9, '#6a7d62'], [0.6, 19.5, -0.4, 2.1, 3.0, 2.0, '#71856a'], [-0.6, 23.0, 0.2, 2.0, 2.6, 1.8, '#7d8f72'], [0.6, 26.0, -0.1, 1.4, 1.6, 1.3, '#71856a']];
  for (const [x, y, z, rx, ry, rz, col] of crowns) parts.push({ geo: blob(0, [rx, ry, rz], [x, y, z], 0.42), colour: C(col), sway: 1.1, shade: [0.5, 1.08] });
  const g = assemble(parts, new THREE.Vector3(0.5, 21, 0));
  // the peeling bark: the trunk and limbs (the parts that don't sway) in pale, grey and tan strips
  const p = g.getAttribute('position') as THREE.BufferAttribute, col = g.getAttribute('color') as THREE.BufferAttribute;
  const sway = g.getAttribute('aSway') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    if (sway.getX(i) > 0) continue;
    const h = posHash(Math.round(p.getX(i) * 4), Math.round(p.getY(i) * 1.5), Math.round(p.getZ(i) * 4));
    const c = h < 0.5 ? BARK_PALE : h < 0.8 ? BARK_GREY : BARK_TAN;
    col.setXYZ(i, col.getX(i) * c.r, col.getY(i) * c.g, col.getZ(i) * c.b);
  }
  return g;
}

/** Coastal scrub (1.1 m): four low mounds, built white (two faintly leafy, so flowering kinds show
 *  their leaves). */
function scrub(lod: number) {
  const parts: Part[] = [];
  const mounds: [number, number, number, number, number][] = lod
    ? [[0, 0.45, 0, 1.25, 1], [0.5, 0.35, 0.4, 0.8, 0]]
    : [[0, 0.5, 0, 0.95, 1], [0.8, 0.4, 0.35, 0.75, 0], [-0.7, 0.42, 0.45, 0.8, 1], [0.1, 0.36, -0.8, 0.7, 0]];
  for (const [x, y, z, r, fl] of mounds) parts.push({ geo: blob(0, [r, r * 0.62, r], [x, y, z], 0.3), colour: C(fl ? '#ffffff' : '#dfe6d2'), sway: 0.3, shade: [0.5, 1.05] });
  return assemble(parts, new THREE.Vector3(0, 0.2, 0));
}

/** The hydrangea beds (1.0 m): two leaf mounds under three round flower heads built white. */
function bloom(lod: number) {
  const parts: Part[] = [];
  const LEAF = C('#8aa070'), WHITE = C('#ffffff');
  const leaves: [number, number, number, number][] = lod ? [[0, 0.35, 0, 1.1]] : [[-0.35, 0.32, 0.1, 0.85], [0.45, 0.3, -0.15, 0.8]];
  for (const [x, y, z, r] of leaves) parts.push({ geo: blob(0, [r, r * 0.55, r], [x, y, z], 0.25), colour: LEAF, sway: 0.15, shade: [0.55, 1] });
  const heads: [number, number, number, number][] = lod ? [[0, 0.72, 0, 0.55]] : [[-0.3, 0.74, 0.2, 0.36], [0.4, 0.72, -0.25, 0.34], [0.05, 0.8, -0.05, 0.38]];
  for (const [x, y, z, r] of heads) parts.push({ geo: blob(0, [r, r * 0.8, r], [x, y, z], 0.18), colour: WHITE, sway: 0.2, shade: [0.75, 1.05] });
  return assemble(parts, new THREE.Vector3(0, 0.5, 0));
}

/** One kind's shape at scale 1, at a level of detail (0 is the nearest). */
export function sceneryGeometry(kind: string, lod: number): THREE.BufferGeometry {
  switch (kind) {
    case 'cypress': return cypress(lod);
    case 'eucalyptus': return eucalyptus(lod);
    case 'bloom': return bloom(lod);
    default: return scrub(lod);
  }
}

const COYOTE = C('#56643a'), SAGE = C('#8a9068'), DRY = C('#b9a464'), ICE = C('#c8407e'), NASTURTIUM = C('#e8873a');
const BLUE = C('#7d9be0'), PINK = C('#e08cb4'), WHITE_HEAD = C('#e6e6e0');

/** Per-plant colour (CITY.md 9.2): it multiplies the vertex colours. */
export function sceneryColour(kind: string, t: number, out: THREE.Color): void {
  if (kind === 'scrub') out.copy(t < 0.35 ? COYOTE : t < 0.65 ? SAGE : t < 0.9 ? DRY : t < 0.96 ? ICE : NASTURTIUM);
  else if (kind === 'bloom') out.copy(t < 0.5 ? BLUE : t < 0.85 ? PINK : WHITE_HEAD);
  else out.setScalar(0.86 + 0.28 * t);
}
