// Rome's visible crowds (CITY.md 7.4 and 13; LAYOUT 4.2): the 14 groups of places.ts's
// CROWD_GROUPS as one InstancedMesh of low figures (26 triangles each). They hop and raise their
// arms in the vertex shader from one time uniform; update() only sets it. The gate group waves
// cloths of many festival colours, the Aventine group holds up plain cards: one colour each, no
// lettering, and never the dark red and gold of a football end.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import type { QualityName } from '../../../core/save';
import { CROWD_GROUPS, type CrowdGroup } from '../places';

/** what each figure holds: nothing, a waved cloth, a card held overhead */
export const ITEM = { none: 0, cloth: 1, card: 2 } as const;

/** the gate group's cloths: many festival colours, none dark red or gold (CITY.md 13) */
export const CLOTH_COLOURS = ['#ECE8DE', '#2E7DD1', '#3FA34D', '#F07A2A', '#E8649A', '#36B5A8', '#8A63D2', '#9ED8F5'];
/** the Aventine group's plain cards */
export const CARD_COLOURS = ['#F6F3EA', '#5BA4E6', '#6CC24A', '#F2862E', '#EF7FB0', '#3CC0B0', '#9B7BE0', '#FFFFFF'];
/** summer clothes (the shirts; trousers come from the shader) */
const SHIRTS = ['#F2F0EA', '#DCE6F0', '#7FA7D6', '#2B3A5C', '#C9B99A', '#8C8C88', '#2A2A2C', '#E89A5A', '#6E9C6A', '#D97C86', '#F0D9B5', '#4F7FA8'];

/** triangles in one figure */
export const FIGURE_TRIS = 26;

/** figures a group shows on a preset: Low a quarter, Medium half (the gate group keeps all), High and Ultra all */
export function figuresIn(g: CrowdGroup, preset: QualityName | string): number {
  if (preset === 'low') return Math.max(1, Math.round(g.people / 4));
  if (preset === 'medium') return g.id === 'gate' ? g.people : Math.max(1, Math.round(g.people / 2));
  return g.people;
}

/** one figure: ground position, yaw, scale, its group and rank (0 at the back), what it holds */
export interface Figure { x: number; z: number; y: number; yaw: number; scale: number; group: string; rank: number; ranks: number; item: number; colour: string }

const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** Lay a group's m figures out in its block: `ranks` ranks 2 m apart, spread evenly along `len`.
 *  Jitter never moves a front-rank figure forward. Pure (y left at 0). */
export function layoutGroup(g: CrowdGroup, m: number, seed = 0): Figure[] {
  const out: Figure[] = [];
  const fx = Math.sin(g.yaw), fz = Math.cos(g.yaw); // the front (+z local)
  const ax = Math.cos(g.yaw), az = -Math.sin(g.yaw); // along the block (+x local)
  const ranks = Math.max(1, Math.min(g.ranks, m));
  const item = g.cloths ? ITEM.cloth : g.cards ? ITEM.card : ITEM.none;
  const palette = g.cloths ? CLOTH_COLOURS : g.cards ? CARD_COLOURS : null;
  const front = ((ranks - 1) / 2) * 2;
  for (let j = 0; j < m; j++) {
    const r = j % ranks;
    const rank = ranks - 1 - r; // fill front to back
    const slot = Math.floor(j / ranks);
    const inRank = Math.floor((m - 1 - r) / ranks) + 1;
    const spacing = g.len / inRank;
    const h1 = hash(seed + j * 3.1), h2 = hash(seed + j * 5.7 + 1), h3 = hash(seed + j * 9.3 + 2);
    const along = -g.len / 2 + (slot + 0.5) * spacing + (h1 - 0.5) * 0.5 * spacing;
    const depth = Math.min(front, (rank - (ranks - 1) / 2) * 2 + (h2 - 0.5) * 0.5);
    out.push({
      x: g.x + ax * along + fx * depth,
      z: g.z + az * along + fz * depth,
      y: 0,
      yaw: g.yaw + (h3 - 0.5) * 0.5,
      scale: 0.92 + hash(seed + j * 13.7) * 0.16,
      group: g.id,
      rank,
      ranks,
      item,
      colour: palette ? palette[Math.floor(hash(seed + j * 17.9 + 4) * palette.length) % palette.length] : '',
    });
  }
  return out;
}

/** every figure on a preset, standing on the track's terrain */
export function crowdFigures(track: Track | null, preset: QualityName | string): Figure[] {
  const out: Figure[] = [];
  CROWD_GROUPS.forEach((g, gi) => {
    for (const f of layoutGroup(g, figuresIn(g, preset), gi * 1000)) {
      if (track) f.y = track.terrainHeight(f.x, f.z);
      out.push(f);
    }
  });
  return out;
}

// ---------- the figure ----------
// Part codes (aFig.x): 0 shirt, 1 head, 2 hand (rises and falls), 3 item, 4 legs. aFig.y: the
// item's u (0 at the hand, 1 at the far edge).

function figureGeometry(): THREE.BufferGeometry {
  const pos: number[] = [], fig: number[] = [];
  const tri = (a: number[], b: number[], c: number[], pa: number, pb: number, pc: number, ua = 0, ub = 0, uc = 0) => {
    pos.push(...a, ...b, ...c);
    fig.push(pa, ua, pb, ub, pc, uc);
  };
  // a four-sided frustum from y0 to y1 (half widths in x and z at each end), sides only
  const frustum = (y0: number, y1: number, w0: [number, number], w1: [number, number], part: number) => {
    const c0 = [[-w0[0], y0, -w0[1]], [w0[0], y0, -w0[1]], [w0[0], y0, w0[1]], [-w0[0], y0, w0[1]]];
    const c1 = [[-w1[0], y1, -w1[1]], [w1[0], y1, -w1[1]], [w1[0], y1, w1[1]], [-w1[0], y1, w1[1]]];
    for (let k = 0; k < 4; k++) {
      const n = (k + 1) % 4;
      tri(c0[k], c1[n], c0[n], part, part, part);
      tri(c0[k], c1[k], c1[n], part, part, part);
    }
  };
  frustum(0, 0.82, [0.11, 0.09], [0.17, 0.11], 4); // legs: 8
  frustum(0.82, 1.44, [0.17, 0.11], [0.22, 0.12], 0); // shirt: 8
  // head: a triangular bipyramid, 6
  const eq: number[][] = [];
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2 + Math.PI / 2;
    eq.push([Math.cos(a) * 0.12, 1.6, Math.sin(a) * 0.12]);
  }
  for (let k = 0; k < 3; k++) {
    const n = (k + 1) % 3;
    tri(eq[k], [0, 1.77, 0], eq[n], 1, 1, 1);
    tri(eq[n], [0, 1.46, 0], eq[k], 1, 1, 1);
  }
  // arms: one flat triangle each, shoulder to a raised hand, 2
  tri([0.16, 1.42, 0.02], [0.23, 1.34, 0.02], [0.32, 1.95, 0.05], 0, 0, 2);
  tri([-0.23, 1.34, 0.02], [-0.16, 1.42, 0.02], [-0.32, 1.95, 0.05], 0, 0, 2);
  // the item: a card over the head (the shader reshapes it into a cloth or hides it), 2
  const a = [-0.3, 1.95, 0.06], b = [0.3, 1.95, 0.06], c = [0.3, 2.37, 0.06], d = [-0.3, 2.37, 0.06];
  tri(a, b, c, 3, 3, 3, 0, 1, 1);
  tri(a, c, d, 3, 3, 3, 0, 1, 0);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aFig', new THREE.Float32BufferAttribute(fig, 2));
  g.computeVertexNormals();
  return g;
}

const VERT_PARS = /* glsl */ `
attribute vec2 aFig;
attribute vec3 aBody;
attribute vec4 aItem;
attribute vec4 aInst;
uniform float uTime;
varying vec3 vCol;`;

// aInst: phase, cheer rate, hop height, skin tone. aItem: colour and kind (0 none, 1 cloth, 2 card).
const VERT_BODY = /* glsl */ `
float part = aFig.x;
float cheer = 0.5 + 0.5 * sin(uTime * aInst.y + aInst.x);
float hop = max(0.0, sin(uTime * aInst.y * 2.0 + aInst.x * 1.7));
if (part > 1.5 && part < 3.5) transformed.y -= (1.0 - cheer) * 0.4;
if (part > 2.5 && part < 3.5) {
  if (aItem.w < 0.5) transformed = vec3(0.0, 1.0, 0.0);
  else if (aItem.w < 1.5) {
    float u = aFig.y;
    transformed.x = 0.3 + u * 0.78;
    transformed.z += sin(uTime * 7.0 + aInst.x * 3.0 - u * 2.5) * 0.3 * u;
    transformed.y += sin(uTime * 5.0 + aInst.x - u * 3.0) * 0.08 * u;
  }
}
transformed.y += hop * aInst.z;
vec3 skin = mix(vec3(0.16, 0.07, 0.035), vec3(0.83, 0.53, 0.36), aInst.w);
vec3 legs = mix(vec3(0.012, 0.014, 0.025), vec3(0.24, 0.2, 0.13), fract(aInst.x * 7.31));
vCol = part < 0.5 ? aBody : part < 2.5 ? skin : part < 3.5 ? aItem.rgb : legs;`;

/** Crowd groups further than this from the camera are not drawn (m). */
export const CROWD_NEAR = 450;

export interface CrowdsBuild extends CityExtra {
  mesh: THREE.InstancedMesh;
  uniforms: { uTime: { value: number } };
  figures: Figure[];
}

export function buildCrowds(track: Track | null, preset: QualityName | string): CrowdsBuild {
  const figures = crowdFigures(track, preset);
  const n = figures.length;
  const geometry = figureGeometry();
  const body = new Float32Array(n * 3), item = new Float32Array(n * 4), inst = new Float32Array(n * 4);
  const c = new THREE.Color();
  figures.forEach((f, i) => {
    c.set(SHIRTS[Math.floor(hash(i * 2.3 + 7) * SHIRTS.length) % SHIRTS.length]);
    body[i * 3] = c.r; body[i * 3 + 1] = c.g; body[i * 3 + 2] = c.b;
    if (f.colour) c.set(f.colour); else c.setRGB(0, 0, 0);
    const excited = f.item === ITEM.cloth ? 1.25 : 1;
    item.set([c.r, c.g, c.b, f.item], i * 4);
    inst.set([hash(i * 4.1 + 3) * 6.283, (3.2 + hash(i * 6.7 + 5) * 2.2) * excited, (0.06 + hash(i * 8.3 + 9) * 0.1) * excited, hash(i * 1.9 + 11)], i * 4);
  });
  geometry.setAttribute('aBody', new THREE.InstancedBufferAttribute(body, 3));
  geometry.setAttribute('aItem', new THREE.InstancedBufferAttribute(item, 4));
  geometry.setAttribute('aInst', new THREE.InstancedBufferAttribute(inst, 4));

  const uniforms = { uTime: { value: 0 } };
  const material = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, side: THREE.DoubleSide });
  material.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uniforms.uTime;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${VERT_PARS}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${VERT_BODY}`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCol;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= vCol;');
  };
  material.customProgramCacheKey = () => 'romeCrowds';

  const mesh = new THREE.InstancedMesh(geometry, material, Math.max(1, n));
  mesh.name = 'rome-crowds';
  mesh.count = n;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  const p = new THREE.Vector3(), s = new THREE.Vector3();
  figures.forEach((f, i) => {
    q.setFromAxisAngle(up, f.yaw);
    mesh.setMatrixAt(i, m.compose(p.set(f.x, f.y, f.z), q, s.setScalar(f.scale)));
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  // the figures hop and wave up to about 0.6 m off their bind pose
  mesh.computeBoundingSphere();
  if (mesh.boundingSphere) mesh.boundingSphere.radius += 3;

  // far groups are culled: every 20 frames (and at once after a camera cut) the groups within
  // CROWD_NEAR m of the camera are packed to the front of the instance buffers and the rest left
  // out; with none near, the mesh isn't drawn at all. Buffers are copied once, no allocation.
  const groupOf = new Int32Array(n);
  figures.forEach((f, i) => {
    let best = Infinity;
    CROWD_GROUPS.forEach((g, gi) => { const d = (g.x - f.x) ** 2 + (g.z - f.z) ** 2; if (d < best) { best = d; groupOf[i] = gi; } });
  });
  const srcM = mesh.instanceMatrix.array.slice(), srcB = body.slice(), srcI = item.slice(), srcS = inst.slice();
  const dstM = mesh.instanceMatrix.array as Float32Array;
  const aB = geometry.getAttribute('aBody') as THREE.InstancedBufferAttribute, aI = geometry.getAttribute('aItem') as THREE.InstancedBufferAttribute, aS = geometry.getAttribute('aInst') as THREE.InstancedBufferAttribute;
  const near = new Uint8Array(CROWD_GROUPS.length);
  let frame = 0, lastX = Infinity, lastZ = Infinity;
  const refill = (cx: number, cz: number) => {
    let any = false;
    CROWD_GROUPS.forEach((g, gi) => { near[gi] = (g.x - cx) ** 2 + (g.z - cz) ** 2 < CROWD_NEAR * CROWD_NEAR ? 1 : 0; any ||= near[gi] === 1; });
    let k = 0;
    for (let i = 0; i < n; i++) {
      if (!near[groupOf[i]]) continue;
      for (let j = 0; j < 16; j++) dstM[k * 16 + j] = srcM[i * 16 + j];
      for (let j = 0; j < 3; j++) body[k * 3 + j] = srcB[i * 3 + j];
      for (let j = 0; j < 4; j++) { item[k * 4 + j] = srcI[i * 4 + j]; inst[k * 4 + j] = srcS[i * 4 + j]; }
      k++;
    }
    mesh.count = k;
    mesh.visible = any && k > 0;
    mesh.instanceMatrix.needsUpdate = true;
    aB.needsUpdate = true; aI.needsUpdate = true; aS.needsUpdate = true;
  };

  return {
    object: mesh,
    mesh,
    uniforms,
    figures,
    update(time: number, _atm?: unknown, camera?: THREE.Camera) {
      uniforms.uTime.value = time;
      if (!camera) return;
      const e = camera.matrixWorld.elements;
      const jump = (e[12] - lastX) ** 2 + (e[14] - lastZ) ** 2 > 900;
      if (frame++ % 20 !== 0 && !jump) return;
      lastX = e[12]; lastZ = e[14];
      refill(e[12], e[14]);
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      mesh.dispose();
    },
  };
}

export function extras(track: Track, ctx: ExtrasContext): CityExtra[] {
  return [buildCrowds(track, ctx.preset?.name ?? 'medium')];
}
