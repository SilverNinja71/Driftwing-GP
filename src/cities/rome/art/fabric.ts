// Rome's palazzi (P5; CITY.md 7.1, LANDMARKS 5.1): the rows checkProps.ts `palazzi(track)` lists
// (P1 owns the list; this file only draws it). A port of the prototype's palazzo (lm/rome.ts) with
// the detailed level's sills, doors and balcony. Per variant a near InstancedMesh (up to 100 within
// 250 m of the camera, with shadows) and one far InstancedMesh of a plain box with the facade cells
// (up to 300 at 250-900 m, no shadow), refilled every 20 frames into buffers made once. Each instance
// has a tint (ochre, salmon, sienna, cream, terracotta, pale yellow) and a seed that lights 45 % of
// its windows #ffcf8a at night, scaled by the atmosphere's lights. On Low, B is drawn as A and the
// caps are halved.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import type { QualityPreset } from '../../../render/quality';
import { hash2 } from '../../../core/rng';
import { palazzi } from '../checkProps';
import { Kit, archOutline, boxFaces, face, hipRoof, kitGeometry, planarUv, tubeBox } from './geo';
import { romeStone } from './stone';

// ---------- the shapes ----------

/** Body sizes (m): the cornice stays within the check circle of 13.6 m. */
export const PALAZZO_DIMS = { A: { w: 20.8, d: 14.8 }, B: { w: 19.2, d: 14.8 }, h: 18.6, ground: 4.4, cornice: 1.1, over: 0.6 };

/** A wall face w wide from y0 to y1, facing +z at z = 0, its uv in whole bays (3.6 m or so). */
function wall(w: number, y0: number, y1: number, tierH: number) {
  const bays = Math.max(1, Math.round(w / 3.6));
  const g = new THREE.PlaneGeometry(w, y1 - y0).translate(0, (y0 + y1) / 2, 0);
  return planarUv(g, w / bays, tierH, -w / 2, y0);
}
/** move a +z facing piece out by `off` and turn it to side k (0 +z, 1 +x, 2 -z, 3 -x) */
const toSide = (g: THREE.BufferGeometry, k: number, off: number) => g.translate(0, 0, off).rotateY((k * Math.PI) / 2);

/** The palazzo kit, base at y 0, front facing +z: lod 0 the near shape, lod 1 the far box. */
export function palazzoKit(variant: 'A' | 'B', lod: 0 | 1): Kit {
  const k = new Kit('palazzo' + variant + lod);
  const { w, d } = PALAZZO_DIMS[variant];
  const { h, ground, cornice, over } = PALAZZO_DIMS;
  const top = h - cornice, tier = (top - ground) / 3;
  if (lod === 1) {
    // the far box: four facades of window bays from the ground, and the roof's top
    for (let s = 0; s < 4; s++) {
      const across = s % 2 ? d : w, depth = s % 2 ? w : d;
      k.add(toSide(wall(across, 0, h, h / 4), s, depth / 2), 'window');
    }
    k.add(boxFaces(w, 0.01, d, '+y', 0, h, 0), 'tiles');
    return k;
  }
  // rusticated ground floor with three arched shop doors on the front
  k.add(tubeBox(w, ground, d), 'rustic');
  for (const x of [-w / 3, 0, w / 3]) k.add(face(archOutline(2.6, 0, 2.4, 4, 1.3)).translate(x, 0, d / 2 + 0.03), 'dark');
  // three storeys of window bays on every side
  for (let s = 0; s < 4; s++) {
    const across = s % 2 ? d : w, depth = s % 2 ? w : d;
    k.add(toSide(wall(across, ground, top, tier), s, depth / 2), 'window');
  }
  // sills under every window of the front and the two sides
  for (const s of [0, 1, 3]) {
    const across = s % 2 ? d : w, depth = s % 2 ? w : d;
    const bays = Math.max(1, Math.round(across / 3.6)), bw = across / bays;
    for (let r = 0; r < 3; r++) for (let b = 0; b < bays; b++) {
      const sill = boxFaces(bw * 0.52, 0.14, 0.3, '+y+z', -across / 2 + bw * (b + 0.5), ground + tier * r + tier * 0.16, 0.15);
      k.add(toSide(sill, s, depth / 2), 'trav', '#efe4cc');
    }
  }
  // travertine string courses over the ground floor and the first storey
  k.add(boxFaces(w + 0.4, 0.35, d + 0.4, '+x-x+y+z-z', 0, ground, 0), 'trav', '#e8dcc4');
  k.add(boxFaces(w + 0.3, 0.25, d + 0.3, '+x-x+y+z-z', 0, ground + tier, 0), 'trav', '#e8dcc4');
  // the balcony over the middle door, with its iron rail
  k.add(boxFaces(4.2, 0.25, 1.1, '+x-x+y-y+z', 0, ground + tier + 0.25, d / 2 + 0.55), 'trav', '#e0d4ba');
  k.add(boxFaces(4.2, 1.0, 0.05, '+z-z', 0, ground + tier + 0.5, d / 2 + 1.05), 'iron');
  // the cornice (B's deeper) and the terracotta hip roof
  const cH = variant === 'B' ? 1.5 : cornice;
  k.add(boxFaces(w + 2 * over, cH, d + 2 * over, '+x-x-y+z-z', 0, h - cH, 0), 'trav', '#efe4cc');
  k.add(hipRoof(w + 2 * over, d + 2 * over, 3.4, 0, h, 0), 'tiles');
  if (variant === 'B') {
    // the altana: a roof loggia on one corner, and two potted shrubs on the terrace
    k.add(tubeBox(6, 3, 5, w / 4, h + 1.4, -d / 6), 'stucco', '#d8c49c');
    k.add(hipRoof(6.8, 5.8, 1.4, w / 4, h + 4.4, -d / 6), 'tiles');
    for (const x of [-w / 4, -w / 4 + 2.4]) k.add(boxFaces(0.9, 1.1, 0.9, '+x-x+y+z-z', x, h + 2.2, d / 4), 'white', '#4a6a36');
  }
  return k;
}

/** Triangles per instance: [A near, B near, the far box]. */
export function palazzoTris(): [number, number, number] {
  return [palazzoKit('A', 0).tris(), palazzoKit('B', 0).tris(), palazzoKit('A', 1).tris()];
}

// ---------- the material: romeStone's atlas, tinted per instance, its windows lit by seed ----------

/** The facade tints (sRGB). */
export const TINTS = ['#D9A441', '#E0957A', '#B8683F', '#EADBB8', '#C8743C', '#E8D08A'];
export const LIT_SHARE = 0.45;
export const LIT_COLOUR = '#ffcf8a';

const lin = (hex: string) => { const c = new THREE.Color(hex); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };

export function palazzoMaterial(lit: { value: number }): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0, map: romeStone().map });
  m.name = 'romePalazzo';
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uLit = lit;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
attribute float aCell; attribute vec4 aInst;
varying float vPzCell; varying vec4 vPzInst;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  vPzCell = aCell; vPzInst = aInst;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform float uLit;
varying float vPzCell; varying vec4 vPzInst;`)
      .replace('#include <map_fragment>', `float pzWin = 0.0;
#ifdef USE_MAP
  vec2 pzUv = vMapUv;
  float pzC = floor(vPzCell + 0.5);
  vec2 pzA = vec2(mod(pzC, 4.0), 3.0 - floor(pzC / 4.0)) * 0.25 + (0.5 / 256.0 + fract(pzUv) * (255.0 / 256.0)) * 0.25;
  vec4 pzT = textureGrad(map, pzA, dFdx(pzUv) * 0.25, dFdy(pzUv) * 0.25);
  vec3 pzRgb = pzT.rgb;
  if (abs(pzC - 11.0) < 0.5) {
    // the window bay: its plaster (near the cell's mean) takes the instance's tint; shutters and
    // frames keep theirs. 45 % of the panes are lit, by the instance's seed and the bay.
    vec3 pzMean = ${lin('#C9A070')};
    float pzK = 1.0 - smoothstep(0.04, 0.16, distance(pzRgb, pzMean));
    pzRgb *= mix(vec3(1.0), vPzInst.rgb / pzMean, pzK);
    // the pane, drawn here (not from the atlas) so it stays calm at any distance: dark glass by
    // day; at night 45 % of the windows (by the instance's seed and the bay) glow warm, brighter
    // round a soft lamp spot, with a curtain edge on one side. Edges are anti-aliased.
    // (the seed is rounded: an interpolated varying wobbles per pixel, and the hash would sparkle)
    float pzH = fract(sin(dot(vec3(floor(pzUv), floor(vPzInst.a + 0.5)), vec3(12.9898, 78.233, 0.7191))) * 43758.5453);
    float pzH2 = fract(pzH * 7.31 + 0.17);
    vec2 pzF = fract(pzUv);
    vec2 pzW = max(fwidth(pzUv) * 1.2, vec2(0.004));
    float pzPane = smoothstep(0.3125 - pzW.x, 0.3125 + pzW.x, pzF.x) * (1.0 - smoothstep(0.6875 - pzW.x, 0.6875 + pzW.x, pzF.x))
      * smoothstep(0.195 - pzW.y, 0.195 + pzW.y, pzF.y) * (1.0 - smoothstep(0.805 - pzW.y, 0.805 + pzW.y, pzF.y));
    float pzBar = max(1.0 - smoothstep(0.008, 0.008 + pzW.x * 2.0, abs(pzF.x - 0.5)), 1.0 - smoothstep(0.008, 0.008 + pzW.y * 2.0, abs(pzF.y - 0.52)));
    pzPane *= 1.0 - pzBar;
    pzRgb = mix(pzRgb, vec3(0.035, 0.036, 0.04), pzPane);
    float pzSide = pzH2 > 0.5 ? pzF.x : 1.0 - pzF.x;
    float pzCurtain = 1.0 - 0.75 * (1.0 - smoothstep(0.36, 0.42 + pzW.x, pzSide));
    float pzSpot = 1.0 - smoothstep(0.05, 0.32, distance(pzF, vec2(0.42 + 0.16 * pzH2, 0.42)));
    pzWin = pzPane * step(pzH, ${LIT_SHARE.toFixed(2)}) * pzCurtain * (0.45 + 0.55 * pzSpot);
  } else if (abs(pzC - 5.0) < 0.5) {
    pzRgb *= vPzInst.rgb / 0.6;
  }
  diffuseColor.rgb *= pzRgb;
#endif`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  totalEmissiveRadiance += pzWin * ${lin(LIT_COLOUR)} * 1.6 * uLit;`);
  };
  m.customProgramCacheKey = () => 'romePalazzo';
  return m;
}

// ---------- the extra ----------

export const CAPS = { near: 100, far: 300, nearR: 250, farR: 900, every: 20 };

/** The built palazzi, with what the checks read. */
export interface PalazziExtra extends CityExtra {
  /** near meshes by variant (one on Low: B is drawn as A) */
  near: THREE.InstancedMesh[];
  far: THREE.InstancedMesh;
  caps: { near: number; far: number };
  /** how many palazzi the route has */
  total: number;
}

function instanced(geo: THREE.BufferGeometry, mat: THREE.Material, cap: number, name: string) {
  const mesh = new THREE.InstancedMesh(geo, mat, cap);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const inst = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4);
  inst.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aInst', inst);
  mesh.count = 0;
  mesh.visible = false;
  mesh.name = name;
  return mesh;
}

/** sort the first n entries of idx by key, ascending (insertion sort: no allocation) */
function sortBy(idx: Int32Array, key: Float32Array, n: number) {
  for (let i = 1; i < n; i++) {
    const v = idx[i], kv = key[v];
    let j = i - 1;
    while (j >= 0 && key[idx[j]] > kv) { idx[j + 1] = idx[j]; j--; }
    idx[j + 1] = v;
  }
}

export function buildPalazzi(track: Track, ctx: ExtrasContext): PalazziExtra {
  const preset: QualityPreset | null = ctx.preset ?? null;
  const low = preset?.name === 'low';
  const caps = { near: low ? CAPS.near / 2 : CAPS.near, far: low ? CAPS.far / 2 : CAPS.far };
  const list = palazzi(track);
  const N = list.length;
  // per palazzo: position, yaw, variant, tint (linear) and seed
  const px = new Float32Array(N), py = new Float32Array(N), pz = new Float32Array(N), rot = new Float32Array(N);
  const vb = new Uint8Array(N), inst = new Float32Array(N * 4);
  const c = new THREE.Color();
  list.forEach((p, i) => {
    px[i] = p.x; py[i] = p.y ?? track.terrainHeight(p.x, p.z); pz[i] = p.z; rot[i] = p.rot;
    vb[i] = !low && p.kind === 'rome-palazzo-b' ? 1 : 0;
    const v = p.variant ?? hash2(Math.round(p.x), Math.round(p.z));
    c.set(TINTS[Math.min(TINTS.length - 1, Math.floor(v * TINTS.length))]);
    inst[i * 4] = c.r; inst[i * 4 + 1] = c.g; inst[i * 4 + 2] = c.b;
    inst[i * 4 + 3] = Math.floor(hash2(Math.round(p.z * 7), Math.round(p.x * 7)) * 997);
  });

  const lit = { value: 0 };
  const material = palazzoMaterial(lit);
  const root = new THREE.Group();
  root.name = 'rome-palazzi';
  const near: THREE.InstancedMesh[] = [];
  for (const v of low ? (['A'] as const) : (['A', 'B'] as const)) {
    const m = instanced(kitGeometry(palazzoKit(v, 0))!, material, caps.near, `rome-palazzo-${v.toLowerCase()}-near`);
    m.castShadow = ctx.shadows;
    m.receiveShadow = true;
    near.push(m);
    root.add(m);
  }
  const far = instanced(kitGeometry(palazzoKit('A', 1))!, material, caps.far, 'rome-palazzo-far');
  far.castShadow = false;
  far.receiveShadow = false;
  root.add(far);

  // scratch made once: candidates and their squared distances
  const d2 = new Float32Array(N);
  const candN = [new Int32Array(N), new Int32Array(N)], candF = new Int32Array(N);
  const nearR2 = CAPS.nearR * CAPS.nearR, farR2 = CAPS.farR * CAPS.farR;
  let frame = 0;

  const write = (mesh: THREE.InstancedMesh, idx: Int32Array, n: number) => {
    const M = mesh.instanceMatrix.array as Float32Array;
    const attr = mesh.geometry.getAttribute('aInst') as THREE.InstancedBufferAttribute;
    const I = attr.array as Float32Array;
    for (let k = 0; k < n; k++) {
      const i = idx[k], o = k * 16, cs = Math.cos(rot[i]), sn = Math.sin(rot[i]);
      M[o] = cs; M[o + 1] = 0; M[o + 2] = -sn; M[o + 3] = 0;
      M[o + 4] = 0; M[o + 5] = 1; M[o + 6] = 0; M[o + 7] = 0;
      M[o + 8] = sn; M[o + 9] = 0; M[o + 10] = cs; M[o + 11] = 0;
      M[o + 12] = px[i]; M[o + 13] = py[i]; M[o + 14] = pz[i]; M[o + 15] = 1;
      I[k * 4] = inst[i * 4]; I[k * 4 + 1] = inst[i * 4 + 1]; I[k * 4 + 2] = inst[i * 4 + 2]; I[k * 4 + 3] = inst[i * 4 + 3];
    }
    mesh.count = n;
    mesh.visible = n > 0;
    mesh.instanceMatrix.needsUpdate = true;
    attr.needsUpdate = true;
    if (n > 0) mesh.computeBoundingSphere();
  };

  const refill = (cx: number, cz: number) => {
    let nA = 0, nB = 0, nF = 0;
    for (let i = 0; i < N; i++) {
      const dx = px[i] - cx, dz = pz[i] - cz, q = dx * dx + dz * dz;
      d2[i] = q;
      if (q < nearR2) { if (vb[i]) candN[1][nB++] = i; else candN[0][nA++] = i; }
      else if (q < farR2) candF[nF++] = i;
    }
    if (nA > caps.near) sortBy(candN[0], d2, nA);
    if (nB > caps.near) sortBy(candN[1], d2, nB);
    // near candidates past a variant's cap drop to the far mesh, not out of sight
    for (let k = caps.near; k < nA; k++) candF[nF++] = candN[0][k];
    for (let k = caps.near; k < nB; k++) candF[nF++] = candN[1][k];
    if (nF > caps.far) sortBy(candF, d2, nF);
    write(near[0], candN[0], Math.min(nA, caps.near));
    if (near[1]) write(near[1], candN[1], Math.min(nB, caps.near));
    write(far, candF, Math.min(nF, caps.far));
  };

  let lastX = Infinity, lastZ = Infinity;
  return {
    object: root, near, far, caps, total: N,
    update(_time, atm, camera) {
      lit.value = atm.lights;
      const e = camera.matrixWorld.elements;
      // every 20 frames, and at once after a camera cut (more than 30 m since the last refill)
      const jump = (e[12] - lastX) ** 2 + (e[14] - lastZ) ** 2 > 900;
      if (frame++ % CAPS.every !== 0 && !jump) return;
      lastX = e[12]; lastZ = e[14];
      refill(e[12], e[14]);
    },
    setShadows(on) { for (const m of near) m.castShadow = on; },
    dispose() {
      for (const m of [...near, far]) { m.geometry.dispose(); m.dispose(); }
      material.dispose();
      root.clear();
    },
  };
}

export function extras(track: Track, ctx: ExtrasContext): CityExtra[] {
  return [buildPalazzi(track, ctx)];
}
