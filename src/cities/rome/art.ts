// Rome's art (CITY.md 2.1, P2): collects every package's group parts into the landmark groups (one
// buildGroups call) and every package's extras, the props, the scenery shapes and the postcards.

import type { CityArt, CityExtra } from '../artTypes';
import type { QualityPreset } from '../../render/quality';
import { PRESETS } from '../../render/quality';
import { buildGroups, type GroupPart } from './art/groups';
import { parts as g1 } from './art/g1';
import { parts as g2 } from './art/g2';
import { parts as g3 } from './art/g3';
import { parts as g4 } from './art/g4';
import { parts as g5 } from './art/g5';
import { parts as far } from './art/far';
import { parts as tunnel, extras as tunnelExtras } from './art/tunnel';
import { parts as dress } from './art/dress';
import { parts as g3b } from './art/g3b';
import { parts as farb } from './art/farb';
import { parts as aracoeli } from './art/aracoeli';
import { parts as g5b } from './art/g5b';
import { extras as fabric } from './art/fabric';
import { extras as crowds } from './art/crowds';
import { extras as vexilla } from './art/vexilla';
import { extras as tiber } from './art/tiber';
import { extras as night } from './art/night';
import { extras as life } from './art/life';
import { extras as mist } from './art/mist';
import { buildRomeProps } from './art/props';
import { signs as signSpots } from './furniture';
import type { Track } from '../../world/track';
import { extras as cats } from './art/cats';
import { sceneryGeometry, sceneryColour } from './art/trees';
import { postcard } from './postcard';

/** every package's landmark parts, in one list */
export function allParts(): GroupPart[] {
  return [g1, g2, g3, g4, g5, far, tunnel, dress, g3b, farb, aracoeli, g5b].flatMap((f) => f());
}

const EXTRAS = [fabric, crowds, vexilla, tiber, night, life, mist, tunnelExtras, cats];

/** the preset the last extras() call saw (world.ts builds extras before props) */
let preset: QualityPreset = PRESETS.medium;
/** the track the last extras() call saw */
let lastTrack: Track | null = null;

export const art: CityArt = {
  sceneryGeometry,
  sceneryColour,
  postcard,
  // the shop signs ride in the furniture tiles (one draw less): the track comes from extras()
  buildProps: (items, shadows) => buildRomeProps(items, shadows, preset, lastTrack ? signSpots(lastTrack) : []),
  extras(track, ctx) {
    preset = ctx.preset ?? PRESETS.medium;
    lastTrack = track;
    const out: CityExtra[] = buildGroups(allParts(), ctx, track);
    for (const f of EXTRAS) out.push(...f(track, ctx));
    return out;
  },
};
