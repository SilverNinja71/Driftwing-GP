// The acqua alta film (CITY.md §11.4, ATMOSPHERE §4.5): a 190 × 72 m sheet of still water at y 2.06
// over the Piazza, in irregular pools (about 55 % cover, deepest by the basilica and down the middle,
// none under the arcades). The road (y 2.3) stays above it. Only on the circuit, 10.0–10.6 h, with
// the stones wet (≥ 0.75). One draw; the passerelle are Tier 2.

import * as THREE from 'three';
import type { Atmosphere } from '../../../../render/tod';
import type { CityExtra } from '../../../artTypes';
import { OPEN_ZONES } from '../../places';
import { floodOn } from './rules';

const PIAZZA = OPEN_ZONES.find((o) => o.name === 'the Piazza')!;
export const FLOOD = {
  x0: PIAZZA.x0, x1: PIAZZA.x1, z0: PIAZZA.z0, z1: PIAZZA.z1, y: 2.06,
  colour: '#5a6e66', opacity: 0.75, mapW: 256, mapH: 96,
} as const;

function hash(x: number, y: number) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
function vnoise(x: number, y: number) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

/** The pools' mask (0..255 per texel, row 0 at z0): returns the data and its cover share. */
export function floodMask(): { data: Uint8Array; cover: number } {
  const W = FLOOD.mapW, H = FLOOD.mapH;
  const data = new Uint8Array(W * H * 4);
  let wet = 0;
  for (let j = 0; j < H; j++) {
    for (let i = 0; i < W; i++) {
      const u = i / (W - 1), v = j / (H - 1);
      // deeper toward the basilica (east, u → 1) and the Piazza's middle; dry under the arcades
      const depth = 0.32 * u + 0.25 * (1 - Math.abs(v - 0.5) * 2);
      const arcade = Math.min(1, Math.min(v, 1 - v) / 0.1);
      const n = 0.6 * vnoise(u * 9, v * 4) + 0.4 * vnoise(u * 23 + 5, v * 9 + 2);
      const f = (n + depth - 0.62) * 6 * arcade;
      const a = Math.max(0, Math.min(1, f));
      if (a > 0.5) wet++;
      const k = (j * W + i) * 4;
      data[k] = data[k + 1] = data[k + 2] = Math.round(a * 255);
      data[k + 3] = 255;
    }
  }
  return { data, cover: wet / (W * H) };
}

export interface FloodExtra extends CityExtra { mesh: THREE.Mesh; cover: number }

export function buildFlood(route: string): FloodExtra {
  const w = FLOOD.x1 - FLOOD.x0, d = FLOOD.z1 - FLOOD.z0;
  const geometry = new THREE.PlaneGeometry(w, d);
  geometry.rotateX(-Math.PI / 2); // uv v = 1 at z0 (north)
  const { data, cover } = floodMask();
  const mask = new THREE.DataTexture(data, FLOOD.mapW, FLOOD.mapH, THREE.RGBAFormat);
  mask.flipY = false;
  mask.magFilter = THREE.LinearFilter;
  mask.minFilter = THREE.LinearFilter;
  mask.needsUpdate = true;
  const material = new THREE.MeshStandardMaterial({
    color: FLOOD.colour, roughness: 0.05, metalness: 0.1, transparent: true, opacity: FLOOD.opacity,
    alphaMap: mask, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'venice-flood';
  mesh.position.set((FLOOD.x0 + FLOOD.x1) / 2, FLOOD.y, (FLOOD.z0 + FLOOD.z1) / 2);
  mesh.renderOrder = 1;
  mesh.receiveShadow = true;
  mesh.visible = false;
  return {
    object: mesh, mesh, cover,
    update(_time: number, a: Atmosphere) {
      mesh.visible = floodOn(a, route);
      if (mesh.visible) material.opacity = FLOOD.opacity * Math.min(1, (a.wetness - 0.75) / 0.05 + 0.6);
    },
    dispose() { geometry.dispose(); material.dispose(); mask.dispose(); },
  };
}
