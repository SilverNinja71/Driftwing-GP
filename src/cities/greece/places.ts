// Helionisos: every place two or more of Greece's modules share (CITY.md 2.1 and 3.5). Pure TS (no
// three.js). Positions in metres, +x east, +z south, y up; `rot` is a prop's yaw as PropItem.rot.

import { COAST, PLATFORMS, DIG, THEATRE, ROCK, ISLETS, SEA_LEVEL } from './region';

export { PLATFORMS, DIG, THEATRE, ROCK, ISLETS };

/** The island: its sea level and coast outline ([x, z, cliff width]). */
export const ISLAND = { seaLevel: SEA_LEVEL, coast: COAST };

export type SiteId = 'akropolis' | 'theatre' | 'east' | 'cape';

/** The four merged landmark sites: the circle the LOD choice measures to, and how near the camera
 *  must be for LOD0 on each preset (Low always draws LOD1). */
export const SITES: Record<SiteId, { x: number; z: number; r: number; lod0: { medium: number; high: number; ultra: number } }> = {
  akropolis: { x: -10, z: 20, r: 110, lod0: { medium: 180, high: 270, ultra: 360 } },
  theatre: { x: -30, z: 255, r: 95, lod0: { medium: 160, high: 240, ultra: 320 } },
  east: { x: 415, z: 100, r: 260, lod0: { medium: 140, high: 210, ultra: 280 } },
  cape: { x: -1960, z: -258, r: 36, lod0: { medium: 220, high: 330, ultra: 440 } },
};

/** The Propylaia's frame: centred on the Akropolis Ring at s 672, local +x uphill along the road,
 *  local -z north (the road's left). Inner column faces `clear / 2` either side of the centre line. */
export const PROPYLAIA = { x: -85.3, y: 49.6, z: -32.1, rot: -1.7461, s: 672, clear: 27, step: 1.8, halfW: 6.79 };

/** The kamara: the vaulted passage over the Helios Run at Asprochori (s 2210-2234). */
export const KAMARA = {
  x: -1100.5, y: 109.9, z: -348.1, rot: 1.6991, length: 24, opening: 25.4, rise: 6.8, springing: 4.2,
  arch: { half: 14.4, clear: 8.6, post: 1.7 },
};

/** The four marble lions on the Sacred Way before the Lion Leap's lip (r 1.5, 4 m tall). */
export const LIONS: { x: number; z: number }[] = [
  { x: 142.2, z: -37.9 }, { x: 142.2, z: -6.1 }, { x: 154.2, z: -37.9 }, { x: 154.2, z: -6.1 },
];

/** Mill Ridge's five windmill towers (r 3.4, 13 m with the cap), sails facing south. */
export const MILLS: { x: number; z: number }[] = [-805, -778, -751, -724, -697].map((x) => ({ x, z: -540 }));

/** Churches: the Balcony church and its bell tower, Asprochori's two small churches, Kato Poli's. */
export const CHURCHES: { id: string; x: number; y: number; z: number; r: number; h: number }[] = [
  { id: 'balcony', x: -1180, y: 111.3, z: -312, r: 9, h: 12 },
  { id: 'bell_tower', x: -1240, y: 111.1, z: -306, r: 2.9, h: 14 },
  { id: 'aspro_blue', x: -1330, y: 108.3, z: -372, r: 6.3, h: 8.4 },
  { id: 'aspro_terracotta', x: -1080, y: 110.5, z: -322, r: 6.3, h: 8.4 },
  { id: 'kato_poli', x: -170, y: 14.4, z: 322, r: 7, h: 12 },
];

/** Chapels: Skala hairpin 1, hairpin 2 and the cove. */
export const CHAPELS: { id: string; x: number; y: number; z: number; r: number; h: number }[] = [
  { id: 'hairpin1', x: -785, y: 32.9, z: -362, r: 5, h: 6 },
  { id: 'hairpin2', x: -445, y: 60.0, z: -410, r: 5, h: 6 },
  { id: 'cove', x: -1650, y: 80.2, z: -438, r: 4.3, h: 6 },
];

export const LIGHTHOUSE = { x: -2110, y: 50.6, z: -295, r: 3, h: 14 };

/** The palaestra: a 40 x 40 m court beside the Lykeion. */
export const PALAESTRA = { x: 550, z: 120, w: 40, d: 40 };

/** The Lion Arches viaduct (Akropolis Ring s 974.3-1152.3): pier stations along the road. */
export const VIADUCT = { from: 974.3, to: 1152.3, abutments: [[962, 976], [1148, 1160]] as [number, number][] };
export const VIADUCT_PIERS: number[] = Array.from({ length: 14 }, (_, k) => 984.3 + 12 * k);

/** Named places along the routes (metres along the road, Track.sAt), for views, crowds and tests. */
export const STATIONS = {
  'greece-helios': {
    start: 36, quaySteps: 470, oldPort: 760, hairpin1: 1154, hairpin2: 1438, millRidge: 1780, kamara: 2222,
    balcony: 2311, stairJump: 2410, icarusLip: 2664, icarusLand: 3052, finish: 3250,
  },
  'greece-akropolis': {
    start: 0, agora: 276, propylaia: 672, sacredWay: 820, lionLip: 946, lionLand: 1282, lykeion: 1500, digRamp: 1982,
  },
};

/** Circles where no tree grows and no house stands (CITY.md 7.6). */
export const SITE_MASKS: { x: number; z: number; r: number; why: string }[] = [
  { x: 62, z: 76, r: 42, why: 'Parthenon' },
  { x: -5, z: 6, r: 16, why: 'maiden temple' },
  { x: -85, z: -32, r: 30, why: 'Propylaia' },
  { x: 18, z: 206, r: 64, why: 'theatre' },
  { x: -96.75, z: 299, r: 26, why: 'stoa west' },
  { x: -50.25, z: 299, r: 26, why: 'stoa middle' },
  { x: -3.75, z: 299, r: 26, why: 'stoa east' },
  { x: 300, z: 304, r: 40, why: 'Agora dig' },
  { x: 550, z: 120, r: 30, why: 'palaestra' },
  { x: -1960, z: -258, r: 34, why: 'cape platform' },
  { x: KAMARA.x, z: KAMARA.z, r: 18, why: 'kamara' },
  { x: -266, z: 260, r: 9, why: 'grid chapel (seen from the start)' },
  ...CHURCHES.map((c) => ({ x: c.x, z: c.z, r: c.r + 3, why: `church ${c.id}` })),
  ...CHAPELS.map((c) => ({ x: c.x, z: c.z, r: c.r + 3, why: `chapel ${c.id}` })),
];

/** Inside any SITE_MASKS circle. */
export function inSiteMask(x: number, z: number) {
  for (const m of SITE_MASKS) if ((x - m.x) ** 2 + (z - m.z) ** 2 < m.r * m.r) return true;
  return false;
}
