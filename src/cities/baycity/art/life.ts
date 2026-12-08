// The bay city's small life (CITY.md 10.6, ATMOSPHERE 8.1-8.2; Tier 1b): gulls circling the
// bridge's towers, the marina and the clock pier, gliding along the headland's cliffs, and the
// pelicans' low lines over the water at dawn and dusk (one instanced draw, every path in the vertex
// shader, no CPU work per bird); and the sea lions on their float in the marina (Medium and up, one
// draw), one of them lifting its head now and then.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import type { Atmosphere } from '../../../render/tod';
import { LM } from '../places';

/** A flock: centre, height range, loop radius range, kind (0 circling gulls, 1 gliding gulls, 2
 *  a pelican line), and its count per preset (Low, Medium, High, Ultra). */
interface Flock { x: number; z: number; y0: number; y1: number; r0: number; r1: number; kind: 0 | 1 | 2; n: [number, number, number, number]; dir?: 1 | -1 }
export const FLOCKS: Flock[] = [
  { x: -1640, z: -1530, y0: 90, y1: 150, r0: 25, r1: 60, kind: 1, n: [6, 8, 10, 12] }, // the north tower
  { x: -1640, z: -830, y0: 80, y1: 140, r0: 25, r1: 50, kind: 1, n: [0, 4, 6, 8] }, // the south tower
  { x: -600, z: -620, y0: 12, y1: 40, r0: 30, r1: 90, kind: 0, n: [6, 14, 22, 26] }, // the marina (+ the seawall's perched birds)
  { x: 130, z: -660, y0: 15, y1: 50, r0: 20, r1: 70, kind: 0, n: [4, 6, 10, 12] }, // the clock pier
  { x: -1300, z: -1620, y0: 40, y1: 90, r0: 60, r1: 100, kind: 1, n: [0, 4, 8, 10] }, // the headland cliffs
  { x: -350, z: -850, y0: 1.5, y1: 3, r0: 650, r1: 650, kind: 2, n: [0, 2, 4, 6], dir: 1 }, // pelicans, line A, eastbound
  { x: -350, z: -1050, y0: 1.5, y1: 3, r0: 650, r1: 650, kind: 2, n: [0, 2, 4, 6], dir: -1 }, // line B, westbound
];
const PRESET_INDEX: Record<string, number> = { low: 0, medium: 1, high: 2, ultra: 3 };
export const birdCount = (preset: string) => FLOCKS.reduce((s, f) => s + f.n[PRESET_INDEX[preset] ?? 1], 0);
export const SEA_LIONS: Record<string, number> = { low: 0, medium: 10, high: 14, ultra: 14 };
/** The pelicans fly 5.6-8.0 and 17.0-20.5 h only. */
export const pelicansOut = (hour: number) => (hour >= 5.6 && hour <= 8) || (hour >= 17 && hour <= 20.5);

// ---------------------------------------------------------------- birds

/** One bird: a body quad and two wing quads hinged at it (6 triangles), span 1.3 m. aPart: 0 body,
 *  1 left wing, 2 right wing; aTip: 0 at the hinge .. 1 at the tip. */
function birdGeometry(): THREE.BufferGeometry {
  const p: number[] = [], part: number[] = [], tip: number[] = [];
  const quad = (pts: number[][], k: number, t: number[]) => {
    for (const i of [0, 1, 2, 0, 2, 3]) { p.push(...pts[i]); part.push(k); tip.push(t[i]); }
  };
  // body along +z (forward), 0.55 x 0.12
  quad([[-0.06, 0, -0.3], [0.06, 0, -0.3], [0.06, 0, 0.25], [-0.06, 0, 0.25]], 0, [0, 0, 0, 0]);
  // wings out along x from the body's sides, swept back a little at the tip
  quad([[-0.06, 0, -0.05], [-0.06, 0, 0.12], [-0.65, 0, -0.08], [-0.65, 0, -0.18]], 1, [0, 0, 1, 1]);
  quad([[0.06, 0, 0.12], [0.06, 0, -0.05], [0.65, 0, -0.18], [0.65, 0, -0.08]], 2, [0, 0, 1, 1]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 1));
  g.setAttribute('aTip', new THREE.Float32BufferAttribute(tip, 1));
  return g;
}

const BIRD_VERT_PARS = /* glsl */ `
attribute float aPart;
attribute float aTip;
attribute vec4 aFlock; // centre x, z, height, radius
attribute vec4 aBird;  // speed (m/s), phase, kind (0 circling, 1 gliding, 2 pelican), direction
uniform float uLfTime;
uniform float uLfPelican;
varying float vLfPart;
varying float vLfTip;
varying float vLfKind;`;

const BIRD_VERT = /* glsl */ `
{
  float t = uLfTime;
  float kind = aBird.z;
  vec3 c; vec3 fwd;
  float flap;
  if (kind < 1.5) {
    // round a loop that breathes in and out, bobbing up and down
    float r = aFlock.w * (1.0 + 0.18 * sin(0.07 * t + aBird.y * 3.0));
    float ang = aBird.y * 6.2832 + aBird.w * aBird.x * t / r;
    c = vec3(aFlock.x + r * cos(ang), aFlock.z + 4.0 * sin(0.21 * t + aBird.y * 9.0), aFlock.y + r * sin(ang));
    fwd = normalize(vec3(-sin(ang), 0.0, cos(ang)) * aBird.w);
    // gliders tilt slowly; circlers flap now and then
    float burst = step(0.72, fract(t * 0.11 + aBird.y * 5.0)) * (1.0 - kind);
    flap = mix(0.12 * sin(0.3 * t + aBird.y * 20.0), 0.5 * sin(aBird.y * 40.0 + 25.13 * t), burst);
  } else {
    // a pelican line: 4 m apart, 9 m/s, looping along its 1300 m run
    float run = 2.0 * aFlock.w;
    float s = mod(aBird.x * t + aBird.y, run);
    c = vec3(aFlock.x + aBird.w * (s - 0.5 * run), aFlock.z + 0.6 * sin(0.4 * t + aBird.y), aFlock.y);
    fwd = vec3(aBird.w, 0.0, 0.0);
    flap = mix(-0.05, 0.45 * sin(25.13 * t), step(0.8, fract(t / 6.0 + aBird.y * 0.01)));
    // out only at dawn and dusk, and fading at the ends of the run
    c.y -= (1.0 - uLfPelican) * 50.0;
  }
  float scale = kind > 1.5 ? 2.0 / 1.3 : 1.0;
  // the wing's hinge angle
  vec3 lp = position * scale;
  if (aPart > 0.5) {
    float sgn = aPart < 1.5 ? -1.0 : 1.0;
    float a = flap;
    float wx = lp.x * cos(a) * 1.0;
    float wy = abs(lp.x) * sin(a);
    lp = vec3(wx, wy, lp.z);
  }
  vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), fwd));
  // bank into the turn
  vec3 up = normalize(vec3(0.0, 1.0, 0.0) + side * 0.25 * step(kind, 1.5));
  side = normalize(cross(up, fwd));
  transformed = c - side * lp.x + up * lp.y + fwd * lp.z;
  vLfPart = aPart; vLfTip = aTip; vLfKind = kind;
}`;

const BIRD_FRAG_PARS = /* glsl */ `
uniform float uLfLight;
varying float vLfPart;
varying float vLfTip;
varying float vLfKind;`;

const BIRD_FRAG = /* glsl */ `
{
  vec3 col;
  if (vLfKind > 1.5) col = vLfPart < 0.5 ? vec3(0.42, 0.37, 0.32) : vec3(0.29, 0.25, 0.22);
  else col = vLfPart < 0.5 ? vec3(0.95, 0.95, 0.94) : (vLfTip > 0.75 ? vec3(0.13, 0.15, 0.16) : vec3(0.56, 0.59, 0.62));
  diffuseColor.rgb = col * col * uLfLight;
}`;

function birdExtra(ctx: ExtrasContext): CityExtra | null {
  const pi = PRESET_INDEX[ctx.preset.name] ?? 1;
  const N = birdCount(ctx.preset.name);
  if (!N) return null;
  const base = birdGeometry();
  const geo = new THREE.InstancedBufferGeometry();
  for (const k of ['position', 'aPart', 'aTip']) geo.setAttribute(k, base.getAttribute(k));
  const fl = new Float32Array(N * 4), bd = new Float32Array(N * 4);
  let seed = 0xb1d5;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  let k = 0;
  for (const f of FLOCKS) {
    for (let i = 0; i < f.n[pi]; i++, k++) {
      if (f.kind === 2) {
        fl.set([f.x, f.z, f.y0 + (f.y1 - f.y0) * rnd(), f.r0], k * 4);
        bd.set([9, i * 4 + 600 * (f.dir === 1 ? 0 : 1), 2, f.dir ?? 1], k * 4);
      } else {
        fl.set([f.x, f.z, f.y0 + (f.y1 - f.y0) * rnd(), f.r0 + (f.r1 - f.r0) * rnd()], k * 4);
        bd.set([f.kind === 1 ? 9 + 3 * rnd() : 7 + 4 * rnd(), rnd(), f.kind, rnd() < 0.5 ? 1 : -1], k * 4);
      }
    }
  }
  geo.setAttribute('aFlock', new THREE.InstancedBufferAttribute(fl, 4));
  geo.setAttribute('aBird', new THREE.InstancedBufferAttribute(bd, 4));
  geo.instanceCount = N;
  const uniforms = { uLfTime: { value: 0 }, uLfPelican: { value: 0 }, uLfLight: { value: 1 } };
  const mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, fog: true });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${BIRD_VERT_PARS}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${BIRD_VERT}`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n${BIRD_FRAG_PARS}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${BIRD_FRAG}`);
  };
  mat.customProgramCacheKey = () => 'bay-birds-1';
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'bay-birds';
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;
  return {
    object: mesh,
    update(time: number, atm: Atmosphere) {
      uniforms.uLfTime.value = time;
      uniforms.uLfPelican.value = pelicansOut(atm.hour) ? 1 : 0;
      // lit by the day: dim at night, a little light from the city below
      uniforms.uLfLight.value = 0.18 + 0.82 * Math.min(1, Math.max(0, atm.sunIntensity / 3));
    },
    dispose() { base.dispose(); geo.dispose(); mat.dispose(); },
  };
}

// ---------------------------------------------------------------- sea lions

/** One sea lion (about 40 triangles): a body, a head on a raised neck, two fore flippers. The head
 *  is marked (aHead 1) so the shader can lift it. */
function sealGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const body = new THREE.SphereGeometry(0.5, 6, 3).scale(1.0, 0.55, 2.2).translate(0, 0.25, 0);
  const head = new THREE.SphereGeometry(0.2, 5, 3).scale(1, 0.9, 1.4).translate(0, 0.55, 1.05);
  const flip = new THREE.PlaneGeometry(0.5, 0.25).rotateX(-Math.PI / 2);
  parts.push(body, head, flip.clone().translate(-0.5, 0.05, 0.5), flip.clone().translate(0.5, 0.05, 0.5));
  flip.dispose();
  const pos: number[] = [], hd: number[] = [];
  parts.forEach((g, i) => {
    const gg = g.index ? g.toNonIndexed() : g;
    const a = gg.getAttribute('position');
    for (let j = 0; j < a.count; j++) { pos.push(a.getX(j), a.getY(j), a.getZ(j)); hd.push(i === 1 ? 1 : 0); }
    if (gg !== g) gg.dispose();
    g.dispose();
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aHead', new THREE.Float32BufferAttribute(hd, 1));
  g.computeVertexNormals();
  return g;
}

function sealExtra(ctx: ExtrasContext): CityExtra | null {
  const N = SEA_LIONS[ctx.preset.name] ?? 10;
  if (!N) return null;
  const geo = sealGeometry();
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, metalness: 0 });
  const uniforms = { uLfTime: { value: 0 } };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aHead;\nuniform float uLfTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
{
  // each one lifts its head for a moment every 4-9 s
  float ph = float(gl_InstanceID) * 0.618;
  float period = 4.0 + 5.0 * fract(ph);
  float up = smoothstep(0.0, 0.3, fract(uLfTime / period + ph)) * (1.0 - smoothstep(0.35, 0.6, fract(uLfTime / period + ph)));
  if (aHead > 0.5) { vec3 pv = vec3(0.0, 0.35, 0.8); vec3 q = transformed - pv; float a = -0.7 * up; transformed = pv + vec3(q.x, q.y * cos(a) - q.z * sin(a), q.y * sin(a) + q.z * cos(a)); }
}`);
  };
  mat.customProgramCacheKey = () => 'bay-sealions-1';
  const mesh = new THREE.InstancedMesh(geo, mat, N);
  mesh.name = 'bay-sea-lions';
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
  const dry = new THREE.Color(0x5a4636), wet = new THREE.Color(0x3e2e22), c = new THREE.Color();
  const f = LM.seaLions;
  let seed = 0x5ea1;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < N; i++) {
    p.set(f.x - f.w / 2 + 2 + ((f.w - 4) * (i + 0.5 * rnd())) / N, f.y + f.h, f.z + (rnd() - 0.5) * 2.5);
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * Math.PI * 2);
    s.setScalar(0.85 + 0.3 * rnd());
    mesh.setMatrixAt(i, m.compose(p, q, s));
    // a third of them wet from the water
    c.copy(i % 3 === 0 ? wet : dry);
    mesh.setColorAt(i, c);
  }
  mesh.computeBoundingSphere();
  mesh.matrixAutoUpdate = false;
  return {
    object: mesh,
    update(time: number) { uniforms.uLfTime.value = time; },
    dispose() { geo.dispose(); mat.dispose(); mesh.dispose(); },
  };
}

export function lifeExtras(_track: Track, ctx: ExtrasContext): CityExtra[] {
  const out: CityExtra[] = [];
  const b = birdExtra(ctx);
  if (b) out.push(b);
  const s = sealExtra(ctx);
  if (s) out.push(s);
  return out;
}
