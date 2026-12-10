// Rome's lamp glows and the lamp-pool uniform (P7, CITY.md 9.4 and 9.5): one instanced additive
// billboard per lamp head in ROME_LAMP, scaled by the atmosphere's lights level, on every preset;
// and, while any Rome world is alive, the road shader's lamp pools under the posts every 30 m.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import type { Atmosphere } from '../../../render/tod';
import { roadUniforms } from '../../../world/roadMesh';
import { lampHeads } from '../checkProps';
import { ROME_LAMP } from '../sky';

/** the pools' spacing: the posts stand at s = 15 + 30k on the right, where the shader's pools fall */
export const LAMP_SPACING = 30;
/** the glow's size (metres across at full lights) */
export const GLOW_SIZE = 1.4;

/** How many Rome worlds hold the lamp pools on (the title world and the race world can overlap). */
let holders = 0;
export function lampPoolHolders() { return holders; }

function holdPools() {
  holders++;
  roadUniforms.uLampSpacing.value = LAMP_SPACING;
}
function releasePools() {
  holders = Math.max(0, holders - 1);
  if (holders === 0) roadUniforms.uLampSpacing.value = 0;
}

const VERT = /* glsl */ `
uniform float uSize;
varying vec2 vUv;
varying float vDist;
void main() {
  vUv = uv;
  vec4 c = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  vDist = -c.z;
  // grow a little with distance so a far lamp stays a point of light, not a lost pixel
  c.xy += position.xy * uSize * (1.0 + clamp(vDist / 250.0, 0.0, 1.5));
  gl_Position = projectionMatrix * c;
}`;

const FRAG = /* glsl */ `
uniform vec3 uColour;
uniform float uLights;
uniform float uFog;
varying vec2 vUv;
varying float vDist;
void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float r = dot(p, p);
  if (r > 1.0) discard;
  float core = exp(-r * 9.0), halo = (1.0 - r) * (1.0 - r) * 0.35;
  float fogged = exp(-vDist * uFog);
  gl_FragColor = vec4(uColour * (core * 2.2 + halo) * uLights * fogged, 1.0);
}`;

export function extras(track: Track, _ctx: ExtrasContext): CityExtra[] {
  const heads = lampHeads(track);
  const geo = new THREE.PlaneGeometry(1, 1);
  const uniforms = {
    uColour: { value: new THREE.Color(ROME_LAMP) },
    uLights: { value: 0 },
    uSize: { value: GLOW_SIZE },
    uFog: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms, vertexShader: VERT, fragmentShader: FRAG,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
  });
  const mesh = new THREE.InstancedMesh(geo, material, Math.max(1, heads.length));
  mesh.name = 'rome-lamp-glows';
  mesh.count = heads.length;
  const m = new THREE.Matrix4();
  heads.forEach(([x, y, z], i) => mesh.setMatrixAt(i, m.makeTranslation(x, y, z)));
  mesh.instanceMatrix.needsUpdate = true;
  if (heads.length) {
    mesh.computeBoundingSphere();
    if (mesh.boundingSphere) mesh.boundingSphere.radius += GLOW_SIZE * 2.5;
  }
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.renderOrder = 4;
  mesh.visible = false;

  holdPools();
  let disposed = false;
  return [{
    object: mesh,
    update(_time: number, atm: Atmosphere) {
      const l = atm.lights;
      uniforms.uLights.value = l;
      // the halo swells a little as the night deepens
      uniforms.uSize.value = GLOW_SIZE * (0.7 + 0.3 * l);
      uniforms.uFog.value = atm.fogDensity * 0.6;
      mesh.visible = heads.length > 0 && l > 0.04;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      geo.dispose();
      material.dispose();
      mesh.dispose();
      releasePools();
    },
  }];
}
