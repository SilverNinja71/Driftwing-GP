// New York art module: the visible crowds (P7; CITY.md 8.4). One instanced draw of billboard people
// for the route's CROWD_GROUPS: coats in muted city colours, 60 % under umbrellas while it rains,
// cheering, waving, clapping and bobbing on a loop in the vertex shader (extras can't see the
// race). The ferry's crowd rides its top deck with the boats' NY_BOB, pivot (303, 0, -215), phase
// 0.37. The people are a small canvas atlas of silhouettes painted at load: no text.
//
// The atlas is a mask, not a picture: red is the coat, green the skin, blue the umbrella's canopy,
// black the trousers, hair and the umbrella's pole; the shader paints each person's own colours.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import { CROWD_GROUPS } from '../places';
import { NY_BOB, extra, nyUniforms, type ArtModule } from './core';

/** The ferry's bob, matched with the boats module (art/boats.ts): pivot at the waterline, phase. */
export const FERRY_BOB = { x: 303, y: 0, z: -215, phase: 0.37 };

/** Stand rows for the grandstand groups (lm/blocks.ts' scaffold stand: 5 rows 1.1 m apart, the
 *  first seat top 1.65 m up, each row 1.1 m higher). */
const STANDS: Record<string, true> = { start: true, 'finish-n': true, 'finish-s': true };
const ROW = 1.1, SEAT0 = 1.65;

const COATS = ['#3b3d42', '#2c3a52', '#9a7b55', '#5b5f45', '#6b2e34', '#59636e', '#5a4132', '#33473b', '#7b7d80', '#a08636', '#232325', '#8c3a32', '#2f6064', '#4a4458'];
const SKINS = ['#e6c2a0', '#c99a74', '#8d5e3c', '#5c3b26', '#f0d3b8', '#b07a52'];
const UMBRELLAS = ['#1f2022', '#1f2022', '#26324a', '#7a2a2a', '#3c5a46', '#c9c2a8', '#8a8f96', '#2a2a30'];

/** People per group for a preset: Low halves, High and Ultra add 50 %. */
export function crowdCount(count: number, preset: string): number {
  if (preset === 'low') return Math.round(count / 2);
  if (preset === 'high' || preset === 'ultra') return Math.round(count * 1.5);
  return count;
}

/** The route's groups. */
export function crowdGroups(route: string) {
  return CROWD_GROUPS.filter((g) => !g.route || g.route === route);
}

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface CrowdPeople {
  n: number;
  /** feet position (x, y, z) */
  pos: Float32Array;
  /** pose kind (0 stand, 1 cheer, 2 wave, 3 clap), phase, flags (1 umbrella, 2 on the ferry), scale */
  anim: Float32Array;
  coat: Float32Array;
  skin: Float32Array;
  umb: Float32Array;
  /** people per group id */
  byGroup: Record<string, number>;
  /** people dropped because they'd stand on the race corridor */
  dropped: number;
}

/** Where everyone stands (pure: no canvas, no GPU). */
export function placeCrowds(track: Track, route: string, preset: string): CrowdPeople {
  const groups = crowdGroups(route);
  let total = 0;
  for (const g of groups) total += crowdCount(g.count, preset);
  const pos = new Float32Array(total * 3), anim = new Float32Array(total * 4);
  const coat = new Float32Array(total * 3), skin = new Float32Array(total * 3), umb = new Float32Array(total * 3);
  const byGroup: Record<string, number> = {};
  const col = new THREE.Color();
  let n = 0, dropped = 0;
  groups.forEach((g, gi) => {
    const want = crowdCount(g.count, preset);
    const r = rng(9173 + gi * 7919 + want);
    // a jittered grid filling the w x d box
    const area = g.w * g.d;
    const pitch = Math.sqrt(area / want);
    const nx = Math.max(1, Math.round(g.w / pitch));
    const nz = Math.max(1, Math.ceil(want / nx));
    // stands: which way is away from the road
    let backLowZ = false;
    if (STANDS[g.id]) {
      const off = (z: number) => Math.abs(track.project(g.x, z, track.nearestGlobal(g.x, z)).lat);
      backLowZ = off(g.z - g.d / 2) > off(g.z + g.d / 2);
    }
    let placed = 0;
    for (let k = 0; k < want; k++) {
      const ix = k % nx, iz = Math.floor(k / nx) % nz;
      const fx = (ix + 0.5 + (r() - 0.5) * 0.7) / nx - 0.5;
      const fz = (iz + 0.5 + (r() - 0.5) * 0.6) / nz - 0.5;
      const x = g.x + fx * g.w;
      let z = g.z + fz * g.d;
      // keep off the race corridor (road half-width + shoulder)
      const i = track.nearestGlobal(x, z);
      const p = track.project(x, z, i);
      let y: number;
      if (g.y !== undefined) y = g.y;
      else {
        // under a deck (the Brooklyn arches) stand on the land, not on the carved road
        const nat = track.def.land.height(x, z);
        y = track.y[i] - nat > 4 ? nat : track.terrainHeight(x, z, i);
      }
      const corridor = track.halfW[p.a] + track.shoulder + 0.5;
      if (Math.abs(p.lat) < corridor && Math.abs(y - track.y[i]) < 6) { dropped++; continue; }
      if (STANDS[g.id]) {
        // five rows rising away from the road
        const rows = Math.min(5, Math.max(1, Math.round(g.d / ROW)));
        const row = Math.min(rows - 1, Math.floor((fz + 0.5) * rows));
        const rowFromRoad = backLowZ ? rows - 1 - row : row;
        // z for the stands follows the rows exactly
        z = g.z + ((row + 0.5) / rows - 0.5) * g.d;
        y += SEAT0 + rowFromRoad * ROW - 0.45;
      }
      pos[n * 3] = x; pos[n * 3 + 1] = y; pos[n * 3 + 2] = z;
      const u = r();
      const kind = g.id === 'market' ? (u < 0.8 ? 0 : 2) : u < 0.22 ? 0 : u < 0.55 ? 1 : u < 0.8 ? 2 : 3;
      const umbrella = r() < 0.6 ? 1 : 0;
      anim[n * 4] = kind;
      anim[n * 4 + 1] = r();
      anim[n * 4 + 2] = umbrella + (g.onFerry ? 2 : 0);
      anim[n * 4 + 3] = r() < 0.08 ? 0.72 + r() * 0.1 : 0.92 + r() * 0.16; // a few children
      col.set(COATS[Math.floor(r() * COATS.length)]); coat.set([col.r, col.g, col.b], n * 3);
      col.set(SKINS[Math.floor(r() * SKINS.length)]); skin.set([col.r, col.g, col.b], n * 3);
      col.set(UMBRELLAS[Math.floor(r() * UMBRELLAS.length)]); umb.set([col.r, col.g, col.b], n * 3);
      n++; placed++;
    }
    byGroup[g.id] = placed;
  });
  return { n, pos, anim, coat, skin, umb, byGroup, dropped };
}

// --------------------------------------------------------------------------------------------
// the atlas: 8 cells of 64 x 128 px (0.9 x 2.0 m); 0 stand, 1 cheer, 2 wave up, 3 wave out, 4 clap,
// 5 the umbrella (canopy and pole)

const CELLS = 8, CW = 64, CH = 128;
let ATLAS: THREE.Texture | null = null;

function paintAtlas(): THREE.Texture {
  if (ATLAS) return ATLAS;
  if (typeof document === 'undefined') {
    // no canvas (Node): a 1 x 1 coat-coloured texel
    const t = new THREE.DataTexture(new Uint8Array([255, 0, 0, 255]), 1, 1);
    t.needsUpdate = true;
    ATLAS = t;
    return t;
  }
  const cv = document.createElement('canvas');
  cv.width = CELLS * CW; cv.height = CH;
  const g = cv.getContext('2d')!;
  const COAT = 'rgb(255,0,0)', SKIN = 'rgb(0,255,0)', CANOPY = 'rgb(0,0,255)', DARK = 'rgb(0,0,0)';
  const limb = (ox: number, x0: number, y0: number, x1: number, y1: number, w: number, colour: string) => {
    g.strokeStyle = colour; g.lineWidth = w; g.lineCap = 'round';
    g.beginPath(); g.moveTo(ox + x0, y0); g.lineTo(ox + x1, y1); g.stroke();
  };
  const dot = (ox: number, x: number, y: number, r: number, colour: string) => {
    g.fillStyle = colour; g.beginPath(); g.arc(ox + x, y, r, 0, Math.PI * 2); g.fill();
  };
  // a person, feet at the bottom (y 127), head top at about y 19 (1.7 m)
  const person = (cell: number, arms: (ox: number) => void) => {
    const ox = cell * CW;
    // legs
    g.fillStyle = DARK;
    g.fillRect(ox + 25, 84, 6, 42); g.fillRect(ox + 33, 84, 6, 42);
    g.fillRect(ox + 23, 123, 8, 4); g.fillRect(ox + 33, 123, 9, 4);
    // the coat, a little flared, to the knee
    g.fillStyle = COAT;
    g.beginPath();
    g.moveTo(ox + 23, 40); g.lineTo(ox + 41, 40); g.lineTo(ox + 45, 52); g.lineTo(ox + 46, 96);
    g.lineTo(ox + 18, 96); g.lineTo(ox + 19, 52); g.closePath(); g.fill();
    // collar, neck and head, hair
    dot(ox, 32, 29, 9, SKIN);
    g.fillStyle = SKIN; g.fillRect(ox + 29, 35, 6, 6);
    g.fillStyle = DARK; g.beginPath(); g.arc(ox + 32, 27, 9.5, Math.PI * 1.05, Math.PI * 1.95); g.fill();
    arms(ox);
  };
  // 0 stand: arms down
  person(0, (ox) => { limb(0, ox + 20, 46, ox + 16, 84, 6, COAT); limb(0, ox + 44, 46, ox + 48, 84, 6, COAT); dot(ox, 16, 87, 3, SKIN); dot(ox, 48, 87, 3, SKIN); });
  // 1 cheer: both arms up
  person(1, (ox) => { limb(0, ox + 21, 45, ox + 12, 10, 6, COAT); limb(0, ox + 43, 45, ox + 52, 10, 6, COAT); dot(ox, 12, 7, 3.5, SKIN); dot(ox, 52, 7, 3.5, SKIN); });
  // 2 wave up: right arm high, left down
  person(2, (ox) => { limb(0, ox + 20, 46, ox + 16, 84, 6, COAT); limb(0, ox + 43, 45, ox + 54, 14, 6, COAT); dot(ox, 16, 87, 3, SKIN); dot(ox, 55, 11, 3.5, SKIN); });
  // 3 wave out: right arm out to the side
  person(3, (ox) => { limb(0, ox + 20, 46, ox + 16, 84, 6, COAT); limb(0, ox + 43, 45, ox + 58, 28, 6, COAT); dot(ox, 16, 87, 3, SKIN); dot(ox, 59, 25, 3.5, SKIN); });
  // 4 clap: hands together in front of the chest
  person(4, (ox) => { limb(0, ox + 21, 46, ox + 29, 58, 6, COAT); limb(0, ox + 43, 46, ox + 35, 58, 6, COAT); dot(ox, 32, 58, 4, SKIN); });
  // 5 the umbrella: a domed canopy over the head with scalloped edge, the pole down to the hand
  {
    const ox = 5 * CW;
    g.fillStyle = CANOPY;
    g.beginPath(); g.ellipse(ox + 32, 20, 31, 15, 0, Math.PI, Math.PI * 2); g.fill();
    for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(ox + 5 + i * 18 - (i ? 1 : 0), 20, 9, 3, 0, 0, Math.PI); g.fill(); }
    limb(0, ox + 32, 4, ox + 32, 1, 2, DARK);
    limb(0, ox + 33, 20, ox + 35, 60, 2, DARK);
    // the hand holding it, and the coat sleeve under it
    limb(0, ox + 43, 47, ox + 36, 60, 6, 'rgb(255,0,0)');
    dot(ox, 35, 60, 3.2, SKIN);
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.NoColorSpace;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.anisotropy = 2;
  ATLAS = t;
  return t;
}

// --------------------------------------------------------------------------------------------
// the material

function crowdMaterial(atlas: THREE.Texture): THREE.MeshLambertMaterial {
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  const uniforms = {
    uCrowdAtlas: { value: atlas },
    uFerryPivot: { value: new THREE.Vector4(FERRY_BOB.x, FERRY_BOB.y, FERRY_BOB.z, FERRY_BOB.phase) },
  };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms, { uNyTime: nyUniforms.uNyTime, uNyRain: nyUniforms.uNyRain, uNyLights: nyUniforms.uNyLights });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
attribute vec4 aAnim; attribute vec3 aCoat; attribute vec3 aSkin; attribute vec3 aUmbC;
uniform float uNyTime; uniform float uNyRain; uniform vec4 uFerryPivot;
varying vec2 vCL; varying float vFrame; varying float vUmb; varying vec3 vCoat; varying vec3 vSkin; varying vec3 vUmbC;
${NY_BOB}`)
      .replace('#include <beginnormal_vertex>', `
vec3 cBase = vec3(instanceMatrix[3].xyz);
float cT = uNyTime + aAnim.y * 10.0;
float cUmb = step(0.5, mod(aAnim.z, 2.0)) * step(0.05, uNyRain);
float cFrame = 0.0; float cHop = 0.0;
if (cUmb > 0.5) { cHop = 0.02 * sin(cT * 2.0); }
else if (aAnim.x < 0.5) { cHop = 0.025 * sin(cT * 1.7); }
else if (aAnim.x < 1.5) { float cc = fract(cT * 0.7); cFrame = cc < 0.55 ? 1.0 : 0.0; cHop = cc < 0.55 ? 0.12 * abs(sin(cT * 9.0)) : 0.0; }
else if (aAnim.x < 2.5) { cFrame = fract(cT * 1.6) < 0.5 ? 2.0 : 3.0; cHop = 0.03 * sin(cT * 3.2); }
else { cFrame = fract(cT * 2.2) < 0.5 ? 4.0 : 0.0; cHop = 0.04 * abs(sin(cT * 6.9)); }
vec2 cTo = cameraPosition.xz - cBase.xz;
float cL = length(cTo);
cTo = cL > 0.001 ? cTo / cL : vec2(0.0, 1.0);
vec3 cRight = vec3(cTo.y, 0.0, -cTo.x);
vec3 objectNormal = normalize(vec3(cTo.x, 0.7, cTo.y));
#ifdef USE_TANGENT
vec3 objectTangent = vec3(tangent.xyz);
#endif`)
      .replace('#include <begin_vertex>', `
float cS = aAnim.w;
vec3 cOff = cRight * position.x * 0.9 * cS + vec3(0.0, position.y * 2.0 * cS + cHop, 0.0);
cOff += cRight * position.y * 0.07 * sin(cT * 1.3);
vec3 cW = cBase + cOff;
if (aAnim.z > 1.5) cW = nyBob(cW, uFerryPivot, uNyTime);
vec3 transformed = cW - cBase;
vCL = vec2(position.x + 0.5, position.y); vFrame = cFrame; vUmb = cUmb;
vCoat = aCoat; vSkin = aSkin; vUmbC = aUmbC;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform sampler2D uCrowdAtlas; uniform float uNyLights;
varying vec2 vCL; varying float vFrame; varying float vUmb; varying vec3 vCoat; varying vec3 vSkin; varying vec3 vUmbC;`)
      .replace('#include <map_fragment>', `
{
  vec4 p = texture2D(uCrowdAtlas, vec2((vFrame + vCL.x) / ${CELLS}.0, vCL.y));
  float a = p.a;
  vec3 col = vCoat * p.r + vSkin * p.g + vec3(0.025) * clamp(1.0 - p.r - p.g, 0.0, 1.0);
  if (vUmb > 0.5) {
    vec4 u = texture2D(uCrowdAtlas, vec2((5.0 + vCL.x) / ${CELLS}.0, vCL.y));
    vec3 uc = vUmbC * u.b + vCoat * u.r + vSkin * u.g + vec3(0.02) * clamp(1.0 - u.r - u.g - u.b, 0.0, 1.0);
    col = mix(col, uc, u.a);
    a = max(a, u.a);
  }
  if (a < 0.5) discard;
  diffuseColor.rgb *= col;
}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
totalEmissiveRadiance += diffuseColor.rgb * 0.22 * uNyLights;`);
  };
  m.customProgramCacheKey = () => 'ny-crowd-1';
  return m;
}

/** The crowds' mesh (exported for the audit). */
export function buildCrowds(track: Track, route: string, preset: string): { mesh: THREE.InstancedMesh; people: CrowdPeople } | null {
  const people = placeCrowds(track, route, preset);
  if (!people.n) return null;
  const geo = new THREE.PlaneGeometry(1, 1);
  geo.translate(0, 0.5, 0);
  geo.setAttribute('aAnim', new THREE.InstancedBufferAttribute(people.anim.subarray(0, people.n * 4), 4));
  geo.setAttribute('aCoat', new THREE.InstancedBufferAttribute(people.coat.subarray(0, people.n * 3), 3));
  geo.setAttribute('aSkin', new THREE.InstancedBufferAttribute(people.skin.subarray(0, people.n * 3), 3));
  geo.setAttribute('aUmbC', new THREE.InstancedBufferAttribute(people.umb.subarray(0, people.n * 3), 3));
  const mat = crowdMaterial(paintAtlas());
  const mesh = new THREE.InstancedMesh(geo, mat, people.n);
  mesh.name = 'ny-crowds';
  const m = new THREE.Matrix4();
  for (let i = 0; i < people.n; i++) {
    m.makeTranslation(people.pos[i * 3], people.pos[i * 3 + 1], people.pos[i * 3 + 2]);
    mesh.setMatrixAt(i, m);
  }
  mesh.instanceMatrix.needsUpdate = true;
  // the groups are spread over the whole city: one draw, never culled as a whole
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  return { mesh, people };
}

export const crowds: ArtModule = (c) => {
  const built = buildCrowds(c.track, c.route, c.preset.name);
  if (!built) return [];
  const { mesh } = built;
  return [extra(mesh, {
    dispose() {
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
      // the atlas is cached for the page (both routes); it is never disposed
    },
  })];
};
