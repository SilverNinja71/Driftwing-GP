// Sumaúma Falls' rock frame (P3; LANDMARKS 4, CITY.md 6.3): the lip boulders that split the flow (the
// one at local x +21 is dropped), a bleached drift log jammed on the lip, five bedding ledges on the wet
// face with ferns and moss at their ends, and boulders round the pool. The water itself (curtains, spray
// and rainbow) is P7's. A generic plateau plunge, modelled on no named fall.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import { FALLS, GORGE } from '../places';
import { CELL, hash, rng, V, type Kit, type Lod, type Part } from './core';
import { RC } from './ruins';

/** The frame's local x (along the lip) to world x: the lip's centre is x 150. */
export const LIP_X = (FALLS.x0 + FALLS.x1) / 2;
/** The lip boulders: local x and radius (LANDMARKS 4, without the +21 one). */
export const LIP_BOULDERS: [number, number][] = [[-17, 2.2], [-6.5, 2.6], [4.8, 1.9], [9.5, 1.5], [15, 2.4]];
/** The chutes (local x, width at the lip): the ledges' ferns keep 4 m clear of them. */
export const CHUTES: [number, number][] = [[-12, 11], [1, 8.5], [12, 6.5], [-19, 1.6], [-4.5, 1.2], [6.5, 2.2], [18, 1.4]];
/** The bedding ledges' heights (every 8-10 m down the face). */
export const LEDGES = [39.5, 30.5, 22, 13, 4.5];
/** The pool boulders: angle round the foot, distance, radius, half sunk in the foam. */
const POOL: [number, number, number, boolean][] = [
  [-2.6, 15, 2.4, false], [-2.2, 19, 1.6, false], [-1.4, 12, 3.0, true], [-0.9, 17, 1.4, false],
  [-0.3, 14, 2.6, true], [0.3, 18, 1.2, false], [0.8, 13, 2.2, true], [1.3, 20, 1.8, false],
];
/** Where the pool's foot is (the spray's foot). */
const FOOT = { x: FALLS.spray.x, z: FALLS.spray.z + 4 };

/** The z of the face at height y and world x: walking south from the plateau until the ground drops
 *  under y. */
export function faceZ(height: (x: number, z: number) => number, x: number, y: number) {
  let z = FALLS.z - 25;
  while (z < GORGE.z && height(x, z) >= y) z += 0.5;
  // refine between the last two steps
  let a = z - 0.5, b = z;
  for (let k = 0; k < 6; k++) { const m = (a + b) / 2; if (height(x, m) >= y) a = m; else b = m; }
  return (a + b) / 2;
}

function ledge(kit: Kit, height: (x: number, z: number) => number, y: number, k: number) {
  // a thin strip following the face's contour at height y: a 0.6 m tread and a 0.5 m battered lip
  const pos: number[] = [], idx: number[] = [];
  const cols = 10;
  for (let c = 0; c <= cols; c++) {
    const x = LIP_X - 30 + (60 * c) / cols;
    const yy = y + Math.sin(c * 1.3 + k) * 0.35;
    const zf = faceZ(height, x, yy);
    pos.push(x, yy, zf - 0.4, x, yy, zf + 0.6, x, yy - 0.55, zf + 0.6 - 0.25);
  }
  for (let c = 0; c < cols; c++) {
    const a = c * 3, b = a + 3;
    idx.push(a, a + 1, b, a + 1, b + 1, b); // tread (faces up)
    idx.push(a + 1, a + 2, b + 1, a + 2, b + 2, b + 1); // the battered front (faces south)
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  kit.add('solid', g, { cell: CELL.cliff, tint: RC.cliff, moss: 0.6 });
}

export function buildFallsFrame(lod: Lod, kit: Kit, height: (x: number, z: number) => number) {
  const R = rng(17);
  // the lip boulders, flat underneath, in the plateau river at the lip
  if (lod < 2) for (const [x, r] of LIP_BOULDERS) {
    kit.blob({ cell: CELL.wetRock, tint: RC.wetRock, moss: 0.8 }, lod === 0 ? 1 : 0, [r, r * 0.7, r], [LIP_X + x, FALLS.top - 0.3, FALLS.z - 0.8], 0.3, 0.5);
  }
  // the drift log jammed on the lip, hanging 2 m over the edge
  if (lod < 2) {
    const path = [V(LIP_X - 8, FALLS.top + 0.4, FALLS.z - 5.5), V(LIP_X - 5, FALLS.top + 0.3, FALLS.z - 3.8), V(LIP_X - 2, FALLS.top + 0.1, FALLS.z - 2.1), V(LIP_X + 1, FALLS.top - 0.3, FALLS.z - 0.3), V(LIP_X + 4, FALLS.top - 0.9, FALLS.z + 1.6)];
    kit.tube({ cell: CELL.driftwood, tint: RC.driftwood }, path, [0.72, 0.7, 0.68, 0.64, 0.58], 7, true);
  }
  // the bedding ledges: the cheapest scale cue in the city (they show the plunge is 47 m)
  LEDGES.forEach((y, k) => ledge(kit, height, y, k));
  // ferns and moss on the ledges' ends, kept 4 m clear of the chutes
  if (lod === 0) LEDGES.forEach((y) => {
    let n = 0;
    for (let tries = 0; n < 12 && tries < 80; tries++) {
      const lx = -30 + R() * 60;
      if (CHUTES.some(([cx, w]) => Math.abs(lx - cx) < w / 2 + 4)) continue;
      const x = LIP_X + lx, zf = faceZ(height, x, y);
      kit.cards({ cell: n % 3 ? CELL.leafFern : CELL.leafMoss, tint: n % 3 ? '#4f7a34' : RC.mossDark, sway: 0.3 }, [x, y + 0.4, zf + 0.3], [0.4, 0.3, 0.4], 1, 2, R);
      n++;
    }
  });
  // boulders round the pool, three half sunk in the foam
  if (lod < 2) for (const [a, d, r, sunk] of POOL) {
    const x = FOOT.x + Math.sin(a) * d, z = FOOT.z + Math.cos(a) * d * 0.7;
    const g = Math.max(height(x, z), -0.4);
    kit.blob({ cell: CELL.wetRock, tint: hash(x, z) > 0.5 ? RC.wetRock : '#3a3530', moss: 0.75 }, lod === 0 ? 1 : 0, [r, r * 0.75, r], [x, g + (sunk ? r * 0.15 : r * 0.45), z], 0.3, 0.6);
  }
}

export function fallsFrame(): Part[] {
  return [{
    id: 'falls-frame', district: 'plateau', cls: 'hero',
    build(lod, kit, t: Track) {
      buildFallsFrame(lod, kit, (x, z) => t.def.land.height(x, z));
    },
  }];
}
