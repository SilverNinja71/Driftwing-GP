// Prayer flags on the gantries (CITY.md 8.2 change 9, LANDMARKS 12.1): one string along the top of
// each start, finish and line gantry's beam, on two short timber posts over its pylons, so nothing
// hangs into the summit's window. These are the only strings allowed over the corridor.
// Every flag string in the city (this file's and every package's addFlagString) is drawn by
// buildAll as one InstancedMesh; this file registers and returns no extras.

import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { gantryClear } from '../../../world/gantry';
import { Kit, sbox, cone, zone, addFlagString, type Vec3, type ZoneId } from './core';
import { PAL } from './materials';

/** src/world/gantry.ts's beam height (BEAM_H) and the pylons' reach past the wall (+ 1.6 m). */
const BEAM_H = 1.9;
const REACH = 1.6;
/** the string's height over the beam's top */
const OVER = 0.6;

/** The gantries a route builds: road sample and the zone that draws its posts. */
export function gantrySpots(track: Track): { li: number; zone: ZoneId }[] {
  if (track.closed) return [{ li: 0, zone: 'camp' }];
  return [{ li: track.startIndex, zone: 'start' }, { li: track.finishIndex, zone: 'north' }];
}

/** The two ends of a gantry's flag string (over its pylons), in world space. */
export function gantryString(track: Track, li: number): [Vec3, Vec3] {
  const c = track.pointAt(li);
  const reach = track.wallOffset(li) + REACH;
  const left = track.pointAt(li, -reach), right = track.pointAt(li, reach);
  const top = Math.max(c.y, left.y, right.y) + gantryClear(track.def.city) + BEAM_H;
  return [{ x: left.x, y: top + OVER, z: left.z }, { x: right.x, y: top + OVER, z: right.z }];
}

function post() {
  const k = new Kit('gantryPost');
  k.add(sbox(0.2, OVER + 0.1, 0.2, 0, -OVER - 0.1 + 0.35, 0), PAL.timber);
  k.add(cone(0.14, 0.35, 5, 0, 0.35, 0), '#ffffff', undefined, { cell: 'gold', snow: 0 });
  return k;
}

export function flagsExtras(track: Track, ctx: ExtrasContext): CityExtra[] {
  void ctx;
  for (const g of gantrySpots(track)) {
    const [a, b] = gantryString(track, g.li);
    for (const p of [a, b]) zone(g.zone).add(post().place(p.x, p.y - 0.35, p.z), post().place(p.x, p.y - 0.35, p.z), 'A');
    addFlagString(a, b, { gantry: true, sag: 0.02 });
  }
  return [];
}
