// Sundown Mesas' kit: the scenery (scenery.ts, P6), the props (props.ts) and the barriers' colours
// (CITY.md §3.1). Pure TS (no three.js).

import type { CityKit } from '../types';
import { scenery } from './scenery';
import { props } from './props';

export const kit: CityKit = {
  scenery,
  props,
  barriers: { wood: { colour: '#8a7560', cap: '#6e5039' }, stone: { colour: '#c9a27a' } },
  // PE: E2 adds road: { colour: '#a8835a', lines: false, kerbs: false, ruts: '#8a6a46', verge: '#b89668' } here
  // PE: E3 adds gateFrame: 'none' here
};
