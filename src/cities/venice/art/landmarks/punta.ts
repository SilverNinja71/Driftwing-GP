// The Punta and across the water (CITY.md §7: SA, DT, DO, SG, GU). Package P3b's file; the
// landmarks module's index calls buildPunta. Each tag is one ArchPiece placed from its LM box (GU
// is two: Il Voto 'GU' and the mill 'GU-mill', 550 m apart, one per LM box, so each sits in its own
// cell). The Torre del Globo's sail vane is the one mover: a small mesh in the atlas material that
// swings with the wind.

import * as THREE from 'three';
import type { ArchPiece, BuildCtx, FloodDef, Preset } from '../contract';
import type { CityExtra } from '../../../artTypes';
import type { BandLike } from '../../../../game/tvCams';
import { toGeometry, type Kit } from '../core/kit';
import { LM, QUAY_Y } from '../../places';
import { bonaccia, globo, globoVane, granaio, isola, magazzini, voto, VANE_Y } from './punta-recipes';

export { GLOBE } from './punta-recipes';

/** Where each piece's local origin stands in plan, its yaw, and (for the two Palladian fronts) the
 *  local z its frontmost part is moved to: the facade line (CITY.md §7, LANDMARKS V6). */
interface Place { x: number; z: number; yaw?: number; front?: number }

export const PUNTA_PLACES: Record<string, Place> = {
  SA: { x: -437, z: 105 }, // the octagon's centre (V3); main front east
  DT: { x: LM.DT.x, z: LM.DT.z },
  DO: { x: LM.DO.x, z: LM.DO.z },
  SG: { x: 150, z: 430, front: 402 - 430 }, // origin (150, 430), facade at z 402
  GU: { x: -600, z: 420, front: 395 - 420 }, // origin (-600, 420), facade at z 395
  'GU-mill': { x: LM['GU-mill'].x, z: LM['GU-mill'].z },
};

/** Monument uplights (CITY.md §11.5, ATMOSPHERE §9.5): heights above the piece's ground. */
const FLOOD: Record<string, FloodDef> = {
  SA: { colour: '#ffe8c8', strength: 0.9, y0: 21, y1: 48, falloff: 6 },
  DT: { colour: '#ffd36a', strength: 2.2, y0: 0, y1: 25.6, falloff: 2 }, // only floodable cells (the Istrian) take it
  SG: { colour: '#fff0d8', strength: 0.9, y0: 0, y1: 31, falloff: 6 },
};

const RECIPES: Record<string, (lod: number) => Kit> = {
  SA: bonaccia, DT: globo, DO: (lod) => magazzini(lod, LM.DO.w, LM.DO.d), SG: isola, GU: voto, 'GU-mill': granaio,
};
/** The tags P3b adds, in build order. */
export const PUNTA_TAGS = Object.keys(RECIPES);
const SKYLINE = new Set(['SA', 'DT', 'SG', 'GU', 'GU-mill']);

/** The scenery distance per preset (CITY.md §6.3): the vane is drawn to it, the skyline beyond. */
const SCENERY: Record<Preset, number> = { low: 380, medium: 650, high: 850, ultra: 1100 };

/** The three LOD kits of a tag in its local frame, a Palladian front moved onto its facade line. */
export function puntaKits(tag: string): [Kit, Kit, Kit] {
  const make = RECIPES[tag];
  const kits: [Kit, Kit, Kit] = [make(0), make(1), make(2)];
  const front = PUNTA_PLACES[tag].front;
  if (front !== undefined) {
    const m = new THREE.Matrix4().makeTranslation(0, 0, front - kits[0].bbox().lo[2]);
    for (const k of kits) k.apply(m);
  }
  return kits;
}

/** The world matrix of a tag's instance: its place, on the quay. */
export function puntaMatrix(tag: string): THREE.Matrix4 {
  const p = PUNTA_PLACES[tag];
  return new THREE.Matrix4().makeRotationY(p.yaw ?? 0).setPosition(p.x, QUAY_Y, p.z);
}

/** The Torre del Globo's TV band: the tower and its globe. */
export function puntaBands(): BandLike[] {
  const b = LM.DT;
  return [{ x: b.x, z: b.z, r: Math.hypot(b.w, b.d) / 2, y0: QUAY_Y, y1: QUAY_Y + b.h }];
}

export function buildPunta(ctx: BuildCtx): CityExtra[] {
  for (const tag of PUNTA_TAGS) {
    const [k0, k1, k2] = puntaKits(tag);
    const flood = FLOOD[tag];
    const piece: ArchPiece = {
      name: tag,
      kind: 'hero',
      lods: [toGeometry(k0), toGeometry(k1), toGeometry(k2)],
      instances: [{ matrix: puntaMatrix(tag), ...(flood ? { flood } : {}) }],
      shadow: tag === 'DT' ? 'lod2' : 'none',
      skyline: SKYLINE.has(tag),
    };
    ctx.addPiece(piece);
  }
  ctx.addBands(puntaBands());
  return [vaneExtra(ctx)];
}

/** The sail the gilded figure on the globe holds: it swings round with the wind, and is drawn as far
 *  as the scenery distance (the skyline's LOD2 carries a fixed card beyond). */
function vaneExtra(ctx: BuildCtx): CityExtra {
  const geo = toGeometry(globoVane());
  const mesh = new THREE.Mesh(geo, ctx.material);
  mesh.name = 'venice-dt-vane';
  const px = PUNTA_PLACES.DT.x, py = QUAY_Y + VANE_Y, pz = PUNTA_PLACES.DT.z;
  mesh.position.set(px, py, pz);
  mesh.rotation.set(0, 0.4, 0);
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  const far2 = (SCENERY[ctx.preset] ?? 650) ** 2;
  const wind = ctx.uniforms.wind;
  let yaw = 0.4;
  return {
    object: mesh,
    update(time, _atm, camera) {
      const c = camera.position;
      const dx = c.x - px, dy = c.y - py, dz = c.z - pz;
      mesh.visible = dx * dx + dy * dy + dz * dz < far2;
      if (!mesh.visible) return;
      // a slow veer, with gusts that swing it further and faster the stronger the wind
      const w = Math.max(0, Math.min(1, wind.value));
      const target = 0.4 + 0.9 * Math.sin(time * 0.05) + w * 0.6 * Math.sin(time * 0.9 + 2 * Math.sin(time * 0.31));
      yaw += (target - yaw) * Math.min(1, 0.02 + w * 0.08);
      mesh.rotation.y = yaw;
      mesh.updateMatrix();
    },
    dispose() { geo.dispose(); },
  };
}
