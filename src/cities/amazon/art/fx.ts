// Sumaúma Falls' air (P7, CITY.md 11.3): mist banks over the water, light shafts through the canopy
// gaps and the rain streaks of a storm. Each is one draw of a fixed-size buffer filled once; update()
// only writes uniforms, so nothing is allocated per frame. Low has none of them (no object at all).
// Also the small helpers the other P7 modules share (fog uniforms, hour windows, preset sizes).

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { Atmosphere } from '../../../render/tod';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { FALLS, GORGE, FLOODED, LAGOON, CAIMAN_CROSSING, ISLAND } from '../places';

// ---------------------------------------------------------------- shared helpers

export type PresetName = 'low' | 'medium' | 'high' | 'ultra';
export const presetOf = (ctx: ExtrasContext): PresetName => ctx.preset.name as PresetName;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** 1 inside the hour window [from, to] (it may wrap past midnight), easing over `ease` hours. */
export function hourWindow(hour: number, from: number, to: number, ease = 0.2) {
  const h = ((hour % 24) + 24) % 24;
  if (from <= to) return smooth(from - ease, from + ease, h) * (1 - smooth(to - ease, to + ease, h));
  return Math.max(smooth(from - ease, from + ease, h), 1 - smooth(to - ease, to + ease, h));
}

/** The fireflies' night (CITY.md 11.3: from about 19.4 h to 5.2 h). */
export const nightOf = (hour: number) => hourWindow(hour, 19.4, 5.2, 0.25);

/** The weather's fog (0..1), read back from the atmosphere's density (`tod.ts` scales the key's
 *  density by 1 + fog·2.5 + rain·1.6; the day's base with the city's fogScale is about 0.0007). */
export const weatherFog = (a: Atmosphere) => clamp01((a.fogDensity / 0.0007 - 1 - a.rain * 1.6) / 2.5);

/** The scene fog's uniforms (the shared fog chunks are installed before any extra is built). */
export function fogUniforms(): Record<string, THREE.IUniform> {
  return THREE.UniformsUtils.clone(THREE.UniformsLib.fog as Record<string, THREE.IUniform>);
}

/** A canvas texture painted on first use, or a 1×1 white stand-in where there is no canvas (tests). */
export function paintedTexture(w: number, h: number, paint: (g: CanvasRenderingContext2D) => void): THREE.Texture {
  if (typeof document === 'undefined') {
    const t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    t.needsUpdate = true;
    return t;
  }
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  paint(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Quads as one indexed buffer: `n` quads, 4 vertices each, `attrs` item sizes. */
export function quadBuffer(n: number, attrs: Record<string, number>) {
  const g = new THREE.BufferGeometry();
  const arrays: Record<string, Float32Array> = {};
  for (const [k, size] of Object.entries(attrs)) {
    arrays[k] = new Float32Array(n * 4 * size);
    g.setAttribute(k, new THREE.BufferAttribute(arrays[k], size));
  }
  const idx = new Uint32Array(n * 6);
  for (let q = 0; q < n; q++) {
    const v = q * 4;
    idx.set([v, v + 1, v + 2, v + 2, v + 1, v + 3], q * 6);
  }
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  return { g, arrays };
}
/** corners of a quad, in quadBuffer's vertex order */
export const CORNERS = [[-1, 0], [1, 0], [-1, 1], [1, 1]] as const;

/** A deterministic random stream (mulberry32). */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- sizes per preset (CITY.md 11.3)

export const FX_SIZES: Record<PresetName, { mist: number; shafts: number; streaks: number }> = {
  low: { mist: 0, shafts: 0, streaks: 0 },
  medium: { mist: 6, shafts: 8, streaks: 1800 },
  high: { mist: 6, shafts: 8, streaks: 3500 },
  ultra: { mist: 6, shafts: 8, streaks: 5000 },
};

// ---------------------------------------------------------------- mist banks (ATMOSPHERE §5)

/** The six banks: centre, width × height, and the opacity they never drop under (the falls' spray). */
export const MIST_BANKS: { name: string; at: [number, number, number]; w: number; h: number; min: number }[] = [
  { name: 'falls foot', at: [FALLS.spray.x, 8, -445], w: 140, h: 18, min: 0.35 },
  { name: 'gorge', at: [GORGE.x, 10, -380], w: 120, h: 16, min: 0.2 },
  { name: 'flooded forest', at: [FLOODED.x - 30, 2.5, FLOODED.z - 8], w: 320, h: 6, min: 0 },
  { name: 'lily lagoon', at: [LAGOON.x, 1.5, LAGOON.z], w: 140, h: 5, min: 0 },
  { name: 'caiman creek', at: [CAIMAN_CROSSING.x - 8, 3.5, CAIMAN_CROSSING.z + 27], w: 120, h: 6, min: 0 },
  { name: 'river by the island', at: [ISLAND.x, 1.5, ISLAND.z - 35], w: 400, h: 8, min: 0 },
];

/** A bank's opacity at an hour, in a weather (ATMOSPHERE §5). */
export function mistOpacity(hour: number, fog: number, rain: number, min: number) {
  const dawn = hourWindow(hour, 4.6, 7.0, 0.3);
  const night = hourWindow(hour, 18.9, 4.6, 0.3);
  const base = Math.max(0.55 * dawn, 0.35 * night, 0.2);
  let o = base * (0.35 + 0.65 * fog) * (1 + 0.5 * clamp01(rain * 2));
  return Math.min(0.75, Math.max(o, min));
}

const mistVert = /* glsl */ `
attribute vec4 aBank; // xyz centre, w bank index
attribute vec2 aSize;
attribute vec2 aCorner;
uniform float uOp[6];
varying vec2 vCorner;
varying float vOp;
varying vec3 vW;
#include <fog_pars_vertex>
void main() {
  vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
  // a bank faces the camera: a band of haze across the view, seen from beside or from above
  vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  vec3 w = aBank.xyz + right * aCorner.x * aSize.x * 0.5 + up * (aCorner.y - 0.35) * aSize.y;
  vCorner = vec2(aCorner.x, aCorner.y);
  vOp = uOp[int(aBank.w + 0.5)];
  vW = w;
  vec4 mvPosition = viewMatrix * vec4(w, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const mistFrag = /* glsl */ `
uniform vec3 uColor;
uniform float uTime;
varying vec2 vCorner;
varying float vOp;
varying vec3 vW;
#include <fog_pars_fragment>
float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y);
}
void main() {
  // soft at the sides and the top, thinning into the water at the foot
  float side = 1.0 - smoothstep(0.55, 1.0, abs(vCorner.x));
  float vert = smoothstep(0.0, 0.25, vCorner.y) * (1.0 - smoothstep(0.45, 1.0, vCorner.y));
  vec2 p = vW.xz * 0.045 + vec2(uTime * 0.012, uTime * 0.004);
  float n = 0.55 * vn(p) + 0.3 * vn(p * 2.3 + 7.0) + 0.15 * vn(vec2(vW.y * 0.3, p.x * 3.0));
  float a = vOp * side * vert * (0.45 + 0.9 * n);
  if (a < 0.003) discard;
  gl_FragColor = vec4(uColor, a);
  #include <fog_fragment>
}`;

function mistMesh(n: number) {
  const { g, arrays } = quadBuffer(n, { aBank: 4, aSize: 2, aCorner: 2, position: 3 });
  for (let b = 0; b < n; b++) {
    const k = MIST_BANKS[b];
    for (let c = 0; c < 4; c++) {
      const v = b * 4 + c;
      arrays.aBank.set([k.at[0], k.at[1], k.at[2], b], v * 4);
      arrays.aSize.set([k.w, k.h], v * 2);
      arrays.aCorner.set(CORNERS[c], v * 2);
      arrays.position.set(k.at, v * 3);
    }
  }
  const uniforms = {
    ...fogUniforms(),
    uOp: { value: new Array(6).fill(0) as number[] },
    uColor: { value: new THREE.Color() },
    uTime: { value: 0 },
  };
  const mat = new THREE.ShaderMaterial({
    vertexShader: mistVert, fragmentShader: mistFrag, uniforms, transparent: true, depthWrite: false, fog: true,
  });
  const mesh = new THREE.Mesh(g, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  mesh.name = 'amz-mist';
  const update = (time: number, a: Atmosphere) => {
    const fog = weatherFog(a);
    const op = uniforms.uOp.value;
    for (let b = 0; b < n; b++) op[b] = mistOpacity(a.hour, fog, a.rain, MIST_BANKS[b].min);
    uniforms.uColor.value.copy(a.fogColor).multiplyScalar(0.5 + (0.5 * Math.min(a.sunIntensity, 4)) / 4)
      .lerp(a.fogSun, 0.25);
    uniforms.uTime.value = time;
  };
  return { mesh, update, quads: n };
}

// ---------------------------------------------------------------- light shafts (ATMOSPHERE §5)

/** Road metres where the shafts stand, per route: Buttress Alley, the Canopy Stair, the Lianas. */
export const SHAFT_S: Record<string, number[]> = {
  'amazon-canopy': [330, 420, 515, 590, 1200, 1500, 3180, 3360],
  'amazon-varzea': [200, 270, 340, 410, 470, 540, 660, 760],
};

const shaftVert = /* glsl */ `
attribute vec3 aBase;   // the shaft's foot beside the road
attribute vec2 aCorner; // x across, y along (0 foot, 1 top)
attribute vec2 aShape;  // width, seed
uniform vec3 uSunDir;
varying vec2 vCorner;
varying float vNear;
varying float vSeed;
void main() {
  vec3 axis = normalize(uSunDir);
  float len = clamp(30.0 / max(axis.y, 0.12), 30.0, 110.0);
  vec3 mid = aBase + axis * len * 0.5;
  vec3 side = normalize(cross(axis, normalize(cameraPosition - mid)) + vec3(1e-4, 0.0, 0.0));
  float wide = aShape.x * mix(0.8, 1.35, aCorner.y);
  vec3 w = aBase + axis * len * aCorner.y + side * aCorner.x * wide * 0.5;
  vCorner = aCorner;
  vSeed = aShape.y;
  // fade out within 8 m of the camera so it never meets the quad
  vNear = smoothstep(8.0, 20.0, distance(cameraPosition, w));
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
}`;

const shaftFrag = /* glsl */ `
uniform vec3 uColor;
uniform float uTime;
varying vec2 vCorner;
varying float vNear;
varying float vSeed;
void main() {
  float across = 1.0 - smoothstep(0.15, 1.0, abs(vCorner.x));
  float along = smoothstep(0.0, 0.25, vCorner.y) * (1.0 - smoothstep(0.55, 1.0, vCorner.y));
  float flick = 0.85 + 0.15 * sin(uTime * 0.7 + vSeed * 40.0 + vCorner.x * 3.0);
  gl_FragColor = vec4(uColor * across * along * vNear * flick, 1.0);
}`;

function shaftMesh(track: Track, n: number) {
  const { g, arrays } = quadBuffer(n, { aBase: 3, aCorner: 2, aShape: 2, position: 3 });
  const list = SHAFT_S[track.def.id] ?? Array.from({ length: n }, (_, i) => 200 + i * 60);
  const r = rng(77);
  for (let q = 0; q < n; q++) {
    const s = list[q % list.length];
    const i = track.idx(Math.round(s / track.ds));
    const side = q % 2 ? 1 : -1;
    const lat = side * (track.halfW[i] + 4 + r() * 6);
    const x = track.x[i] + track.rx[i] * lat, z = track.z[i] + track.rz[i] * lat;
    const y = Math.max(track.terrainHeight(x, z, i), track.y[i] - 1);
    const width = 4 + r() * 4, seed = r();
    for (let c = 0; c < 4; c++) {
      const v = q * 4 + c;
      arrays.aBase.set([x, y, z], v * 3);
      arrays.aCorner.set([CORNERS[c][0], CORNERS[c][1]], v * 2);
      arrays.aShape.set([width, seed], v * 2);
      arrays.position.set([x, y, z], v * 3);
    }
  }
  const uniforms = { uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uColor: { value: new THREE.Color() }, uTime: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    vertexShader: shaftVert, fragmentShader: shaftFrag, uniforms, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(g, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;
  mesh.name = 'amz-shafts';
  const update = (time: number, a: Atmosphere) => {
    // only while the sun is 4–40° up under a broken sky
    const el = Math.asin(Math.max(-1, Math.min(1, a.sunDir.y))) * 57.2958;
    const vis = smooth(3, 6, el) * (1 - smooth(36, 42, el)) * (1 - smooth(0.5, 0.65, a.cloudCover));
    const k = 0.09 * (1 - weatherFog(a)) * vis * a.sunIntensity; // brighter than ATMOSPHERE's 0.036: they vanished against the sky
    mesh.visible = k > 0.002;
    uniforms.uColor.value.copy(a.sunColor).multiplyScalar(k);
    uniforms.uSunDir.value.copy(a.sunDir);
    uniforms.uTime.value = time;
  };
  return { mesh, update, quads: n };
}

// ---------------------------------------------------------------- rain streaks (ATMOSPHERE §7)

/** The streaks' box round the camera: small, so its fixed count reads as a downpour near the car. */
export const RAIN_BOX: [number, number, number] = [36, 24, 36];

const rainVert = /* glsl */ `
attribute vec3 aOff;    // a place in the box
attribute vec2 aCorner; // x across, y 0 head / 1 tail
attribute float aRand;
uniform vec3 uBox;
uniform vec3 uFall;     // the rain's velocity (m/s)
uniform vec3 uRel;      // the rain's velocity relative to the camera
uniform float uTime;
varying float vA;
void main() {
  vec3 p = aOff + uFall * uTime * (0.85 + 0.3 * aRand);
  p = mod(p - cameraPosition + uBox * 0.5, uBox) - uBox * 0.5 + cameraPosition;
  // streak length: the relative speed over a 60th of a second, times 1.5
  vec3 tail = -uRel * (1.5 / 60.0);
  float L = length(tail);
  tail *= clamp(L, 0.9, 4.0) / max(L, 1e-3);
  vec3 toCam = normalize(cameraPosition - p);
  vec3 side = normalize(cross(normalize(tail), toCam) + vec3(1e-4, 0.0, 0.0));
  vec3 w = p + tail * aCorner.y + side * aCorner.x * 0.009 * (1.0 + aRand) * (0.6 + 0.08 * distance(p, cameraPosition));
  float d = distance(p, cameraPosition);
  vA = (1.0 - smoothstep(11.0, 18.0, d)) * smoothstep(0.6, 2.0, d) * (1.0 - 0.6 * aCorner.y);
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
}`;

const rainFrag = /* glsl */ `
uniform vec3 uColor;
uniform float uAlpha;
varying float vA;
void main() {
  gl_FragColor = vec4(uColor, uAlpha * vA);
}`;

function rainMesh(n: number) {
  const { g, arrays } = quadBuffer(n, { aOff: 3, aCorner: 2, aRand: 1, position: 3 });
  const r = rng(31);
  for (let q = 0; q < n; q++) {
    const o = [(r() - 0.5) * RAIN_BOX[0], (r() - 0.5) * RAIN_BOX[1], (r() - 0.5) * RAIN_BOX[2]];
    const rr = r();
    for (let c = 0; c < 4; c++) {
      const v = q * 4 + c;
      arrays.aOff.set(o, v * 3);
      arrays.aCorner.set([CORNERS[c][0], CORNERS[c][1]], v * 2);
      arrays.aRand[v] = rr;
    }
  }
  const uniforms = {
    uBox: { value: new THREE.Vector3(...RAIN_BOX) },
    uFall: { value: new THREE.Vector3(1.4, -9, 0.6) },
    uRel: { value: new THREE.Vector3(1.4, -9, 0.6) },
    uTime: { value: 0 },
    uColor: { value: new THREE.Color('#c8d4d8') },
    uAlpha: { value: 0 },
  };
  const mat = new THREE.ShaderMaterial({
    vertexShader: rainVert, fragmentShader: rainFrag, uniforms, transparent: true, depthWrite: false,
  });
  const mesh = new THREE.Mesh(g, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  mesh.visible = false;
  mesh.name = 'amz-rain';
  const last = new THREE.Vector3();
  const vel = new THREE.Vector3();
  let lastT = -1;
  const base = new THREE.Color('#c8d4d8');
  const update = (time: number, a: Atmosphere, camera: THREE.Camera) => {
    const dt = time - lastT;
    if (lastT >= 0 && dt > 1e-3 && dt < 0.6) {
      // the camera's velocity, smoothed: the streaks stretch at speed
      const k = Math.min(1, dt * 6);
      vel.x += ((camera.position.x - last.x) / dt - vel.x) * k;
      vel.y += ((camera.position.y - last.y) / dt - vel.y) * k;
      vel.z += ((camera.position.z - last.z) / dt - vel.z) * k;
    } else vel.set(0, 0, 0);
    last.copy(camera.position);
    lastT = time;
    mesh.visible = a.rain > 0.02;
    uniforms.uRel.value.copy(uniforms.uFall.value).sub(vel);
    uniforms.uTime.value = time;
    uniforms.uAlpha.value = 0.34 * Math.min(1, a.rain * 1.3);
    // lit by the sky: bright by day, dim at night
    uniforms.uColor.value.copy(base).multiplyScalar(0.25 + 0.75 * Math.min(1, a.envIntensity));
  };
  return { mesh, update, quads: n };
}

// ---------------------------------------------------------------- the extra

/** The mist banks, light shafts and rain streaks; nothing at all on Low. */
export function fx(track: Track, ctx: ExtrasContext): CityExtra[] {
  const size = FX_SIZES[presetOf(ctx)] ?? FX_SIZES.medium;
  if (!size.mist && !size.shafts && !size.streaks) return [];
  const group = new THREE.Group();
  group.name = 'amz-fx';
  const mist = mistMesh(size.mist), shafts = shaftMesh(track, size.shafts), rain = rainMesh(size.streaks);
  const parts = [mist, shafts, rain];
  for (const p of parts) group.add(p.mesh);
  return [{
    object: group,
    update(time, atm, camera) {
      mist.update(time, atm);
      shafts.update(time, atm);
      rain.update(time, atm, camera);
    },
    dispose() {
      for (const p of parts) {
        p.mesh.geometry.dispose();
        (p.mesh.material as THREE.Material).dispose();
      }
    },
  }];
}
