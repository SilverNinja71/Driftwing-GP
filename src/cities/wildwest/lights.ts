// Every light in Sundown Mesas is data (D25, CITY.md §8.5): each area's fixed/<area>.ts gives its
// lamps' and lanterns' positions to both its zone and lights(), and the halo extra (P7) reads them
// all from cityLights(). Pure TS (no three.js).

import type { Track } from '../../world/track';
import * as town from './fixed/town';
import * as rail from './fixed/rail';
import * as mine from './fixed/mine';
import * as gorge from './fixed/gorge';
import * as flats from './fixed/flats';
import * as plants from './fixed/plants';
import * as gameplay from './fixed/gameplay';

export type LightKind = 'post' | 'lantern' | 'candle' | 'forge' | 'campfire' | 'semaphore';
export interface Light { kind: LightKind; x: number; y: number; z: number; phase?: number }

/** The lamp's glass and the halos' colours (§8.1, §8.5). */
export const LAMP_GLASS = '#ffa64d';
export const HALO: Record<LightKind, { colour: string; size: number }> = {
  post: { colour: '#ff9e4a', size: 1.4 },
  lantern: { colour: '#ff9e4a', size: 1.1 },
  candle: { colour: '#ffc27a', size: 0.6 },
  forge: { colour: '#ff7a2a', size: 2 },
  campfire: { colour: '#ff7a2a', size: 2.4 },
  semaphore: { colour: '#ff3a2a', size: 0.5 },
};

export const AREAS = [town, rail, mine, gorge, flats, plants, gameplay];

export function cityLights(track: Track): Light[] {
  return AREAS.flatMap((a) => a.lights(track));
}
