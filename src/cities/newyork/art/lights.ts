// New York art module: night light (P6; CITY.md 10.5, ATMOSPHERE 9.6, 9.7, 9.9).
// - Glow sprites: every glow the earlier modules pushed to `c.glows`, in one instanced additive draw.
//   Signals cycle in the shader (20 s green, 3 s amber, 23 s red; Cedar Lane's stay red), aviation
//   lights flash at 0.5 Hz, everything else is steady. Size x (1 + 0.6 fog + 0.8 rain), held to 2-60 px
//   on screen; off while the lights are under 0.05 unless `always`.
// - Reflection streaks: one instanced additive draw of quads lying on the wet road (or the river) from
//   the camera's foot towards each static source in `c.lights`, the true specular lobe evaluated per
//   fragment, x uNyWet. The strongest sources by S x luminance / distance^2 in reach are re-chosen every
//   0.25 s into preallocated arrays (Low 48, Medium 96, High 128, Ultra 160).
// - The engine's road lamp pools: roadUniforms.uLampSpacing is 30 while this extra lives, 0 after.

import * as THREE from 'three';
import { roadUniforms } from '../../../world/roadMesh';
import { nyNaturalHeight, WATER_Y } from '../land';
import { extra, nyUniforms, type ArtModule, type Glow, type NyCtx } from './core';

/** Reflection streak instances per preset. */
export const STREAK_COUNTS: Record<string, number> = { low: 48, medium: 96, high: 128, ultra: 160 };
export const streakCount = (preset: string) => STREAK_COUNTS[preset] ?? STREAK_COUNTS.medium;
/** The road lamp pools' spacing while New York is loaded (m). */
export const LAMP_SPACING = 30;
/** The signal cycle (s): green, amber, red. */
export const SIGNAL = { green: 20, amber: 3, red: 23 } as const;
/** Cedar Lane's crossing: signals here always show red to the waiting cabs. */
const CEDAR = { x: -840, z: 300, r: 30 };

/** Glow modes in the shader: 0 steady, 1 blink, 2-4 signal green / amber / red, 5 always red. */
export function glowMode(g: Glow): number {
  const k = g.kind ?? '';
  if (k.startsWith('signal')) {
    const cedar = k.includes('cedar') || Math.hypot(g.x - CEDAR.x, g.z - CEDAR.z) < CEDAR.r;
    const c = k.endsWith('-g') ? 2 : k.endsWith('-a') ? 3 : 4;
    if (cedar) return c === 4 ? 5 : -1; // Cedar Lane: red steady, green and amber dark
    return c;
  }
  if ((g.blink ?? 0) > 0 || k === 'aviation') return 1;
  return 0;
}

/** Which head a signal shows at time t (its phase shifts the cycle; cross streets get 0.5). */
export function signalAt(t: number, phase = 0): 'green' | 'amber' | 'red' {
  const T = SIGNAL.green + SIGNAL.amber + SIGNAL.red;
  const tc = (((t + phase * T) % T) + T) % T;
  return tc < SIGNAL.green ? 'green' : tc < SIGNAL.green + SIGNAL.amber ? 'amber' : 'red';
}

// ------------------------------------------------------------------------------------------- glows

const GLOW_VERT = /* glsl */ `
attribute vec4 aPos;   // xyz, size (m)
attribute vec4 aCol;   // linear rgb x intensity, mode
attribute vec4 aBlink; // hz, phase, no fog, always
uniform float uNyTime; uniform float uNyLights; uniform float uNyRain; uniform float uNyFog;
uniform float uFogD; uniform float uHalfH;
varying vec3 vCol; varying vec2 vUv;
void main() {
  float mode = aCol.w;
  float on = 1.0;
  float t = uNyTime;
  if (mode < -0.5) on = 0.0;
  else if (mode > 0.5 && mode < 1.5) {
    float f = fract(t * aBlink.x + aBlink.y);
    on = smoothstep(0.0, 0.03, f) * (1.0 - smoothstep(0.18, 0.3, f));
  } else if (mode > 1.5 && mode < 4.5) {
    float T = ${(SIGNAL.green + SIGNAL.amber + SIGNAL.red).toFixed(1)};
    float tc = mod(t + aBlink.y * T, T);
    float g = ${SIGNAL.green.toFixed(1)}, a = ${(SIGNAL.green + SIGNAL.amber).toFixed(1)};
    on = mode < 2.5 ? step(tc, g) : mode < 3.5 ? step(g, tc) * step(tc, a) : step(a, tc);
  }
  on *= aBlink.w > 0.5 ? 1.0 : smoothstep(0.05, 0.25, uNyLights);
  vec4 mv = modelViewMatrix * vec4(aPos.xyz, 1.0);
  float d = max(-mv.z, 0.1);
  float size = aPos.w * (1.0 + 0.6 * uNyFog + 0.8 * uNyRain);
  // 2-60 px on screen: far lamps stay points, near ones never fill the frame
  float k = projectionMatrix[1][1] * uHalfH / d;
  float px = size * k;
  size *= clamp(px, 2.0, 60.0) / max(px, 1e-4);
  float fogK = aBlink.z > 0.5 ? 1.0 : exp(-uFogD * uFogD * d * d * 0.8);
  // pulled a little towards the camera so the lamp's own head doesn't clip it
  mv.z += min(size * 0.5, d * 0.5);
  mv.xy += position.xy * size * step(0.001, on);
  vUv = position.xy * 2.0;
  vCol = aCol.rgb * on * fogK;
  gl_Position = projectionMatrix * mv;
}`;

const GLOW_FRAG = /* glsl */ `
varying vec3 vCol; varying vec2 vUv;
void main() {
  float r2 = dot(vUv, vUv);
  float a = (exp(-r2 * 6.0) * 0.55 + exp(-r2 * 40.0) * 0.8) * (1.0 - smoothstep(0.7, 1.0, r2));
  gl_FragColor = vec4(vCol * a, 1.0);
}`;

function buildGlows(c: NyCtx) {
  const n = c.glows.length;
  if (!n) return null;
  const aPos = new Float32Array(n * 4), aCol = new Float32Array(n * 4), aBlink = new Float32Array(n * 4);
  const col = new THREE.Color();
  c.glows.forEach((g, i) => {
    const mode = glowMode(g);
    col.set(g.colour).multiplyScalar(g.intensity);
    aPos[i * 4] = g.x; aPos[i * 4 + 1] = g.y; aPos[i * 4 + 2] = g.z; aPos[i * 4 + 3] = g.size;
    aCol[i * 4] = col.r; aCol[i * 4 + 1] = col.g; aCol[i * 4 + 2] = col.b; aCol[i * 4 + 3] = mode;
    aBlink[i * 4] = mode === 1 ? (g.blink || 0.5) : 0;
    aBlink[i * 4 + 1] = g.phase ?? 0;
    aBlink[i * 4 + 2] = g.noFog ? 1 : 0;
    aBlink[i * 4 + 3] = g.always ? 1 : 0;
  });
  const geo = new THREE.InstancedBufferGeometry();
  const quad = new THREE.PlaneGeometry(1, 1);
  geo.index = quad.index;
  geo.setAttribute('position', quad.getAttribute('position'));
  geo.setAttribute('aPos', new THREE.InstancedBufferAttribute(aPos, 4));
  geo.setAttribute('aCol', new THREE.InstancedBufferAttribute(aCol, 4));
  geo.setAttribute('aBlink', new THREE.InstancedBufferAttribute(aBlink, 4));
  geo.instanceCount = n;
  quad.dispose();
  const uniforms = {
    uNyTime: nyUniforms.uNyTime, uNyLights: nyUniforms.uNyLights, uNyRain: nyUniforms.uNyRain, uNyFog: nyUniforms.uNyFog,
    uFogD: { value: 0.001 }, uHalfH: { value: 540 },
  };
  const mat = new THREE.ShaderMaterial({
    vertexShader: GLOW_VERT, fragmentShader: GLOW_FRAG, uniforms,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'ny-glows';
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;
  mesh.renderOrder = 5;
  return { mesh, geo, mat, uniforms };
}

// ------------------------------------------------------------------------------------------ streaks

const STREAK_VERT = /* glsl */ `
attribute vec4 aSrc;   // the light (x, y, z) and the surface height under it
attribute vec4 aCol;   // linear rgb x gain, 1 on the water
uniform float uFogD;
varying vec3 vW; varying vec3 vL; varying vec3 vCol; varying float vAl;
varying float vWater;
void main() {
  vec3 L = aSrc.xyz; float ys = aSrc.w; float water = aCol.w;
  vWater = water;
  vec2 dv = L.xz - cameraPosition.xz;
  float D = max(length(dv), 0.5);
  vec2 dir = dv / D;
  float he = max(cameraPosition.y - ys, 0.3), hl = max(L.y - ys, 0.3);
  float al = water > 0.5 ? 0.08 : 0.12;
  // the lobe's bound along the line (ATMOSPHERE 9.9)
  float tc = atan(he + hl, D) + 2.0 * atan(2.0 * al);
  float xn = 0.0, xf = D;
  if (tc < 1.5707) { float tt = tan(tc); xn = he / tt; xf = D - hl / tt; }
  float cap = water > 0.5 ? 500.0 : 60.0;
  float xr = D * he / (he + hl);
  if (xf - xn > cap) { xn = max(xn, xr - cap * 0.3); xf = min(xf, xn + cap); }
  xn = max(xn, 0.5);
  float along = mix(xn, xf, position.y + 0.5);
  float hw = mix(2.0 * al * he, 2.0 * al * hl, position.y + 0.5) + 0.2;
  vec2 side = vec2(-dir.y, dir.x);
  vec3 wp = vec3(cameraPosition.x + dir.x * along + side.x * position.x * 2.0 * hw, ys + 0.05, cameraPosition.z + dir.y * along + side.y * position.x * 2.0 * hw);
  vW = wp; vL = L; vAl = al;
  float fade = water > 0.5 ? 1.0 - smoothstep(600.0, 900.0, D) : 1.0 - smoothstep(150.0, 220.0, D);
  float dd = distance(wp, cameraPosition);
  vCol = aCol.rgb * fade * exp(-uFogD * uFogD * dd * dd * 0.8);
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
}`;

const STREAK_FRAG = /* glsl */ `
uniform float uNyWet; uniform float uNyLights;
varying vec3 vW; varying vec3 vL; varying vec3 vCol; varying float vAl;
varying float vWater;
void main() {
  vec3 V = normalize(cameraPosition - vW);
  vec3 Lv = normalize(vL - vW);
  vec3 H = normalize(V + Lv);
  float hy = max(H.y, 1e-3);
  float t2 = (1.0 - hy * hy) / (hy * hy);
  float soft = exp(-t2 / (vAl * vAl));
  float sharp = exp(-t2 / (0.025 * 0.025));
  // the river mirrors the lights whether or not the streets are wet
  float wet = mix(uNyWet, 1.4, vWater);
  vec3 c = vCol * (0.30 * soft + 0.25 * sharp) * wet * smoothstep(0.05, 0.25, uNyLights);
  gl_FragColor = vec4(c, 1.0);
}`;

interface Src { x: number; y: number; z: number; ys: number; water: boolean; r: number; g: number; b: number; s: number }

/** Tall, bright lights on land (screens, neon high up, floods, the El's lamps) within reach of the
 *  river also mirror in it: a second source each at the water line. The quad lies at the water's
 *  height, so the land and the roads hide it everywhere but over the water. */
function waterMirrors(c: NyCtx): Src[] {
  const out: Src[] = [];
  const col = new THREE.Color();
  const near = (x: number, z: number) => {
    for (const r of [40, 120, 260]) for (let a = 0; a < 8; a++) {
      const t = (a / 8) * Math.PI * 2;
      if (nyNaturalHeight(x + Math.cos(t) * r, z + Math.sin(t) * r) < WATER_Y + 0.5) return true;
    }
    return false;
  };
  for (const l of c.lights) {
    if (l.y - WATER_Y < 9 || nyNaturalHeight(l.x, l.z) < WATER_Y + 0.5) continue;
    if (!near(l.x, l.z)) continue;
    col.set(l.colour).multiplyScalar(l.gain);
    out.push({ x: l.x, y: l.y, z: l.z, ys: WATER_Y, water: true, r: col.r, g: col.g, b: col.b, s: l.gain * (0.2126 * col.r + 0.7152 * col.g + 0.0722 * col.b) });
  }
  return out;
}

/** The surface under each light: the nearest road (within 30 m of either route), the river, or the
 *  natural ground. */
function streakSources(c: NyCtx): Src[] {
  const out: Src[] = [];
  const col = new THREE.Color();
  const tracks = Object.values(c.tracks);
  if (!tracks.includes(c.track)) tracks.push(c.track);
  for (const l of c.lights) {
    let best = 30 * 30, ys = NaN;
    for (const t of tracks) {
      const n = t.x.length;
      for (let i = 0; i < n; i += 2) {
        const dx = t.x[i] - l.x, dz = t.z[i] - l.z, d2 = dx * dx + dz * dz;
        if (d2 < best) { best = d2; ys = t.y[i]; }
      }
    }
    let water = false;
    if (Number.isNaN(ys)) {
      // off the roads: the river, or the wet paving under the light (squares, quays, the ground
      // under the El and the Leap)
      const g = nyNaturalHeight(l.x, l.z);
      if (g < WATER_Y + 0.5) { ys = WATER_Y; water = true; } else ys = g;
    }
    if (Number.isNaN(ys) || l.y - ys < 0.5) continue;
    col.set(l.colour).multiplyScalar(l.gain);
    out.push({ x: l.x, y: l.y, z: l.z, ys, water, r: col.r, g: col.g, b: col.b, s: l.gain * (0.2126 * col.r + 0.7152 * col.g + 0.0722 * col.b) });
  }
  return out;
}

function buildStreaks(c: NyCtx) {
  const src = streakSources(c);
  const mir = waterMirrors(c);
  if (!src.length && !mir.length) return null;
  const N = Math.min(streakCount(c.preset.name), src.length + mir.length);
  // a quarter of the slots are kept for the river's mirrored lights (unused ones go to the roads)
  const QW = Math.min(mir.length, Math.floor(N / 4));
  const aSrc = new Float32Array(N * 4), aCol = new Float32Array(N * 4);
  const geo = new THREE.InstancedBufferGeometry();
  const quad = new THREE.PlaneGeometry(1, 1);
  geo.index = quad.index;
  geo.setAttribute('position', quad.getAttribute('position'));
  const srcAttr = new THREE.InstancedBufferAttribute(aSrc, 4).setUsage(THREE.DynamicDrawUsage);
  const colAttr = new THREE.InstancedBufferAttribute(aCol, 4).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aSrc', srcAttr);
  geo.setAttribute('aCol', colAttr);
  geo.instanceCount = 0;
  quad.dispose();
  const uniforms = { uNyWet: nyUniforms.uNyWet, uNyLights: nyUniforms.uNyLights, uFogD: { value: 0.001 } };
  const mat = new THREE.ShaderMaterial({
    vertexShader: STREAK_VERT, fragmentShader: STREAK_FRAG, uniforms,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'ny-streaks';
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;
  mesh.renderOrder = 2;

  // selection: the N best by S x luminance / d^2, in reach and within 75 deg of the view
  const bestI = new Int32Array(N), bestS = new Float32Array(N);
  const cosHalf = Math.cos((75 * Math.PI) / 180);
  function pick(list: Src[], cap: number, px: number, pz: number, hx: number, hz: number): number {
    let filled = 0;
    if (cap <= 0) return 0;
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      const dx = s.x - px, dz = s.z - pz, d2 = dx * dx + dz * dz;
      const reach = s.water ? 900 : 220;
      if (d2 > reach * reach || d2 < 1) continue;
      const d = Math.sqrt(d2);
      if ((dx * hx + dz * hz) / d < cosHalf) continue;
      const score = s.s / d2;
      if (filled === cap && score <= bestS[cap - 1]) continue;
      let k = filled < cap ? filled++ : cap - 1;
      while (k > 0 && bestS[k - 1] < score) { bestS[k] = bestS[k - 1]; bestI[k] = bestI[k - 1]; k--; }
      bestS[k] = score; bestI[k] = i;
    }
    return filled;
  }
  function write(list: Src[], from: number, filled: number) {
    for (let k = 0; k < filled; k++) {
      const s = list[bestI[k]], o = (from + k) * 4;
      aSrc[o] = s.x; aSrc[o + 1] = s.y; aSrc[o + 2] = s.z; aSrc[o + 3] = s.ys;
      aCol[o] = s.r; aCol[o + 1] = s.g; aCol[o + 2] = s.b; aCol[o + 3] = s.water ? 1 : 0;
    }
  }
  function select(px: number, pz: number, hx: number, hz: number) {
    const fw = pick(mir, QW, px, pz, hx, hz);
    write(mir, 0, fw);
    const fr = pick(src, N - fw, px, pz, hx, hz);
    write(src, fw, fr);
    srcAttr.needsUpdate = true; colAttr.needsUpdate = true;
    geo.instanceCount = fw + fr;
  }
  return { mesh, geo, mat, uniforms, select };
}

// ------------------------------------------------------------------------------------------- module

export const lights: ArtModule = (c) => {
  const group = new THREE.Group();
  group.name = 'ny-lights';
  const glows = buildGlows(c);
  const streaks = buildStreaks(c);
  if (glows) group.add(glows.mesh);
  if (streaks) group.add(streaks.mesh);
  roadUniforms.uLampSpacing.value = LAMP_SPACING;
  const anyAlways = c.glows.some((g) => g.always);

  const cam = new THREE.Vector3(), fwd = new THREE.Vector3();
  let since = 1, lastT = -1;
  return [extra(group, {
    update(time, atm, camera) {
      const fogD = atm.fogDensity;
      if (glows) {
        glows.uniforms.uFogD.value = fogD;
        glows.mesh.visible = atm.lights >= 0.05 || anyAlways;
        if (typeof window !== 'undefined' && window.innerHeight) glows.uniforms.uHalfH.value = window.innerHeight * Math.min(2, window.devicePixelRatio || 1) * 0.5;
      }
      if (streaks) {
        streaks.uniforms.uFogD.value = fogD;
        // the river mirrors lights when dry too (the road streaks fade with the wetness in the shader)
        const on = atm.lights >= 0.05;
        streaks.mesh.visible = on && streaks.geo.instanceCount > 0;
        since += lastT < 0 ? 1 : Math.max(0, time - lastT);
        lastT = time;
        if (on && since >= 0.25) {
          since = 0;
          camera.getWorldPosition(cam);
          camera.getWorldDirection(fwd);
          const l = Math.hypot(fwd.x, fwd.z) || 1;
          streaks.select(cam.x, cam.z, fwd.x / l, fwd.z / l);
          streaks.mesh.visible = streaks.geo.instanceCount > 0;
        }
      }
    },
    dispose() {
      roadUniforms.uLampSpacing.value = 0;
      if (glows) { glows.geo.dispose(); glows.mat.dispose(); }
      if (streaks) { streaks.geo.dispose(); streaks.mat.dispose(); }
    },
  })];
};
