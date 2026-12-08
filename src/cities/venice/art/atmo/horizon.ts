// The low horizon ring (CITY.md §11.2, ATMOSPHERE §5.5's fallback): one open ring round the camera
// carrying the Euganean Hills to the west-south-west, the mainland's plain, the Alps from 300°
// through north to 60° (crest 1.4–2.1°, snow on the top quarter, alpenglow at low sun) and the sea
// horizon. Drawn at the far plane after the sky, so anything nearer hides it. One draw, every preset.

import * as THREE from 'three';
import type { Atmosphere } from '../../../../render/tod';
import type { CityExtra } from '../../../artTypes';
import { sunSideGLSL } from '../../../../render/shaderChunks';
import { VENICE_ALPENGLOW } from '../../sky';

const DEG = Math.PI / 180;
/** columns round the ring (2° each) */
export const RING_COLUMNS = 180;
/** the ring's foot, below the horizon so the water's far edge covers it */
const FOOT = -1.0;

const hump = (b: number, at: number, w: number) => Math.exp(-(((b - at) / w) ** 2));
const sstep = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** The Alps' crest (degrees) at a bearing inside 300°..60°: a jagged range between 1.4 and 2.1°. */
function alps(b: number): number {
  const u = ((b - 300 + 360) % 360); // 0..120 across the range
  const v = 1.75 + 0.2 * Math.sin(u * 0.105 + 0.6) + 0.13 * Math.sin(u * 0.31 + 2.1)
    + 0.09 * Math.sin(u * 0.83 + 0.4) + 0.06 * Math.sin(u * 1.9 + 1.3);
  return Math.min(2.1, Math.max(1.4, v));
}

/** The ring's crest (degrees above the horizon) and what stands there, at a compass bearing. */
export function crestAt(bIn: number): { crest: number; kind: 'sea' | 'plain' | 'hills' | 'alps' } {
  const b = ((bIn % 360) + 360) % 360;
  if (b >= 228 && b < 262) {
    // the Euganean Hills: 0.35° rising to 0.85°, three volcanic domes
    const rise = 0.35 + 0.25 * sstep(228, 262, b);
    const domes = 0.5 * hump(b, 236, 3.2) + 0.55 * hump(b, 247, 3.8) + 0.35 * hump(b, 255, 2.6);
    return { crest: Math.min(0.85, rise + domes), kind: 'hills' };
  }
  if (b >= 262 && b < 292) return { crest: 0.2, kind: 'plain' };
  if (b >= 292 && b < 300) return { crest: 0.2 + (alps(300) - 0.2) * sstep(292, 300, b), kind: 'alps' };
  if (b >= 300 || b <= 60) return { crest: alps(b), kind: 'alps' };
  if (b > 60 && b < 70) return { crest: 0.05 + (alps(60) - 0.05) * (1 - sstep(60, 70, b)), kind: 'alps' };
  return { crest: 0.05, kind: 'sea' };
}

/** The ring's geometry: two vertices per column (the foot and the crest), around the full circle. */
export function horizonGeometry(radius: number): THREE.BufferGeometry {
  const pos: number[] = [], h: number[] = [], kind: number[] = [], idx: number[] = [];
  for (let j = 0; j <= RING_COLUMNS; j++) {
    const b = (j / RING_COLUMNS) * 360;
    const { crest, kind: k } = crestAt(b);
    const dx = Math.sin(b * DEG), dz = -Math.cos(b * DEG);
    for (const [el, hh] of [[FOOT, 0], [crest, 1]] as const) {
      const ce = Math.cos(el * DEG);
      pos.push(dx * ce * radius, Math.sin(el * DEG) * radius, dz * ce * radius);
      h.push(hh);
      kind.push(k === 'alps' ? 1 : k === 'hills' ? 0.5 : 0);
    }
  }
  for (let j = 0; j < RING_COLUMNS; j++) {
    const a = j * 2, c = a + 2;
    idx.push(a, c, a + 1, c, c + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aH', new THREE.Float32BufferAttribute(h, 1));
  g.setAttribute('aKind', new THREE.Float32BufferAttribute(kind, 1));
  g.setIndex(idx);
  return g;
}

const vert = /* glsl */ `
attribute float aH;
attribute float aKind;
varying float vH;
varying float vKind;
varying vec3 vDir;
void main() {
  vH = aH; vKind = aKind;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vDir = wp.xyz - cameraPosition;
  vec4 p = projectionMatrix * viewMatrix * wp;
  p.z = p.w; // at the far plane: never clipped, behind everything nearer
  gl_Position = p;
}`;

const frag = /* glsl */ `
uniform vec3 uSunDir, uFog, uFogSun, uTint, uSunColor, uSky, uAlpGlow;
uniform float uTintMix, uSunI, uHaze, uVis;
varying float vH;
varying float vKind;
varying vec3 vDir;
${sunSideGLSL}
void main() {
  vec3 dir = normalize(vDir);
  vec3 L = normalize(uSunDir);
  vec3 fogDir = mix(uFog, uFogSun, dwSunSide(dir, L));
  vec3 land = mix(fogDir, uTint, uTintMix * (0.75 + 0.5 * vKind));
  float alpsK = step(0.75, vKind);
  float alpha = 1.0;
  if (alpsK > 0.5) {
    // the Alps: a hazy blue range, snow on the top quarter (ragged by bearing), alpenglow at low sun
    float b = atan(dir.x, -dir.z);
    float rag = 0.06 * sin(b * 97.0) + 0.04 * sin(b * 231.0 + 1.3);
    float snow = smoothstep(0.72, 0.8, vH + rag);
    float day = smoothstep(-0.02, 0.08, L.y);
    vec3 rock = vec3(0.16, 0.19, 0.25);
    vec3 albedo = mix(rock, vec3(0.86, 0.9, 0.97), snow);
    vec3 col = albedo * (uSunColor * uSunI * day * 0.12 + uSky * 0.7);
    col += uAlpGlow * snow;
    float haze = clamp(mix(0.95, 0.5, vH) * uHaze, 0.0, 1.0);
    col = mix(col, fogDir, haze);
    // below the range's foothill line the ring stays solid; the range itself fades with clouds
    land = mix(land, col, smoothstep(0.02, 0.12, vH));
    alpha = mix(1.0, uVis, smoothstep(0.06, 0.12, vH));
  }
  gl_FragColor = vec4(land, alpha);
}`;

const DAY_TINT = new THREE.Color('#7a7a6c');
const GOLD_TINT = new THREE.Color('#4a3e5e');
const NIGHT_TINT = new THREE.Color('#141430');
const ALPENGLOW = new THREE.Color(VENICE_ALPENGLOW);

export interface HorizonExtra extends CityExtra { material: THREE.ShaderMaterial }

export function buildHorizon(far: number): HorizonExtra {
  const geometry = horizonGeometry(0.94 * far);
  const material = new THREE.ShaderMaterial({
    vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false, fog: false,
    uniforms: {
      uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uFog: { value: new THREE.Color() }, uFogSun: { value: new THREE.Color() },
      uTint: { value: new THREE.Color() }, uSunColor: { value: new THREE.Color() }, uSky: { value: new THREE.Color() },
      uAlpGlow: { value: new THREE.Color() },
      uTintMix: { value: 0.25 }, uSunI: { value: 1 }, uHaze: { value: 1 }, uVis: { value: 1 },
    },
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'venice-horizon';
  mesh.frustumCulled = false;
  mesh.renderOrder = -8;
  const u = material.uniforms;
  return {
    object: mesh,
    material,
    update(_time: number, a: Atmosphere, camera: THREE.Camera) {
      mesh.position.copy(camera.position);
      const sy = a.sunDir.y;
      // day, golden hour and dusk, night: the ring's tint by the sun's height
      const night = 1 - sstep(-0.12, -0.01, sy);
      const gold = (1 - sstep(0.1, 0.3, sy)) * (1 - night);
      const tint = u.uTint.value as THREE.Color;
      tint.copy(DAY_TINT).lerp(GOLD_TINT, gold).lerp(NIGHT_TINT, night);
      u.uTintMix.value = 0.25 + 0.15 * gold + 0.1 * night;
      u.uSunDir.value.copy(a.sunDir);
      u.uFog.value.copy(a.fogColor);
      u.uFogSun.value.copy(a.fogSun);
      u.uSunColor.value.copy(a.sunColor);
      (u.uSky.value as THREE.Color).copy(a.away).lerp(a.zenith, 0.35).multiplyScalar(a.envIntensity);
      u.uSunI.value = a.sunIntensity;
      // alpenglow: while the sun is within 6° of the horizon (and just under it)
      const alp = sstep(-0.07, -0.005, sy) * (1 - sstep(0.06, 0.105, sy));
      (u.uAlpGlow.value as THREE.Color).copy(ALPENGLOW).multiplyScalar(alp * 0.55);
      // the Alps' haze thickens with the air; clouds and fog hide them (as the shared backdrop)
      u.uHaze.value = Math.pow(Math.max(a.fogDensity, 1e-5) / 0.00045, 0.35);
      u.uVis.value = (1 - sstep(0.5, 0.95, a.cloudCover)) * sstep(0.5, 0.82, a.visibility);
    },
    dispose() { geometry.dispose(); material.dispose(); },
  };
}
