// Venice art module 'atmo' (CITY.md §11, P7): the sky, weather and light extras. The horizon ring
// draws on every route and preset; the glows at dusk and night; the mist in D, E and H; and the
// circuit's rainbow, acqua alta film and fireworks only at their hours and weather. Each extra is one
// draw and hides itself when off, so at most three or four draw at once.
//
// The windows' and monuments' night light needs nothing here: P2's veniceUniforms (lights, litShare)
// feed the atlas material's windows and flood rows every frame.

import type { CityExtra } from '../../../artTypes';
import type { ArtModule } from '../contract';
import { PRESETS } from '../../../../render/quality';
import { lampPosts, LAMP_HEAD, type LampPost } from '../../lamps';
import { VENICE_LAMP } from '../../sky';
import { buildHorizon } from './horizon';
import { buildGlows, type LampHead } from './glows';
import { buildMist } from './mist';
import { buildRainbow } from './rainbow';
import { buildFlood } from './flood';
import { buildFireworks } from './fireworks';
import { LAGUNA } from './rules';

/** A lamp post's head as a glow (ATMOSPHERE §9.2: candelabra 2.2 m and whiter, posts 1.4 m). */
export function lampHead(p: LampPost): LampHead {
  const big = p.kind === 'candelabro';
  return { x: p.x, y: p.y + LAMP_HEAD[p.kind], z: p.z, size: big ? 2.2 : 1.4, colour: big ? '#ffe2b0' : VENICE_LAMP, strength: big ? 3.2 : 2.8 };
}

export const module: ArtModule = {
  id: 'atmo',
  build(ctx) {
    const route = ctx.track.def.id;
    const renderer = ctx.renderer ?? null;
    const out: CityExtra[] = [
      buildHorizon(PRESETS[ctx.preset].far),
      buildGlows(ctx.track, ctx.preset, lampPosts(ctx.track).map(lampHead), renderer),
      buildMist(ctx.track, ctx.preset),
    ];
    if (route === LAGUNA) out.push(buildRainbow(route), buildFlood(route), buildFireworks(route, ctx.preset, renderer));
    return out;
  },
};
