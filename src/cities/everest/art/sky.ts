// The plume, the cloud deck at CLOUD_Y and the mist banks (CITY.md 7.4, 7.5, 7.6; ATMOSPHERE 4.4,
// 5.6, 7.3). Each is one draw:
//   the plume   two crossed ribbons from the summit's lee toward bearing 100, an fbm alpha racing along
//               them; at far depth like the massif (renderOrder -8), with its haze
//   the deck    one 24 km quad at y 60, opaque and writing depth (it hides everything below), fbm tops
//               drifting toward 070, fake relief, gaps, forward scatter; it becomes the sky's own
//               below-horizon colour between 0.5 and 0.95 of the far plane, so it meets the dome
//   the mist    six soft quads: three rising out of the Sky Rift, one in the crevasse, two at the
//               valley mouth south of the start (off on Low)

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import type { Atmosphere } from '../../../render/tod';
import { getTextures } from '../../../render/textures';
import { sunSideGLSL } from '../../../render/shaderChunks';
import { CLOUD_Y } from '../places';
import { ALPENGLOW, SKY_KEYS } from '../sky';
import { CAVE_VIEW } from '../tunnel';
import { CREVASSE, SKY_RIFT, type Slot } from '../shape';
import { HAZE_GLSL, hazeUniforms, setHaze, alpenglowK, nightness } from './massif';

const R = Math.PI / 180;
const presetIndex = (name: string) => (name === 'low' ? 0 : name === 'medium' ? 1 : name === 'high' ? 2 : 3);

// ---------------------------------------------------------------- the plume (ATMOSPHERE 5.6)

/** Where the plume tears off the summit's lee side (LANDMARKS 4.8), its bearing and length (m). */
export const PLUME = { x: -60, y: 1185, z: -6000, bearing: 100, length: 2200, w0: 60, w1: 620, sag: 160, twist: 15, tilt: 35 } as const;
/** Segments along x across each ribbon, Low / Medium / High / Ultra. */
export const PLUME_SEGMENTS: [number, number][] = [[16, 4], [24, 6], [24, 6], [32, 8]];

/** Two crossed ribbons (one upright, one tilted 35°), with uv = (along, across). */
export function plumeGeometry(preset: string): THREE.BufferGeometry {
  const [na, nc] = PLUME_SEGMENTS[presetIndex(preset)];
  const P = PLUME;
  const dx = Math.sin(P.bearing * R), dz = -Math.cos(P.bearing * R);
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (const tilt of [0, P.tilt]) {
    const base = pos.length / 3;
    for (let i = 0; i <= na; i++) {
      const u = i / na;
      const cx = P.x + dx * P.length * u, cy = P.y - P.sag * u * u, cz = P.z + dz * P.length * u;
      const w = P.w0 + (P.w1 - P.w0) * Math.pow(u, 0.9);
      const th = (tilt + P.twist * u) * R;
      // the ribbon's width direction: up, turned about the ribbon's axis
      const sx = -dz * Math.sin(th), sy = Math.cos(th), sz = dx * Math.sin(th);
      for (let j = 0; j <= nc; j++) {
        const v = j / nc, o = (v - 0.5) * w;
        pos.push(cx + sx * o, cy + sy * o, cz + sz * o);
        uv.push(u, v);
      }
    }
    for (let i = 0; i < na; i++) for (let j = 0; j < nc; j++) {
      const a = base + i * (nc + 1) + j, b = a + 1, c = a + nc + 1, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

/** The plume's strength from cloud cover: it fades out as the cloud passes 0.6. */
export function plumeVisibility(cloud: number) {
  return 1 - THREE.MathUtils.smoothstep(cloud, 0.5, 0.68);
}

const plumeVert = /* glsl */ `
varying vec2 vUv;
varying vec3 vWP;
varying vec3 vN;
void main() {
  vUv = uv;
  vN = normal;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWP = wp.xyz;
  vec4 p = projectionMatrix * viewMatrix * wp;
  p.z = p.w;
  gl_Position = p;
}`;

const plumeFrag = /* glsl */ `
uniform vec3 uLit, uShade, uAlpen, uSunColor;
uniform float uTime, uVis, uAlpK, uSunI;
uniform sampler2D uNoise;
varying vec2 vUv;
varying vec3 vWP;
varying vec3 vN;
${sunSideGLSL}
${HAZE_GLSL}
void main() {
  vec2 q = vUv * vec2(6.0, 1.6) - vec2(uTime * 0.09, 0.0);
  float f = texture2D(uNoise, q * 0.25).r * 0.6 + texture2D(uNoise, q * 0.61 + 0.3).g * 0.4;
  float u = vUv.x;
  float a = smoothstep(0.28, 0.62, f) * sin(3.14159 * vUv.y) * pow(1.0 - u, 0.7) * smoothstep(0.0, 0.03, u);
  vec3 V = normalize(vWP - cameraPosition);
  vec3 n = normalize(vN);
  float lit = 0.5 + 0.5 * abs(dot(uSunDir, n));
  float day = smoothstep(-0.04, 0.06, uSunDir.y);
  vec3 col = mix(uShade, uLit, lit) * (0.6 + 0.4 * day);
  col += uFogSun * pow(max(dot(V, uSunDir), 0.0), 6.0) * 0.5;
  col += uAlpen * uAlpK * 0.5;
  col = evHaze(col, vWP);
  gl_FragColor = vec4(col, clamp(a * 1.1, 0.0, 0.9) * uVis);
}`;

function plumeExtra(preset: string): CityExtra {
  const geometry = plumeGeometry(preset);
  const material = new THREE.ShaderMaterial({
    vertexShader: plumeVert, fragmentShader: plumeFrag, transparent: true, depthWrite: false, fog: false,
    side: THREE.DoubleSide,
    uniforms: {
      ...hazeUniforms(),
      uLit: { value: new THREE.Color() }, uShade: { value: new THREE.Color() }, uAlpen: { value: new THREE.Color(ALPENGLOW) },
      uTime: { value: 0 }, uVis: { value: 1 }, uAlpK: { value: 0 }, uNoise: { value: getTextures().noise },
    },
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'everest-plume';
  mesh.frustumCulled = false;
  mesh.renderOrder = -8;
  const u = material.uniforms;
  return {
    object: mesh,
    update(time, a) {
      setHaze(u, a);
      (u.uLit.value as THREE.Color).copy(a.cloudLit);
      (u.uShade.value as THREE.Color).copy(a.cloudShade);
      u.uTime.value = time;
      u.uAlpK.value = alpenglowK(Math.asin(THREE.MathUtils.clamp(a.sunDir.y, -1, 1)) / R);
      u.uVis.value = plumeVisibility(a.cloudCover);
      mesh.visible = !CAVE_VIEW.hideOutside && u.uVis.value > 0.004;
    },
    dispose() { geometry.dispose(); material.dispose(); },
  };
}

// ---------------------------------------------------------------- the cloud deck (ATMOSPHERE 4.4)

/** The deck: a 24 km square centred at (150, -1500), at CLOUD_Y. */
export const DECK = { x: 150, z: -1500, size: 24000, y: CLOUD_Y, drift: 6, bearing: 70 } as const;
/** The far fade, as fractions of the camera's far plane (CITY.md 7.5). */
export const DECK_FADE: [number, number] = [0.5, 0.95];
/** fbm octaves by preset, Low / Medium / High / Ultra */
export const DECK_OCTAVES = [1, 2, 3, 3];

const deckVert = /* glsl */ `
varying vec3 vWP;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWP = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

const deckFrag = /* glsl */ `
uniform vec3 uLit, uShade, uHorizon, uAway, uGround, uSkyFog, uSkyFogSun, uSunColor;
uniform vec2 uDrift;
uniform float uFar, uGlow, uSunVis, uNight;
uniform vec3 uMoonDir;
uniform sampler2D uNoise;
varying vec3 vWP;
${sunSideGLSL}
${HAZE_GLSL}
float deckN(vec2 p) {
  float n = texture2D(uNoise, p * 0.0012).r * 0.6;
  float amp = 0.6;
#if OCTAVES > 1
  n += texture2D(uNoise, p * 0.0031 + 0.37).g * 0.28; amp += 0.28;
#endif
#if OCTAVES > 2
  n += texture2D(uNoise, p * 0.0079 + 0.71).b * 0.12; amp += 0.12;
#endif
  return clamp((n / amp - 0.5) * 1.7 + 0.5, 0.0, 1.0);
}
void main() {
  vec2 p = vWP.xz - uDrift;
  float n = deckN(p);
#if OCTAVES > 1
  float e = 6.0;
  vec3 N = normalize(vec3(-(deckN(p + vec2(e, 0.0)) - n) / e * 120.0, 1.0, -(deckN(p + vec2(0.0, e)) - n) / e * 120.0));
#else
  vec3 N = vec3(0.0, 1.0, 0.0);
#endif
  vec3 L = normalize(uSunDir);
  float lit = clamp(dot(N, L) * 0.6 + 0.4, 0.0, 1.0);
  vec3 c = mix(uShade, uLit, lit) * (0.55 + 0.45 * uSunVis) * 0.85;
  // a clear night: the tops catch the moon behind the driver and the starlight, a pale sea under the stars
  c += (uLit * 0.9 + vec3(0.05, 0.06, 0.09)) * (0.5 + 0.5 * clamp(dot(N, normalize(uMoonDir)) * 0.6 + 0.4, 0.0, 1.0)) * uNight;
  c *= mix(0.6, 1.0, smoothstep(0.12, 0.18, n)); // gaps: depth under the tops
  vec3 V = vWP - cameraPosition;
  float dist = length(V);
  V /= max(dist, 1e-3);
  c += uFogSun * pow(max(dot(V, L), 0.0), 8.0) * 0.35;
  c = evHaze(c, vWP);
  // the sky dome's own colour just under the horizon in this direction (render/sky.ts), so the deck
  // has become the horizon before the far plane clips it
  float side = dwSunSide(V, L);
  vec3 hz = mix(uAway, uHorizon, side);
  vec3 fogc = mix(uSkyFog, uSkyFogSun, side);
  float sd = max(dot(V, L), 0.0);
  vec3 skyc = mix(mix(hz, fogc, 0.6), uGround, 1.0 - smoothstep(-0.22, 0.0, V.y));
  skyc = mix(skyc, fogc + uSunColor * pow(sd, 8.0) * 0.12 * uGlow, exp(-max(V.y + 0.01, 0.0) * 18.0) * 0.65);
  c = mix(c, skyc, smoothstep(${DECK_FADE[0].toFixed(2)} * uFar, ${DECK_FADE[1].toFixed(2)} * uFar, dist));
  gl_FragColor = vec4(c, 1.0);
}`;

const toward = (b: number) => new THREE.Vector2(Math.sin(b * R), -Math.cos(b * R));

/** The deck's far-fade weight at a distance d for a camera far plane `far` (0 near, 1 the sky's). */
export function deckFade(d: number, far: number) {
  return THREE.MathUtils.smoothstep(d, DECK_FADE[0] * far, DECK_FADE[1] * far);
}

function deckExtra(preset: string): CityExtra {
  const geometry = new THREE.PlaneGeometry(DECK.size, DECK.size, 1, 1);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(DECK.x, DECK.y, DECK.z);
  const material = new THREE.ShaderMaterial({
    vertexShader: deckVert, fragmentShader: deckFrag, fog: false,
    defines: { OCTAVES: DECK_OCTAVES[presetIndex(preset)] },
    uniforms: {
      ...hazeUniforms(),
      uLit: { value: new THREE.Color() }, uShade: { value: new THREE.Color() },
      uHorizon: { value: new THREE.Color() }, uAway: { value: new THREE.Color() }, uGround: { value: new THREE.Color() },
      uSkyFog: { value: new THREE.Color() }, uSkyFogSun: { value: new THREE.Color() },
      uDrift: { value: new THREE.Vector2() }, uFar: { value: 3600 }, uGlow: { value: 1 }, uSunVis: { value: 1 },
      uNight: { value: 0 }, uMoonDir: { value: new THREE.Vector3(0, 1, 0) },
      uNoise: { value: getTextures().noise },
    },
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'everest-cloud-deck';
  mesh.frustumCulled = false;
  mesh.renderOrder = 1; // after the terrain, among the opaque
  const u = material.uniforms;
  const wind = toward(DECK.bearing).multiplyScalar(DECK.drift);
  return {
    object: mesh,
    update(time, a, camera) {
      mesh.visible = !CAVE_VIEW.hideOutside;
      setHaze(u, a);
      (u.uLit.value as THREE.Color).copy(a.cloudLit);
      (u.uShade.value as THREE.Color).copy(a.cloudShade);
      (u.uHorizon.value as THREE.Color).copy(a.horizon);
      (u.uAway.value as THREE.Color).copy(a.away);
      (u.uGround.value as THREE.Color).copy(a.ground);
      (u.uSkyFog.value as THREE.Color).copy(a.fogColor);
      (u.uSkyFogSun.value as THREE.Color).copy(a.fogSun);
      // wrap the drift well inside the noise's period so float precision holds all race long
      (u.uDrift.value as THREE.Vector2).copy(wind).multiplyScalar(time % 25000);
      u.uFar.value = (camera as THREE.PerspectiveCamera).far ?? 3600;
      u.uGlow.value = a.glow;
      u.uSunVis.value = THREE.MathUtils.smoothstep(a.sunDir.y, -0.04, 0.06);
      u.uNight.value = nightness(a);
      (u.uMoonDir.value as THREE.Vector3).copy(a.moonDir);
    },
    dispose() { geometry.dispose(); material.dispose(); },
  };
}

// ---------------------------------------------------------------- mist banks (ATMOSPHERE 7.3)

/** A point a fraction t along a slot's centre line. */
function slotAt(s: Slot, t: number): [number, number] {
  return [s.from[0] + (s.to[0] - s.from[0]) * t, s.from[1] + (s.to[1] - s.from[1]) * t];
}

/** The six banks: kind 0 rises out of the Sky Rift, 1 lies in the crevasse, 2 is the valley mouth's
 *  dawn mist. Centre (x, y, z), size (w, h), phase. */
export const MIST_BANKS: { kind: 0 | 1 | 2; x: number; y: number; z: number; w: number; h: number; phase: number }[] = [
  ...[0.25, 0.5, 0.78].map((t, i) => { const [x, z] = slotAt(SKY_RIFT, t); return { kind: 0 as const, x, y: 200, z, w: 130 + 40 * i, h: 55, phase: i * 0.37 }; }),
  (() => { const [x, z] = slotAt(CREVASSE, 0.3); return { kind: 1 as const, x, y: 128, z, w: 150, h: 26, phase: 0 }; })(),
  { kind: 2, x: -60, y: 92, z: 330, w: 320, h: 45, phase: 0.2 },
  { kind: 2, x: 140, y: 88, z: 420, w: 360, h: 50, phase: 0.6 },
];
/** How far a rift bank rises before it fades and starts again (m), and its speed (m/s). */
export const MIST_RISE = { span: 80, speed: 0.5 };

/** The weather key's fog at this moment, recovered from the atmosphere: tod.ts multiplies the key's
 *  density by (1 + 2.5 fog) (Everest has no rain), so fog = (density / key density - 1) / 2.5. */
/** each sky key's fog density, read once */
const KEY_FOG_D = SKY_KEYS.map((k) => Number(k.fogD ?? 0.0002));
const fd = (i: number) => KEY_FOG_D[i];

export function weatherFog(a: Atmosphere) {
  const h = ((a.hour % 24) + 24) % 24;
  let d = fd(0);
  for (let i = 1; i < SKY_KEYS.length; i++) {
    const h0 = SKY_KEYS[i - 1].h, h1 = SKY_KEYS[i].h;
    if (h <= h1) { d = fd(i - 1) + (fd(i) - fd(i - 1)) * ((h - h0) / Math.max(1e-6, h1 - h0)); break; }
  }
  return Math.max(0, (a.fogDensity / Math.max(d, 1e-7) - 1) / 2.5);
}

/** Each kind's opacity: the rift 0.35 by day and 0.55 at dusk, the crevasse 0.3, the valley mouth
 *  min(0.6, 4 fog). */
export function mistOpacity(a: Atmosphere, out: THREE.Vector3) {
  return out.set(0.35 + 0.2 * THREE.MathUtils.smoothstep(a.lights, 0.1, 0.5), 0.3, Math.min(0.6, 4 * weatherFog(a)));
}

const mistVert = /* glsl */ `
attribute vec3 aCentre;
attribute vec4 aBank; // w, h, kind, phase
attribute vec2 aCorner;
uniform float uTime;
uniform vec3 uOpac;
varying vec2 vC;
varying float vA;
varying float vPh;
varying vec3 vWP;
void main() {
  vec3 c = aCentre;
  float kind = aBank.z;
  float fade = 1.0;
  if (kind < 0.5) {
    float r = mod(uTime * ${MIST_RISE.speed.toFixed(2)} + aBank.w * ${MIST_RISE.span.toFixed(1)}, ${MIST_RISE.span.toFixed(1)});
    c.y += r;
    fade = sin(3.14159 * r / ${MIST_RISE.span.toFixed(1)});
  }
  vA = fade * (kind < 0.5 ? uOpac.x : kind < 1.5 ? uOpac.y : uOpac.z);
  // turned to face the camera about the vertical
  vec2 to = normalize(cameraPosition.xz - c.xz + vec2(1e-3, 0.0));
  vec3 right = vec3(-to.y, 0.0, to.x);
  vec3 wp = c + right * aCorner.x * aBank.x * 0.5 + vec3(0.0, aCorner.y * aBank.y * 0.5, 0.0);
  vWP = wp;
  vC = aCorner;
  vPh = aBank.w;
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
}`;

const mistFrag = /* glsl */ `
uniform vec3 uLit, uShade;
uniform float uTime;
uniform sampler2D uNoise;
varying vec2 vC;
varying float vA;
varying float vPh;
varying vec3 vWP;
${sunSideGLSL}
${HAZE_GLSL}
void main() {
  // soft edges: an ellipse that thins out to the sides and the top, torn by drifting noise
  float edge = 1.0 - smoothstep(0.3, 1.0, length(vC * vec2(1.0, 1.25)));
  float n = texture2D(uNoise, vec2(vC.x * 0.35 + vPh + uTime * 0.004, vC.y * 0.2 + vPh * 1.7)).r;
  float a = vA * edge * smoothstep(0.25, 0.7, n);
  vec3 col = evHaze(mix(uShade, uLit, 0.65), vWP);
  gl_FragColor = vec4(col, a);
}`;

function mistExtra(): CityExtra {
  const n = MIST_BANKS.length;
  const centre = new Float32Array(n * 4 * 3), bank = new Float32Array(n * 4 * 4), corner = new Float32Array(n * 4 * 2);
  const idx: number[] = [];
  const C = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  MIST_BANKS.forEach((b, i) => {
    for (let k = 0; k < 4; k++) {
      const v = i * 4 + k;
      centre.set([b.x, b.y, b.z], v * 3);
      bank.set([b.w, b.h, b.kind, b.phase], v * 4);
      corner.set(C[k], v * 2);
    }
    idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  });
  const geometry = new THREE.BufferGeometry();
  // position is unused by the shader (aCentre and aCorner place the quad); three needs one
  geometry.setAttribute('position', new THREE.BufferAttribute(centre, 3));
  geometry.setAttribute('aCentre', new THREE.BufferAttribute(centre, 3));
  geometry.setAttribute('aBank', new THREE.BufferAttribute(bank, 4));
  geometry.setAttribute('aCorner', new THREE.BufferAttribute(corner, 2));
  geometry.setIndex(idx);
  const material = new THREE.ShaderMaterial({
    vertexShader: mistVert, fragmentShader: mistFrag, transparent: true, depthWrite: false, fog: false,
    side: THREE.DoubleSide,
    uniforms: {
      ...hazeUniforms(),
      uLit: { value: new THREE.Color() }, uShade: { value: new THREE.Color() }, uOpac: { value: new THREE.Vector3() },
      uTime: { value: 0 }, uNoise: { value: getTextures().noise },
    },
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'everest-mist';
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  const u = material.uniforms;
  return {
    object: mesh,
    update(time, a) {
      mesh.visible = !CAVE_VIEW.hideOutside;
      setHaze(u, a);
      (u.uLit.value as THREE.Color).copy(a.cloudLit);
      (u.uShade.value as THREE.Color).copy(a.cloudShade);
      mistOpacity(a, u.uOpac.value as THREE.Vector3);
      u.uTime.value = time % 10000;
    },
    dispose() { geometry.dispose(); material.dispose(); },
  };
}

export function skyExtras(track: Track, ctx: ExtrasContext): CityExtra[] {
  void track;
  const p = ctx.preset.name;
  const out = [plumeExtra(p), deckExtra(p)];
  if (p !== 'low') out.push(mistExtra());
  return out;
}
