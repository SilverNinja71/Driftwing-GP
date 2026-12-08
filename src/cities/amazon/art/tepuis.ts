// The two tepuis on the northern horizon (P7, CITY.md 11.6; LANDMARKS §18; the profile ported from
// lm/arch.ts's tepui): a flat top, sheer banded walls with dark streaks, a talus skirt and a forested
// foot, with one white thread of a waterfall down the east one's south wall. Generic tabletop
// mountains, not any real tepui's outline. One draw, no shadow, drawn the way the volcano backdrop
// is (render/backdrop.ts): pushed to the far plane so Low's 2,600 m far plane never clips it, with
// its own haze, hidden by cloud and fog.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { Atmosphere } from '../../../render/tod';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { sunSideGLSL } from '../../../render/shaderChunks';
import { TEPUIS } from '../places';
import { presetOf } from './fx';

/** The lathe profile: fraction of the radius, height (as a fraction of the top or a lift over it). */
const PROFILE = (top: number): [number, number][] => [
  [0, top + 4], [0.6, top + 2], [0.93, top], [0.96, top * 0.3], [1.15, top * 0.12], [1.5, 0],
];

/** Segments round each tepui: 960 triangles in all on Medium and up, 480 on Low (the bigger east
 *  tepui gets two thirds of them). */
export const TEPUI_SEGMENTS = { full: [64, 32], low: [32, 16] };

const C = {
  top: new THREE.Color('#5a6a3a'),
  bandA: new THREE.Color('#8a6f5a'),
  bandB: new THREE.Color('#7a604c'),
  skirt: new THREE.Color('#3f5a2a'),
  thread: new THREE.Color('#e8eef0'),
};

/** Both tepuis and the east one's waterfall thread, merged, in world space. Vertex colours carry
 *  the bands; `aH` is the height over the tepui's top (0 foot, 1 cap) and 2 marks the thread. */
export function tepuiGeometry(low: boolean) {
  const segs = low ? TEPUI_SEGMENTS.low : TEPUI_SEGMENTS.full;
  const pos: number[] = [], col: number[] = [], hh: number[] = [], idx: number[] = [];
  const c = new THREE.Color();
  TEPUIS.forEach((t, k) => {
    const n = segs[k];
    const prof = PROFILE(t.top);
    const base = pos.length / 3;
    const cr = Math.cos(t.rot), sr = Math.sin(t.rot);
    for (let j = 0; j < prof.length; j++) {
      const [f, y] = prof[j];
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        // the rim wanders, and the walls are cut by gullies and stand out in buttresses
        const wob = j >= 1 && j <= 4
          ? 1 + 0.035 * Math.sin(a * 5 + k) + 0.02 * Math.sin(a * 11 + 2 * k) + (j >= 2 ? 0.03 * Math.sin(a * 17 + 3 * k) + 0.02 * Math.sin(a * 13 + k) : 0)
          : 1;
        const lx = Math.cos(a) * t.rx * Math.max(f, 0.001) * wob, lz = Math.sin(a) * t.rz * Math.max(f, 0.001) * wob;
        pos.push(t.x + lx * cr - lz * sr, y, t.z + lx * sr + lz * cr);
        if (j <= 2) c.copy(C.top);
        else if (j >= 4) c.copy(C.skirt);
        else c.copy(C.bandA);
        col.push(c.r, c.g, c.b);
        hh.push(j <= 2 ? 1 : j === 3 ? 0.3 : y / t.top);
      }
    }
    // rings: the top (a fan through ring 0's near-centre), the cap, the wall, the talus, the foot
    for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < n; i++) {
      const a = base + j * n + i, b = base + j * n + ((i + 1) % n), d = a + n, e = b + n;
      idx.push(a, b, d, b, e, d);
    }
  });
  // the waterfall thread: a 6 × 300 m strip down the east tepui's south wall
  const e = TEPUIS[0];
  const ang = Math.PI / 2; // local +z: the south side
  const crE = Math.cos(e.rot), srE = Math.sin(e.rot);
  const lx = Math.cos(ang) * e.rx * 0.945, lz = Math.sin(ang) * e.rz * 0.945;
  const wx = e.x + lx * crE - lz * srE, wz = e.z + lx * srE + lz * crE + 6;
  const tb = pos.length / 3;
  for (const [dx, y] of [[-3, e.top - 1], [3, e.top - 1], [-3, e.top - 301], [3, e.top - 301]] as const) {
    pos.push(wx + dx * crE, y, wz - dx * srE);
    col.push(C.thread.r, C.thread.g, C.thread.b);
    hh.push(2);
  }
  idx.push(tb, tb + 2, tb + 1, tb + 1, tb + 2, tb + 3);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('aH', new THREE.Float32BufferAttribute(hh, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

const vert = /* glsl */ `
attribute float aH;
varying vec3 vCol;
varying vec3 vW;
varying vec3 vNormalW;
varying float vH;
void main() {
  vCol = color;
  vH = aH;
  vNormalW = normalize(normal);
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vW = wp.xyz;
  vec4 p = projectionMatrix * viewMatrix * wp;
  p.z = p.w; // at the far plane: never clipped, behind everything that stands in front
  gl_Position = p;
}`;

const frag = /* glsl */ `
uniform vec3 uSunDir, uSunColor, uZenith, uHorizon, uAway, uFog, uFogSun;
uniform float uSunI, uEnv, uHaze, uVis, uMoon, uGlow, uTime;
varying vec3 vCol;
varying vec3 vW;
varying vec3 vNormalW;
varying float vH;
${sunSideGLSL}
void main() {
  vec3 n = normalize(vNormalW);
  vec3 dir = normalize(vW - cameraPosition);
  vec3 albedo = vCol;
  float wall = step(0.29, vH) * step(vH, 0.99);
  if (vH > 1.5) {
    // the thread: a white gradient scrolling down
    albedo = vCol * (0.75 + 0.25 * sin(vW.y * 0.08 + uTime * 3.0));
  } else {
    // horizontal bands 18 m apart, dark streaks down the walls
    float band = step(0.5, fract(vW.y / 36.0));
    albedo *= mix(1.0, mix(1.0, 0.86, band), wall);
    float a = atan(vW.z, vW.x) * 300.0 + vW.x * 0.05 + vW.z * 0.05;
    float streak = pow(abs(sin(a * 0.37 + sin(a * 0.11) * 2.0)), 6.0);
    albedo *= 1.0 - 0.45 * streak * wall;
  }
  vec3 L = normalize(uSunDir);
  float day = smoothstep(-0.02, 0.06, L.y);
  float ndl = max(dot(n, L), 0.0);
  vec3 sky = mix(mix(uAway, uHorizon, 0.5), uZenith, 0.35 + 0.4 * n.y) * uEnv;
  vec3 col = albedo * (uSunColor * uSunI * ndl * day * 0.3183 + sky * 0.75);
  col += albedo * vec3(0.55, 0.65, 1.0) * max(n.y, 0.0) * uMoon * 0.08;
  // its own haze, thick at the foot, thinner at the cap; the fog's colour on its side of the sky
  float side = dwSunSide(dir, L);
  vec3 fogc = mix(uFog, uFogSun, side) + uSunColor * pow(max(dot(dir, L), 0.0), 8.0) * 0.12 * uGlow;
  float hh = clamp(vW.y / 400.0, 0.0, 1.0);
  float haze = clamp(mix(0.62, 0.22, pow(hh, 0.7)) * uHaze, 0.0, 1.0);
  col = mix(col, fogc, haze);
  gl_FragColor = vec4(col, uVis);
}`;

/** The tepuis: one draw. */
export function tepuis(_track: Track, ctx: ExtrasContext): CityExtra[] {
  const geo = tepuiGeometry(presetOf(ctx) === 'low');
  const uniforms = {
    uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunColor: { value: new THREE.Color() },
    uZenith: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() }, uAway: { value: new THREE.Color() },
    uFog: { value: new THREE.Color() }, uFogSun: { value: new THREE.Color() },
    uSunI: { value: 1 }, uEnv: { value: 1 }, uHaze: { value: 1 }, uVis: { value: 1 }, uMoon: { value: 0 },
    uGlow: { value: 1 }, uTime: { value: 0 },
  };
  const mat = new THREE.ShaderMaterial({
    vertexShader: vert, fragmentShader: frag, uniforms, vertexColors: true, transparent: true, depthWrite: false,
    fog: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -9;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.name = 'amz-tepuis';
  return [{
    object: mesh,
    update(time: number, a: Atmosphere) {
      const u = uniforms;
      u.uSunDir.value.copy(a.sunDir);
      u.uSunColor.value.copy(a.sunColor);
      u.uZenith.value.copy(a.zenith);
      u.uHorizon.value.copy(a.horizon);
      u.uAway.value.copy(a.away);
      u.uFog.value.copy(a.fogColor);
      u.uFogSun.value.copy(a.fogSun);
      u.uSunI.value = a.sunIntensity;
      u.uEnv.value = a.envIntensity;
      u.uGlow.value = a.glow;
      u.uMoon.value = a.stars;
      u.uTime.value = time;
      // as the backdrop: thicker haze in thick air, hidden by heavy cloud and fog
      u.uHaze.value = Math.pow(Math.max(a.fogDensity, 1e-5) / 0.00045, 0.35) * 0.8;
      const clouds = 1 - THREE.MathUtils.smoothstep(a.cloudCover, 0.6, 0.97);
      u.uVis.value = clouds * THREE.MathUtils.smoothstep(a.visibility, 0.4, 0.75);
      mesh.visible = u.uVis.value > 0.004;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  }];
}
