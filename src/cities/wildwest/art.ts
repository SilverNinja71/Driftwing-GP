// Sundown Mesas' art (CITY.md §4): the scenery shapes (art/plants.ts), the small props
// (art/props.ts), the postcards (art/postcard.ts), and every area's extra pieces, concatenated in
// one list. Each art/<area>.ts belongs to its package; this file only gathers them.

import type { CityArt } from '../artTypes';
import { sceneryGeometry, sceneryColour, extras as plants } from './art/plants';
import { buildProps, extras as props } from './art/props';
import { postcard, extras as postcards } from './art/postcard';
import { extras as town } from './art/town';
import { extras as rail } from './art/rail';
import { extras as mine } from './art/mine';
import { extras as gorge } from './art/gorge';
import { extras as ground } from './art/ground';
import { extras as life } from './art/life';
import { extras as gameplay } from './art/gameplay';

const AREAS = [town, rail, mine, gorge, ground, plants, postcards, life, gameplay, props];

export const art: CityArt = {
  sceneryGeometry,
  sceneryColour,
  buildProps,
  postcard,
  extras: (track, ctx) => AREAS.flatMap((f) => f(track, ctx)),
};
