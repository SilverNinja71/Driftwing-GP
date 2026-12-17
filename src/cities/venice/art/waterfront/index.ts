// Venice art module 'waterfront' (CITY.md §9): the quay walls and their furniture, the bridge
// dress, the static boats (all in the ArchBatch) and the movers (one InstancedMesh per type).

import type { ArtModule, BuildCtx } from '../contract';
import type { CityExtra } from '../../../artTypes';
import { waterfront } from '../../waterfrontLayout';
import { buildQuays } from './quays';
import { buildBridges } from './bridges';
import { buildFleet } from './fleet';
import { buildMovers } from './movers';

/** What the last build added (for the tests and the measuring notes). */
export interface WaterfrontReport { quay: [number, number]; bridges: [number, number]; boats: [number, number]; movers: number; moverDraws: number; bands: number }
let last: WaterfrontReport | null = null;
export const lastWaterfrontReport = () => last;

export const module: ArtModule = {
  id: 'waterfront',
  build(ctx: BuildCtx): CityExtra[] {
    const w = waterfront(ctx.track);
    const quay = buildQuays(ctx, w);
    const br = buildBridges(ctx, w);
    ctx.addBands(br.bands);
    const boats = buildFleet(ctx, w.boats);
    const mv = buildMovers(ctx, w.movers);
    last = { quay: quay.tris, bridges: br.tris, boats: boats.tris, movers: mv.tris, moverDraws: mv.draws, bands: br.bands.length };
    return mv.extra ? [mv.extra] : [];
  },
};
