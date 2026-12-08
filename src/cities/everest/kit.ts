// Everest's kit: what grows where, every prop group's fixed props and sizes, the barriers' colours
// and the snow poles (CITY.md 2.1, 5.4). It only concatenates the groups in kits/*.ts, so packages
// never edit it. Pure TS (no three.js): the placer, scripts/check-world.ts and the tests read it.

import type { Track } from '../../world/track';
import type { CityKit, FixedProp, PropWant } from '../types';
import { SCENERY } from './scenery';
import * as sacred from './kits/sacred';
import * as village from './kits/village';
import * as cave from './kits/cave';
import * as camp from './kits/camp';
import * as ice from './kits/ice';
import * as furniture from './kits/furniture';

export { INSTANCED_PROP_KINDS } from './kits/furniture';

/** Kinds drawn by their zones' merged meshes: buildProps draws nothing for them, but they still keep
 *  scatter and searched props off the landmarks and give the replay cameras their blockers. */
export const CHECK_KINDS: Set<string> = new Set([
  ...sacred.SACRED_KINDS, ...village.VILLAGE_KINDS, ...cave.CAVE_KINDS,
  ...camp.CAMP_KINDS, ...ice.ICE_KINDS, ...furniture.FURNITURE_KINDS,
]);

const GROUPS = [sacred, village, cave, camp, ice, furniture];

const SIZES: Record<string, { radius: number; height: number }> = Object.assign({}, ...GROUPS.map((g) => g.SIZES));

function fixed(track: Track): FixedProp[] {
  return [
    ...sacred.sacredFixed(track), ...village.villageFixed(track), ...cave.caveFixed(track),
    ...camp.campFixed(track), ...ice.iceFixed(track), ...furniture.furnitureFixed(track),
    ...furniture.lampPosts(track),
  ];
}

function wants(track: Track): PropWant[] {
  return GROUPS.flatMap((g) => g.wants(track));
}

export const kit: CityKit = {
  scenery: SCENERY,
  props: { sizes: SIZES, wants, fixed, brands: [] },
  barriers: {
    stone: { colour: '#6e6a64', cap: '#e2e8ee' },      // snow-banked dry stone
    concrete: { colour: '#a8d8e6', cap: '#e8f6fa' },   // the cave's blue ice kerbs
    wood: { colour: '#7a5a3a' },                       // base camp's timber rails
  },
  snowPoles: ['mountain'],
  gantry: { clear: 8.5 },                              // the summit shows under the start board (E14, P4)
};
