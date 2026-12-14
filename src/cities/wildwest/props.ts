// Sundown Mesas' props (CITY.md §8.1-8.3): the sizes of the four small kinds buildProps draws
// (barrels, crates, hay and reflective markers) and of every footprint kind the zones declare
// ('ww-<piece>', drawn by the zone extras, never by buildProps), the wants that scatter the small
// kinds, and the fixed props, concatenated from each area's fixed/<area>.ts. Pure TS (no three.js).

import type { Track } from '../../world/track';
import type { FixedProp, PropKit, PropWant } from '../types';
import { PLACE } from './places';
import { AREAS } from './lights';
import { sampleAt } from './fixed/util';

/** The small kinds buildProps draws (merged per 400 m cell). */
export const SMALL_KINDS = ['barrel', 'crate', 'hay', 'marker'];

/** 'saloon' -> 'ww-saloon', 'boardwalkW' -> 'ww-boardwalk-w', 'heroCactus1' -> 'ww-hero-cactus1'. */
export const wwKind = (id: string) => 'ww-' + id.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());

/** The footprint kinds that aren't a whole place: legs, posts and panels of the spans (§8.4) and
 *  the zones' repeated pieces. A footprint may always give its own radius and height. */
const PIECES: Record<string, { radius: number; height: number }> = {
  'ww-portal': { radius: 13.8, height: 12 },
  'ww-gallery-set': { radius: 13.8, height: 8.4 },
  'ww-narrows-panel': { radius: 14.4, height: 10 },
  'ww-ranch-gate': { radius: 15.8, height: 9.5 },
  'ww-ranch-gate-post': { radius: 0.3, height: 9.5 },
  'ww-bunting-pole': { radius: 0.15, height: 9 },
  'ww-washout-pier': { radius: 1.2, height: 14 },
  'ww-trestle-bent': { radius: 2, height: 75 },
  'ww-tramway-tower': { radius: 1.5, height: 18 },
  'ww-arch-leg': { radius: 8, height: 42 },
  'ww-hero-cactus': { radius: 2, height: 15 },
  'ww-lamp': { radius: 0.2, height: 4.2 },
  'ww-rope-post': { radius: 0.1, height: 1.1 },
  'ww-crowd': { radius: 1, height: 2 },
  'ww-building': { radius: 8, height: 10 },
  'ww-shed': { radius: 4, height: 5 },
  'ww-fence': { radius: 1, height: 1.5 },
  'ww-wagon': { radius: 2.5, height: 3 },
  'ww-cart': { radius: 1, height: 1.5 },
  'ww-tank': { radius: 3, height: 3 },
  'ww-cribbing': { radius: 3, height: 4 },
  'ww-talus': { radius: 4, height: 3 },
  'ww-dress': { radius: 2, height: 2 },
  'ww-headwall': { radius: 1, height: 1.5 },
  'ww-tie-stack': { radius: 1.5, height: 1.2 },
};

export const PROP_SIZE: Record<string, { radius: number; height: number }> = {
  barrel: { radius: 0.35, height: 0.9 },
  crate: { radius: 0.5, height: 0.7 },
  hay: { radius: 0.8, height: 0.9 },
  marker: { radius: 0.2, height: 1.2 },
  // every named spot of §8.3, at its own footprint
  ...Object.fromEntries(Object.entries(PLACE).map(([id, p]) => [wwKind(id), { radius: Math.max(0.5, Math.min(p.hx ?? 1, p.hz ?? 1)), height: Math.max(0.5, p.h ?? 2) }])),
  ...PIECES,
};

/** True for the kinds the zone extras draw (buildProps draws nothing for them). */
export const isZoneKind = (kind: string) => kind.startsWith('ww-');

/** The small props: hay and barrels at the back of the grid and at the finish, and a reflective
 *  marker every 100 m on the outside of the Lake Road and the run-off (§8.1). The placer searches
 *  out from each `at` and keeps 4.5 m off the corridor. */
export function wants(track: Track): PropWant[] {
  const out: PropWant[] = [];
  // the back of the grid: the open east side of Main Street south of the stage office (z > 72,
  // LANDMARKS P11), where no zone building stands
  out.push({ kind: 'hay', at: [22, 82], reach: 10, ground: 'land', maxRoad: 7, count: 2, spacing: 3 });
  out.push({ kind: 'barrel', at: [21, 76], reach: 10, ground: 'land', maxRoad: 7, count: 3, spacing: 1.2 });
  if (track.closed) return out;
  // the finish on the Lake Road
  const f = track.finishIndex;
  for (const side of [-1, 1]) {
    const off = (track.wallOffset(f) + 5.5) * side;
    const at: [number, number] = [track.x[f] + track.rx[f] * off, track.z[f] + track.rz[f] * off];
    out.push({ kind: 'hay', at, reach: 12, ground: 'land', maxRoad: 8, count: 3, spacing: 3 });
    out.push({ kind: 'barrel', at, reach: 12, ground: 'land', maxRoad: 8, count: 4, spacing: 1.2 });
  }
  // markers on the outside (right: the run-off bends left) from the Lake Road to the run-off's end
  for (let s = 3700; s < (track.n - 1) * track.ds; s += 100) {
    const i = sampleAt(track, s);
    const off = track.wallOffset(i) + 5.2;
    out.push({ kind: 'marker', at: [track.x[i] + track.rx[i] * off, track.z[i] + track.rz[i] * off], reach: 4, ground: 'land', maxRoad: 6 });
  }
  return out;
}

/** Every area's fixed props: [...town, ...rail, ...mine, ...gorge, ...flats, ...plants, ...gameplay]. */
export function fixed(track: Track): FixedProp[] {
  return AREAS.flatMap((a) => a.fixed(track));
}

export const props: PropKit = { sizes: PROP_SIZE, wants, fixed };
