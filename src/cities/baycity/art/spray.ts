// The bay city's spray and steam (CITY.md 10.6, ATMOSPHERE 8.4; Tier 1b): waves slapping the
// marina's mole heads and the seawall throw bursts of spray, each spot every 4-9 s (by hash), thrown
// up 3-6 m, falling under gravity and drifting on the wind, white at alpha 0.5 fading over 1.6 s;
// and from dusk to dawn (night > 0.2) steam rises from the street grates by the plaza (Lantern s
// 2,930 / 2,955 / 2,980, 7 m left) and at the Cable Drop's two crossings (6 m right), rising
// 0.8-1.2 m/s and growing from 0.4 to 2.5 m over 4 s, `mix(fogColor, lamp, 0.3)` at alpha 0.22.
// One `Points` draw, every particle on a closed-form path in the vertex shader. Medium 160 (spray
// 100, steam 60), High 240, Ultra 320; none on Low. The steam is Lantern's (the sprint never passes
// the plaza); the spray is built for both routes.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import type { Atmosphere } from '../../../render/tod';
import { WATERFRONT } from '../places';

export const SPRAY_COUNTS: Record<string, { spray: number; steam: number }> = {
  low: { spray: 0, steam: 0 },
  medium: { spray: 100, steam: 60 },
  high: { spray: 150, steam: 90 },
  ultra: { spray: 200, steam: 120 },
};
export const sprayCounts = (preset: string) => SPRAY_COUNTS[preset] ?? SPRAY_COUNTS.medium;

/** The spray spots: the marina's two mole heads and three on the seawall (x, z). */
export const SPRAY_SPOTS: [number, number][] = [
  [WATERFRONT.harbourRed[0], WATERFRONT.harbourRed[1]], [WATERFRONT.harbourGreen[0], WATERFRONT.harbourGreen[1]],
  [-380, -648], [-150, -648], [-20, -648],
];
/** The steam grates on Lantern: s and the side offset (m, + to the right of the direction of travel). */
export const STEAM_GRATES: { s: number; off: number }[] = [
  { s: 2930, off: -7 }, { s: 2955, off: -7 }, { s: 2980, off: -7 }, // the plaza, 7 m left
  { s: 2680, off: 6 }, { s: 2791, off: 6 }, // the Cable Drop's two crossings, 6 m right
];
/** A spray spot's period (s, 4-9 by hash) and offset. */
export function burstPeriod(i: number): { period: number; offset: number } {
  const h = (k: number) => { const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s); };
  return { period: 4 + 5 * h(1), offset: 9 * h(2) };
}
/** Spray lives 1.6 s; steam 4 s. */
export const SPRAY_LIFE = 1.6, STEAM_LIFE = 4;
/** The wind (m/s) toward 105 degrees. */
export const SPRAY_WIND = { x: 0.97 * 1.5, z: 0.26 * 1.5 } as const;
/** Shown while the camera is this close to a spot (m). */
export const SPRAY_RANGE = 450;
/** The steam's lamp tint. */
const LAMP = new THREE.Color('#ffb46a');

/** Where every emitter is: spray spots (where the waves break at the mole heads' feet and against the
 *  seawall's face, whose top is 3.2 m) and Lantern's grates on the road. */
export function sprayEmitters(track: Track) {
  const spray = SPRAY_SPOTS.map(([x, z], i) => ({ x, y: i < 2 ? 0.8 : 1.5, z, ...burstPeriod(i) }));
  const steam = track.def.id === 'baycity-lantern'
    ? STEAM_GRATES.map((g) => {
      const i = Math.round(g.s / track.ds);
      // right of travel is (-tz, tx)
      return { x: track.x[i] - track.tz[i] * g.off, y: track.y[i] + 0.1, z: track.z[i] + track.tx[i] * g.off };
    })
    : [];
  return { spray, steam };
}

/** The particles: aEm (emitter x, y, z, kind: 0 spray, 1 steam), aSp (period, offset, two seeds),
 *  aRnd (three more seeds, the particle's own phase). Spray first, then steam. */
export function sprayAttributes(track: Track, preset: string) {
  const { spray, steam } = sprayEmitters(track);
  const c = sprayCounts(preset);
  const perSpray = spray.length ? Math.floor(c.spray / spray.length) : 0;
  const perSteam = steam.length ? Math.floor(c.steam / steam.length) : 0;
  const n = perSpray * spray.length + perSteam * steam.length;
  const em = new Float32Array(n * 4), sp = new Float32Array(n * 4), rn = new Float32Array(n * 4);
  let seed = 0x5b7a;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  let k = 0;
  for (const e of spray) for (let j = 0; j < perSpray; j++, k++) {
    em.set([e.x, e.y, e.z, 0], k * 4);
    sp.set([e.period, e.offset, rnd(), rnd()], k * 4);
    rn.set([rnd(), rnd(), rnd(), rnd() * 0.4], k * 4); // the burst leaves over 0.4 s
  }
  for (const e of steam) for (let j = 0; j < perSteam; j++, k++) {
    em.set([e.x, e.y, e.z, 1], k * 4);
    sp.set([STEAM_LIFE, 0, rnd(), rnd()], k * 4);
    rn.set([rnd(), rnd(), rnd(), j / perSteam], k * 4);
  }
  return { n, em, sp, rn, spray, steam, perSpray, perSteam };
}

const VERT_PARS = /* glsl */ `
attribute vec4 aEm;
attribute vec4 aSp;
attribute vec4 aRnd;
uniform vec4 uSpState; // time, steam on, light, unused
varying float vSpAlpha;
varying float vSpKind;
varying float vSpSize;`;

const VERT = /* glsl */ `
{
  float t = uSpState.x;
  vec3 p = aEm.xyz;
  vec2 wind = vec2(${SPRAY_WIND.x.toFixed(3)}, ${SPRAY_WIND.z.toFixed(3)});
  if (aEm.w < 0.5) {
    // a burst: every particle of a spot leaves together (a little spread), thrown up 3-6 m
    float tau = mod(t + aSp.y, aSp.x) - aRnd.w;
    float on = step(0.0, tau) * step(tau, ${SPRAY_LIFE.toFixed(2)});
    tau = clamp(tau, 0.0, ${SPRAY_LIFE.toFixed(2)});
    float h = 3.0 + 3.0 * aSp.z;
    float vy = sqrt(2.0 * 9.8 * h) * (0.75 + 0.25 * aRnd.x);
    float ang = aSp.w * 6.2832;
    vec2 vh = vec2(cos(ang), sin(ang)) * (1.0 + 2.5 * aRnd.y);
    p += vec3(vh.x * tau + wind.x * tau, vy * tau - 4.9 * tau * tau, vh.y * tau + wind.y * tau);
    p.y = max(p.y, aEm.y - 1.0);
    vSpAlpha = 0.5 * on * (1.0 - tau / ${SPRAY_LIFE.toFixed(2)});
    vSpSize = 0.6 + 1.0 * tau / ${SPRAY_LIFE.toFixed(2)};
  } else {
    // steam: a steady stream, each puff rising and swelling over its 4 s
    float life = fract(t / ${STEAM_LIFE.toFixed(1)} + aRnd.w + 0.37 * aRnd.z);
    float age = life * ${STEAM_LIFE.toFixed(1)};
    vec2 j = (vec2(aSp.z, aSp.w) - 0.5) * 0.8;
    p += vec3(j.x + 0.35 * wind.x * age, (0.8 + 0.4 * aRnd.x) * age, j.y + 0.35 * wind.y * age);
    vSpAlpha = 0.22 * uSpState.y * smoothstep(0.0, 0.12, life) * (1.0 - smoothstep(0.6, 1.0, life));
    vSpSize = 0.4 + 2.1 * life;
  }
  transformed = p;
  vSpKind = aEm.w;
}`;

const SIZE = /* glsl */ `
  gl_PointSize = max(1.0, size * vSpSize * projectionMatrix[1][1] * scale / max(0.5, -mvPosition.z));
`;

const FRAG_PARS = /* glsl */ `
uniform vec4 uSpState;
uniform vec3 uSpSpray, uSpSteam;
varying float vSpAlpha;
varying float vSpKind;
varying float vSpSize;`;

const FRAG = /* glsl */ `
{
  float r = length(gl_PointCoord - 0.5) * 2.0;
  float a = (1.0 - smoothstep(0.2, 1.0, r)) * vSpAlpha;
  if (a < 0.01) discard;
  diffuseColor = vec4(vSpKind < 0.5 ? uSpSpray : uSpSteam, a);
}`;

/** Spray (both routes) and steam (Lantern), Medium and up: one Points draw. */
export function sprayExtras(track: Track, ctx: ExtrasContext): CityExtra[] {
  const A = sprayAttributes(track, ctx.preset.name);
  if (!A.n) return [];
  const geo = new THREE.BufferGeometry();
  // position is unused by the shader's path (aEm carries the emitter) but three needs it to count
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(A.n * 3), 3));
  geo.setAttribute('aEm', new THREE.BufferAttribute(A.em, 4));
  geo.setAttribute('aSp', new THREE.BufferAttribute(A.sp, 4));
  geo.setAttribute('aRnd', new THREE.BufferAttribute(A.rn, 4));
  const spots = [...A.spray, ...A.steam];
  const u = {
    uSpState: { value: new THREE.Vector4() },
    uSpSpray: { value: new THREE.Color('#eef2f2') },
    uSpSteam: { value: new THREE.Color() },
  };
  const mat = new THREE.PointsMaterial({ size: 1, sizeAttenuation: true, transparent: true, depthWrite: false, fog: true });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${VERT_PARS}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${VERT}`)
      .replace(/gl_PointSize = size;[\s\S]*?#endif/, SIZE);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAG_PARS}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${FRAG}`);
  };
  mat.customProgramCacheKey = () => 'bay-spray-1';
  const pts = new THREE.Points(geo, mat);
  pts.name = 'bay-spray';
  pts.frustumCulled = false; // spread from the marina to the plaza; hidden by distance instead
  pts.matrixAutoUpdate = false;
  pts.visible = false;
  const st = u.uSpState.value;
  const spray0 = new THREE.Color('#eef2f2');
  const r2 = SPRAY_RANGE * SPRAY_RANGE;
  return [{
    object: pts,
    update(time: number, atm: Atmosphere, camera: THREE.Camera) {
      const p = camera.position;
      let near = false;
      for (const e of spots) { const dx = e.x - p.x, dz = e.z - p.z; if (dx * dx + dz * dz < r2) { near = true; break; } }
      pts.visible = near;
      if (!near) return;
      // night as the neon has it: smoothstep(0.15, 0.85, lights); steam from night 0.2
      const k = Math.max(0, Math.min(1, (atm.lights - 0.15) / 0.7)), night = k * k * (3 - 2 * k);
      const steamOn = Math.max(0, Math.min(1, (night - 0.2) / 0.15));
      const light = 0.35 + 0.65 * Math.min(1, atm.sunIntensity / 1.5);
      st.set(time, steamOn, light, 0);
      u.uSpSpray.value.copy(spray0).multiplyScalar(light).lerp(atm.fogColor, 0.25);
      u.uSpSteam.value.copy(atm.fogColor).lerp(LAMP, 0.3);
    },
    dispose() { geo.dispose(); mat.dispose(); },
  }];
}
