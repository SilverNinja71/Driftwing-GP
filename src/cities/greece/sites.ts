// Invisible check entries that stand in for the landmark sites' footprints (CITY.md 7.6), so the
// prop placer, check-world and the tree pick can see the sites, plus the four marble lions on the
// Sacred Way (CITY.md 6.1). buildProps skips CHECK_KINDS. Pure TS (no three.js).

import type { Track } from '../../world/track';
import type { FixedProp } from '../types';
import { LIONS, PROPYLAIA } from './places';
import { roadTrack } from './roadGrid';

export const CHECK_KINDS = [
  'chk_parthenon', 'chk_maiden', 'chk_stoa', 'chk_cavea', 'chk_stage', 'chk_dig', 'chk_palaestra', 'chk_temple',
  'chk_propylaia', 'chk_picture', 'chk_nike',
] as const;

/** The Propylaia check: an arch whose posts stand 20 m either side of the circuit's centre line. */
export const PROPYLAIA_CHECK = { half: 20.0, clear: 15, post: 6.5 };

export const CHECK_SIZES: Record<string, { radius: number; height: number }> = {
  chk_parthenon: { radius: 38, height: 22 },
  chk_maiden: { radius: 12.8, height: 13 },
  chk_stoa: { radius: 9, height: 15 },
  chk_cavea: { radius: 34, height: 4 },
  chk_stage: { radius: 3.5, height: 6.5 },
  chk_dig: { radius: 15, height: 3 },
  chk_palaestra: { radius: 29, height: 6 },
  chk_temple: { radius: 28, height: 12 },
  chk_propylaia: { radius: PROPYLAIA_CHECK.half + PROPYLAIA_CHECK.post, height: 15 },
  chk_picture: { radius: 5.3, height: 9 },
  chk_nike: { radius: 6, height: 13 },
  lion: { radius: 1.5, height: 4 },
};

/** A point `along` metres down the circuit from s 672 and `lat` metres to its right (CITY.md 7.6's
 *  "Propylaia local" offsets). */
function propylaiaLocal(along: number, lat: number) {
  const t = roadTrack('greece-akropolis');
  const i = Math.round(PROPYLAIA.s / t.ds) % t.n;
  return { x: t.x[i] + t.tx[i] * along + t.rx[i] * lat, z: t.z[i] + t.tz[i] * along + t.rz[i] * lat };
}

/** The check entries and the lions: the same list on both routes. */
export function siteChecks(_track: Track): FixedProp[] {
  const out: FixedProp[] = [
    { kind: 'chk_parthenon', x: 62, z: 76, rot: 0 },
    { kind: 'chk_maiden', x: -5, z: 6, rot: 0 },
    { kind: 'chk_stoa', x: -96.75, z: 299, rot: 0 },
    { kind: 'chk_stoa', x: -50.25, z: 299, rot: 0 },
    { kind: 'chk_stoa', x: -3.75, z: 299, rot: 0 },
    { kind: 'chk_cavea', x: 18, z: 176, rot: 0 },
    { kind: 'chk_stage', x: 18, z: 225.5, rot: 0 },
    { kind: 'chk_dig', x: 280, z: 306, rot: 0 },
    { kind: 'chk_dig', x: 300, z: 306, rot: 0 },
    { kind: 'chk_dig', x: 320, z: 306, rot: 0 },
    { kind: 'chk_palaestra', x: 550, z: 120, rot: 0 },
    { kind: 'chk_temple', x: -1960, z: -258, rot: 0 },
    {
      kind: 'chk_propylaia', x: PROPYLAIA.x, z: PROPYLAIA.z, y: PROPYLAIA.y, rot: PROPYLAIA.rot,
      arch: { ...PROPYLAIA_CHECK },
    },
  ];
  for (const [kind, along, lat] of [['chk_picture', -14.5, -20.8], ['chk_picture', -7.5, -20.8], ['chk_nike', -26, 21.5], ['chk_nike', -18, 21.5]] as const) {
    const p = propylaiaLocal(along, lat);
    out.push({ kind, x: p.x, z: p.z, rot: PROPYLAIA.rot });
  }
  // the lions face the road: the north pair looks south, the south pair north
  for (const l of LIONS) out.push({ kind: 'lion', x: l.x, z: l.z, rot: l.z < -22 ? 0 : Math.PI });
  return out;
}
