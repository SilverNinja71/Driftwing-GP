// The site LOD manager (CITY.md 3.3): every landmark site builds both detail levels once, at load,
// with a Baker, into meshes in the one material. Each frame the camera's distance to the site's
// circle (places.SITES) picks LOD0 or LOD1, with 10 % hysteresis; Low draws LOD1 everywhere. One
// LOD1 copy per site casts shadows on the scenery shadow layer when shadows are on (not on Low).

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { QualityPreset } from '../../../render/quality';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import type { BandLike } from '../../../game/tvCams';
import { SITES, type SiteId } from '../places';
import { Baker } from './geo';
import { greekMaterial, GR_U } from './material';

export interface SiteDef {
  id: SiteId;
  build(lod: 0 | 1, b: Baker, track: Track, preset: QualityPreset): void;
  /** blockers for the TV cameras: one per tall building (CITY.md 3.3) */
  bands?: BandLike[];
}

/** The LOD choice with 10 % hysteresis: near (LOD0) once within the reach, far again only past 1.1 x
 *  the reach; never near on Low. `d` is the camera's distance to the site's circle. */
export function lodNear(wasNear: boolean, d: number, reach: number, low: boolean): boolean {
  return !low && (wasNear ? d < reach * 1.1 : d < reach);
}

/** LOD0's reach for a site on a preset (Low: 0, LOD1 everywhere). */
export function lodReach(id: SiteId, preset: string): number {
  const l = SITES[id].lod0;
  return preset === 'ultra' ? l.ultra : preset === 'high' ? l.high : preset === 'low' ? 0 : l.medium;
}

/** The layer the sun's shadow camera also renders (world/scenery.ts SCENERY_SHADOW_LAYER). */
const SHADOW_LAYER = 7;

interface Built { id: SiteId; lod: (THREE.Mesh | null)[]; shadow: THREE.Mesh | null; near: boolean }

export function siteExtra(sites: SiteDef[], track: Track, ctx: ExtrasContext): CityExtra {
  const group = new THREE.Group();
  group.name = 'greece-sites';
  const mat = greekMaterial();
  const low = ctx.preset.name === 'low';
  const built: Built[] = [];
  for (const s of sites) {
    const lod: (THREE.Mesh | null)[] = [];
    for (const level of [0, 1] as const) {
      const b = new Baker();
      s.build(level, b, track, ctx.preset);
      if (!b.tris) { lod.push(null); continue; }
      const mesh = new THREE.Mesh(b.geometry(), mat);
      mesh.name = `greece-site-${s.id}-lod${level}`;
      mesh.receiveShadow = true;
      mesh.visible = false;
      group.add(mesh);
      lod.push(mesh);
    }
    let shadow: THREE.Mesh | null = null;
    const src = lod[1] ?? lod[0];
    if (src && ctx.shadows && !low) {
      shadow = new THREE.Mesh(src.geometry, mat);
      shadow.name = `greece-site-${s.id}-shadow`;
      shadow.castShadow = true;
      shadow.layers.set(SHADOW_LAYER);
      group.add(shadow);
    }
    if (lod[1]) lod[1].visible = true; else if (lod[0]) lod[0].visible = true;
    built.push({ id: s.id, lod, shadow, near: false });
  }
  const bands: BandLike[] = sites.flatMap((s) => s.bands ?? []);
  return {
    object: group,
    bands,
    update(time, atm, camera) {
      GR_U.uLights.value = atm.lights;
      GR_U.uTime.value = time;
      const cx = camera.position.x, cz = camera.position.z;
      for (const b of built) {
        const site = SITES[b.id];
        const d = Math.max(0, Math.hypot(cx - site.x, cz - site.z) - site.r);
        b.near = lodNear(b.near, d, lodReach(b.id, ctx.preset.name), low);
        const [l0, l1] = b.lod;
        const showNear = b.near && l0 !== null;
        if (l0) l0.visible = showNear;
        if (l1) l1.visible = !showNear;
        else if (l0) l0.visible = true;
      }
    },
    setShadows(on) {
      for (const b of built) if (b.shadow) b.shadow.visible = on;
    },
    dispose() {
      for (const b of built) for (const m of b.lod) m?.geometry.dispose();
      group.clear();
    },
  };
}

/** An extra with nothing in it yet (the freeze stubs): an empty group named `name`. */
export function emptyExtra(name: string): CityExtra {
  const object = new THREE.Group();
  object.name = name;
  return {
    object,
    update(time, atm) {
      GR_U.uLights.value = atm.lights;
      GR_U.uTime.value = time;
    },
    dispose() { object.clear(); },
  };
}
