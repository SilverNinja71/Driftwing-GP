// The bay city's art: the look core (materials, atlas, glow), the bridge, the landmarks, the city
// fabric, the atmosphere (fog, horizon, rain, neon) and the crowds, each from its own module, plus
// the plants, props and postcards. With VITE_BAY_ART_OFF=1 (the base build that measures the city's
// share) it draws nothing of its own.

import type { CityArt, CityExtra } from '../artTypes';
import { sceneryGeometry, sceneryColour } from './art/trees';
import { buildProps } from './art/props';
import { lookExtras } from './art/materials';
import { bridgeExtras } from './art/bridge';
import { landmarkExtras } from './art/landmarks';
import { waterfrontExtras } from './art/waterfront';
import { fabricExtras } from './art/fabric';
import { streetExtras } from './art/streets';
import { atmosphereExtras } from './art/atmosphere';
import { nightExtras } from './art/night';
import { crowdExtras } from './art/crowd';
import { bendsExtras } from './art/bends';
import { parkedExtras } from './art/parked';
import { boatExtras } from './art/boats';
import { wispExtras } from './art/wisps';
import { leafExtras } from './art/leaves';
import { sprayExtras } from './art/spray';
import { bladeExtras } from './art/blades';
import { postcard } from './postcard';
import { ART_OFF } from './trees';

export const art: CityArt = {
  sceneryGeometry,
  sceneryColour,
  buildProps: (items, shadows) => (ART_OFF ? buildProps([], shadows) : buildProps(items, shadows)),
  postcard,
  extras(track, ctx): CityExtra[] {
    if (ART_OFF) return [];
    return [
      ...lookExtras(track, ctx),
      ...bridgeExtras(track, ctx),
      ...landmarkExtras(track, ctx),
      ...waterfrontExtras(track, ctx),
      ...fabricExtras(track, ctx),
      ...streetExtras(track, ctx),
      ...atmosphereExtras(track, ctx),
      ...nightExtras(track, ctx),
      ...crowdExtras(track, ctx),
      ...bendsExtras(track, ctx),
      ...parkedExtras(track, ctx),
      ...boatExtras(track, ctx),
      ...wispExtras(track, ctx),
      ...leafExtras(track, ctx),
      ...sprayExtras(track, ctx),
      ...bladeExtras(track, ctx),
    ];
  },
};

