// Sundown Mesas' small props (CITY.md §8.1): barrels, crates, hay and reflective markers, merged
// into one mesh per 400 m cell. buildProps draws nothing for the 'ww-' kinds (the zone extras draw
// those). Package P3 owns this file; this is P1's stub: an empty group, so nothing is drawn yet.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { PropItem } from '../../../world/propsLayout';
import type { PropsBuild } from '../../../world/meshKit';
import type { CityExtra, ExtrasContext } from '../../artTypes';

export function buildProps(_items: PropItem[], _shadows: boolean): PropsBuild {
  const group = new THREE.Group();
  group.name = 'wildwest-props';
  return { group, update() {}, setShadows() {}, loadBaked: async () => {}, dispose() {} };
}

export function extras(_track: Track, _ctx: ExtrasContext): CityExtra[] {
  return [];
}
