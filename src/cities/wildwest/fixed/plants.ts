// The plants area's fixed props (CITY.md §8.3, §10.4): the five hero saguaros' footprints, so the
// scenery keeps off them and check-world holds them clear of the road and the glide lines. The hero
// cacti themselves are drawn by art/plants.ts from the same list. No lights or lamps here.
// Pure TS (no three.js).

import type { Track } from '../../../world/track';
import type { FixedProp } from '../../types';
import type { Light } from '../lights';
import { PLACE, type Spot } from '../places';
import { footprintCircle } from './util';

/** The footprint kind of every hero cactus (props.ts gives it radius 2, height 15). */
export const HERO_KIND = 'ww-hero-cactus';
/** A hero stands in a route's world when it is this close to the route's road (m). */
const IN_VIEW = 600;

export interface Hero { id: string; x: number; z: number; h: number }

/** The hero saguaros a route shows: every heroCactus spot within 600 m of its road. */
export function heroes(track: Track): Hero[] {
  const out: Hero[] = [];
  for (const [id, p] of Object.entries(PLACE) as [string, Spot][]) {
    if (!id.startsWith('heroCactus')) continue;
    const i = track.nearestGlobal(p.x, p.z);
    if (i < 0 || Math.hypot(track.x[i] - p.x, track.z[i] - p.z) > IN_VIEW) continue;
    out.push({ id, x: p.x, z: p.z, h: p.h ?? 14 });
  }
  return out;
}

/** The hero cacti's footprints: a 2 m circle each, as tall as the cactus. */
export function fixed(track: Track): FixedProp[] {
  return heroes(track).map((c) => footprintCircle(HERO_KIND, c.x, c.z, 2, c.h));
}

/** Every light the halos draw in this area: none. */
export function lights(_track: Track): Light[] {
  return [];
}

/** Where the area has lamps: none. */
export function lamps(_track: Track): Spot[] {
  return [];
}
