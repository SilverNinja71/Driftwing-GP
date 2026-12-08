// Each city's art module by city id: the browser world asks here for a city's trees, props and
// extra pieces. Static imports for now (one line per city); switch to import() per city when the
// code grows past about 1.5 MB.

import type { CityArt } from './artTypes';
import { art as japan } from './japan/art';
import { art as amazon } from './amazon/art';
import { art as rome } from './rome/art';
import { art as everest } from './everest/art';
import { art as newyork } from './newyork/art';
import { art as baycity } from './baycity/art';
import { art as wildwest } from './wildwest/art';
import { art as madrid } from './madrid/art';
import { art as greece } from './greece/art';
import { art as venice } from './venice/art';

const ART: Record<string, CityArt> = { japan, amazon, rome, everest, newyork, baycity, wildwest, madrid, greece, venice };

const ART: Record<string, CityArt> = { japan, amazon, rome, everest, newyork, baycity, wildwest, madrid, greece, venice };

const ART: Record<string, CityArt> = { japan, amazon, rome, everest, newyork, baycity, wildwest, madrid, greece, venice };
import { newyorkArt as newyork } from './newyork/art';

const ART: Record<string, CityArt> = { japan, amazon, rome, everest, newyork, baycity, wildwest, madrid, greece, venice };

const ART: Record<string, CityArt> = { japan, amazon, rome, everest, newyork, baycity, wildwest, madrid, greece, venice };

const ART: Record<string, CityArt> = { japan, amazon, rome, everest, newyork, baycity, wildwest, madrid, greece, venice };

const ART: Record<string, CityArt> = { japan, amazon, rome, everest, newyork, baycity, wildwest, madrid, greece, venice };

const ART: Record<string, CityArt> = { japan, amazon, rome, everest, newyork, baycity, wildwest, madrid, greece, venice };

const ART: Record<string, CityArt> = { japan, amazon, rome, everest, newyork, baycity, wildwest, madrid, greece, venice };

export function cityArt(id: string): CityArt {
  const a = ART[id];
  if (!a) throw new Error(`No art for city ${id}`);
  return a;
}

export type { CityArt, CityExtra, ExtrasContext } from './artTypes';
