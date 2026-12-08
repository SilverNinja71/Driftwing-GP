// The rainbow (CITY.md §11.4, ATMOSPHERE §7.2): Temporale's clearing on the circuit. A band round
// the antisolar point at the far plane, additive, so buildings in front hide it: the primary bow at
// 40.5–42.4° (violet inside, red outside), a faint secondary at 50–53° with the colours reversed, the
// sky a touch brighter inside the bow, and nothing below 1° of elevation. One draw, every preset.
// It shows only on the circuit, 17.2–17.9 h, once the rain has stopped after a storm.

import * as THREE from 'three';
import type { Atmosphere } from '../../../../render/tod';
import type { CityExtra } from '../../../artTypes';
import { RAINBOW, rainbowOn, rainbowStrength } from './rules';

const DEG = Math.PI / 180;
const INNER = 34, OUTER = 53.5;

/** A cone band round +z from INNER to OUTER degrees, 96 segments round. */
function bandGeometry(): THREE.BufferGeometry {
  const seg = 96, pos: number[] = [], idx: number[] = [];
  for (let j = 0; j <= seg; j++) {
    const p = (j / seg) * Math.PI * 2;
    for (const r of [INNER, OUTER]) {
      const s = Math.sin(r * DEG), c = Math.cos(r * DEG);
      pos.push(Math.cos(p) * s * 1000, Math.sin(p) * s * 1000, c * 1000);
    }
  }
  for (let j = 0; j < seg; j++) {
    const a = j * 2;
    idx.push(a, a + 2, a + 1, a + 2, a + 3, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
}

const vert = /* glsl */ `
varying vec3 vDir;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vDir = wp.xyz - cameraPosition;
  vec4 p = projectionMatrix * viewMatrix * wp;
  p.z = p.w;
  gl_Position = p;
}`;

const frag = /* glsl */ `
uniform vec3 uAxis;
uniform float uStrength;
varying vec3 vDir;
vec3 bow(float u) { // 0 inside (violet) .. 1 outside (red)
  vec3 c0 = vec3(0.604, 0.361, 1.0), c1 = vec3(0.29, 0.549, 1.0), c2 = vec3(0.361, 1.0, 0.478);
  vec3 c3 = vec3(1.0, 0.953, 0.361), c4 = vec3(1.0, 0.647, 0.227), c5 = vec3(1.0, 0.29, 0.227);
  float x = clamp(u, 0.0, 1.0) * 5.0;
  vec3 c = mix(c0, c1, clamp(x, 0.0, 1.0));
  c = mix(c, c2, clamp(x - 1.0, 0.0, 1.0));
  c = mix(c, c3, clamp(x - 2.0, 0.0, 1.0));
  c = mix(c, c4, clamp(x - 3.0, 0.0, 1.0));
  return mix(c, c5, clamp(x - 4.0, 0.0, 1.0));
}
void main() {
  vec3 d = normalize(vDir);
  float th = degrees(acos(clamp(dot(d, normalize(uAxis)), -1.0, 1.0)));
  float up = smoothstep(0.0, 0.0175, d.y);
  float p = (th - ${RAINBOW.primary[0].toFixed(1)}) / ${(RAINBOW.primary[1] - RAINBOW.primary[0]).toFixed(2)};
  float s = (th - ${RAINBOW.secondary[0].toFixed(1)}) / ${(RAINBOW.secondary[1] - RAINBOW.secondary[0]).toFixed(2)};
  float wp = smoothstep(-0.15, 0.1, p) * smoothstep(1.15, 0.9, p);
  float ws = smoothstep(-0.15, 0.1, s) * smoothstep(1.15, 0.9, s);
  vec3 col = bow(p) * wp * ${RAINBOW.peak.toFixed(3)} + bow(1.0 - s) * ws * ${RAINBOW.second.toFixed(3)};
  col += vec3(${RAINBOW.inside.toFixed(3)}) * smoothstep(${INNER.toFixed(1)}, 40.0, th) * (1.0 - smoothstep(-0.1, 0.05, p));
  gl_FragColor = vec4(col * uStrength * up, 1.0);
}`;

export interface RainbowExtra extends CityExtra { mesh: THREE.Mesh; stormSeen(): boolean }

export function buildRainbow(route: string): RainbowExtra {
  const geometry = bandGeometry();
  const material = new THREE.ShaderMaterial({
    vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false, fog: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uAxis: { value: new THREE.Vector3(0, 0, 1) }, uStrength: { value: 0 } },
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'venice-rainbow';
  mesh.frustumCulled = false;
  mesh.renderOrder = -7;
  mesh.visible = false;
  const anti = new THREE.Vector3();
  const zAxis = new THREE.Vector3(0, 0, 1);
  let seen = false;
  return {
    object: mesh, mesh,
    stormSeen: () => seen,
    update(_time: number, a: Atmosphere, camera: THREE.Camera) {
      // the rain must have been heavy this afternoon; a new day (or a jump outside the storm) forgets it
      if (a.rain > RAINBOW.wasRain) seen = true;
      else if (a.hour < 16 || a.hour > 18.5) seen = false;
      const k = rainbowOn(a, route, seen) ? rainbowStrength(a) : 0;
      mesh.visible = k > 0.01;
      if (!mesh.visible) return;
      anti.copy(a.sunDir).negate();
      material.uniforms.uAxis.value.copy(anti);
      material.uniforms.uStrength.value = k;
      mesh.quaternion.setFromUnitVectors(zAxis, anti);
      mesh.position.copy(camera.position);
    },
    dispose() { geometry.dispose(); material.dispose(); },
  };
}
