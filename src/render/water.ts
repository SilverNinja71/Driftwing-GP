// The sea or a lake: a large plane that follows the camera, with animated normals, env-map
// reflections from the baked sky and sun glitter. A pond uses the same water on its own shape.

import * as THREE from 'three';
import { getTextures } from './textures';
import { worldUniforms } from '../world/terrainMesh';

/** The water's colour (sRGB hex) and the strength of its ripples (normal scale: 0 is a mirror);
 *  how opaque it is right by the camera and far off (default 0.72 and 0.97: clearer water shows
 *  more of its bed). */
export interface WaterLook { colour: string; ripple: number; near?: number; far?: number }

export class Water {
  mesh: THREE.Mesh;
  material: THREE.MeshPhysicalMaterial;
  /** `shape`: the water's outline in the xz plane at y 0 (default: a big plane that follows the
   *  camera) */
  constructor(look: WaterLook = { colour: '#0e4b5c', ripple: 0.35 }, shape?: THREE.BufferGeometry) {
    const tex = getTextures();
    this.follow = !shape;
    this.material = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(look.colour), roughness: 0.06, metalness: 0, transparent: true, opacity: 0.9,
      normalMap: tex.waterNormal, normalScale: new THREE.Vector2(look.ripple, look.ripple), envMapIntensity: 1.1,
      specularIntensity: 1, ior: 1.33,
    });
    const alpha = { value: new THREE.Vector2(look.near ?? 0.72, look.far ?? 0.97) };
    this.material.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = worldUniforms.uTime;
      sh.uniforms.uWaterAlpha = alpha;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;')
        .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform vec2 uWaterAlpha;\nvarying vec3 vWPos;')
        .replace('#include <normal_fragment_maps>', `
  vec2 wuv = vWPos.xz * 0.018;
  vec3 w1 = texture2D(normalMap, wuv + vec2(uTime * 0.012, uTime * 0.007)).xyz * 2.0 - 1.0;
  vec3 w2 = texture2D(normalMap, wuv * 2.3 + vec2(-uTime * 0.017, uTime * 0.011)).xyz * 2.0 - 1.0;
  vec3 w3 = texture2D(normalMap, wuv * 0.21 + vec2(uTime * 0.003, -uTime * 0.004)).xyz * 2.0 - 1.0;
  vec2 wd = (w1.xy + w2.xy * 0.6 + w3.xy * 1.2) * normalScale;
  vec3 tW = normalize((viewMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz);
  vec3 bW = normalize((viewMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz);
  normal = normalize(normal + tW * wd.x + bW * wd.y);`)
        .replace('#include <color_fragment>', `#include <color_fragment>
  float wDist = length(vWPos.xz - cameraPosition.xz);
  diffuseColor.a = mix(uWaterAlpha.x, uWaterAlpha.y, smoothstep(10.0, 220.0, wDist));`);
    };
    const geo = shape ?? new THREE.PlaneGeometry(9000, 9000, 1, 1).rotateX(-Math.PI / 2);
    this.mesh = new THREE.Mesh(geo, this.material);
    this.mesh.position.y = 0;
    this.mesh.renderOrder = 1;
    this.mesh.receiveShadow = false;
    this.mesh.name = 'water';
  }
  private follow: boolean;
  /** How rippled it is now (a breeze, or still at dawn). */
  setRipple(v: number) {
    this.material.normalScale.set(v, v);
  }
  update(camera: THREE.Camera) {
    if (!this.follow) return;
    this.mesh.position.x = Math.round(camera.position.x / 64) * 64;
    this.mesh.position.z = Math.round(camera.position.z / 64) * 64;
  }
  dispose() {
    this.mesh.geometry.dispose();
    this.material.dispose();
  }
}
