// New York art module: rain (P6; CITY.md 10.2, ATMOSPHERE 7.1). One instanced draw of thin streaks in
// a 60 x 36 x 60 m box that rides with the camera (15 m ahead, 6 m below to 30 m above). Every drop's
// place is worked out in the vertex shader from the time (falling 7.5 m/s +-15 % with the wind W and
// wrapped round the box with `mod`), so the CPU does nothing per drop. No drop falls inside a shelter
// (the El, the Granite deck, the Manhattan approach, the El station): the same test as `sheltered`.
// Lit drops and drips are Tier 2.

import * as THREE from 'three';
import { SHELTERS } from '../places';
import { extra, nyUniforms, type ArtModule } from './core';

/** The wind every drop and puff leans with (m/s, from 160 deg). */
export const WIND = { x: -1.03, y: 0, z: -2.82 } as const;

/** Drops per preset (the full count at rain >= 0.35). */
export const RAIN_COUNTS: Record<string, number> = { low: 1000, medium: 2400, high: 4000, ultra: 6000 };
export const rainCount = (preset: string) => RAIN_COUNTS[preset] ?? RAIN_COUNTS.medium;

/** True when (x, y, z) is under a shelter: the shader drops such drops the same way. */
export function sheltered(x: number, y: number, z: number): boolean {
  for (const [x0, x1, z0, z1, top] of SHELTERS) if (x > x0 && x < x1 && z > z0 && z < z1 && y < top) return true;
  return false;
}

/** How many drops show at a rain strength (0 below 0.02). */
export function dropsAt(preset: string, rain: number): number {
  if (rain < 0.02) return 0;
  return Math.round(rainCount(preset) * Math.min(1, rain / 0.35));
}

const VERT_PARS = /* glsl */ `
attribute vec4 aDrop;
uniform float uNyTime;
uniform vec3 uFwd;
uniform vec3 uCamVel;
uniform float uPxM;
uniform vec4 uSh[4];
uniform float uShTop[4];
varying float vA;`;

const VERT = /* glsl */ `
{
  vec3 box = vec3(60.0, 36.0, 60.0);
  vec3 vel = vec3(${WIND.x.toFixed(2)}, -7.5 * (0.85 + 0.3 * aDrop.w), ${WIND.z.toFixed(2)});
  vec3 lo = cameraPosition + uFwd * 15.0 - vec3(30.0, 6.0, 30.0);
  vec3 p = lo + mod(aDrop.xyz * box + vel * uNyTime - lo, box);
  float keep = 1.0;
  for (int i = 0; i < 4; i++) {
    vec4 s = uSh[i];
    if (p.x > s.x && p.x < s.y && p.z > s.z && p.z < s.w && p.y < uShTop[i]) keep = 0.0;
  }
  // a 1/45 s exposure of the drop's motion relative to the camera
  vec3 rel = vel - uCamVel;
  float rl = max(length(rel), 1e-3);
  vec3 ax = rel / rl;
  float len = clamp(rl / 45.0, 0.25, 1.6);
  vec3 toCam = p - cameraPosition;
  float d = max(length(toCam), 1e-3);
  vec3 side = cross(ax, toCam / d);
  side /= max(length(side), 1e-4);
  float w = max(0.02, 1.2 * d * uPxM);
  transformed = p - ax * position.y * len * keep + side * position.x * w * keep;
  vA = keep * smoothstep(0.5, 2.0, d) * (1.0 - smoothstep(25.0, 35.0, d)) * mix(1.0, 0.25, position.y);
}`;

export const rain: ArtModule = (c) => {
  const N = rainCount(c.preset.name);
  const geo = new THREE.InstancedBufferGeometry();
  const quad = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
  geo.index = quad.index;
  geo.setAttribute('position', quad.getAttribute('position'));
  // seeded so every load rains the same
  let seed = 0x5eed;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const drops = new Float32Array(N * 4);
  for (let i = 0; i < N * 4; i++) drops[i] = rnd();
  geo.setAttribute('aDrop', new THREE.InstancedBufferAttribute(drops, 4));
  geo.instanceCount = 0;
  quad.dispose();

  const shelters = SHELTERS.map(([x0, x1, z0, z1]) => new THREE.Vector4(x0, x1, z0, z1));
  const tops = SHELTERS.map((s) => s[4]);
  const uniforms = {
    uNyTime: nyUniforms.uNyTime,
    uFwd: { value: new THREE.Vector3(0, 0, 1) },
    uCamVel: { value: new THREE.Vector3() },
    uPxM: { value: (2 * Math.tan((35 * Math.PI) / 180)) / 1080 },
    uSh: { value: shelters },
    uShTop: { value: tops },
  };
  const mat = new THREE.MeshBasicMaterial({ color: 0x8090a0, transparent: true, opacity: 0.2, depthWrite: false });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${VERT_PARS}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${VERT}`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vA;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= vA;');
  };
  mat.customProgramCacheKey = () => 'ny-rain-1';
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'ny-rain';
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  mesh.matrixAutoUpdate = false;
  mesh.visible = false;

  const last = new THREE.Vector3(), now = new THREE.Vector3();
  let lastT = -1;
  return [extra(mesh, {
    update(time, atm, camera) {
      camera.getWorldPosition(now);
      const dt = time - lastT;
      if (lastT >= 0 && dt > 1e-4 && dt < 0.5) {
        // the camera's velocity, smoothed over about 0.15 s (a cut leaves it alone)
        const k = Math.min(1, dt / 0.15), v = uniforms.uCamVel.value;
        const vx = (now.x - last.x) / dt, vy = (now.y - last.y) / dt, vz = (now.z - last.z) / dt;
        if (Math.abs(vx) + Math.abs(vy) + Math.abs(vz) < 200) v.set(v.x + (vx - v.x) * k, v.y + (vy - v.y) * k, v.z + (vz - v.z) * k);
      }
      last.copy(now); lastT = time;
      const f = uniforms.uFwd.value;
      camera.getWorldDirection(f);
      f.y = 0;
      if (f.lengthSq() < 1e-6) f.set(0, 0, 1); else f.normalize();
      const cam = camera as THREE.PerspectiveCamera;
      if (cam.isPerspectiveCamera) uniforms.uPxM.value = (2 * Math.tan((cam.fov * Math.PI) / 360)) / 1080;
      const n = dropsAt(c.preset.name, atm.rain);
      mesh.visible = n > 0;
      geo.instanceCount = n;
      if (!n) return;
      // unlit drops: the fog colour x 1.6, a little warmth from the street at night; alpha x rain
      mat.color.copy(atm.fogColor).multiplyScalar(1.6);
      mat.color.r += 0.22 * atm.lights; mat.color.g += 0.17 * atm.lights; mat.color.b += 0.12 * atm.lights;
      mat.opacity = Math.min(0.32, 0.12 + 0.3 * atm.rain) * Math.min(1, atm.rain / 0.1);
    },
    dispose() { geo.dispose(); mat.dispose(); },
  })];
};
