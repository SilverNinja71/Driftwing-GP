// Venice critic: both routes per CITY.md, built with the CURRENT engine track.ts (+ EC1 humps hook)
// and the CURRENT src/world/placements.ts. Japan's two routes for comparison.
import { Track } from './src/world/track';
import * as P from './src/world/placements';
import { laguna, ponteLungo, HUMPS } from './src/cities/venice/vroutes';
import { naturalHeight, isWater } from './src/cities/venice/veniceRegion';
const land: any = { height: naturalHeight, biome: () => 'x', trees: () => 0, noise: () => 0, seaLevel: 0, waters: [],
  waterAt: (x: number, z: number) => (isWater(x, z) ? 0 : null), fine: () => false, ground: () => {} };
const strip = (d: any) => { delete d.setPieces; delete d.lampZones; delete d.fillZones; return d; };
export const L = (() => { const d: any = strip(laguna()); d.land = land;
  d.ramps = [{ s: 1261, kind: 'crest', flight: 80, style: 'stone' }];
  d.rings = [{ gate: 0, t: 0.3 }, { gate: 0, t: 0.6, lat: -7, r: 3.5 }, { s: 1291 }];
  d.crowds = [{ s: 0, side: -1, size: 1.5 }, { s: 10, side: 1, size: 0.8 }, { s: 1261, side: 0 }, { s: 1531, side: 1, size: 0.8 }, { s: 2000, side: 1, size: 1.2 }, { s: 2030, side: -1 }, { s: 2413, side: -1, size: 1.2 }];
  return d; })();
export const S = (() => { const d: any = strip(ponteLungo()); d.land = land; delete d.startWing;
  d.humps = d.humps.map((h: any) => (h === HUMPS.sfide ? { ...h, at: [-656, -142] } : h));
  d.ramps = [{ s: 430, kind: 'kicker', style: 'planks' }, { s: 2420, kind: 'crest', style: 'stone' }];
  d.rings = [{ ramp: 0, t: 0.5 }, { s: 2444 }, { gate: 0, t: 0.3 }, { gate: 0, t: 0.6, lat: -7, r: 3.5 }];
  d.crowds = [{ s: 36, side: 1, size: 1.2 }, { s: 1052, side: 0 }, { s: 2216, side: -1, size: 0.8 }, { s: 2930, side: 1, size: 1.2 }, { s: 2957, side: -1 }, { s: 3342, side: -1, size: 1.2 }, { s: 3444, side: -1, size: 1.5 }];
  return d; })();
