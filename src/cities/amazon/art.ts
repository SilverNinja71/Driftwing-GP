// The Amazon's art: the six tree kinds, the searched props, and the extras: every static built thing
// merged by district (art/core.ts), plus the crowds, creatures, canopy shell, waters, effects, life and
// the tepuis. Nothing is painted or built at import: the atlases wait for the first Amazon call.

import type { CityArt, CityExtra } from '../artTypes';
import { districtsExtra, type Part } from './art/core';
import { amazonTree, amazonColour } from './art/trees';
import { buildProps } from './art/props';
import { giants } from './art/giants';
import { ruins } from './art/ruins';
import { fallsFrame } from './art/falls';
import { flightDress } from './art/flight';
import { spans } from './art/spans';
import { deck } from './art/deck';
import { casings } from './art/casings';
import { arches } from './art/arches';
import { river } from './art/river';
import { stands } from './art/stands';
import { crowd } from './art/crowd';
import { creatures } from './art/creatures';
import { shell } from './art/shell';
import { waters } from './art/waters';
import { fallsWater } from './art/fallsWater';
import { fx } from './art/fx';
import { life } from './art/life';
import { tepuis } from './art/tepuis';

/** Every district Part, from every package. */
export function allParts(): Part[] {
  return [
    ...giants(), ...ruins(), ...fallsFrame(), ...flightDress(),
    ...spans(), ...deck(), ...casings(), ...arches(),
    ...river(), ...stands(),
  ];
}

export const art: CityArt = {
  sceneryGeometry: amazonTree,
  sceneryColour: amazonColour,
  buildProps,
  extras(track, ctx): CityExtra[] {
    return [
      districtsExtra(allParts(), track, ctx),
      ...crowd(track, ctx), ...creatures(track, ctx), ...shell(track, ctx),
      ...waters(track, ctx), ...fallsWater(track, ctx), ...fx(track, ctx), ...life(track, ctx),
      ...tepuis(track, ctx),
    ];
  },
};
