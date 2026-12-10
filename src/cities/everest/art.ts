// Everest's art: it only dispatches. Each art/*.ts exports one builder or an `xxxExtras(track, ctx)`,
// so packages never edit this file (CITY.md 2.1). The cave's extras come first: they write
// CAVE_VIEW in their update, and every other extra reads the same frame's value. The look core's
// buildAll (art/core.ts) runs last and builds every zone, flag string and instanced kit registered.

import type { CityArt, CityExtra, ExtrasContext } from '../artTypes';
import type { Track } from '../../world/track';
import type { PropItem } from '../../world/propsLayout';
import type { PropsBuild } from '../../world/meshKit';
import * as THREE from 'three';
import { sceneryGeometry, sceneryColour } from './art/scenery';
import { buildFurnitureProps } from './art/furniture';
import { postcard } from './art/postcard';
import { caveExtras } from './art/cave';
import { caveLight } from './art/light';
import { massifExtras } from './art/massif';
import { skyExtras } from './art/sky';
import { weatherExtras } from './art/weather';
import { pointsExtras } from './art/points';
import { flagsExtras } from './art/flags';
import { sacredExtras } from './art/sacred';
import { villageExtras } from './art/village';
import { campExtras } from './art/camp';
import { iceExtras } from './art/ice';
import { furnitureExtras } from './art/furniture';
import { waterExtras } from './art/water';
import { buildAll } from './art/core';

/** The share measurement's bare build (CITY.md 12.1): with VITE_EVEREST_BARE=1 at build time there
 *  are no extras and no props (scenery.ts scatters nothing). Inert in every normal build and in Node. */
const BARE = (import.meta as any).env?.VITE_EVEREST_BARE === '1';

function bareProps(items: PropItem[], shadows: boolean): PropsBuild {
  void items; void shadows;
  const group = new THREE.Group();
  group.name = 'everest-props';
  return { group, update() {}, setShadows() {}, loadBaked: async () => {}, dispose() {} };
}

const EXTRAS: ((track: Track, ctx: ExtrasContext) => CityExtra[])[] = [
  caveExtras,
  massifExtras, skyExtras, weatherExtras, pointsExtras,
  sacredExtras, villageExtras, flagsExtras,
  campExtras, iceExtras, furnitureExtras,
  waterExtras,
];

export const art: CityArt = {
  sceneryGeometry,
  sceneryColour,
  buildProps: BARE ? bareProps : buildFurnitureProps,
  light: BARE ? undefined : caveLight,
  postcard,
  // every package registers its zones, flags and instances while its extras run; buildAll then
  // builds what was registered, so it comes last
  extras: (track, ctx) => {
    if (BARE) return [];
    const out = EXTRAS.flatMap((f) => f(track, ctx));
    out.push(...buildAll(track, ctx));
    return out;
  },
};
