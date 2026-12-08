// The squall's rain (CITY.md 10.4, ATMOSPHERE 8.5): thin streaks in a 60 x 30 x 60 m box that rides
// with the camera, falling 9 m/s and blown 6 m/s toward 105 degrees, #c8d0d8 at 0.22. One instanced
// draw; every streak's place comes from the time in the vertex shader (wrapped round the box), so
// the CPU does nothing per drop. The count shown is the preset's times `rain`.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import type { Atmosphere } from '../../../render/tod';

export const RAIN_COUNTS: Record<string, number> = { low: 400, medium: 1200, high: 2000, ultra: 2600 };
export const rainCount = (preset: string) => RAIN_COUNTS[preset] ?? RAIN_COUNTS.medium;
/** Streaks shown at a rain strength. */
export const rainShown = (preset: string, rain: number) => (rain < 0.02 ? 0 : Math.round(rainCount(preset) * Math.min(1, rain)));
/** The fall and the wind (m/s): down 9, across 6 toward 105 degrees. */
export const RAIN_VEL = { x: 6 * Math.sin((105 * Math.PI) / 180), y: -9, z: -6 * Math.cos((105 * Math.PI) / 180) } as const;
export const RAIN_BOX = { x: 60, y: 30, z: 60 } as const;

const VERT_PARS = /* glsl */ `
attribute vec4 aDrop;
uniform float uRnTime;
uniform vec3 uRnFwd;
uniform vec3 uRnCamVel;
uniform float uRnPxM;
varying float vRnA;`;

const VERT = /* glsl */ `
{
  vec3 box = vec3(${RAIN_BOX.x.toFixed(1)}, ${RAIN_BOX.y.toFixed(1)}, ${RAIN_BOX.z.toFixed(1)});
  vec3 vel = vec3(${RAIN_VEL.x.toFixed(3)}, ${RAIN_VEL.y.toFixed(3)} * (0.9 + 0.2 * aDrop.w), ${RAIN_VEL.z.toFixed(3)});
  vec3 lo = cameraPosition + uRnFwd * 12.0 - vec3(${(RAIN_BOX.x / 2).toFixed(1)}, ${(RAIN_BOX.y * 0.4).toFixed(1)}, ${(RAIN_BOX.z / 2).toFixed(1)});
  vec3 p = lo + mod(aDrop.xyz * box + vel * uRnTime - lo, box);
  // a streak 0.9 m long along the drop's motion seen from the moving camera
  vec3 rel = vel - uRnCamVel;
  float rl = max(length(rel), 1e-3);
  vec3 ax = rel / rl;
  float len = 0.9 * clamp(rl / 12.0, 1.0, 2.2);
  vec3 toCam = p - cameraPosition;
  float d = max(length(toCam), 1e-3);
  vec3 side = cross(ax, toCam / d);
  side /= max(length(side), 1e-4);
  float w = max(0.02, 1.1 * d * uRnPxM);
  transformed = p - ax * position.y * len + side * position.x * w;
  vRnA = smoothstep(0.6, 2.5, d) * (1.0 - smoothstep(22.0, 32.0, d)) * mix(1.0, 0.3, position.y);
}`;

export function rainExtras(_track: Track, ctx: ExtrasContext): CityExtra[] {
  const N = rainCount(ctx.preset.name);
  const geo = new THREE.InstancedBufferGeometry();
  const quad = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
  geo.index = quad.index;
  geo.setAttribute('position', quad.getAttribute('position'));
  let seed = 0x5a11;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const drops = new Float32Array(N * 4);
  for (let i = 0; i < N * 4; i++) drops[i] = rnd();
  geo.setAttribute('aDrop', new THREE.InstancedBufferAttribute(drops, 4));
  geo.instanceCount = 0;
  quad.dispose();
  const uniforms = {
    uRnTime: { value: 0 },
    uRnFwd: { value: new THREE.Vector3(0, 0, 1) },
    uRnCamVel: { value: new THREE.Vector3() },
    uRnPxM: { value: (2 * Math.tan((30 * Math.PI) / 180)) / 720 },
  };
  const base = new THREE.Color(0xc8d0d8);
  const mat = new THREE.MeshBasicMaterial({ color: 0xc8d0d8, transparent: true, opacity: 0.22, depthWrite: false, fog: true });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${VERT_PARS}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${VERT}`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vRnA;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= vRnA;');
  };
  mat.customProgramCacheKey = () => 'bay-rain-1';
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'bay-rain';
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;
  mesh.renderOrder = 4;
  mesh.visible = false;

  const last = new THREE.Vector3(), now = new THREE.Vector3();
  let lastT = -1;
  return [{
    object: mesh,
    update(time: number, atm: Atmosphere, camera: THREE.Camera) {
      const n = rainShown(ctx.preset.name, atm.rain);
      geo.instanceCount = n;
      mesh.visible = n > 0;
      camera.getWorldPosition(now);
      const dt = time - lastT;
      const v = uniforms.uRnCamVel.value;
      if (lastT >= 0 && dt > 1e-4 && dt < 0.5) {
        // the camera's velocity, smoothed over about 0.15 s (a cut leaves it alone)
        const k = Math.min(1, dt / 0.15);
        const vx = (now.x - last.x) / dt, vy = (now.y - last.y) / dt, vz = (now.z - last.z) / dt;
        if (Math.abs(vx) + Math.abs(vy) + Math.abs(vz) < 200) v.set(v.x + (vx - v.x) * k, v.y + (vy - v.y) * k, v.z + (vz - v.z) * k);
      }
      last.copy(now); lastT = time;
      if (!n) return;
      uniforms.uRnTime.value = time;
      const f = uniforms.uRnFwd.value;
      camera.getWorldDirection(f);
      f.y = 0;
      if (f.lengthSq() < 1e-6) f.set(0, 0, 1); else f.normalize();
      const cam = camera as THREE.PerspectiveCamera;
      if (cam.isPerspectiveCamera) uniforms.uRnPxM.value = (2 * Math.tan((cam.fov * Math.PI) / 360)) / 720;
      // the streaks catch the sky's light: as bright as the haze allows, a little warmer under the lamps
      const lum = 0.2126 * atm.fogColor.r + 0.7152 * atm.fogColor.g + 0.0722 * atm.fogColor.b;
      mat.color.copy(base).multiplyScalar(Math.min(1, 0.35 + 1.6 * lum + 0.2 * atm.lights));
      mat.opacity = 0.22 * Math.min(1, 0.4 + atm.rain);
    },
    dispose() { geo.dispose(); mat.dispose(); },
  }];
}
