// The bay city's props: lamp posts and palms (P4). Check-only kinds (checks.ts) draw nothing.

import * as THREE from 'three';
import type { PropItem } from '../../../world/propsLayout';
import type { PropsBuild } from '../../../world/meshKit';

export function buildProps(_items: PropItem[], _shadows: boolean): PropsBuild {
  const group = new THREE.Group();
  group.name = 'props';
  return { group, update() {}, setShadows() {}, loadBaked: async () => {}, dispose() {} };
}
