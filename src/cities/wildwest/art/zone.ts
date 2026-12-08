// Zones: one THREE.LOD per zone, switched as a whole by distance (CITY.md §9.2, LANDMARKS 13).
//
// API:
//   zone(spec, ctx) -> ZoneExtra (a CityExtra, plus .lod, .levels and .triangles())
//     spec.id        object name, e.g. 'wildwest-zone-town-main'
//     spec.lods      [LOD0, LOD1, LOD2?] Models, geometry in world coordinates (leave .object at the origin:
//                    the LOD is moved to the zone's centre, since three.js measures from there)
//     spec.near      LOD0 radius by preset [low, medium, high, ultra]: use NEAR.town / works / gorge /
//                    trestle. Infinity = LOD0 always (one level; LOD1 is never baked).
//     spec.far       where LOD2 starts, by preset (NEAR.archFar for the arch); default 3 × near
//     spec.lowUsesLod1  Low shows LOD1 everywhere (Gorge, West bench); LOD0 isn't baked on Low
//     spec.shadows   'lod0': the preset rule: Low casts from a LOD1 copy, Medium from a LOD1 copy while the
//                    camera is within 60 m of the zone, High and Ultra from the visible level (LOD0 near);
//                    'lod1-near': a LOD1 copy within 60 m on every preset; 'none'
//   Each level is one opaque mesh (`ww.arch`) plus, on LOD0 only, one cut-out mesh (`ww.cutout`); every
//   other level, and every level on Low, draws its cut-out parts as opaque boards. Switching uses 10 %
//   hysteresis (three.js switches during render). update() sets the materials' uLights from atm.lights.
//   The shadow copies sit on the sun's shadow-only layer (the scenery's), so the main camera never draws them.
import * as THREE from 'three';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import type { Atmosphere } from '../../../render/tod';
import type { QualityPreset } from '../../../render/quality';
import { wwMaterials } from './atlas';
import type { Model } from './model';

type ByPreset = [low: number, medium: number, high: number, ultra: number];

/** LOD0 radii by preset (LANDMARKS 13). */
export const NEAR = {
  /** Town-Main, Town-North, West, Church */
  town: [120, 200, 300, 400] as ByPreset,
  /** Mine, Wash, Grade, Flats, Finish */
  works: [150, 250, 375, 500] as ByPreset,
  /** Gorge and West bench: with lowUsesLod1 (the Low value is unused) */
  gorge: [0, 350, 500, 700] as ByPreset,
  /** the Sundown Trestle */
  trestle: [150, 400, 600, 800] as ByPreset,
  /** the arch's (and hero saguaros') LOD2: beyond these */
  archFar: [600, 900, 900, 1200] as ByPreset,
  /** the Sundown Mail */
  mail: [60, 120, 180, 240] as ByPreset,
  /** one level always */
  always: [Infinity, Infinity, Infinity, Infinity] as ByPreset,
};
export const HYSTERESIS = 0.1;
/** The sun's shadow-only layer: world/scenery.ts's SCENERY_SHADOW_LAYER, which world.ts enables on the
 *  sun's shadow camera. Not imported, because world/scenery.ts imports the city registry (a cycle). */
export const SHADOW_LAYER = 7;
/** Medium's shadow copy shows while the camera is this close to the zone's box. */
export const SHADOW_NEAR = 60;

export interface ZoneSpec {
  id: string;
  lods: Model[];
  near: ByPreset;
  far?: ByPreset;
  lowUsesLod1?: boolean;
  shadows: 'lod1-near' | 'lod0' | 'none';
}

export interface ZoneLevel {
  /** which of spec.lods it is */
  lod: number;
  /** the distance it starts at */
  distance: number;
  group: THREE.Group;
  opaque: THREE.Mesh;
  cutout?: THREE.Mesh;
}

export interface ZoneExtra extends CityExtra {
  object: THREE.Group;
  lod: THREE.LOD;
  levels: ZoneLevel[];
  /** the zone's world box (all built levels) */
  box: THREE.Box3;
  /** the shadow-only copy, when the preset uses one */
  shadowCopy: THREE.Mesh | null;
  /** triangles in the built levels' meshes, by level */
  triangles(): number[];
}

export const presetIndex = (p: QualityPreset) => (['low', 'medium', 'high', 'ultra'] as const).indexOf(p.name);

export function zone(spec: ZoneSpec, ctx: ExtrasContext): ZoneExtra {
  const pi = Math.max(0, presetIndex(ctx.preset));
  const low = pi === 0;
  const mats = wwMaterials(ctx.preset);
  const near = spec.near[pi];

  // which of spec.lods to build, and from where
  let which = spec.lods.map((_, i) => i);
  if (low && spec.lowUsesLod1 && which.length > 1) which = which.slice(1);
  if (!Number.isFinite(near)) which = which.slice(0, 1);
  const far = spec.far?.[pi] ?? near * 3;
  const startOf = (i: number) => (i === 0 ? 0 : i === 1 ? near : far);

  const object = new THREE.Group();
  object.name = spec.id;
  const lodObj = new THREE.LOD();
  lodObj.name = `${spec.id}-lod`;
  object.add(lodObj);

  const geos: THREE.BufferGeometry[] = [];
  const levels: ZoneLevel[] = which.map((li, k) => {
    const baked = spec.lods[li].bake({ cutoutAsOpaque: low || li !== 0 });
    const group = new THREE.Group();
    group.name = `${spec.id}-lod${li}`;
    const opaque = new THREE.Mesh(baked.opaque, mats.arch);
    opaque.name = `${spec.id}-lod${li}-arch`;
    opaque.receiveShadow = true;
    group.add(opaque);
    geos.push(baked.opaque);
    let cutout: THREE.Mesh | undefined;
    if (baked.cutout) {
      cutout = new THREE.Mesh(baked.cutout, mats.cutout);
      cutout.name = `${spec.id}-lod${li}-cutout`;
      cutout.customDepthMaterial = mats.cutoutDepth;
      cutout.receiveShadow = true;
      group.add(cutout);
      geos.push(baked.cutout);
    }
    const distance = k === 0 ? 0 : startOf(li);
    lodObj.addLevel(group, distance, HYSTERESIS);
    return { lod: li, distance, group, opaque, cutout };
  });

  // three.js measures LOD distance from the LOD object's origin: put it at the zone's centre
  const box = new THREE.Box3();
  for (const g of geos) if (g.boundingBox) box.union(g.boundingBox);
  const centre = box.isEmpty() ? new THREE.Vector3() : box.getCenter(new THREE.Vector3());
  for (const g of geos) g.translate(-centre.x, -centre.y, -centre.z);
  lodObj.position.copy(centre);

  // shadows
  const mode = spec.shadows === 'none' ? 'none'
    : spec.shadows === 'lod1-near' ? 'copy-near'
      : pi === 0 ? 'copy' : pi === 1 ? 'copy-near' : 'levels';
  let shadowCopy: THREE.Mesh | null = null;
  if (mode === 'copy' || mode === 'copy-near') {
    const l1 = levels.find((l) => l.lod === 1) ?? levels[levels.length - 1];
    shadowCopy = new THREE.Mesh(l1.opaque.geometry, mats.arch);
    shadowCopy.name = `${spec.id}-shadow`;
    shadowCopy.castShadow = true;
    shadowCopy.receiveShadow = false;
    shadowCopy.layers.set(SHADOW_LAYER);
    shadowCopy.position.copy(centre);
    object.add(shadowCopy);
  }
  let shadowsOn = ctx.shadows;
  const applyShadows = () => {
    for (const l of levels) {
      l.opaque.castShadow = shadowsOn && mode === 'levels';
      if (l.cutout) l.cutout.castShadow = shadowsOn && mode === 'levels';
    }
    if (shadowCopy) shadowCopy.visible = shadowsOn && mode === 'copy';
  };
  applyShadows();

  const eye = new THREE.Vector3();
  return {
    object,
    lod: lodObj,
    levels,
    box,
    shadowCopy,
    triangles: () => levels.map((l) => {
      let n = 0;
      for (const m of [l.opaque, l.cutout]) if (m) n += (m.geometry.index?.count ?? 0) / 3;
      return n;
    }),
    update(_time: number, atm: Atmosphere, camera: THREE.Camera) {
      mats.uLights.value = atm.lights;
      if (shadowCopy && mode === 'copy-near') {
        eye.setFromMatrixPosition(camera.matrixWorld);
        shadowCopy.visible = shadowsOn && box.distanceToPoint(eye) <= SHADOW_NEAR;
      }
    },
    setShadows(on: boolean) {
      shadowsOn = on;
      applyShadows();
    },
    dispose() {
      for (const g of geos) g.dispose();
      object.clear();
      mats.release();
    },
  };
}
