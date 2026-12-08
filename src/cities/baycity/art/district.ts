// The bay city's districts (CITY.md section 3.4): one merged mesh per material per level of
// detail, one level visible at a time. The level is picked from the camera's distance to the
// district's bounding sphere every 0.25 s, with 8 m of hysteresis; nothing is built or freed while
// switching.

import * as THREE from 'three';
import type { QualityName } from '../../../core/save';
import type { QualityPreset } from '../../../render/quality';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { solid, cut, cutDepth } from './materials';

export interface DistrictDef {
  name: string;
  centre: [number, number, number];
  radius: number;
  /** L0, L1 (and an optional L2) */
  lods: { solid?: THREE.BufferGeometry; cut?: THREE.BufferGeometry }[];
  /** switch distances: L0 within near[0], L1 within near[1]...; beyond the last, hidden */
  near(p: QualityPreset): number[];
  shadows: 'near' | 'never';
}

/** The near band by preset (m); D1 is the preset's sceneryDistance. */
export const D0: Record<QualityName, number> = { low: 90, medium: 160, high: 240, ultra: 320 };

export interface DistrictExtra extends CityExtra {
  /** -1 hidden, 0 = L0, 1 = L1... */
  level: number;
}

export const HYSTERESIS = 8;

/** The level for distance d given the switch distances and the current level (-1 hidden):
 *  a level is left only 8 m past its edge, and entered only 8 m inside it. */
export function lodLevel(d: number, near: number[], current: number): number {
  const n = near.length;
  let lvl = current < 0 || current >= n ? n : current;
  while (lvl > 0 && d < near[lvl - 1] - HYSTERESIS) lvl--;
  while (lvl < n && d > near[lvl] + HYSTERESIS) lvl++;
  return lvl >= n ? -1 : lvl;
}

const _cam = new THREE.Vector3();

/** A district: its meshes (one per material per level) and the extra that switches them. */
export function district(def: DistrictDef, ctx: ExtrasContext): DistrictExtra {
  const group = new THREE.Group();
  group.name = 'bay-district-' + def.name;
  const levels: THREE.Mesh[][] = [];
  def.lods.forEach((l, i) => {
    const meshes: THREE.Mesh[] = [];
    for (const [geo, mat] of [[l.solid, solid()], [l.cut, cut()]] as const) {
      if (!geo) continue;
      const m = new THREE.Mesh(geo, mat);
      m.name = `${def.name}-L${i}-${mat === solid() ? 'solid' : 'cut'}`;
      m.matrixAutoUpdate = false;
      m.receiveShadow = ctx.shadows;
      m.castShadow = ctx.shadows && def.shadows === 'near' && i === 0;
      m.visible = false;
      if (mat === cut()) m.customDepthMaterial = cutDepth();
      group.add(m);
      meshes.push(m);
    }
    levels.push(meshes);
  });
  const near = def.near(ctx.preset);
  const cx = def.centre[0], cy = def.centre[1], cz = def.centre[2];
  let next = 0;
  const show = (lvl: number) => {
    for (let i = 0; i < levels.length; i++) for (const m of levels[i]) m.visible = i === lvl;
  };
  const ex: DistrictExtra = {
    object: group,
    level: -2,
    update(time: number, _atm, camera: THREE.Camera) {
      if (time < next && ex.level !== -2) return;
      next = time + 0.25;
      camera.getWorldPosition(_cam);
      const d = Math.max(0, Math.hypot(_cam.x - cx, _cam.y - cy, _cam.z - cz) - def.radius);
      const lvl = ex.level === -2 ? lodLevel(d, near, -1) : lodLevel(d, near, ex.level);
      if (lvl !== ex.level) { ex.level = lvl; show(lvl); }
    },
    setShadows(on: boolean) {
      levels.forEach((ms, i) => { for (const m of ms) { m.receiveShadow = on; m.castShadow = on && def.shadows === 'near' && i === 0; } });
    },
    dispose() {
      for (const l of def.lods) { l.solid?.dispose(); l.cut?.dispose(); }
    },
  };
  return ex;
}
