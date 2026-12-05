// The 3D world for one route: sky and sun, the sea, terrain, the road and its gates,
// fog, and the time-of-day atmosphere that drives all of them.

import * as THREE from 'three';
import { Sky } from '../render/sky';
import { Water } from '../render/water';
import { createAtmosphere, evaluate, type Atmosphere, type SkySweep, type WeatherKey } from '../render/tod';
import { buildTerrain, createTerrainMaterial, worldUniforms, type TerrainBuild } from '../world/terrainMesh';
import { buildRoad, type RoadBuild } from '../world/roadMesh';
import { buildScenery, createSceneryMaterial, SCENERY_SHADOW_LAYER, type SceneryBuild } from '../world/scenery';
import { placeScenery, type SceneryItem } from '../world/sceneryLayout';
import { placeProps, type PropItem } from '../world/propsLayout';
import { buildProps, type PropsBuild } from '../world/props';
import { buildQuays, type QuaysBuild } from '../world/quays';
import { buildRivers, type RiverBuild } from '../world/river';
import { loadAssetIndexes } from '../core/assets';
import type { Track } from '../world/track';
import type { QualityPreset } from '../render/quality';
import { smoothstep } from '../core/math';
import { setFogShared } from '../render/shaderChunks';

export class World {
  scene = new THREE.Scene();
  sky: Sky;
  water: Water;
  terrain: TerrainBuild;
  road: RoadBuild;
  scenery: SceneryBuild;
  /** where every tree and rock stands (replay cameras keep a clear view past them) */
  sceneryItems: SceneryItem[] = [];
  /** landmarks and billboards: placed before the trees so the trees keep clear of them */
  props: PropItem[];
  propsBuild: PropsBuild;
  /** harbour quay walls, paving and lamps (only on routes past a harbour) */
  quays: QuaysBuild | null;
  /** water at the bottom of a gorge or in a tarn (only on routes past one) */
  river: RiverBuild | null;
  atm: Atmosphere = createAtmosphere();
  fog: THREE.FogExp2;
  private glow = new THREE.Color();
  private terrainMaterial: THREE.MeshStandardMaterial;
  private sceneryMaterial = createSceneryMaterial();
  private sceneryDensity = -1;
  private sceneryDistance = 650;
  private frame = new THREE.Vector2();

  constructor(private renderer: THREE.WebGLRenderer, public track: Track, preset: QualityPreset) {
    const scene = this.scene;
    this.fog = new THREE.FogExp2(0x9fb0c0, 0.0008);
    scene.fog = this.fog;
    this.sky = new Sky(renderer, scene, preset.envSize);
    // the trees cast their shadows through copies only the sun's shadow camera sees (scenery.ts)
    this.sky.sun.shadow.camera.layers.enable(SCENERY_SHADOW_LAYER);
    this.applyPreset(preset);
    this.water = new Water();
    scene.add(this.water.mesh);
    this.terrainMaterial = createTerrainMaterial();
    this.terrain = buildTerrain(track, this.terrainMaterial, preset.terrainDetail);
    scene.add(this.terrain.group);
    this.road = buildRoad(track);
    scene.add(this.road.group);
    this.quays = buildQuays(track, preset.shadowMap > 0);
    if (this.quays) scene.add(this.quays.group);
    this.river = buildRivers(track);
    if (this.river) scene.add(this.river.mesh);
    this.props = placeProps(track);
    this.propsBuild = buildProps(this.props, preset.shadowMap > 0);
    scene.add(this.propsBuild.group);
    this.scenery = this.makeScenery(preset);
    // baked models and pictures arrive after the first frame; until then the drawn ones stand in
    void loadAssetIndexes().then(() => this.propsBuild.loadBaked());
  }

  private makeScenery(p: QualityPreset) {
    this.sceneryDensity = p.scenery;
    this.sceneryItems = placeScenery(this.track, Math.min(1, p.scenery), this.props);
    const s = buildScenery(this.sceneryItems, this.sceneryMaterial, p.shadowMap > 0);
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
  }

  /** Set the sky from an hour and weather. */
  setTime(hour: number, weather: WeatherKey, sweep?: SkySweep) {
    evaluate(this.atm, hour, weather, sweep?.sunYaw ?? 0, sweep?.baseCloud ?? 0.3);
  }

  /** Per frame, after the atmosphere is set. */
  update(time: number, camera: THREE.Camera, focus: THREE.Vector3, forceBake = false) {
    const a = this.atm;
    this.sky.update(a, time, camera, focus, forceBake);
    this.water.update(camera);
    // the frame's height in pixels: a photo is drawn bigger than the screen, and shows trees bigger
    this.scenery.update(camera, this.sceneryDistance, this.sky.sun, this.renderer.getDrawingBufferSize(this.frame).y);
    this.propsBuild.update(time, a.lights);
    this.quays?.update(a.lights);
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
    this.quays?.dispose();
    this.river?.dispose();
    this.scenery.dispose();
    this.propsBuild.dispose();
    this.sceneryMaterial.dispose();
    this.sky.dispose();
    this.water.mesh.geometry.dispose();
    this.water.material.dispose();
    this.scene.clear();
  }
}
