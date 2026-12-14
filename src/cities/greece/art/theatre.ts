// The theatre site (CITY.md 7.2): the cavea on the terrain's THEATRE cone and its orchestra, the
// stage ruin (no higher than 2.5 m across its middle 36 m, its two Ionic fragments at the ends only)
// and the three-section stoa, each section's floor at the lowest ground under its footprint + 0.3 m
// on a stepped base whose skirt runs 1.5 m into the ground. Low drops the stoa's upper storey.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { QualityPreset } from '../../../render/quality';
import { THEATRE } from '../places';
import { CELL, Baker } from './geo';
import type { SiteDef } from './site';
import { theatre, stoa, ionicColumn, put, hash, PAL, setFlood, withCell, box, marble, T, mul, type TheatreSpec } from './orders';
import { gnd } from './east';

/** The cavea (LANDMARKS 3.4 on the terrain's cone): 22 tread bands of 2.1 m, a diazoma at r 36. */
export const CAVEA: TheatreSpec = {
  orchR: THEATRE.orchR, outerR: THEATRE.caveaR - 0.6, y: THEATRE.y, rake: THEATRE.rake, spread: THEATRE.spread,
  row: 2.1, diazoma: 36, wedges: 8,
};

/** The stoa (LANDMARKS 3.5): three sections of 46.5 x 18 m centred at these x, z 299, facing north. */
export const STOA = { x: [-96.75, -50.25, -3.75], z: 299, len: 46.5, depth: 18 };

/** The lowest and highest ground under a stoa section's footprint (sampled about every 2 m). */
export function stoaGround(k: number): { lo: number; hi: number } {
  const cx = STOA.x[k];
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i <= 24; i++) for (let j = 0; j <= 9; j++) {
    const h = gnd(cx - STOA.len / 2 + (STOA.len * i) / 24, STOA.z - STOA.depth / 2 + (STOA.depth * j) / 9);
    lo = Math.min(lo, h); hi = Math.max(hi, h);
  }
  return { lo, hi };
}

/** Each section's floor: the highest ground under its footprint + 0.3 m (decisions/p3.md: the
 *  ground rises about 3 m across each section, so the lowest + 0.3 would bury its east end). */
export const stoaFloors = () => STOA.x.map((_, k) => stoaGround(k).hi + 0.3);

/** The stage ruin (LANDMARKS 3.4 with CITY.md 7.2): orders.stageRuin with its tall fragments moved
 *  out to the ends. Foundations 48 x 7 m, a front course of blocks and stumps whose tops stay under
 *  2.5 m above the ground across the middle 36 m, and at each end two Ionic columns (5.2 m) under a
 *  beam (6.5 m), all beyond 18.5 m from the middle. Local frame as theatre(): x east, z south. */
export function stage(b: Baker, m: THREE.Matrix4, y: number, lod: 0 | 1 = 0) {
  const c = marble(PAL.poros, 41, 0.6, 0);
  const ox = m.elements[12], oz = m.elements[14];
  const cap = (x: number, z: number) => gnd(ox + x, oz + z) + 2.45;
  withCell(CELL.POROS, () => {
    box(b, 48, 1.4, 7, mul(m.clone(), T(0, y - 0.6, 20)), c);
    for (let x = -21; x <= 21; x += 6) {
      const top = Math.min(y + 0.8 + 0.8 + hash(x, 3) * 1.3, cap(x, 17));
      if (top > y + 0.9) box(b, 5.6, top - (y + 0.8), 1.1, mul(m.clone(), T(x, y + 0.8, 17)), c);
    }
    for (let k = 0; k < 10; k++) {
      const x = -16.2 + k * 3.6;
      const top = Math.min(y + 0.8 + 0.6 + 1.8 * hash(k, 9), cap(x, 16));
      const h = top - (y + 0.8);
      if (h > 0.2) put(b, new THREE.CylinderGeometry(0.27, 0.29, h, lod ? 6 : 10, 1).translate(x, y + 0.8 + h / 2, 16), c, m);
    }
    for (const e of [-1, 1]) {
      for (const x of [19.2, 22.8]) ionicColumn(b, mul(m.clone(), T(e * x, y + 0.8, 16)), 5.2, 0.55, c, lod);
      box(b, 4.6, 0.7, 1.0, mul(m.clone(), T(e * 21, y + 6.0, 16)), c, false);
    }
  }, 2.4);
}

function build(lod: 0 | 1, b: Baker, _track: Track, preset: QualityPreset) {
  const low = preset.name === 'low';
  const m = new THREE.Matrix4().makeTranslation(THEATRE.x, 0, THEATRE.z);
  // the cavea and orchestra, floodlit a little at night
  setFlood({ x: THEATRE.x, z: THEATRE.z, y0: THEATRE.y, y1: THEATRE.y + 22, strength: 0.3 });
  theatre(b, m, CAVEA, lod);
  setFlood(null);
  // the stage ruin, its foundations on the orchestra's level
  stage(b, m, THEATRE.y, lod);
  // the stoa: the builder's sections stand at local x -46.75, -0.25, 46.25 and take the level of the
  // paving's top - 0.2; each sits on a stepped podium reaching 1.5 m below its lowest ground
  // baked apart and recoloured (stoaPale) so it reads as pale marble in the warm dawn light
  const sb = new Baker();
  const floors = stoaFloors();
  const sm = new THREE.Matrix4().makeTranslation(STOA.x[1] + 0.25, 0, STOA.z);
  stoa(sb, sm, floors.map((f) => f - 0.2), lod, !low);
  const c = marble('#d9caae', 57, 0.6, 0);
  withCell(CELL.POROS, () => {
    floors.forEach((f, k) => {
      const { lo } = stoaGround(k);
      box(sb, STOA.len + 1.4, f - 0.25 - (lo - 1.5), STOA.depth + 1.4, mul(new THREE.Matrix4(), T(STOA.x[k], lo - 1.5, STOA.z)), c);
    });
  }, 2.4);
  const g = sb.geometry();
  stoaPale(g);
  b.append(g);
  g.dispose();
}

/** The stoa's roof tile, weathered pale grey (THREE.Color holds it linear). */
const TILE_PALE = new THREE.Color('#b9afa6');

/** The stoa's look on the Theatre Straight (decisions/p4.md): its warm poros turned to a pale, cool
 *  marble (mostly greyed, lifted, ashlar joints dropped), its terracotta roof to a paler, greyer
 *  tile. Dark insets keep. */
export function stoaPale(g: THREE.BufferGeometry) {
  const col = g.getAttribute('color') as THREE.BufferAttribute, cell = g.getAttribute('aCell') as THREE.BufferAttribute;
  for (let i = 0; i < col.count; i++) {
    const r = col.getX(i), gg = col.getY(i), bl = col.getZ(i);
    const l = 0.2126 * r + 0.7152 * gg + 0.0722 * bl;
    if (cell.getX(i) === CELL.TILES) {
      // terracotta to a weathered pale grey tile: the lip of each course (l 0.17) to TILE_PALE,
      // the shadowed rows darker in proportion
      const f = Math.min(1.2, l / 0.17);
      col.setXYZ(i, 0.1 * r + 0.9 * TILE_PALE.r * f, 0.1 * gg + 0.9 * TILE_PALE.g * f, 0.1 * bl + 0.9 * TILE_PALE.b * f);
    } else if (l > 0.25) {
      // stone: most of the way to a cool grey-white, a little lighter (linear colour)
      const k = 0.92, lift = 1.16;
      // its ashlar's dark joints read as brick under the dawn light: smooth marble instead
      if (cell.getX(i) === CELL.ASHLAR) cell.setX(i, CELL.MARBLE);
      col.setXYZ(i, Math.min(1, (r + (l - r) * k) * lift * 0.985), Math.min(1, (gg + (l - gg) * k) * lift), Math.min(1, (bl + (l - bl) * k) * lift * 1.03));
    }
  }
  col.needsUpdate = true;
  cell.needsUpdate = true;
}

export const THEATRE_SITE: SiteDef = { id: 'theatre', build };
