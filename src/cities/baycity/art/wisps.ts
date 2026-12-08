// The bay city's fog wisps (CITY.md 10.3, Tier 1b): four soft 60 x 30 m scraps of the marine layer
// lying in the hollows the sprint jumps, two in Headland Gully and two in the Hollow, far below the
// glides. Each is two drifting layers of a small grid; their tops lit and their undersides in shade
// as the deck's are (`mix(fogColor, cloudLit, 0.6)` / `mix(fogColor, cloudShade, 0.55)`), fading
// where the ground rises into them, within 80 m of the camera, and with the bank's cover (sky.ts
// FOG.cover). Medium and up, built for both routes; 1 draw, hidden while the camera is far away.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import type { Atmosphere } from '../../../render/tod';
import { FOG } from '../sky';
import { bayHeight } from '../region';

/** One wisp: its centre (x, y, z) and the yaw of its long side (0: along z, the valleys' line). */
export interface Wisp { x: number; y: number; z: number; yaw: number }
/** CITY.md 10.3's four wisps: Headland Gully, then the Hollow. */
export const WISPS: Wisp[] = [
  { x: -1300, y: 45, z: -1800, yaw: 0.08 },
  { x: -1300, y: 30, z: -1700, yaw: -0.06 },
  { x: -1330, y: 24, z: -520, yaw: 0.05 },
  { x: -1330, y: 14, z: -620, yaw: -0.1 },
];
/** A wisp's size (m): 60 long, 30 across. */
export const WISP_SIZE = { l: 60, w: 30 } as const;
/** The fade near the camera (m): 0 inside the first, 1 beyond the second. */
export const WISP_FADE = [20, 80] as const;
/** Shown only while the camera is this close (m, horizontally) to a pair of wisps. */
export const WISP_RANGE = 700;
/** Which presets have them. */
export const wispCount = (preset: string) => (preset === 'low' ? 0 : WISPS.length);
/** The wisp's alpha scale and size scale at a cover (0..1). */
export const wispCover = (cover: number) => ({ alpha: Math.max(0, Math.min(1, cover)), size: 0.55 + 0.45 * Math.max(0, Math.min(1, cover)) });
/** Alpha near the camera (the shader's term). */
export const wispNearFade = (d: number) => { const t = Math.max(0, Math.min(1, (d - WISP_FADE[0]) / (WISP_FADE[1] - WISP_FADE[0]))); return t * t * (3 - 2 * t); };

const NX = 8, NZ = 4;

/** Both layers of every wisp: grids in world space with the ground under each vertex. */
export function wispGeometry(wisps: Wisp[] = WISPS): THREE.BufferGeometry {
  const pos: number[] = [], uv: number[] = [], ground: number[] = [], info: number[] = [];
  const idx: number[] = [];
  wisps.forEach((w, k) => {
    for (let L = 0; L < 2; L++) {
      // the lower layer is smaller, a little offset and turned
      const sc = L ? 0.8 : 1, ox = L ? 4 : 0, oz = L ? 6 : 0, dy = L ? -3 : 0, yaw = w.yaw + (L ? 0.25 : 0);
      const c = Math.cos(yaw), s = Math.sin(yaw);
      const base = pos.length / 3;
      for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
        const a = ((j / NZ) - 0.5) * WISP_SIZE.w * sc, b = ((i / NX) - 0.5) * WISP_SIZE.l * sc;
        const x = w.x + ox + a * c + b * s, z = w.z + oz - a * s + b * c;
        pos.push(x, w.y + dy, z);
        uv.push(i / NX, j / NZ);
        ground.push(bayHeight(x, z));
        info.push(w.x, w.z, L, k * 0.37 + L * 0.19);
      }
      for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
        const a = base + j * (NX + 1) + i, b = a + 1, cc = a + NX + 1, d = cc + 1;
        idx.push(a, b, cc, b, d, cc);
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('aGround', new THREE.Float32BufferAttribute(ground, 1));
  g.setAttribute('aWisp', new THREE.Float32BufferAttribute(info, 4));
  g.setIndex(idx);
  g.computeBoundingSphere();
  g.boundingSphere!.radius += 20; // the sway
  return g;
}

/** A soft lumpy blob (64 x 64, alpha only), painted in code. */
export function wispTexture(): THREE.DataTexture {
  const S = 64, d = new Uint8Array(S * S * 4);
  const h = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const vn = (x: number, y: number) => {
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = h(ix, iy), b = h(ix + 1, iy), c = h(ix, iy + 1), e = h(ix + 1, iy + 1);
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + e) * sx * sy;
  };
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const u = ((i + 0.5) / S) * 2 - 1, v = ((j + 0.5) / S) * 2 - 1;
    const n = 0.55 * vn(i / 9, j / 9) + 0.3 * vn(i / 4 + 5, j / 4 + 2) + 0.15 * vn(i / 2 + 9, j / 2 + 4);
    const r = Math.hypot(u, v) * (0.8 + 0.4 * vn(i / 7 + 3, j / 7 + 8));
    const fall = Math.max(0, 1 - r);
    const a = fall * fall * (3 - 2 * fall) * (0.3 + 0.9 * n);
    const o = (j * S + i) * 4;
    d[o] = d[o + 1] = d[o + 2] = 255;
    d[o + 3] = Math.round(255 * Math.min(1, a));
  }
  const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat);
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

const VERT_PARS = /* glsl */ `
attribute float aGround;
attribute vec4 aWisp; // centre x, z, layer, seed
uniform vec4 uWsState; // time, size scale, alpha scale, unused
varying vec3 vWsWp;
varying float vWsGround;
varying vec2 vWsUv;
varying float vWsLayer;`;

const VERT = /* glsl */ `
{
  vec2 c = aWisp.xy;
  float t = uWsState.x;
  // shrink toward the centre with the cover; sway along the valley and breathe up and down
  vec2 xz = c + (transformed.xz - c) * uWsState.y;
  xz += vec2(4.0 * sin(0.045 * t + aWisp.w * 7.0), 6.0 * sin(0.03 * t + aWisp.w * 3.0));
  transformed = vec3(xz.x, transformed.y + 1.5 * sin(0.08 * t + aWisp.w * 5.0), xz.y);
  vWsWp = transformed;
  vWsGround = aGround;
  vWsUv = uv;
  vWsLayer = aWisp.z;
}`;

const FRAG_PARS = /* glsl */ `
uniform sampler2D uWsTex;
uniform vec4 uWsState;
uniform vec3 uWsLit, uWsShade;
varying vec3 vWsWp;
varying float vWsGround;
varying vec2 vWsUv;
varying float vWsLayer;`;

const FRAG = /* glsl */ `
{
  float t = uWsState.x;
  float tex = texture2D(uWsTex, vWsUv).a;
  // churn: the same blob seen through a slowly scrolling second sample
  float churn = 0.55 + 0.6 * texture2D(uWsTex, fract(vWsUv * 1.7 + vec2(0.011 * t, 0.007 * t) + vWsLayer * 0.31)).a;
  float y = vWsWp.y;
  float d = distance(vWsWp, cameraPosition);
  float a = tex * churn * uWsState.z
          * (1.0 - smoothstep(y - 8.0, y - 0.5, vWsGround))
          * smoothstep(${WISP_FADE[0].toFixed(1)}, ${WISP_FADE[1].toFixed(1)}, d) * (vWsLayer < 0.5 ? 0.8 : 0.6);
  if (a < 0.02) discard;
  // tops lit, undersides in shade, as the deck's are
  float lt = cameraPosition.y > y ? 0.7 + 0.3 * tex : 0.2;
  diffuseColor = vec4(mix(uWsShade, uWsLit, lt), a);
}`;

/** The four wisps (Medium and up), one draw for all of them. */
export function wispExtras(_track: Track, ctx: ExtrasContext): CityExtra[] {
  if (!wispCount(ctx.preset.name)) return [];
  const geo = wispGeometry();
  const tex = wispTexture();
  const u = {
    uWsTex: { value: tex as THREE.Texture },
    uWsState: { value: new THREE.Vector4(0, 1, 1, 0) },
    uWsLit: { value: new THREE.Color(0xffffff) },
    uWsShade: { value: new THREE.Color(0xaab4c0) },
  };
  const mat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${VERT_PARS}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${VERT}`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAG_PARS}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${FRAG}`);
  };
  mat.customProgramCacheKey = () => 'bay-fog-wisps-1';
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'bay-fog-wisps';
  mesh.renderOrder = 3;
  mesh.matrixAutoUpdate = false;
  const st = u.uWsState.value;
  return [{
    object: mesh,
    update(time: number, atm: Atmosphere, camera: THREE.Camera) {
      const cover = FOG.cover(atm.hour, atm.rain);
      const k = wispCover(cover);
      const p = camera.position;
      let near = false;
      for (let i = 0; i < WISPS.length; i += 2) {
        const w = WISPS[i];
        const dx = p.x - w.x, dz = p.z - (w.z + WISPS[i + 1].z) / 2;
        if (dx * dx + dz * dz < WISP_RANGE * WISP_RANGE) near = true;
      }
      mesh.visible = near && k.alpha > 0.01;
      st.set(time, k.size, k.alpha, 0);
      u.uWsLit.value.copy(atm.fogColor).lerp(atm.cloudLit, 0.6);
      u.uWsShade.value.copy(atm.fogColor).lerp(atm.cloudShade, 0.55);
    },
    dispose() { geo.dispose(); mat.dispose(); tex.dispose(); },
  }];
}
