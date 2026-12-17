// The Notte dei Fuochi's fireworks (CITY.md §11.4, ATMOSPHERE §8.5): shells rise from three barges
// off the Riva and burst 110–180 m up into peonies, willows, rings, crossettes and palms. Every spark
// (and each burst's rising shell) is one instanced quad whose path the vertex shader computes from
// its burst's start, its velocity, drag and gravity: nothing is uploaded per frame but the clock.
// The show loops. Photosensitivity: at most 3 burst flashes a second, white bursts at least 1 s
// apart, and every burst's sparks, radius and flash capped (rules.ts). Only on the circuit, from 21 h.
// One draw; 1,000 / 2,500 / 4,000 / 5,000 sparks by preset.

import * as THREE from 'three';
import type { Atmosphere } from '../../../../render/tod';
import type { CityExtra } from '../../../artTypes';
import type { Preset } from '../contract';
import { FIREWORK_CAPS, fireworkShow, fireworksAmount, type FireworkShow } from './rules';
import { billboardGLSL, pxScale, quadGeometry } from './billboard';

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** The spark instances' attributes for a show. aStart: the burst's centre (xyz) and start time;
 *  aVel: velocity (xyz) and drag; aLife: life, rise height (shells only, else 0), size; aCol: rgb. */
export function sparkAttributes(show: FireworkShow, seed = 3) {
  const r = rng(seed);
  const n = show.total;
  const start = new Float32Array(n * 4), vel = new Float32Array(n * 4), life = new Float32Array(n * 3), col = new Float32Array(n * 3);
  const c = new THREE.Color();
  let k = 0;
  const dir = new THREE.Vector3();
  for (const b of show.bursts) {
    c.set(b.colour).multiplyScalar(FIREWORK_CAPS.hdr);
    // the shell: rises from the barge to the burst
    start.set([b.x, b.y, b.z, b.t], k * 4);
    vel.set([0, 0, 0, 0], k * 4);
    life.set([0, b.y - 1, 0.7], k * 3);
    col.set([1.6, 1.2, 0.7], k * 3);
    k++;
    const arms = b.kind === 'palm' ? 7 : 4;
    const tilt = r() * Math.PI;
    for (let j = 0; j < b.sparks; j++) {
      if (b.kind === 'ring') {
        const p = (j / b.sparks) * Math.PI * 2;
        dir.set(Math.cos(p), Math.sin(p) * Math.cos(tilt), Math.sin(p) * Math.sin(tilt));
      } else if (b.kind === 'crossette' || b.kind === 'palm') {
        const a = Math.floor(r() * arms) / arms * Math.PI * 2;
        const up = b.kind === 'palm' ? 0.55 : 0;
        dir.set(Math.cos(a), up + (r() - 0.5) * 0.3, Math.sin(a)).add(new THREE.Vector3((r() - 0.5) * 0.25, (r() - 0.5) * 0.25, (r() - 0.5) * 0.25));
      } else {
        dir.set(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1);
        if (dir.lengthSq() < 0.05) dir.set(0, 1, 0);
      }
      dir.normalize();
      // drag k: the spark coasts out to v0 / k, so v0 = radius × k
      const v0 = b.radius * b.drag * (0.85 + r() * 0.25);
      start.set([b.x, b.y, b.z, b.t], k * 4);
      vel.set([dir.x * v0, dir.y * v0, dir.z * v0, b.drag], k * 4);
      life.set([b.life * (0.85 + r() * 0.15), 0, b.kind === 'willow' ? 1.1 : 0.85], k * 3);
      col.set([c.r, c.g, c.b], k * 3);
      k++;
    }
  }
  return { start, vel, life, col, count: k };
}

const vert = /* glsl */ `
attribute vec4 aStart;
attribute vec4 aVel;
attribute vec3 aLife;
attribute vec3 aCol;
uniform float uClock, uCycle, uFlash, uOn;
varying vec2 vUv;
varying vec3 vCol;
${billboardGLSL}
void main() {
  // the time since this spark's burst, wrapped round the show's loop (the shell rises 1.3 s before)
  float a = mod(uClock - aStart.w + 1.5, uCycle) - 1.5;
  vec3 p = aStart.xyz;
  float b = 0.0;
  if (aLife.y > 0.0) {
    // the shell: a fading streak climbing from the barge
    float t = clamp((a + 1.3) / 1.3, 0.0, 1.0);
    p.y -= aLife.y * (1.0 - t) * (1.0 - t);
    b = step(-1.3, a) * step(a, 0.0) * (0.5 + 0.5 * t);
  } else if (a >= 0.0 && a < aLife.x) {
    float k = aVel.w, g = 9.8;
    float e = (1.0 - exp(-k * a)) / k;
    p += aVel.xyz * e;
    p.y -= (g / k) * (a - e); // gravity against the drag
    float env = smoothstep(0.0, 0.06, a) * (1.0 - smoothstep(aLife.x * 0.55, aLife.x, a));
    float flash = 1.0 + (uFlash - 1.0) * exp(-a * 16.0);
    float twinkle = 0.75 + 0.25 * sin(a * 40.0 + aStart.x * 3.1 + aVel.x);
    b = env * flash * twinkle;
  }
  float dist;
  gl_Position = dwBillboard(p, aLife.z * (b > 0.0 ? 1.0 : 0.0), dist);
  if (b <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); // off screen
  vUv = position.xy * 2.0;
  vCol = aCol * b * uOn;
}`;

const frag = /* glsl */ `
varying vec2 vUv;
varying vec3 vCol;
void main() {
  float r2 = dot(vUv, vUv);
  float a = exp(-r2 * 4.0) * (1.0 - smoothstep(0.6, 1.0, r2));
  gl_FragColor = vec4(vCol * a, 1.0);
}`;

export interface FireworksExtra extends CityExtra { show: FireworkShow; mesh: THREE.Mesh; count: number }

export function buildFireworks(route: string, preset: Preset, renderer: THREE.WebGLRenderer | null): FireworksExtra {
  const show = fireworkShow(preset);
  const at = sparkAttributes(show);
  const geometry = quadGeometry();
  geometry.setAttribute('aStart', new THREE.InstancedBufferAttribute(at.start, 4));
  geometry.setAttribute('aVel', new THREE.InstancedBufferAttribute(at.vel, 4));
  geometry.setAttribute('aLife', new THREE.InstancedBufferAttribute(at.life, 3));
  geometry.setAttribute('aCol', new THREE.InstancedBufferAttribute(at.col, 3));
  geometry.instanceCount = at.count;
  const material = new THREE.ShaderMaterial({
    vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false, fog: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uPx: { value: 540 }, uMinPx: { value: 1.5 }, uClock: { value: 0 }, uCycle: { value: show.cycle },
      uFlash: { value: FIREWORK_CAPS.flash }, uOn: { value: 0 },
    },
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'venice-fireworks';
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;
  mesh.visible = false;
  const u = material.uniforms;
  return {
    object: mesh, show, mesh, count: at.count,
    update(time: number, a: Atmosphere, camera: THREE.Camera) {
      const on = fireworksAmount(a, route);
      mesh.visible = on > 0;
      if (!mesh.visible) return;
      u.uOn.value = on;
      u.uClock.value = time % show.cycle; // wrapped in double precision
      u.uPx.value = pxScale(renderer, camera);
    },
    dispose() { geometry.dispose(); material.dispose(); },
  };
}
