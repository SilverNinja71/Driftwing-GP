// Madrid's art, assembled from its modules: the seven landmark districts in one LOD-switching
// extra, then the fabric, ponds, horizon, effects, movers and life. src/cities/madrid/art.ts
// re-exports `art` from here.

import type { CityArt, CityExtra } from '../../artTypes';
import { districtsExtra } from './core';
import { towers } from './towers';
import { caldera } from './caldera';
import { civic } from './civic';
import { avenida } from './avenida';
import { rio } from './rio';
import { fabric } from './blocks';
import { ponds } from './ponds';
import { horizon } from './horizon';
import { fx } from './fx';
import { movers } from './movers';
import { life } from './life';
import { buildProps } from './props';
import { madridTree, madridColour } from './trees';

export const art: CityArt = {
  sceneryGeometry: madridTree,
  sceneryColour: madridColour,
  buildProps,
  extras(track, ctx) {
    const out: CityExtra[] = [districtsExtra([...towers(), caldera(), ...civic(), ...avenida(), ...rio()], ctx)];
    out.push(...fabric(track, ctx), ...ponds(track, ctx), ...horizon(track, ctx), ...fx(track, ctx));
    // movers and life are Tier 2 and skip Low themselves
    out.push(...movers(track, ctx), ...life(track, ctx));
    return out;
  },
};
