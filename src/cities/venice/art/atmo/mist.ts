// The mist sheets (caligo; CITY.md §11.4, ATMOSPHERE §7.1): flat 120 × 40 m sheets low over the open
// water either side of the road, at least 25 m off it, fading near the camera. They show while the
// weather's fog is up in recipes D (the sprint's dawn), E and H (the circuit), and thin as it lifts.
// One draw; 8 / 24 / 32 / 40 sheets by preset.

import * as THREE from 'three';
import type { Track } from '../../../../world/track';
import type { Atmosphere } from '../../../../render/tod';
import type { CityExtra } from '../../../artTypes';
import type { Preset } from '../contract';
import { sunSideGLSL } from '../../../../render/shaderChunks';
import { MIST_SHEETS, mistAmount } from './rules';

export const SHEET = { long: 120, wide: 40, clear: 25 } as const;

export interface Sheet { x: number; z: number; y: number; yaw: number }

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** The sheet's corners and edge midpoints in plan. */
export function sheetPoints(s: Sheet): [number, number][] {
  const c = Math.cos(s.yaw), n = Math.sin(s.yaw);
  const out: [number, number][] = [];
  for (const u of [-0.5, 0, 0.5]) for (const v of [-0.5, 0, 0.5]) {
    const lx = u * SHEET.long, lz = v * SHEET.wide;
    out.push([s.x + lx * c - lz * n, s.z + lx * n + lz * c]);
  }
  return out;
}

/** How far a point lies beyond the road's edge (m). */
export function offRoad(track: Track, x: number, z: number): number {
  const i = track.nearestGlobal(x, z);
  return Math.hypot(track.x[i] - x, track.z[i] - z) - track.halfW[i];
}

const onWater = (track: Track, x: number, z: number) => {
  const land = track.def.land;
  return land.waterAt(x, z) !== null || land.height(x, z) < 0;
};

/** Where the sheets lie: over water, along the road at 50–350 m to either side, never within 25 m
 *  of it. Deterministic. */
export function mistSheets(track: Track, count: number, seed = 11): Sheet[] {
  const r = rng(seed);
  const out: Sheet[] = [];
  const last = track.closed ? track.n : track.raceEnd + 1;
  for (let tries = 0; tries < count * 150 && out.length < count; tries++) {
    const i = Math.floor(r() * last);
    const side = r() < 0.5 ? -1 : 1;
    const off = track.halfW[i] + SHEET.clear + SHEET.wide / 2 + 5 + r() * 300;
    const sh: Sheet = {
      x: track.x[i] + track.rx[i] * off * side, z: track.z[i] + track.rz[i] * off * side,
      y: 0.6 + r() * 4.4, yaw: Math.atan2(track.tz[i], track.tx[i]) + (r() - 0.5) * 0.5,
    };
    const pts = sheetPoints(sh);
    if (!pts.every(([x, z]) => onWater(track, x, z) && offRoad(track, x, z) >= SHEET.clear)) continue;
    if (out.some((o) => Math.hypot(o.x - sh.x, o.z - sh.z) < 45)) continue;
    out.push(sh);
  }
  return out;
}

const vert = /* glsl */ `
attribute vec3 aSheet; // local u, v (0..1) and a seed
varying vec3 vSheet;
varying vec3 vWorld;
void main() {
  vSheet = aSheet;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorld = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

const frag = /* glsl */ `
uniform vec3 uFog, uFogSun, uSunDir;
uniform float uAmt, uTime;
varying vec3 vSheet;
varying vec3 vWorld;
${sunSideGLSL}
float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y);
}
void main() {
  // two octaves of noise drifting with the breeze (0.6 m/s) and scrolling slowly
  vec2 p = vec2(vSheet.x * 3.0 + uTime * 0.005 + vSheet.z * 7.0, vSheet.y) + vec2(uTime * 0.01, 0.0);
  float n = 0.65 * vnoise(p * vec2(2.0, 3.0)) + 0.35 * vnoise(p * vec2(5.0, 7.0) + 3.1);
  float edge = smoothstep(0.0, 0.25, vSheet.x) * smoothstep(1.0, 0.75, vSheet.x) * smoothstep(0.0, 0.35, vSheet.y) * smoothstep(1.0, 0.65, vSheet.y);
  vec3 d = vWorld - cameraPosition;
  float near = smoothstep(15.0, 60.0, length(d));
  float a = 0.35 * uAmt * smoothstep(0.25, 0.75, n) * edge * near;
  vec3 col = mix(uFog, uFogSun, dwSunSide(normalize(d), normalize(uSunDir)));
  gl_FragColor = vec4(col, a);
}`;

export interface MistExtra extends CityExtra { sheets: Sheet[]; mesh: THREE.Mesh }

export function buildMist(track: Track, preset: Preset): MistExtra {
  const sheets = mistSheets(track, MIST_SHEETS[preset]);
  const pos: number[] = [], attr: number[] = [], idx: number[] = [];
  sheets.forEach((s, k) => {
    const c = Math.cos(s.yaw), n = Math.sin(s.yaw);
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      const lx = (u - 0.5) * SHEET.long, lz = (v - 0.5) * SHEET.wide;
      pos.push(s.x + lx * c - lz * n, s.y, s.z + lx * n + lz * c);
      attr.push(u, v, (k * 0.618) % 1);
    }
    const b = k * 4;
    idx.push(b, b + 2, b + 1, b, b + 3, b + 2);
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geometry.setAttribute('aSheet', new THREE.Float32BufferAttribute(attr, 3));
  geometry.setIndex(idx);
  geometry.computeBoundingSphere();
  const material = new THREE.ShaderMaterial({
    vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide,
    uniforms: { uFog: { value: new THREE.Color() }, uFogSun: { value: new THREE.Color() }, uSunDir: { value: new THREE.Vector3() }, uAmt: { value: 0 }, uTime: { value: 0 } },
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'venice-mist';
  mesh.renderOrder = 4;
  mesh.visible = false;
  const u = material.uniforms;
  const route = track.def.id;
  return {
    object: mesh, sheets, mesh,
    update(time: number, a: Atmosphere) {
      const amt = sheets.length ? mistAmount(a, route) : 0;
      mesh.visible = amt > 0.01;
      if (!mesh.visible) return;
      u.uAmt.value = amt;
      u.uTime.value = time % 10000;
      u.uFog.value.copy(a.fogColor);
      u.uFogSun.value.copy(a.fogSun);
      u.uSunDir.value.copy(a.sunDir);
    },
    dispose() { geometry.dispose(); material.dispose(); },
  };
}
