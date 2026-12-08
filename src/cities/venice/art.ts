// Venice's art (CITY.md §6.4): builds the look core, runs every art module in order, then finalizes
// the batches (the ArchBatch's merged cells, the shadow proxies and the skyline sectors).

import type { CityArt, CityExtra } from '../artTypes';
import type { ArtModule } from './art/contract';
import { createCore } from './art/core/core';
import { module as landmarks } from './art/landmarks';
import { module as cityscape } from './art/cityscape';
import { module as waterfront } from './art/waterfront';
import { module as nature } from './art/nature';
import { module as atmo } from './art/atmo';
import { module as raceday } from './art/raceday';
import { sceneryGeometry, sceneryColour } from './art/nature/trees';
import { buildProps } from './art/nature/props';
import { postcard } from './art/raceday/postcard';

/** The modules, in the order they run. */
export const MODULES: ArtModule[] = [landmarks, cityscape, waterfront, nature, atmo, raceday];

export const art: CityArt = {
  sceneryGeometry,
  sceneryColour,
  buildProps,
  postcard,
  extras(track, ctx) {
    const core = createCore(track, ctx);
    const extras: CityExtra[] = [];
    for (const m of MODULES) extras.push(...m.build(core.ctx));
    return [core.finish(), ...extras];
  },
};
