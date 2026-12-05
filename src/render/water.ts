// The sea: a large plane that follows the camera, with animated normals,
// env-map reflections from the baked sky and sun glitter.

import * as THREE from 'three';
import { getTextures } from './textures';
import { worldUniforms } from '../world/terrainMesh';

export class Water {
  mesh: THREE.Mesh;
  material: THREE.MeshPhysicalMaterial;
  constructor() {
    const tex = getTextures();
    this.material = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#0e4b5c'), roughness: 0.06, metalness: 0, transparent: true, opacity: 0.9,
      normalMap: tex.waterNormal, normalScale: new THREE.Vector2(0.35, 0.35), envMapIntensity: 1.1,
      specularIntensity: 1, ior: 1.33,
    });
    this.material.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = worldUniforms.uTime;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;')
        .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;\nvarying vec3 vWPos;')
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
  diffuseColor.a = mix(0.72, 0.97, smoothstep(10.0, 220.0, wDist));`);
    };
    const geo = new THREE.PlaneGeometry(9000, 9000, 1, 1);
    geo.rotateX(-Math.PI / 2);
    this.mesh = new THREE.Mesh(geo, this.material);
    this.mesh.position.y = 0;
    this.mesh.renderOrder = 1;
    this.mesh.receiveShadow = false;
    this.mesh.name = 'water';
  }
  update(camera: THREE.Camera) {
    this.mesh.position.x = Math.round(camera.position.x / 64) * 64;
    this.mesh.position.z = Math.round(camera.position.z / 64) * 64;
  }
}
