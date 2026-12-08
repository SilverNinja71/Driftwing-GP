// The bay city's eucalyptus leaves and bark (CITY.md 10.6, ATMOSPHERE 8.3; Tier 1b): while the
// camera is on Fogline's bluff (s 1,897-2,559), leaves and strips of bark drift down through a 60 m
// box round it, falling 0.8-1.4 m/s, carried 1.5 m/s on the wind toward 105 degrees, spinning
// 1-3 rad/s and living 8 s. One `Points` draw whose every particle moves in the vertex shader (the
// box wraps round the camera), so the CPU only sets a few uniforms. Medium 120, High 220, Ultra 300,
// none on Low.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import type { Atmosphere } from '../../../render/tod';

export const LEAF_COUNTS: Record<string, number> = { low: 0, medium: 120, high: 220, ultra: 300 };
export const leafCount = (preset: string) => LEAF_COUNTS[preset] ?? LEAF_COUNTS.medium;
/** Fogline's bluff, where the leaves fall (s). */
export const BLUFF = { from: 1897, to: 2559 } as const;
/** The box round the camera (m): 60 across, from 8 under the eye to 16 over it. */
export const LEAF_BOX = { w: 60, below: 8, h: 24 } as const;
/** The wind they ride (m/s), toward 105 degrees. */
export const LEAF_WIND = { x: 0.97 * 1.5, z: 0.26 * 1.5 } as const;
/** How far off the bluff's road the camera may be and still count as on it (m). */
export const BLUFF_REACH = 70;
/** The three kinds: colour, share and size (m). */
export const LEAF_KINDS = [
  { name: 'leaf', colour: '#8a9a78', share: 0.5, size: 0.12, aspect: 2.6 },
  { name: 'dry', colour: '#b8a878', share: 0.3, size: 0.12, aspect: 2.4 },
  { name: 'bark', colour: '#c8b89a', share: 0.2, size: 0.3, aspect: 5 },
] as const;

/** The bluff's road at 10 m steps (x, z), for the camera test; empty off Fogline. */
export function bluffPath(track: Track): Float32Array {
  if (track.def.id !== 'baycity-fogline') return new Float32Array(0);
  const out: number[] = [];
  for (let s = BLUFF.from; s <= BLUFF.to; s += 10) {
    const i = Math.round(s / track.ds);
    out.push(track.x[i], track.z[i]);
  }
  return new Float32Array(out);
}

/** Whether (x, z) is within BLUFF_REACH of the bluff's road. */
export function onBluff(path: Float32Array, x: number, z: number): boolean {
  const r2 = BLUFF_REACH * BLUFF_REACH;
  for (let i = 0; i < path.length; i += 2) {
    const dx = path[i] - x, dz = path[i + 1] - z;
    if (dx * dx + dz * dz < r2) return true;
  }
  return false;
}

/** The particles' fixed attributes (seeded): position in the unit box, aLeaf (fall m/s, spin
 *  rad/s, kind, phase) and colour (linear). */
export function leafAttributes(n: number) {
  const pos = new Float32Array(n * 3), leaf = new Float32Array(n * 4), col = new Float32Array(n * 3);
  let seed = 0x1eaf;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    pos.set([rnd(), rnd(), rnd()], i * 3);
    const r = rnd();
    const kind = r < LEAF_KINDS[0].share ? 0 : r < LEAF_KINDS[0].share + LEAF_KINDS[1].share ? 1 : 2;
    leaf.set([0.8 + 0.6 * rnd(), (1 + 2 * rnd()) * (rnd() < 0.5 ? -1 : 1), kind, rnd()], i * 4);
    c.set(LEAF_KINDS[kind].colour);
    col.set([c.r, c.g, c.b], i * 3);
  }
  return { pos, leaf, col };
}

const VERT_PARS = /* glsl */ `
attribute vec4 aLeaf; // fall, spin, kind, phase
uniform vec4 uLvState; // time, on, unused, unused
uniform vec3 uLvCam;
varying float vLvAlpha;
varying float vLvAng;
varying float vLvAsp;`;

const VERT = /* glsl */ `
{
  float t = uLvState.x;
  vec3 box = vec3(${LEAF_BOX.w.toFixed(1)}, ${LEAF_BOX.h.toFixed(1)}, ${LEAF_BOX.w.toFixed(1)});
  vec3 p = position * box;
  // a little flutter across the fall
  float fl = sin(t * 1.3 + aLeaf.w * 40.0);
  p += vec3(${LEAF_WIND.x.toFixed(3)} * t + 0.6 * fl, -aLeaf.x * t, ${LEAF_WIND.z.toFixed(3)} * t + 0.6 * cos(t * 1.1 + aLeaf.w * 23.0));
  vec3 lo = uLvCam - vec3(0.5 * box.x, ${LEAF_BOX.below.toFixed(1)}, 0.5 * box.z);
  transformed = lo + mod(p - lo, box);
  vec3 q = (transformed - lo) / box;
  // fade at the box's sides and ends, and over each 8 s life
  float edge = smoothstep(0.0, 0.12, q.x) * smoothstep(1.0, 0.88, q.x) * smoothstep(0.0, 0.12, q.z) * smoothstep(1.0, 0.88, q.z)
             * smoothstep(0.0, 0.15, q.y) * smoothstep(1.0, 0.8, q.y);
  float life = fract(t / 8.0 + aLeaf.w);
  vLvAlpha = uLvState.y * edge * smoothstep(0.0, 0.1, life) * smoothstep(1.0, 0.85, life);
  vLvAng = aLeaf.y * t + aLeaf.w * 6.2832;
  // tumbling: the leaf's outline narrows as it turns edge-on
  vLvAsp = (aLeaf.z > 1.5 ? 5.0 : 2.5) / (0.35 + 0.65 * abs(cos(0.7 * aLeaf.y * t + aLeaf.w * 9.0)));
}`;

const SIZE = /* glsl */ `
  // world size (m) -> pixels: three's scale is half the viewport height; projectionMatrix[1][1] is the
  // focal factor; never under 1.5 px so a far leaf flickers rather than vanishes
  gl_PointSize = max(1.5, size * (aLeaf.z > 1.5 ? ${LEAF_KINDS[2].size.toFixed(2)} : ${LEAF_KINDS[0].size.toFixed(2)}) * projectionMatrix[1][1] * scale / max(0.5, -mvPosition.z));
`;

const FRAG_PARS = /* glsl */ `
uniform vec4 uLvState;
varying float vLvAlpha;
varying float vLvAng;
varying float vLvAsp;`;

const FRAG = /* glsl */ `
{
  vec2 q = gl_PointCoord - 0.5;
  float c = cos(vLvAng), s = sin(vLvAng);
  q = vec2(c * q.x - s * q.y, s * q.x + c * q.y);
  float r = length(vec2(q.x, q.y * vLvAsp)) * 2.0;
  float a = (1.0 - smoothstep(0.7, 1.0, r)) * vLvAlpha;
  if (a < 0.03) discard;
  diffuseColor.rgb *= uLvState.z;
  diffuseColor.a *= a;
}`;

/** The leaves (Fogline only, Medium and up): one Points draw, shown while the camera is on the bluff. */
export function leafExtras(track: Track, ctx: ExtrasContext): CityExtra[] {
  const n = leafCount(ctx.preset.name);
  const path = bluffPath(track);
  if (!n || !path.length) return [];
  const { pos, leaf, col } = leafAttributes(n);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aLeaf', new THREE.BufferAttribute(leaf, 4));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const u = { uLvState: { value: new THREE.Vector4() }, uLvCam: { value: new THREE.Vector3() } };
  const mat = new THREE.PointsMaterial({ size: 1, sizeAttenuation: true, vertexColors: true, transparent: true, depthWrite: false, fog: true });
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
  mat.customProgramCacheKey = () => 'bay-leaves-1';
  const pts = new THREE.Points(geo, mat);
  pts.name = 'bay-leaves';
  pts.frustumCulled = false; // the box rides on the camera
  pts.matrixAutoUpdate = false;
  pts.visible = false;
  let on = 0, lastT = -1, first = true;
  const st = u.uLvState.value;
  return [{
    object: pts,
    update(time: number, atm: Atmosphere, camera: THREE.Camera) {
      const dt = lastT < 0 ? 0 : Math.max(0, Math.min(0.5, time - lastT));
      lastT = time;
      const p = camera.position;
      // ease in over a second as the camera comes onto the bluff, out as it leaves (at once on the first
      // frame); dimmed in the dark
      const target = onBluff(path, p.x, p.z) ? 1 : 0;
      on = first ? target : Math.max(0, Math.min(1, on + (target ? dt : -dt)));
      first = false;
      pts.visible = on > 0.001;
      st.set(time, on, 0.3 + 0.7 * Math.min(1, atm.sunIntensity / 1.5), 0);
      u.uLvCam.value.copy(p);
    },
    dispose() { geo.dispose(); mat.dispose(); },
  }];
}
