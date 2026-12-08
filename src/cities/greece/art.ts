// Helionisos' art (CITY.md 3.5): the scenery's shapes, the prop shapes merged from every module,
// and the extras for a route. Final from the freeze commit: packages fill their own modules.

import type { CityArt } from '../artTypes';
import { sceneryGeometry, sceneryColour, TREE_SHAPES } from './art/trees';
import { postcard } from './art/postcard';
import { buildProps } from './art/props';
import { siteExtra } from './art/site';
import { AKROPOLIS_SITE } from './art/akropolis';
import { THEATRE_SITE } from './art/theatre';
import { EAST_SITE, EAST_SHAPES } from './art/east';
import { CAPE_SITE } from './art/cape';
import { VILLAGE_SHAPES, millWheels } from './art/village';
import { HARBOUR_SHAPES, kaikia } from './art/harbour';
import { crowd } from './art/crowd';
import { birds } from './art/life';
import { seaRing } from './art/sea';
import { mist } from './art/mist';
import { NIGHT_SHAPES, night } from './art/night';

export const art: CityArt = {
  sceneryGeometry, sceneryColour, postcard,
  buildProps: (items, shadows) => buildProps(items, shadows, { ...EAST_SHAPES, ...VILLAGE_SHAPES, ...HARBOUR_SHAPES, ...TREE_SHAPES, ...NIGHT_SHAPES }),
  extras: (track, ctx) => [
    siteExtra([AKROPOLIS_SITE, THEATRE_SITE, EAST_SITE, CAPE_SITE], track, ctx),
    millWheels(track, ctx), kaikia(track, ctx), crowd(track, ctx), birds(track, ctx),
    seaRing(track, ctx), mist(track, ctx), night(track, ctx),
  ],
};
