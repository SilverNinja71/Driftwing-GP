// The bay city's plant shapes (P1's simple stand-ins; P5 builds the four real shapes).

import * as THREE from 'three';
import { C, blob, trunk, assemble, type Part } from '../../../world/treeShapes';

export function sceneryGeometry(kind: string, lod: number): THREE.BufferGeometry {
  const parts: Part[] = [];
  if (kind === 'eucalyptus') {
    parts.push({ geo: trunk(14, 0.45, 0.25, 6, [0, 0]), colour: C('#c9bfa8'), sway: 0 });
    parts.push({ geo: blob(lod ? 0 : 1, [3, 7, 3], [0, 19, 0], 0.3), colour: C('#5d6e58'), sway: 0.5 });
    return assemble(parts, new THREE.Vector3(0, 19, 0));
  }
  if (kind === 'cypress') {
    parts.push({ geo: trunk(3.5, 0.4, 0.25, 6, [0.2, 0]), colour: C('#5a4636'), sway: 0 });
    parts.push({ geo: blob(lod ? 0 : 1, [3.4, 1.6, 3.4], [0.6, 5.6, 0], 0.3), colour: C('#2e4630'), sway: 0.4 });
    return assemble(parts, new THREE.Vector3(0, 5.6, 0));
  }
  if (kind === 'bloom') {
    parts.push({ geo: blob(0, [1.1, 0.6, 1.1], [0, 0.5, 0], 0.2), colour: C('#ffffff'), sway: 0.1 });
    return assemble(parts, new THREE.Vector3(0, 0.5, 0));
  }
  parts.push({ geo: blob(0, [1.3, 0.7, 1.3], [0, 0.5, 0], 0.3), colour: C('#ffffff'), sway: 0.15 });
  return assemble(parts, new THREE.Vector3(0, 0.5, 0));
}

export function sceneryColour(kind: string, t: number, out: THREE.Color): void {
  if (kind === 'scrub') out.set(t < 0.35 ? '#56643a' : t < 0.65 ? '#8a9068' : t < 0.9 ? '#b9a464' : t < 0.96 ? '#c8407e' : '#e8873a');
  else if (kind === 'bloom') out.set(t < 0.5 ? '#7d9be0' : t < 0.85 ? '#e08cb4' : '#e6e6e0');
  else out.setScalar(0.86 + 0.28 * t);
}
