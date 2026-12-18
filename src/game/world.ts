// The 3D world for one route: sky and sun, the sea, terrain, the road and its gates,
// fog, and the time-of-day atmosphere that drives all of them.

import { boostPads, buildPadMesh } from '../world/boostPads';
import * as THREE from 'three';
import { Sky } from '../render/sky';
import { Water } from '../render/water';
import { createAtmosphere, evaluate, cityKeys, type Atmosphere, type Key, type SkySweep, type WeatherKey } from '../render/tod';
import { Backdrop } from '../render/backdrop';
import { buildTerrain, createTerrainMaterial, worldUniforms, type TerrainBuild } from '../world/terrainMesh';
import { buildRoad, type RoadBuild } from '../world/roadMesh';
import { buildScenery, sceneryPath, createSceneryMaterial, SCENERY_SHADOW_LAYER, type SceneryBuild } from '../world/scenery';
import { placeScenery, type SceneryItem } from '../world/sceneryLayout';
import { placeProps, type PropItem } from '../world/propsLayout';
import type { PropsBuild } from '../world/meshKit';
import { cityArt, type CityArt, type CityExtra } from '../cities/art';
import { cityOf } from '../cities';
import type { CityDef } from '../cities/types';
import type { BandLike } from './tvCams';
import { loadAssetIndexes } from '../core/assets';
import type { Track } from '../world/track';
import type { QualityPreset } from '../render/quality';
import { lerp, smoothstep } from '../core/math';
import { setFogShared } from '../render/shaderChunks';

/** Each city's sky keys, merged once. */
const KEYS = new Map<string, Key[]>();
function keysOf(city: CityDef) {
  let k = KEYS.get(city.id);
  if (!k) KEYS.set(city.id, (k = cityKeys(city.sky.keys)));
  return k;
}

export class World {
  scene = new THREE.Scene();
  sky: Sky;
  water: Water;
  /** the city's far landmark (a volcano), if it has one */
  backdrop: Backdrop | null = null;
  terrain: TerrainBuild;
  road: RoadBuild;
  scenery: SceneryBuild;
  /** where every tree and rock stands (replay cameras keep a clear view past them) */
  sceneryItems: SceneryItem[] = [];
  /** landmarks and billboards: placed before the trees so the trees keep clear of them */
  props: PropItem[];
  propsBuild: PropsBuild;
  /** the city's own pieces for this route: landmarks, arches, water, quays... */
  extras: CityExtra[];
  atm: Atmosphere = createAtmosphere();
  fog: THREE.FogExp2;
  private glow = new THREE.Color();
  private terrainMaterial: THREE.MeshStandardMaterial;
  private sceneryMaterial = createSceneryMaterial();
  private sceneryDensity = -1;
  private sceneryDistance = 650;
  private frame = new THREE.Vector2();
  private city: CityDef;
  private keys: Key[];
  /** the city's light for where the camera is (CityArt.light), and whether setTime has evaluated
   *  the atmosphere since it last ran */
  private light: CityArt['light'];
  private fresh = false;

  constructor(private renderer: THREE.WebGLRenderer, public track: Track, preset: QualityPreset) {
    const scene = this.scene;
    this.city = cityOf(track.def.city);
    this.keys = keysOf(this.city);
    this.fog = new THREE.FogExp2(0x9fb0c0, 0.0008);
    scene.fog = this.fog;
    this.sky = new Sky(renderer, scene, preset.envSize);
    // the trees cast their shadows through copies only the sun's shadow camera sees (scenery.ts)
    this.sky.sun.shadow.camera.layers.enable(SCENERY_SHADOW_LAYER);
    this.applyPreset(preset);
    this.water = new Water({ colour: this.city.water.colour, ripple: this.city.water.wind, near: this.city.water.near });
    const sea = track.def.land.seaLevel;
    this.water.mesh.position.y = sea ?? 0;
    this.water.mesh.visible = sea !== null;
    scene.add(this.water.mesh);
    if (this.city.backdrop) {
      this.backdrop = new Backdrop(this.city.backdrop, preset.name);
      scene.add(this.backdrop.mesh);
      const b = this.backdrop;
      this.sky.addToEnv(b.envCopy, () => b.refreshEnv());
    }
    this.terrainMaterial = createTerrainMaterial(this.city.terrain);
    this.terrain = buildTerrain(track, this.terrainMaterial, preset.terrainDetail);
    scene.add(this.terrain.group);
    this.road = buildRoad(track);
    scene.add(this.road.group);
    const art = cityArt(track.def.city);
    this.light = art.light;
    this.extras = art.extras(track, { shadows: preset.shadowMap > 0, preset, renderer });
    // the boost pads on the straights (world/boostPads.ts: the race gives their bursts)
    const pads = buildPadMesh(track, boostPads(track));
    if (pads) this.extras.push({ object: pads.mesh, update: (t, a) => pads.update(t, a.lights), dispose: () => { pads.mesh.geometry.dispose(); (pads.mesh.material as THREE.Material).dispose(); } });
    for (const x of this.extras) scene.add(x.object);
    this.props = placeProps(track);
    this.propsBuild = art.buildProps(this.props, preset.shadowMap > 0);
    scene.add(this.propsBuild.group);
    this.scenery = this.makeScenery(preset);
    // baked models and pictures arrive after the first frame; until then the drawn ones stand in
    void loadAssetIndexes().then(() => this.propsBuild.loadBaked());
  }

  private makeScenery(p: QualityPreset) {
    this.sceneryDensity = p.scenery;
    this.sceneryItems = placeScenery(this.track, Math.min(1, p.scenery), this.props);
    // tree by tree by default; ?scenery=cells or ?scenery=batched picks another way (scenery.ts)
    const path = sceneryPath(this.renderer.extensions.has('WEBGL_multi_draw'));
    const s = buildScenery(this.sceneryItems, this.sceneryMaterial, p.shadowMap > 0, this.track.def.city, { batched: path === 'batched', perTree: path === 'pertree' });
    this.scene.add(s.group);
    return s;
  }

  applyPreset(p: QualityPreset) {
    this.sceneryDistance = p.sceneryDistance;
    if (this.scenery && Math.min(1, p.scenery) !== Math.min(1, this.sceneryDensity)) {
      this.scene.remove(this.scenery.group);
      this.scenery.dispose();
      this.scenery = this.makeScenery(p);
    }
    this.sky.bakeInterval = p.envInterval;
    this.sky.setShadowExtent(p.shadowExtent, Math.max(512, p.shadowMap));
    this.sky.sun.castShadow = p.shadowMap > 0;
    this.propsBuild?.setShadows(p.shadowMap > 0);
    for (const x of this.extras ?? []) x.setShadows?.(p.shadowMap > 0);
  }

  /** Shapes replay cameras can't see through, besides the trees and props. */
  bands(): BandLike[] {
    return this.extras.flatMap((x) => x.bands ?? []);
  }

  /** Set the sky from an hour and weather. */
  setTime(hour: number, weather: WeatherKey, sweep?: SkySweep) {
    evaluate(this.atm, hour, weather, sweep?.sunYaw ?? 0, sweep?.baseCloud ?? 0.3, this.keys);
    this.atm.fogDensity *= this.city.sky.fogScale ?? 1;
    this.fresh = true;
  }

  /** Per frame, after the atmosphere is set. */
  update(time: number, camera: THREE.Camera, focus: THREE.Vector3, forceBake = false) {
    const a = this.atm;
    // a city's own light (a cave) changes the atmosphere first, once per fresh evaluation
    if (this.fresh) {
      this.fresh = false;
      this.light?.(a, camera, this.track);
    }
    // before the sky: its reflection bake draws the backdrop too
    this.backdrop?.update(a, camera);
    this.sky.update(a, time, camera, focus, forceBake);
    this.water.update(camera);
    // the water calms as the sun gets low and at night, and stirs in the rain
    const w = this.city.water;
    const still = (1 - smoothstep(0.08, 0.4, a.sunDir.y)) * (1 - a.rain) * (1 - 0.6 * a.wetness);
    this.water.setRipple(lerp(w.wind, w.calm, still));
    // the frame's height in pixels: a photo is drawn bigger than the screen, and shows trees bigger
    this.scenery.update(camera, this.sceneryDistance, this.sky.sun, this.renderer.getDrawingBufferSize(this.frame).y);
    // the terrain leaves out the chunks off screen and draws far ones coarser where no pixel shows it
    this.terrain.update?.(camera, this.frame.y);
    this.road.update?.(camera);
    this.propsBuild.update(time, a.lights);
    for (const x of this.extras) x.update?.(time, a, camera, focus);
    this.fog.color.copy(a.fogColor);
    this.fog.density = a.fogDensity;
    // matches the sky's horizon haze (sky.ts) so land melts into the horizon
    this.glow.copy(a.sunColor).multiplyScalar(0.12 * a.glow * THREE.MathUtils.smoothstep(a.sunDir.y, -0.06, 0.04));
    setFogShared(a.fogSun, a.sunDir, this.glow);
    worldUniforms.uTime.value = time;
    worldUniforms.uWet.value = a.wetness;
    worldUniforms.uLights.value = a.lights;
    const t = this.track;
    for (let gi = 0; gi < this.road.gateUniforms.length; gi++) {
      const u = this.road.gateUniforms[gi];
      const raise = t.kickRaise[gi] ?? 0;
      u.uRaise.value = raise;
      u.uOpen.value = smoothstep(0.25, 0.9, raise);
    }
  }

  dispose() {
    this.terrain.group.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    this.terrainMaterial.dispose();
    this.road.dispose();
    for (const x of this.extras) x.dispose();
    this.scenery.dispose();
    this.propsBuild.dispose();
    this.sceneryMaterial.dispose();
    this.sky.dispose();
    this.backdrop?.dispose();
    this.water.dispose();
    this.scene.clear();
  }
}
