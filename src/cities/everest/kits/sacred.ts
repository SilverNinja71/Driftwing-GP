// Everest's sacred sites: the gompa, chortens, mani walls, prayer wheels and darchors (CITY.md 8,
// LANDMARKS 5-6, 10.4, 11). Pure TS: the placer, check-world and the tests read the same spots that
// art/sacred.ts draws, so a landmark never stands where its check-only prop doesn't.
//
// Every sacred site stands on the driver's right of every route that passes within 60 m (the kora),
// behind the walls, never in a glide band or a ramp's flight, never a ramp (CITY.md 8.3). The P4 test
// block checks it against the built tracks.

import type { Track } from '../../../world/track';
import type { FixedProp, PropWant } from '../../types';
import { LM } from '../places';

/** Every kind this group places: check-only (its zone draws it; buildProps draws nothing). */
export const SACRED_KINDS: string[] = ['gompa', 'wheel-bay', 'compound-wall', 'darchor', 'white-chorten', 'chorten', 'mani-module', 'flag-pole'];

/** Footprint radius and height (m) of each kind (at scale 1). */
export const SIZES: Record<string, { radius: number; height: number }> = {
  gompa: { radius: 30, height: 24.5 },
  'wheel-bay': { radius: 3.3, height: 3.9 },
  'compound-wall': { radius: 3, height: 2.2 },
  darchor: { radius: 1.5, height: 12.8 },
  'white-chorten': { radius: 7.5, height: 19 },
  chorten: { radius: 3, height: 8.9 },
  'mani-module': { radius: 4.2, height: 2.1 },
  'flag-pole': { radius: 1, height: 12 },
};

/** Which merged zone draws a site. */
export type SacredZone = 'start' | 'pilgrim' | 'glacier' | 'stairs' | 'north' | 'west';

/** One sacred site: its kind, centre, yaw (FixedProp.rot), scale and zone. Darchors carry their
 *  mast's height in `mast`. */
export interface SacredSite {
  kind: string;
  x: number;
  z: number;
  rot: number;
  scale?: number;
  mast?: number;
  zone: SacredZone;
}

const PI = Math.PI;

/** The compound wall's two runs at x 20 (the gate gap at z 14-25). */
export const COMPOUND_WALL: [number, number][] = [[-8, 14], [25, 80]];
export const COMPOUND_X = 20;

/** The colonnade's 7 bays at x 18, facing the road (−x): 3 north of the gate, 4 south of it. */
export const COLONNADE_Z = [-1, 5, 11, 31, 41, 51, 61];
export const COLONNADE_X = 18;

/** The Pilgrims' Straight mani wall: 31 modules at x 19.5, z −154 to −394, end chortens at −146 and −402. */
export const MANI_X = 19.5;
export const MANI_Z = Array.from({ length: 31 }, (_, i) => -154 - i * 8);

/** The Mani Sweep (the circuit's run into its R81 bend round (−0.3, −570.7)): 4 sections of 5
 *  modules 20.5 m right of the base-camp circuit's centreline, laid along its built track: three on
 *  the straight at x −60.3 (s 1290-1440) and one round the bend's outside (s 1460-1500), each with a
 *  small chorten before it and one after the last. The bend's far half is left bare: the sprint runs
 *  past it northbound with it on the left (CITY.md 8.3's kora rule). [x, z, rot]. */
export const MANI_SWEEP: [number, number, number][] = [
  ...[-726, -718, -710, -702, -694].map((z): [number, number, number] => [-80.8, z, -1.57]),
  ...[-673, -665, -657, -649, -641].map((z): [number, number, number] => [-80.8, z, -1.57]),
  [-80.8, -623.26, -1.57], [-80.8, -615.26, -1.57], [-80.8, -607.26, -1.57], [-80.82, -599.26, -1.57], [-80.84, -591.26, -1.57],
  [-80.79, -570.26, -1.55], [-80.4, -562.28, -1.48], [-79.13, -554.38, -1.37], [-77.13, -546.64, -1.27], [-74.37, -539.14, -1.17],
];
export const MANI_SWEEP_CHORTENS: [number, number][] = [[-80.8, -735.5], [-80.8, -683.5], [-80.8, -630.51], [-80.85, -577.51], [-67.91, -527.02]];

/** The two small chortens beside the gompa's path, on the walker's right going in. */
export const PATH_CHORTENS: [number, number][] = [[24.2, 27.1], [30.2, 32.9]];

/** The climb's chortens: landmark, zone and yaw (facing the sprint's nearest road point). The rift
 *  head's chorten stays unbuilt: a Tier-2 cut (CITY.md 15, the critic's cuts). */
export const CLIMB_CHORTENS: ['snoutChorten' | 'hairpinChorten1' | 'hairpinChorten2', SacredZone, number, number][] = [
  // 2 m south of the landmark's spot, so it stands 60 m from the Serac Kicker's lip (CITY.md 8.3)
  ['snoutChorten', 'glacier', PI / 2 + 0.4, -2],
  ['hairpinChorten1', 'stairs', PI / 2 + 0.05, 0],
  ['hairpinChorten2', 'stairs', PI / 2 + 0.03, 0],
];

let sites: SacredSite[] | null = null;

/** Every sacred site in the city (built once). */
export function sacredSites(): SacredSite[] {
  if (sites) return sites;
  const s: SacredSite[] = [];
  // the start: the gompa (its front, stair and gate porch face −x, the road), its wall, colonnade and mast
  s.push({ kind: 'gompa', x: LM.gompa.x, z: LM.gompa.z, rot: 0, zone: 'start' });
  for (const [z0, z1] of COMPOUND_WALL) {
    const n = Math.max(1, Math.round((z1 - z0) / 5.5));
    for (let i = 0; i < n; i++) s.push({ kind: 'compound-wall', x: COMPOUND_X, z: z0 + ((i + 0.5) * (z1 - z0)) / n, rot: PI / 2, zone: 'start' });
  }
  for (const z of COLONNADE_Z) s.push({ kind: 'wheel-bay', x: COLONNADE_X, z, rot: PI / 2, zone: 'start' });
  s.push({ kind: 'darchor', x: LM.darchorCompound.x, z: LM.darchorCompound.z, rot: 0, mast: 12, zone: 'start' });
  for (const [x, z] of PATH_CHORTENS) s.push({ kind: 'chorten', x, z, rot: PI / 2, scale: 0.35, zone: 'start' });
  // the pilgrims' way: the White Chorten, the mani wall and its end chortens, Chorten Corner and its pole
  s.push({ kind: 'white-chorten', x: LM.whiteChorten.x, z: LM.whiteChorten.z, rot: 0, zone: 'pilgrim' });
  for (const z of MANI_Z) s.push({ kind: 'mani-module', x: MANI_X, z, rot: PI / 2, zone: 'pilgrim' });
  for (const z of [-146, -402]) s.push({ kind: 'chorten', x: MANI_X, z, rot: PI / 2, scale: 0.35, zone: 'pilgrim' });
  s.push({ kind: 'chorten', x: LM.chortenCorner.x, z: LM.chortenCorner.z, rot: PI / 2, scale: 1, zone: 'pilgrim' });
  s.push({ kind: 'flag-pole', x: LM.chortenCornerPole.x, z: LM.chortenCornerPole.z, rot: 0, zone: 'pilgrim' });
  // the circuit's Mani Sweep
  for (const [x, z, rot] of MANI_SWEEP) s.push({ kind: 'mani-module', x, z, rot, zone: 'west' });
  for (const [x, z] of MANI_SWEEP_CHORTENS) s.push({ kind: 'chorten', x, z, rot: 0, scale: 0.35, zone: 'west' });
  // the climb's three Tier-1 chortens (LANDMARKS 13): the snout's, and one at each Stairs hairpin,
  // 21-48 m right of the sprint, their fronts turned to the road (rot = PI/2 - the bearing road -> site)
  for (const [k, zone, rot, dz] of CLIMB_CHORTENS) s.push({ kind: 'chorten', x: LM[k].x, z: LM[k].z + dz, rot, scale: 0.9, zone });
  // the Roof Col's darchor (16 m)
  s.push({ kind: 'darchor', x: LM.darchorCol.x, z: LM.darchorCol.z, rot: 0, mast: 16, zone: 'north' });
  return (sites = s);
}

/** A site as a check-only fixed prop (its size comes from SIZES times its scale). */
export function siteProp(site: { kind: string; x: number; z: number; rot: number; scale?: number; mast?: number }): FixedProp {
  const f: FixedProp = { kind: site.kind, x: site.x, z: site.z, rot: site.rot };
  if (site.scale !== undefined) f.scale = site.scale;
  if (site.mast !== undefined) f.height = site.mast + 0.8;
  return f;
}

/** The group's props at exact spots. */
export function sacredFixed(track: Track): FixedProp[] {
  void track;
  return sacredSites().map(siteProp);
}

/** Props the placer searches for. */
export function wants(track: Track): PropWant[] {
  void track;
  return [];
}
