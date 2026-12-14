// The plume's geometry, the cloud deck at CLOUD_Y and the mist banks (CITY.md 7.4, 7.5, 7.6;
// ATMOSPHERE 4.4, 5.6, 7.3). The plume is drawn inside the massif's draw (art/massif.ts); the others are
// one draw each:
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
import { Simplex } from '../../../core/rng';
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

// ---------------------------------------------------------------- the cloud deck (ATMOSPHERE 4.4)

/** The deck: a 24 km square centred at (150, -1500), at CLOUD_Y. */
export const DECK = { x: 150, z: -1500, size: 24000, y: CLOUD_Y, drift: 6, bearing: 70 } as const;
/** The far fade, as fractions of the camera's far plane (CITY.md 7.5). */
export const DECK_FADE: [number, number] = [0.5, 0.95];
/** fbm octaves by preset, Low / Medium / High / Ultra */
export const DECK_OCTAVES = [1, 2, 3, 3];

/** The deck's rings (m from its centre): a near disc fine enough that its real depth hides the land
 *  under 60 m out to the far plane, then a far band out to 16 km drawn as a backdrop. */
export const DECK_RINGS = [0, 250, 500, 800, 1100, 1450, 1800, 2200, 2600, 3000, 3500, 4000, 4700, 5500, 6500, 7700, 9200, 11000, 13300, 16000];
export const DECK_SPOKES = 96;
/** The far band's cumulus: the tops rise from 0 at 4 km to `lift` m at the rim, unevenly. */
export const DECK_CUMULUS = { from: 4000, lift: 260 };

const deckVert = /* glsl */ `
attribute float aLift;
uniform float uFar;
varying vec3 vWP;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  wp.y += aLift;
  vWP = wp.xyz;
  vec4 p = projectionMatrix * viewMatrix * wp;
  // past 0.95 of the far plane the deck is a backdrop at the far plane, like the massif: never
  // clipped, and the massif (drawn after, at the far plane) paints over it, so the peaks keep their feet
  if (distance(wp.xyz, cameraPosition) > ${DECK_FADE[1].toFixed(2)} * uFar) p.z = p.w;
  gl_Position = p;
}`;

// built on first use: massif.ts and this file import each other, so HAZE_GLSL is not yet set
// while this module first runs (a module-level string would hold `undefined`)
const deckFrag = () => /* glsl */ `
uniform vec3 uLit, uShade, uHorizon, uAway, uGround, uSkyFog, uSkyFogSun, uSunColor;
uniform vec2 uDrift;
uniform float uFar, uGlow, uSunVis, uNight;
uniform vec3 uMoonDir;
uniform sampler2D uNoise;
varying vec3 vWP;
${sunSideGLSL}
${HAZE_GLSL}
float deckN(vec2 p) {
  // big cells (a 2.5 km first octave): billows, not waves
  float n = texture2D(uNoise, p * 0.0004).r * 0.6;
  float amp = 0.6;
#if OCTAVES > 1
  n += texture2D(uNoise, p * 0.0011 + 0.37).g * 0.28; amp += 0.28;
#endif
#if OCTAVES > 2
  n += texture2D(uNoise, p * 0.0029 + 0.71).b * 0.12; amp += 0.12;
#endif
  return clamp((n / amp - 0.5) * 1.7 + 0.5, 0.0, 1.0);
}
void main() {
  vec2 p = vWP.xz - uDrift;
  float n = deckN(p);
#if OCTAVES > 1
  float e = 6.0;
  vec3 N = normalize(vec3(-(deckN(p + vec2(e, 0.0)) - n) / e * 60.0, 1.0, -(deckN(p + vec2(0.0, e)) - n) / e * 60.0));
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
  c += uFogSun * pow(max(dot(V, L), 0.0), 2.0) * 0.1; // a broad brightening toward the sun, no glitter path
  c = evHaze(c, vWP);
  // the sky dome's own colour just under the horizon in this direction (render/sky.ts), so the deck
  // has become the horizon before the far plane clips it
  float side = dwSunSide(V, L);
  vec3 hz = mix(uAway, uHorizon, side);
  vec3 fogc = mix(uSkyFog, uSkyFogSun, side);
  float sd = max(dot(V, L), 0.0);
  vec3 skyc = mix(mix(hz, fogc, 0.6), uGround, 1.0 - smoothstep(-0.22, 0.0, V.y));
  skyc = mix(skyc, fogc + uSunColor * pow(sd, 8.0) * 0.12 * uGlow, exp(-max(V.y + 0.01, 0.0) * 18.0) * 0.65);
  // only the far band's last few km melt toward the sky: the rim's uneven cumulus tops stay an outline
  c = mix(c, skyc, 0.8 * smoothstep(9000.0, 16000.0, dist));
  gl_FragColor = vec4(c, 1.0);
}`;

const toward = (b: number) => new THREE.Vector2(Math.sin(b * R), -Math.cos(b * R));

/** The deck's far-fade weight at a distance d for a camera far plane `far` (0 near, 1 the sky's). */
export function deckFade(d: number, far: number) {
  return THREE.MathUtils.smoothstep(d, DECK_FADE[0] * far, DECK_FADE[1] * far);
}

const nCu = new Simplex(6060);

/** The deck: DECK_RINGS x DECK_SPOKES round (DECK.x, DECK.z), every vertex at CLOUD_Y; the far band's
 *  cumulus tops ride in `aLift` (m), lumpy along the rim by bearing and growing outward. */
export function deckGeometry(): THREE.BufferGeometry {
  const pos: number[] = [], lift: number[] = [], idx: number[] = [];
  const n = DECK_SPOKES, C = DECK_CUMULUS;
  DECK_RINGS.forEach((r, i) => {
    const k = Math.max(0, (r - C.from) / (DECK_RINGS[DECK_RINGS.length - 1] - C.from));
    for (let j = 0; j < (i === 0 ? 1 : n); j++) {
      const b = (j / n) * Math.PI * 2;
      pos.push(DECK.x + r * Math.sin(b), DECK.y, DECK.z - r * Math.cos(b));
      // heaped tops: a few broad towers and many small ones, never below the deck
      const t = 0.6 * Math.max(0, nCu.noise(Math.cos(b) * 2.2 + r * 1e-4, Math.sin(b) * 2.2)) + 0.4 * (0.5 + 0.5 * nCu.noise(b * 7.3, r * 3e-4 + 4));
      lift.push(C.lift * k * k * t);
    }
  });
  for (let j = 0; j < n; j++) idx.push(0, 1 + ((j + 1) % n), 1 + j);
  for (let i = 1; i + 1 < DECK_RINGS.length; i++) {
    const a0 = 1 + (i - 1) * n, b0 = a0 + n;
    for (let j = 0; j < n; j++) {
      const j2 = (j + 1) % n;
      idx.push(a0 + j, a0 + j2, b0 + j, a0 + j2, b0 + j2, b0 + j);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aLift', new THREE.Float32BufferAttribute(lift, 1));
  g.setIndex(idx);
  g.computeBoundingSphere();
  return g;
}

function deckExtra(preset: string): CityExtra {
  const geometry = deckGeometry();
  const material = new THREE.ShaderMaterial({
    vertexShader: deckVert, fragmentShader: deckFrag(), fog: false,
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

const mistFrag = () => /* glsl */ `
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
    vertexShader: mistVert, fragmentShader: mistFrag(), transparent: true, depthWrite: false, fog: false,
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
  // the plume is drawn by the massif's extra, in its draw; mist banks are off on Low and Medium
  // (CITY.md 12.3 cut 4)
  const out = [deckExtra(p)];
  if (p !== 'low' && p !== 'medium') out.push(mistExtra());
  return out;
}
