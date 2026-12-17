// New York's boats (P5; CITY.md 7.5): ONE mesh for every boat, bobbing and rolling in the vertex
// shader (NY_BOB in core.ts) about a per-vertex pivot (the boat's waterline centre and phase).
// - The ferry in the slip: single-ended, bow east, 66 x 16 m (x 270-336, centred z -215). Open car
//   deck aft (x 270-284, bulwarks to 5 m), superstructure x 284-334: lower cabin to 7.6 m, upper
//   cabin to 11.4 m, top-deck rail to 12.5 m, wheelhouse to 14.4 m, funnel to 17 m. Black hull, a
//   teal band, warm lit windows. No name, no livery.
// - Two barges moored mid-river at (40, -700); the red tug beside the bascule at (560, 228).
// 1 draw (+1 shadow). Bands for the ferry's superstructure; light sources for its windows.

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Kit, NY_BOB, extra, nyUniforms, type ArtModule, type NyCtx, type PartOpts } from './core';
import { FERRY } from '../places';

const BLACK = '#1c1d1f', TEAL = '#2f7d78', WHITE = '#e6e2d8', DECK = '#5a5955', WARM = '#ffc47a';
const glass: PartOpts = { colour: WARM, glow: 1.3, rough: 0.15 };

/** Hull walls from a plan outline (closed, counter-clockwise seen from above) in bands
 *  [y0, y1, colour, inset at y0]; then the deck as a fan at the top. */
function hull(k: Kit, outline: [number, number][], cx: number, cz: number, bands: [number, number, string, number][], deckY: number, deckColour: string) {
  const n = outline.length;
  const ins = (p: [number, number], f: number): [number, number] => [cx + (p[0] - cx) * f, cz + (p[1] - cz) * f];
  for (const [y0, y1, colour, f0] of bands) {
    const f1 = bands.find((b) => b[0] === y1)?.[3] ?? 1;
    for (let i = 0; i < n; i++) {
      const a = outline[i], b = outline[(i + 1) % n];
      const a0 = ins(a, f0), b0 = ins(b, f0), a1 = ins(a, f1), b1 = ins(b, f1);
      // outward-facing: a -> b runs counter-clockwise in (x, z) seen from +y
      k.tri(a0[0], y0, a0[1], b1[0], y1, b1[1], b0[0], y0, b0[1], { colour, rough: 0.5, metal: 0.3 });
      k.tri(a0[0], y0, a0[1], a1[0], y1, a1[1], b1[0], y1, b1[1], { colour, rough: 0.5, metal: 0.3 });
    }
  }
  for (let i = 0; i < n; i++) {
    const a = outline[i], b = outline[(i + 1) % n];
    k.tri(cx, deckY, cz, b[0], deckY, b[1], a[0], deckY, a[1], { colour: deckColour, rough: 0.8 });
  }
}

/** A row of window panes on a wall facing +z (side 1) or -z (side -1) at z, from x0 to x1. */
function panes(k: Kit, x0: number, x1: number, z: number, side: number, y0: number, y1: number, w: number, step: number) {
  for (let x = x0; x + w <= x1 + 1e-6; x += step) {
    const zz = z + side * 0.04;
    const a = { x, y: y0, z: zz }, b = { x: x + w, y: y0, z: zz }, c = { x: x + w, y: y1, z: zz }, d = { x, y: y1, z: zz };
    if (side > 0) k.quad(a, b, c, d, glass); else k.quad(b, a, d, c, glass);
  }
}
/** Panes on a wall facing +x (side 1) or -x (side -1) at x, from z0 to z1. */
function panesX(k: Kit, z0: number, z1: number, x: number, side: number, y0: number, y1: number, w: number, step: number) {
  for (let z = z0; z + w <= z1 + 1e-6; z += step) {
    const xx = x + side * 0.04;
    const a = { x: xx, y: y0, z }, b = { x: xx, y: y0, z: z + w }, c = { x: xx, y: y1, z: z + w }, d = { x: xx, y: y1, z };
    if (side > 0) k.quad(b, a, d, c, glass); else k.quad(a, b, c, d, glass);
  }
}

/** The ferry's plan outline (x east, z south): a rounded stern inside the aft check circle,
 *  straight sides, and a bow tapering to the stem at x 336. */
export function ferryOutline(): [number, number][] {
  const z = FERRY.z, hw = FERRY.beam / 2, ax = FERRY.aft.x, bowStart = 322;
  const pts: [number, number][] = [];
  // the stern half-circle: south, west, north
  for (let i = 0; i <= 6; i++) { const a = Math.PI / 2 + (i / 6) * Math.PI; pts.push([ax + Math.cos(a) * (ax - FERRY.x0), z + Math.sin(a) * hw]); }
  // the north side east to the bow, round the stem, and the south side back
  for (let i = 0; i <= 3; i++) { const t = i / 4; pts.push([bowStart + (FERRY.x1 - bowStart) * t, z - hw * (1 - t * t)]); }
  pts.push([FERRY.x1, z]);
  for (let i = 3; i >= 0; i--) { const t = i / 4; pts.push([bowStart + (FERRY.x1 - bowStart) * t, z + hw * (1 - t * t)]); }
  return pts;
}

function ferry(k: Kit) {
  const z = FERRY.z;
  const outline = ferryOutline();
  // make sure the walk is counter-clockwise (signed area > 0 with x right, z down means clockwise
  // on screen); the hull() tri order expects the (x, z) polygon to have positive area
  let area = 0;
  for (let i = 0; i < outline.length; i++) { const a = outline[i], b = outline[(i + 1) % outline.length]; area += a[0] * b[1] - b[0] * a[1]; }
  if (area < 0) outline.reverse();
  hull(k, outline, 303, z, [[-1.4, 2.2, BLACK, 0.86], [2.2, 3.0, TEAL, 1]], 3.0, DECK);
  // the open car deck aft: side bulwarks to 5 m (open at the stern for the ramp)
  for (const s of [-1, 1]) k.box(6.4, 2, 0.35, 280.9, 3, z + s * 7.75, 0, { colour: WHITE, rough: 0.6 });
  k.box(1.2, 2, 0.35, 283.4, 3, z + 7.75, 0, { colour: TEAL });
  k.box(1.2, 2, 0.35, 283.4, 3, z - 7.75, 0, { colour: TEAL });
  // lower cabin 3 -> 7.6 (x 284-326), its window band
  k.box(42, 4.6, 15, 305, 3, z, 0, { colour: WHITE, rough: 0.6 });
  k.box(42, 0.35, 15.2, 305, 7.25, z, 0, { colour: TEAL });
  // the forward face slopes in a little toward the bow deck
  panes(k, 286, 324, z + 7.5, 1, 4.6, 6.4, 1.3, 1.9);
  panes(k, 286, 324, z - 7.5, -1, 4.6, 6.4, 1.3, 1.9);
  panesX(k, z - 6.5, z + 6.5, 326, 1, 4.6, 6.4, 1.3, 1.9);
  // upper cabin 7.6 -> 11.4 (x 287-326)
  k.box(39, 3.8, 13.6, 306.5, 7.6, z, 0, { colour: WHITE, rough: 0.6 });
  panes(k, 289, 324, z + 6.8, 1, 8.5, 10.4, 1.5, 2.1);
  panes(k, 289, 324, z - 6.8, -1, 8.5, 10.4, 1.5, 2.1);
  panesX(k, z - 6, z + 6, 287, -1, 8.5, 10.4, 1.5, 2.1);
  // top deck rail to 12.5: top and middle rails and posts every ~6.5 m
  const rail: PartOpts = { colour: WHITE, rough: 0.5, metal: 0.4 };
  const rx0 = 287.2, rx1 = 325.8, rz = 6.6;
  for (const y of [12.42, 11.95]) {
    k.box(rx1 - rx0, 0.08, 0.08, (rx0 + rx1) / 2, y, z - rz, 0, rail);
    k.box(rx1 - rx0, 0.08, 0.08, (rx0 + rx1) / 2, y, z + rz, 0, rail);
    k.box(0.08, 0.08, rz * 2, rx0, y, z, 0, rail);
  }
  for (let x = rx0; x <= rx1 + 0.1; x += (rx1 - rx0) / 6) for (const s of [-1, 1]) k.box(0.1, 1.1, 0.1, x, 11.4, z + s * rz, 0, rail);
  // the wheelhouse forward on the top deck, 11.4 -> 14.4, windows all round its front
  k.box(8, 3, 9, 322, 11.4, z, 0, { colour: WHITE, rough: 0.6 });
  k.box(8.6, 0.3, 9.6, 322, 14.1, z, 0, { colour: TEAL });
  panesX(k, z - 4, z + 4, 326, 1, 12.4, 13.7, 1.4, 1.6);
  panes(k, 318.6, 325.6, z + 4.5, 1, 12.4, 13.7, 1.4, 1.9);
  panes(k, 318.6, 325.6, z - 4.5, -1, 12.4, 13.7, 1.4, 1.9);
  // the funnel: teal with a black top, to 17 m
  const f = new THREE.CylinderGeometry(1.35, 1.6, 4.8, 10, 1, false);
  f.translate(299, 11.4 + 2.4, z);
  k.geo(f, undefined, { colour: TEAL, rough: 0.5, metal: 0.3 });
  f.dispose();
  const cap = new THREE.CylinderGeometry(1.3, 1.35, 0.8, 10, 1, false);
  cap.translate(299, 16.2 + 0.4, z);
  k.geo(cap, undefined, { colour: BLACK, rough: 0.6 });
  cap.dispose();
  // a short mast on the wheelhouse roof (navigation lights are glows)
  k.box(0.2, 1.2, 0.2, 324, 14.4, z, 0, { colour: WHITE });
}

function barge(k: Kit, x: number, z: number, cargo: string) {
  const L = 54, B = 11;
  const outline: [number, number][] = [
    [x - B / 2, z - L / 2 + 2], [x - B / 2 + 1.5, z - L / 2], [x + B / 2 - 1.5, z - L / 2], [x + B / 2, z - L / 2 + 2],
    [x + B / 2, z + L / 2 - 2], [x + B / 2 - 1.5, z + L / 2], [x - B / 2 + 1.5, z + L / 2], [x - B / 2, z + L / 2 - 2],
  ];
  hull(k, outline, x, z, [[-1.2, 1.8, '#5a3c2c', 0.95], [1.8, 2.4, '#2a2624', 1]], 2.4, '#3a3632');
  // the cargo: a long low heap
  const g = new THREE.ConeGeometry(1, 1, 4, 1, false);
  g.rotateY(Math.PI / 4);
  g.scale(B * 0.6, 2.6, L * 0.62);
  g.translate(x, 2.4 + 1.3, z);
  k.geo(g, undefined, { colour: cargo, rough: 0.95 });
  g.dispose();
}

function tug(k: Kit, x: number, z: number) {
  const L = 22, B = 7.2;
  // bow north (-z): a pointed bow, a rounded stern
  const outline: [number, number][] = [];
  for (let i = 0; i <= 4; i++) { const a = Math.PI * (i / 4); outline.push([x + Math.cos(a) * B / 2, z + L / 2 - 3 + Math.sin(a) * 3]); }
  outline.push([x - B / 2, z - L / 2 + 6]);
  outline.push([x - B * 0.3, z - L / 2 + 2]);
  outline.push([x, z - L / 2]);
  outline.push([x + B * 0.3, z - L / 2 + 2]);
  outline.push([x + B / 2, z - L / 2 + 6]);
  let area = 0;
  for (let i = 0; i < outline.length; i++) { const a = outline[i], b = outline[(i + 1) % outline.length]; area += a[0] * b[1] - b[0] * a[1]; }
  if (area < 0) outline.reverse();
  hull(k, outline, x, z, [[-1.2, 0.5, BLACK, 0.85], [0.5, 2.2, '#a8322a', 1]], 2.2, '#4a4642');
  // deckhouse, wheelhouse with windows, stack
  k.box(5, 2.8, 7, x, 2.2, z + 1, 0, { colour: WHITE, rough: 0.6 });
  k.box(4, 2.3, 3.6, x, 5.0, z - 0.6, 0, { colour: WHITE, rough: 0.6 });
  panes(k, x - 1.6, x + 1.6, z - 0.6 + 1.8, 1, 5.9, 6.9, 0.9, 1.2);
  panesX(k, z - 2.2, z + 1.0, x - 2, -1, 5.9, 6.9, 0.9, 1.1);
  panesX(k, z - 2.2, z + 1.0, x + 2, 1, 5.9, 6.9, 0.9, 1.1);
  k.box(4.2, 0.25, 3.8, x, 7.3, z - 0.6, 0, { colour: '#a8322a' });
  const s = new THREE.CylinderGeometry(0.55, 0.6, 3.2, 8, 1, false);
  s.translate(x, 5.0 + 1.6, z + 3);
  k.geo(s, undefined, { colour: BLACK, rough: 0.6 });
  s.dispose();
  k.box(1.25, 0.5, 1.25, x, 7.0, z + 3, 0, { colour: '#a8322a' });
  // the push knee's fender at the bow
  k.box(2.6, 1.4, 0.8, x, 1.0, z - L / 2 + 0.2, 0, { colour: '#141414', rough: 0.95 });
}

/** Every boat as one geometry (world space) with its pivot attribute (x, y, z at the waterline,
 *  w the phase). Pure geometry: used by the extra and by P5's audit. */
export function boatGeometry(): THREE.BufferGeometry {
  const parts: [Kit, [number, number, number, number]][] = [];
  const f = new Kit(); ferry(f); parts.push([f, [303, 0, FERRY.z, 0.37]]); // phase shared with the ferry crowd (crowds.ts FERRY_BOB)
  const b1 = new Kit(); barge(b1, 33, -700, '#2a2828'); parts.push([b1, [33, 0, -700, 0.41]]);
  const b2 = new Kit(); barge(b2, 47, -700, '#6a6258'); parts.push([b2, [47, 0, -700, 0.67]]);
  const t = new Kit(); tug(t, 560, 228); parts.push([t, [560, 0, 228, 0.89]]);
  const geos: THREE.BufferGeometry[] = [];
  for (const [kit, pv] of parts) {
    const g = kit.finish()!;
    g.deleteAttribute('aUv');
    g.deleteAttribute('aHide');
    const n = g.getAttribute('position').count;
    const a = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) a.set(pv, i * 4);
    g.setAttribute('aPivot', new THREE.BufferAttribute(a, 4));
    geos.push(g);
  }
  const all = mergeGeometries(geos)!;
  geos.forEach((g) => g.dispose());
  all.computeBoundingSphere();
  return all;
}

const VERT_HEAD = `#include <common>
attribute vec4 aPivot;
uniform float uNyTime;
${NY_BOB}`;
const VERT_BOB = `#include <begin_vertex>
transformed = nyBob(transformed, aPivot, uNyTime);`;

function boatMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.2 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uNyTime = nyUniforms.uNyTime;
    sh.uniforms.uNyLights = nyUniforms.uNyLights;
    sh.uniforms.uNyWet = nyUniforms.uNyWet;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `${VERT_HEAD}
attribute vec4 aSurf;
varying vec4 vSurf;`)
      .replace('#include <begin_vertex>', `${VERT_BOB}
vSurf = aSurf;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform float uNyLights; uniform float uNyWet;
varying vec4 vSurf;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
// windows: dark glass by day, warm light after dark
if (vSurf.z > 0.0) diffuseColor.rgb = mix(vec3(0.04, 0.05, 0.06), diffuseColor.rgb, uNyLights);
diffuseColor.rgb *= 1.0 - 0.2 * uNyWet * (1.0 - vSurf.y);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor = clamp(vSurf.x * (1.0 - 0.4 * uNyWet), 0.05, 1.0);`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
metalnessFactor = vSurf.y;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance += diffuseColor.rgb * vSurf.z * uNyLights * 2.0;`);
  };
  m.customProgramCacheKey = () => 'ny-boats-1';
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  depth.onBeforeCompile = (sh) => {
    sh.uniforms.uNyTime = nyUniforms.uNyTime;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', VERT_HEAD).replace('#include <begin_vertex>', VERT_BOB);
  };
  depth.customProgramCacheKey = () => 'ny-boats-depth-1';
  return { m, depth };
}

function pushLights(c: NyCtx) {
  const z = FERRY.z;
  for (const x of [292, 306, 320]) for (const s of [-1, 1]) {
    c.lights.push({ x, y: 6.5, z: z + s * 8.5, colour: WARM, radius: 16, gain: 1 });
  }
  // navigation lights: masthead white, port red (north side, heading east), starboard green
  c.glows.push({ x: 324, y: 15.7, z, colour: '#fff4e0', size: 1.4, intensity: 1, kind: 'beacon' });
  c.glows.push({ x: 322, y: 14.6, z: z - 4.8, colour: '#ff3326', size: 1.1, intensity: 0.9, kind: 'beacon' });
  c.glows.push({ x: 322, y: 14.6, z: z + 4.8, colour: '#32e68c', size: 1.1, intensity: 0.9, kind: 'beacon' });
  c.glows.push({ x: 560, y: 9.2, z: 228, colour: '#fff4e0', size: 1, intensity: 0.8, kind: 'beacon' });
}

export const boats: ArtModule = (c) => {
  const g = boatGeometry();
  const { m, depth } = boatMaterial();
  const mesh = new THREE.Mesh(g, m);
  mesh.name = 'newyork-boats';
  mesh.customDepthMaterial = depth;
  mesh.castShadow = c.shadows;
  mesh.receiveShadow = c.shadows;
  mesh.frustumCulled = false; // the bob moves vertices outside the static bounds a little
  mesh.matrixAutoUpdate = false;
  // the ferry's superstructure blocks replay cameras
  for (const x of [291, 300, 309, 318, 327]) c.bands.push({ x, z: FERRY.z, r: 7.5, y0: 3, y1: 17 });
  c.bands.push({ x: 560, z: 228, r: 5, y0: 0, y1: 8 });
  pushLights(c);
  return [extra(mesh, {
    setShadows(on) { mesh.castShadow = on; mesh.receiveShadow = on; },
    dispose() { g.dispose(); m.dispose(); depth.dispose(); },
  })];
};
