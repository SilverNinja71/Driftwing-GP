// The campanile (LANDMARKS §7's `tower()`, ported from the design's lm/heroes.ts with a closed
// belfry only): a brick shaft with Istrian corners, the belfry, an attic and a top drawn from
// pyramid, cone, octagonal cone or cupola. 128 / 28 triangles about. P4b's file.

import * as THREE from 'three';
import { Kit, cone, cyl, lathe, pyramid, sbox, sboxNB, walls } from '../core/kit';
import type { CampanileSpot } from '../../fabricLayout';

/** A campanile at LOD 0, 1 or 2, its foot's centre at the origin. */
export function campanileKit(t: Pick<CampanileSpot, 'w' | 'h' | 'top'>, lod: number, brick = true): Kit {
  const k = new Kit('campanile');
  const { h, w } = t, shaft = h * 0.6, bel = Math.max(5, h * 0.11), wall = brick ? 'T_BRICK' : 'T_ISTRIAN';
  if (lod === 2) {
    // the shadow proxy and the skyline: shaft and belfry in one box, the top as a pyramid
    k.add(sboxNB(w, shaft + bel + 0.5 + h * 0.07, w), 'SW_BRICK');
    k.add(pyramid(w * 0.86, w * 0.86, h - (shaft + bel + 0.5 + h * 0.07), 0, shaft + bel + 0.5 + h * 0.07, 0), 'SW_COPPER');
    return k;
  }
  if (lod === 0) k.add(walls(w + 0.4, 0.8, w + 0.4), 'T_ISTRIAN');
  k.add(walls(w, shaft - (lod ? 0 : 0.8), w, 0, lod ? 0 : 0.8, 0), wall);
  if (lod === 0) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.add(sboxNB(0.8, shaft - 0.8, 0.8, sx * (w / 2 - 0.3), 0.8, sz * (w / 2 - 0.3)), wall);
    k.add(sbox(w + 0.3, 1.2, w + 0.3, 0, shaft - 1.2, 0), brick ? 'T_ARCHETTI' : 'T_ISTRIAN');
    k.add(sbox(w + 0.8, 0.5, w + 0.8, 0, shaft, 0), 'SW_ISTRIAN');
  }
  k.add(walls(w + 0.2, bel + 0.5, w + 0.2, 0, shaft, 0), 'T_BELFRY');
  const y2 = shaft + 0.5 + bel;
  if (lod === 0) k.add(sbox(w + 0.6, 0.5, w + 0.6, 0, y2, 0), 'SW_ISTRIAN');
  const att = h * 0.07, y3 = y2 + 0.5 + att, rest = h - y3;
  k.add(walls(w * 0.9, att + (lod ? 0.5 : 0), w * 0.9, 0, y2 + (lod ? 0 : 0.5), 0), wall);
  if (t.top === 'pyramid') k.add(pyramid(w * 0.86, w * 0.86, rest * 0.92, 0, y3, 0), 'T_COPPER');
  else if (t.top === 'cone') k.add(cone(w * 0.48, rest * 0.92, lod ? 6 : 10, 0, y3, 0), 'T_COPPER');
  else if (t.top === 'octcone') {
    k.add(cyl(w * 0.36, w * 0.4, rest * 0.25, 8, 0, y3, 0, true), 'T_ISTRIAN');
    k.add(cone(w * 0.4, rest * 0.67, 8, 0, y3 + rest * 0.25, 0), 'T_COPPER');
  } else {
    k.add(cyl(w * 0.32, w * 0.34, rest * 0.3, lod ? 8 : 10, 0, y3, 0, true), 'T_DRUMB');
    k.add(lathe([[w * 0.36, 0], [w * 0.33, rest * 0.2], [w * 0.18, rest * 0.42], [0.01, rest * 0.5]], lod ? 8 : 10, 0, y3 + rest * 0.3, 0), 'T_LEAD');
  }
  if (lod === 0) k.add(lathe([[0.01, 0], [0.25, 0.2], [0.01, rest * 0.08 + 0.6]], 4, 0, h - rest * 0.08 - 0.6, 0), 'SW_GOLD');
  return k;
}

/** The yaw and base matrix of a campanile at (x, y, z). */
export function campanileMatrix(x: number, y: number, z: number, yaw: number): THREE.Matrix4 {
  return new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z);
}
