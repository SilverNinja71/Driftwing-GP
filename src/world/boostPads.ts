// Boost pads: glowing chevron strips across the road on the straights, a few per route. Any car
// that drives over one gets a short burst of nitro (the same push a clean landing pays: the car's
// `boost` seconds), the player and the rivals alike, so they reward a clean line without favouring
// anyone. Placed the same way every time from the route alone (no randomness), so the race, the
// world's mesh and the tests all agree on where they are.

import * as THREE from 'three';
import type { Track } from './track';
import { rampFlightZones } from './placements';

export interface BoostPad {
  /** first and last road samples the pad covers */
  i0: number;
  i1: number;
  /** half its width across the road (m) */
  half: number;
}

/** Seconds of nitro a pad gives, and the pads' spacing and length (m). */
export const PAD = { burst: 1.1, every: 520, length: 12, firstAfter: 180, clear: 90 };

/** How much a stretch turns (rad) over the next `ahead` metres from sample i. */
function turning(t: Track, i: number, ahead: number) {
  const j = t.idx(i + Math.round(ahead / t.ds));
  const a = Math.atan2(t.tx[i], t.tz[i]), b = Math.atan2(t.tx[j], t.tz[j]);
  let d = Math.abs(b - a);
  if (d > Math.PI) d = Math.PI * 2 - d;
  return d;
}

const cache = new WeakMap<Track, BoostPad[]>();

/** The route's pads: about every 520 m, each moved forward to the next straight (little turn over
 *  the 120 m from it), never near the start or finish, on a bridge, over a jump's flight or under a
 *  wing gate's take-off and landing. */
export function boostPads(t: Track): BoostPad[] {
  const hit = cache.get(t);
  if (hit) return hit;
  const out: BoostPad[] = [];
  const last = t.closed ? t.n : t.raceEnd;
  const len = Math.round(PAD.length / t.ds);
  const flights = rampFlightZones(t.def);
  const near = (i: number, j: number) => Math.abs(t.delta(j, i)) * t.ds < PAD.clear;
  const inGate = (i: number) => t.gates.some((g) => {
    const a = t.idx(g.kickFrom - Math.round(60 / t.ds)), d = t.forward(a, i);
    return d >= 0 && d <= t.forward(a, t.idx(g.land + Math.round(40 / t.ds)));
  });
  const blocked = (i: number) => {
    const s = i * t.ds;
    return near(i, t.startIndex) || near(i, t.finishIndex) || !!t.bridge[i] || inGate(i)
      || flights.some((z) => s + PAD.length >= z.from - 40 && s <= z.to + 20);
  };
  for (let s = PAD.firstAfter; s < last * t.ds - PAD.clear; s += PAD.every) {
    // the next straight within 200 m
    for (let k = 0; k < 200 / t.ds; k++) {
      const i = Math.round(s / t.ds) + k;
      if (i + len >= last) break;
      const ii = t.idx(i);
      if (blocked(ii) || blocked(t.idx(i + len)) || turning(t, ii, 120) > 0.12) continue;
      out.push({ i0: ii, i1: t.idx(i + len), half: Math.max(2.5, t.wallOffset(ii) - 1.2) });
      s = i * t.ds;
      break;
    }
  }
  cache.set(t, out);
  return out;
}

/** The pad a car at road sample i and lateral offset lat (m) is on, or -1. */
export function padAt(t: Track, pads: BoostPad[], i: number, lat: number): number {
  for (let k = 0; k < pads.length; k++) {
    const p = pads[k];
    const d = t.forward(p.i0, i);
    if (d >= 0 && d <= t.forward(p.i0, p.i1) && Math.abs(lat) <= p.half) return k;
  }
  return -1;
}

/** The pads drawn on the road: chevrons pointing the way, cyan and magenta, glowing and running
 *  forward. One draw for the route, additive, just above the tarmac. */
export function buildPadMesh(t: Track, pads: BoostPad[]): { mesh: THREE.Mesh; update(time: number, lights: number): void } | null {
  if (!pads.length) return null;
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const across = 10;
  for (const p of pads) {
    const span = t.forward(p.i0, p.i1);
    const base = pos.length / 3;
    for (let a = 0; a <= span; a++) {
      const i = t.idx(p.i0 + a);
      for (let c = 0; c <= across; c++) {
        const u = c / across;
        const q = t.pointAt(i, (u * 2 - 1) * p.half);
        pos.push(q.x, q.y + 0.06, q.z);
        uv.push(u, (a / span) * (PAD.length / 3));
      }
    }
    for (let a = 0; a < span; a++) {
      for (let c = 0; c < across; c++) {
        const k = base + a * (across + 1) + c;
        idx.push(k, k + across + 1, k + 1, k + 1, k + across + 1, k + across + 2);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeBoundingSphere();
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uGlow: { value: 1 } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime, uGlow;
      varying vec2 vUv;
      void main() {
        // chevrons: a V across the road, repeating along it and running forward
        float x = abs(vUv.x - 0.5) * 2.0;
        float v = fract(vUv.y - x * 0.9 - uTime * 1.6);
        float chev = smoothstep(0.0, 0.08, v) * (1.0 - smoothstep(0.32, 0.42, v));
        float edge = smoothstep(0.86, 0.96, x) * (1.0 - smoothstep(0.98, 1.0, x));
        vec3 cyan = vec3(0.17, 0.77, 0.96), pink = vec3(1.0, 0.24, 0.5);
        vec3 c = mix(cyan, pink, smoothstep(0.2, 0.9, x)) * (chev * 1.6 + edge * 1.2 + 0.12);
        float fadeEnds = smoothstep(0.0, 0.2, vUv.y) * (1.0 - smoothstep(${(PAD.length / 3 - 0.2).toFixed(1)}, ${(PAD.length / 3).toFixed(1)}, vUv.y));
        gl_FragColor = vec4(c * uGlow * fadeEnds, 1.0);
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const mesh = new THREE.Mesh(g, mat);
  mesh.name = 'boost-pads';
  mesh.renderOrder = 2;
  return {
    mesh,
    update(time, lights) {
      mat.uniforms.uTime.value = time;
      mat.uniforms.uGlow.value = 0.75 + 0.6 * lights;
    },
  };
}
