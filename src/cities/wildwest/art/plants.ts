// Sundown Mesas' plants (CITY.md §10.1, §10.4): the scenery kinds' shapes and colours, and the hero
// cacti. Package P6 owns this file; this is P1's stub: a low sage-green scrub mound for every kind,
// built with the engine's own tree parts, and no hero cacti yet.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { C, blob, assemble } from '../../../world/treeShapes';

const SCRUB = C('#8a8a5a');

export function sceneryGeometry(_kind: string, lod: number): THREE.BufferGeometry {
  return assemble([{ geo: blob(lod ? 0 : 1, [0.9, 0.55, 0.9], [0, 0.45, 0], 0.25), colour: SCRUB, sway: 0.5, shade: [0.6, 1] }], new THREE.Vector3(0, 0.5, 0));
}

export function sceneryColour(_kind: string, t: number, out: THREE.Color): void {
  out.setRGB(1, 1, 1).multiplyScalar(0.9 + 0.2 * t);
}

export function extras(_track: Track, _ctx: ExtrasContext): CityExtra[] {
  return [];
}
