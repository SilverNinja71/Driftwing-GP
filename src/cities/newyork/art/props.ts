// New York draws none of its prop kinds through the engine's prop path (they are check props,
// drawn by the extras): an empty PropsBuild.

import * as THREE from 'three';
import type { PropsBuild } from '../../../world/meshKit';

export function emptyProps(): PropsBuild {
  const group = new THREE.Group();
  group.name = 'newyork-props';
  return { group, update() {}, setShadows() {}, loadBaked: async () => {}, dispose() {} };
}
