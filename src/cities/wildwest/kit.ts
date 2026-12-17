// Sundown Mesas' kit: the scenery (scenery.ts, P6), the props (props.ts) and the barriers' colours
// (CITY.md §3.1). Pure TS (no three.js).

import type { CityKit } from '../types';
import { scenery } from './scenery';
import { props } from './props';

export const kit: CityKit = {
  scenery,
  props,
  barriers: { wood: { colour: '#8a7560', cap: '#6e5039' }, stone: { colour: '#a86a4e' } }, // stone: low red dry-stone walls (LAYOUT 1,050-1,634; fix2)
  road: { colour: '#a8835a', lines: false, kerbs: false, ruts: '#8a6a46', verge: '#b89668' }, // PE: E2, a packed-earth road (D12)
  gateFrame: 'none', // PE: E3, the ranch gates replace the steel frame (D18)
};
