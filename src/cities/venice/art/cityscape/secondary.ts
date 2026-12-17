// The secondary buildings (CITY.md §8.1; package P4a): one ArchPiece per LM tag, built in its box's
// local frame (recipes.ts) and placed by one instance at the box's centre on its ground; the Porta di
// Terra's towers (with their TV bands) and their cable.

import * as THREE from 'three';
import type { CityExtra } from '../../../artTypes';
import type { ArchPiece, BuildCtx, FloodDef } from '../contract';
import { Kit, toGeometry, lathe, cone, sbox } from '../core/kit';
import { LM, MAINLAND_Y, PT_CABLE, QUAY_Y, WATER_Y } from '../../places';
import type { Track } from '../../../../world/track';
import {
  molo, giardini, riva, marinai, pendente, darsena, lorenzo, pescheria, eastBank, westBank, zattere,
  squero, mattoni, dorata, sanPolo, villa, grandstand, station, faro, portaTower, PT_H,
} from './recipes';
import { cableSpan } from './cable';

export interface Secondary {
  /** the piece's name: its LM tag */
  tag: string;
  /** the LM boxes its LOD0 must fit (MW: the block and its arcade strip) */
  boxes: string[];
  /** world origin of the local frame */
  x: number; z: number; y: number;
  build: (lod: number) => Kit;
  shadow: 'lod1' | 'lod2' | 'none';
  skyline?: boolean;
  flood?: FloodDef;
}

// No flood rows here: only CITY.md §11.5's monuments are floodlit (landmarks, P3). A floodlit
// secondary building read as daylit next to its moonlit neighbours (the Chiesa della Riva on the circuit).
const on = (tag: string, y = QUAY_Y) => ({ x: LM[tag].x, z: LM[tag].z, y });

export const SECONDARY: Secondary[] = [
  { tag: 'MW', boxes: ['MW', 'MW-arcade'], x: -206, z: 78, y: QUAY_Y, build: molo, shadow: 'lod2' },
  { tag: 'GR', boxes: ['GR'], ...on('GR'), build: giardini, shadow: 'lod2' },
  { tag: 'RE', boxes: ['RE'], ...on('RE'), build: riva, shadow: 'lod2' },
  { tag: 'ZA', boxes: ['ZA'], ...on('ZA'), build: marinai, shadow: 'lod2', skyline: true },
  { tag: 'LT', boxes: ['LT'], ...on('LT'), build: pendente, shadow: 'lod2', skyline: true },
  { tag: 'AS', boxes: ['AS'], ...on('AS', WATER_Y), build: darsena, shadow: 'lod2' },
  { tag: 'SL', boxes: ['SL'], ...on('SL'), build: lorenzo, shadow: 'lod2' },
  { tag: 'MK', boxes: ['MK'], ...on('MK'), build: pescheria, shadow: 'lod2' },
  { tag: 'GE', boxes: ['GE'], ...on('GE'), build: eastBank, shadow: 'lod2' },
  { tag: 'GW', boxes: ['GW'], ...on('GW'), build: westBank, shadow: 'lod2' },
  { tag: 'ZT', boxes: ['ZT'], ...on('ZT'), build: zattere, shadow: 'lod2' },
  { tag: 'CR', boxes: ['CR'], ...on('CR'), build: squero, shadow: 'lod2' },
  { tag: 'FR', boxes: ['FR'], ...on('FR'), build: mattoni, shadow: 'lod2', skyline: true },
  { tag: 'CD', boxes: ['CD'], ...on('CD'), build: dorata, shadow: 'lod2' },
  { tag: 'SP', boxes: ['SP'], ...on('SP'), build: sanPolo, shadow: 'lod2' },
  { tag: 'VI', boxes: ['VI'], ...on('VI', MAINLAND_Y), build: villa, shadow: 'lod2' },
  { tag: 'GS', boxes: ['GS'], ...on('GS', MAINLAND_Y), build: grandstand, shadow: 'lod2' },
  { tag: 'RS', boxes: ['RS'], ...on('RS'), build: station, shadow: 'lod2' },
  { tag: 'IF', boxes: ['IF'], ...on('IF'), build: faro, shadow: 'lod2' },
  { tag: 'PT1', boxes: ['PT1'], ...on('PT1'), build: portaTower, shadow: 'lod2' },
  { tag: 'PT2', boxes: ['PT2'], ...on('PT2'), build: portaTower, shadow: 'lod2' },
];

/** One secondary building as an ArchPiece. */
export function secondaryPiece(s: Secondary): ArchPiece {
  return {
    name: s.tag, kind: 'building',
    lods: [toGeometry(s.build(0)), toGeometry(s.build(1)), toGeometry(s.build(2))],
    instances: [{ matrix: new THREE.Matrix4().makeTranslation(s.x, s.y, s.z), ...(s.flood ? { flood: s.flood } : {}) }],
    shadow: s.shadow, skyline: s.skyline ?? false,
  };
}

/** The cable's geometry (world, minus `o`): two thin vertical strips facing either way along the
 *  road, and the 5 lanterns (hanger, lamp glass, iron cap). lod 1 drops the lanterns' caps. */
export function cableKit(track: Track, o: THREE.Vector3, lod: number): Kit {
  const sp = cableSpan(track);
  const k = new Kit('PT-cable');
  const hw = 0.06;
  for (const side of [1, -1]) {
    const pos: number[] = [], uv: number[] = [];
    for (let i = 0; i + 1 < sp.pts.length; i++) {
      const [x0, y0, z0] = sp.pts[i], [x1, y1, z1] = sp.pts[i + 1];
      const a = [x0 - o.x + side * 0.02, y0 - o.y - hw, z0 - o.z], b = [x1 - o.x + side * 0.02, y1 - o.y - hw, z1 - o.z];
      const c = [b[0], b[1] + 2 * hw, b[2]], d = [a[0], a[1] + 2 * hw, a[2]];
      // facing +x for side 1, -x for side -1 (the strip runs along z)
      const quad = side > 0 ? [a, c, b, a, d, c] : [a, b, c, a, c, d];
      for (const p of quad) { pos.push(p[0], p[1], p[2]); uv.push(p[2], p[1]); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    k.add(g, 'SW_IRON');
  }
  for (const [x, y, z] of sp.lanterns) {
    const lx = x - o.x, ly = y - o.y, lz = z - o.z;
    k.add(sbox(0.05, 0.45, 0.05, lx, ly + 0.3, lz), 'SW_IRON');
    k.add(lathe([[0.12, 0], [0.24, 0.2], [0.05, 0.7]], 4, lx, ly - 0.35, lz), 'SW_LAMP');
    if (lod === 0) k.add(cone(0.3, 0.25, 4, lx, ly + 0.25, lz), 'SW_IRON');
  }
  return k;
}

/** The cable as an ArchPiece (no LOD2: it vanishes beyond the scenery distance). */
export function cablePiece(track: Track): ArchPiece {
  const o = new THREE.Vector3((PT_CABLE.a[0] + PT_CABLE.b[0]) / 2, QUAY_Y, (PT_CABLE.a[1] + PT_CABLE.b[1]) / 2);
  return {
    name: 'PT-cable', kind: 'building',
    lods: [toGeometry(cableKit(track, o, 0)), toGeometry(cableKit(track, o, 1))],
    instances: [{ matrix: new THREE.Matrix4().makeTranslation(o.x, o.y, o.z) }],
    shadow: 'none',
  };
}

/** Every secondary building, the cable and the towers' TV bands. */
export function buildSecondary(ctx: BuildCtx): CityExtra[] {
  for (const s of SECONDARY) ctx.addPiece(secondaryPiece(s));
  ctx.addPiece(cablePiece(ctx.track));
  ctx.addBands(['PT1', 'PT2'].map((t) => ({ x: LM[t].x, z: LM[t].z, r: 7, y0: QUAY_Y - 1, y1: QUAY_Y + PT_H })));
  return [];
}
