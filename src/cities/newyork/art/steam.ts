// New York art module: steam (P6; CITY.md 10.3, ATMOSPHERE 7.4). One instanced draw of soft
// camera-facing puffs over the manhole vents. Each puff's age, height, drift, size and alpha come from
// the time in the vertex shader (no CPU per puff). Vent #13 is the Steam Ring's column: always on, on
// every preset, faster and taller, and thinned to 0.18 round the ring so it stays readable.
// Steam at Sunrise (hour 5.5-8 with fog over 0.2) doubles it: a second set of puffs fades in.

import * as THREE from 'three';
import { STEAM_VENTS } from '../places';
import { extra, nyUniforms, type ArtModule, type LightSource } from './core';
import { WIND } from './rain';

/** The Steam Ring's centre: #13's puffs are held to 0.18 alpha within 3 m of it. */
export const STEAM_RING = { x: -521.9, y: 13.4, z: 650.0, r: 3 } as const;
/** A puff's life (s) and #13's (longer, so its column reaches the ring). */
export const PUFF_LIFE = 3.5, RING_LIFE = 4.5;

/** Which vents steam and how many puffs each has, by preset (#13 always, with its own count). */
export function steamPlan(preset: string): { id: number; puffs: number }[] {
  const per = preset === 'low' ? 0 : preset === 'medium' ? 12 : preset === 'high' ? 16 : 20;
  const ring = preset === 'low' ? 16 : 24;
  const out: { id: number; puffs: number }[] = [];
  for (const v of STEAM_VENTS) {
    if (v.always) out.push({ id: v.id, puffs: ring });
    else if (per && !(preset === 'medium' && (v.id === 3 || v.id === 10))) out.push({ id: v.id, puffs: per });
  }
  return out;
}

/** True while Steam at Sunrise doubles the steam. */
export const steamDoubled = (hour: number, fog: number) => hour >= 5.5 && hour <= 8 && fog > 0.2;

/** A puff's alpha before the soft fades: 0.35 (1 - age), x1.43 when doubled, and #13's puffs at
 *  most 0.18 within 3 m of the ring's centre. The shader does the same sum. */
export function puffAlpha(age: number, ring: boolean, x: number, y: number, z: number, boost = 0): number {
  let a = 0.35 * (1 - age) * (1 + 0.43 * boost);
  if (ring && Math.hypot(x - STEAM_RING.x, y - STEAM_RING.y, z - STEAM_RING.z) < STEAM_RING.r) a = Math.min(a, 0.18);
  return a;
}

/** The 64 x 64 soft noise puff (white, the shape in alpha), painted in code. */
function puffTexture(): THREE.DataTexture {
  const S = 64, d = new Uint8Array(S * S * 4);
  const h = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const vn = (x: number, y: number) => {
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = h(ix, iy), b = h(ix + 1, iy), c = h(ix, iy + 1), e = h(ix + 1, iy + 1);
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + e) * sx * sy;
  };
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const u = (i + 0.5) / S * 2 - 1, v = (j + 0.5) / S * 2 - 1, r = Math.hypot(u, v);
    const n = 0.55 * vn(i / 9, j / 9) + 0.3 * vn(i / 4.5 + 7, j / 4.5 + 3) + 0.15 * vn(i / 2.2 + 1, j / 2.2 + 9);
    const fall = Math.max(0, 1 - r); const a = fall * fall * (3 - 2 * fall) * (0.45 + 0.85 * n);
    const o = (j * S + i) * 4;
    d[o] = d[o + 1] = d[o + 2] = 255; d[o + 3] = Math.round(255 * Math.min(1, a));
  }
  const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat);
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

const VERT_PARS = /* glsl */ `
attribute vec4 aVent;
attribute vec4 aPuff;
attribute vec3 aLit;
uniform float uNyTime; uniform float uNyLights; uniform float uNyFog; uniform float uNyWet;
uniform float uBoost;
varying float vA; varying vec3 vLit;`;

const VERT = /* glsl */ `
{
  float life = aPuff.w;
  float age = fract(uNyTime / life + aPuff.x);
  float t = age * life;
  float ring = mod(aPuff.z, 2.0);
  float dbl = step(1.5, aPuff.z);
  float h = aVent.w * t;
  vec3 c = aVent.xyz + vec3(${WIND.x.toFixed(2)}, 0.0, ${WIND.z.toFixed(2)}) * 0.27 * t * (1.0 - 0.6 * ring) + vec3(0.0, h, 0.0);
  // a little sideways wander per puff
  c.xz += (vec2(fract(aPuff.y * 13.7), fract(aPuff.y * 7.3)) - 0.5) * (0.4 + 0.8 * age);
  float size = (0.8 + 3.7 * age) * (1.0 + 0.3 * uNyFog) * (ring > 0.5 ? 1.25 : 1.0);
  vec3 cr = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
  vec3 cu = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  float spin = aPuff.y * 6.2832 + age * 0.8 * (fract(aPuff.y * 3.1) - 0.5);
  float cs = cos(spin), sn = sin(spin);
  vec2 q = vec2(position.x * cs - position.y * sn, position.x * sn + position.y * cs) * size;
  transformed = c + cr * q.x + cu * q.y;
  float a = 0.35 * (1.0 - age) * (1.0 + 0.43 * uBoost) * (1.0 + 0.5 * uNyWet);
  if (ring > 0.5 && distance(c, vec3(${STEAM_RING.x.toFixed(1)}, ${STEAM_RING.y.toFixed(1)}, ${STEAM_RING.z.toFixed(1)})) < ${STEAM_RING.r.toFixed(1)}) a = min(a, 0.18);
  // in softly over the first 0.6 m above the vent; out near the lens
  a *= smoothstep(0.0, 0.6, h) * smoothstep(0.6, 3.5, distance(c, cameraPosition) - size * 0.5);
  // the doubled set shows only while Steam at Sunrise holds
  a *= mix(1.0, uBoost, dbl);
  vA = a;
  vLit = aLit * uNyLights;
}`;

export const steam: ArtModule = (c) => {
  const plan = steamPlan(c.preset.name);
  const vents = new Map(STEAM_VENTS.map((v) => [v.id, v]));
  const base = plan.reduce((s, p) => s + p.puffs, 0);
  const N = base * 2; // the second half is Steam at Sunrise's doubling
  const aVent = new Float32Array(N * 4), aPuff = new Float32Array(N * 4), aLit = new Float32Array(N * 3);
  const col = new THREE.Color();
  let seed = 0x57ea;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  // each vent's light: the nearest source within 30 m, x (1 - d/30)^2
  const litOf = (x: number, y: number, z: number, out: THREE.Color) => {
    out.setRGB(0, 0, 0);
    let best: LightSource | null = null, bd = 30;
    for (const l of c.lights) { const d = Math.hypot(l.x - x, l.y - y, l.z - z); if (d < bd) { bd = d; best = l; } }
    if (best) out.set(best.colour).multiplyScalar(1.2 * (1 - bd / 30) ** 2);
    return out;
  };
  let k = 0;
  for (const pass of [0, 1]) {
    for (const p of plan) {
      const v = vents.get(p.id)!;
      const ring = !!v.always;
      litOf(v.x, v.y + 2, v.z, col);
      for (let i = 0; i < p.puffs; i++, k++) {
        aVent.set([v.x, v.y + (v.stack ? 3.5 : 0), v.z, ring ? 2.0 : 1.2], k * 4);
        // spread evenly through the life; the doubled set sits between
        const phase = (i + (pass ? 0.5 : 0) + 0.3 * (rnd() - 0.5)) / p.puffs;
        aPuff.set([phase, rnd(), (ring ? 1 : 0) + (pass ? 2 : 0), ring ? RING_LIFE : PUFF_LIFE], k * 4);
        aLit.set([col.r, col.g, col.b], k * 3);
      }
    }
  }
  const geo = new THREE.InstancedBufferGeometry();
  const quad = new THREE.PlaneGeometry(1, 1);
  geo.index = quad.index;
  geo.setAttribute('position', quad.getAttribute('position'));
  geo.setAttribute('uv', quad.getAttribute('uv'));
  geo.setAttribute('aVent', new THREE.InstancedBufferAttribute(aVent, 4));
  geo.setAttribute('aPuff', new THREE.InstancedBufferAttribute(aPuff, 4));
  geo.setAttribute('aLit', new THREE.InstancedBufferAttribute(aLit, 3));
  geo.instanceCount = base;
  quad.dispose();

  const map = puffTexture();
  const uniforms = { uNyTime: nyUniforms.uNyTime, uNyLights: nyUniforms.uNyLights, uNyFog: nyUniforms.uNyFog, uNyWet: nyUniforms.uNyWet, uBoost: { value: 0 } };
  const mat = new THREE.MeshBasicMaterial({ map, color: 0xe8ecef, transparent: true, depthWrite: false });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${VERT_PARS}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${VERT}`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vA; varying vec3 vLit;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb += vLit * diffuseColor.a;\ndiffuseColor.a *= vA;');
  };
  mat.customProgramCacheKey = () => 'ny-steam-1';
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'ny-steam';
  mesh.frustumCulled = false;
  mesh.renderOrder = 3; // before the rings
  mesh.matrixAutoUpdate = false;

  const tint = new THREE.Color(0xe8ecef);
  let boost = 0, lastT = -1;
  return [extra(mesh, {
    update(time, atm) {
      const dt = lastT < 0 ? 0 : Math.min(0.25, Math.max(0, time - lastT));
      lastT = time;
      const want = steamDoubled(atm.hour, 1 - atm.visibility) ? 1 : 0;
      boost += Math.sign(want - boost) * Math.min(Math.abs(want - boost), dt / 4); // eases over 4 s
      if (dt === 0) boost = want;
      uniforms.uBoost.value = boost;
      geo.instanceCount = boost > 0.001 ? N : base;
      // lit by the fog colour, the night light (warm street glow) and the low sun (so the column
      // reads against the street at dawn)
      mat.color.copy(atm.fogColor).multiplyScalar(0.6);
      mat.color.r += 0.05 + 0.10 * atm.lights + 0.45 * atm.sunIntensity * atm.sunColor.r;
      mat.color.g += 0.05 + 0.08 * atm.lights + 0.45 * atm.sunIntensity * atm.sunColor.g;
      mat.color.b += 0.05 + 0.06 * atm.lights + 0.45 * atm.sunIntensity * atm.sunColor.b;
      mat.color.multiply(tint);
    },
    dispose() { geo.dispose(); mat.dispose(); map.dispose(); },
  })];
};
