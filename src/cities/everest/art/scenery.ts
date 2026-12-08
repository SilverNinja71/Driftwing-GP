// The scenery kinds' meshes and colours (CITY.md 9). Skeleton by P1: plain stand-ins for the two
// stand-in kinds of scenery.ts (a granite block and a low scrub cone, both with flat bases), built
// with the engine's tree assembler (vertex colours, sway, bounding sphere); P6 replaces them with
// the six kinds. The signatures are final.

import * as THREE from 'three';
import { assemble } from '../../../world/treeShapes';

const GRANITE = new THREE.Color('#6e6862'), SCRUB = new THREE.Color('#6b6a3e');

export function sceneryGeometry(kind: string, lod: number): THREE.BufferGeometry {
  const seg = lod === 0 ? 7 : 5;
  if (kind === 'shrub') {
    return assemble([{ geo: new THREE.ConeGeometry(1.0, 1.2, seg).translate(0, 0.6, 0), colour: SCRUB, sway: 0.2, shade: [0.7, 1.1] }], null);
  }
  return assemble([{ geo: new THREE.CylinderGeometry(0.8, 1.2, 1.1, seg).translate(0, 0.25, 0), colour: GRANITE, sway: 0, shade: [0.8, 1.05] }], null);
}

export function sceneryColour(kind: string, t: number, out: THREE.Color): void {
  void kind;
  out.setRGB(1, 1, 1).multiplyScalar(0.9 + 0.2 * t);
}
