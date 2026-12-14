// The bay city's drawn crowds (CITY.md 11.4; P7, Tier 1b): one InstancedMesh of small low-poly
// people (43 triangles: legs, a coat, a scarf at the collar, a head with hair, two arms) standing in
// P1's crowd circles (crowds.ts), facing the road, in the bay's coats and scarves (navy, camel,
// olive, burgundy, grey, cream; a few yellow slickers while it rains). They sway; when the camera
// (it rides with the cars) passes within 60 m of a group, that group waves (one uniform per group,
// eased in `update`; the arms swing and the bodies bob in the vertex shader). No lettering.
//
// Only groups within 400 m of the camera (150 m on Low) are drawn: every 0.25 s their prebuilt
// matrices and colours are copied to the front of the instance buffers and `count` is set, with no
// allocation. Groups beyond 150 m draw half their figures (a few pixels each by then), which holds
// Lantern's crowded start and finish to about 300 figures. Low keeps every other figure. 1 draw,
// + 1 shadow draw on High and Ultra.
//
// The city's birds (life.ts) ride in the same draw as its first instances: each vertex also carries
// the bird's shape (12 triangles of it; the figure's other vertices collapse on a bird), a bird's
// path is worked out in the vertex shader from its aFlock / aBird, and its colour replaces the lit
// one, unlit as the birds are. Their instance matrices are zero, so they cast no shadow.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { Atmosphere } from '../../../render/tod';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { worldUniforms } from '../../../world/terrainMesh';
import { crowdSpots, type CrowdGroup } from '../crowds';
import { LM } from '../places';
import { BIRD_FRAG, BIRD_FRAG_PARS, BIRD_VERT, BIRD_VERT_PARS, birdInstances, birdShape, birdUniforms, birdUpdate, type BirdUniforms } from './life';

/** The drawn crowd's rules (CITY.md 11.4). */
export const CROWD_DRAW = {
  /** groups drawn within this of the camera (m); Low's */
  reach: 400, reachLow: 150,
  /** beyond this (m) a group draws only its first half (its layout puts every other figure first) */
  full: 150,
  /** seconds between refills of the instance buffers */
  refill: 0.25,
  /** a group waves while the camera (riding with the cars) is within this of it (m) */
  wave: 60,
  /** every figure at least this far beyond the corridor (m) and from a glide line (m) */
  corridor: 4, glide: 12.6,
  /** figures never closer together than this (m) */
  spacing: 0.7,
  /** the most groups a route has (the wave uniform's length) */
  maxGroups: 48,
} as const;

export const COATS = ['#2f3a4c', '#b08a5a', '#5d6343', '#6e2f36', '#7d7f82', '#e6dcc6'];
export const SLICKER = '#d9b13a';
/** five skin tones */
export const SKINS = ['#f1d2b6', '#d9a77f', '#b07a52', '#7d5236', '#4f3324'];
/** the share of figures in a yellow slicker while it rains */
export const SLICKER_SHARE = 0.14;

/** Parts of a figure (the vertex attribute aPart). */
const PART = { legs: 0, coat: 1, scarf: 2, face: 3, hair: 4, armR: 5, armL: 6 } as const;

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

/** Distance (m) from (x, z) to the nearest glide line's ground track (as check-world measures it),
 *  and that line's nearest point. */
export function glideOff(track: Track, x: number, z: number): { d: number; px: number; pz: number } {
  let d = Infinity, px = x, pz = z;
  for (const g of track.gates) {
    const ax = g.start[0], az = g.start[2], dx = g.target[0] - ax, dz = g.target[2] - az;
    const l2 = dx * dx + dz * dz;
    const t = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
    const qx = ax + dx * t, qz = az + dz * t;
    const o = Math.hypot(x - qx, z - qz);
    if (o < d) { d = o; px = qx; pz = qz; }
  }
  return { d, px, pz };
}

/** How far (m) (x, z) lies beyond the corridor's edge (asphalt plus shoulder), the road's nearest
 *  point and sample. */
export function corridorGap(track: Track, x: number, z: number): { gap: number; px: number; pz: number; i: number } {
  const i = track.nearestGlobal(x, z);
  const p = track.project(x, z, i);
  const cx = track.x[p.a] + (track.x[p.b] - track.x[p.a]) * p.f, cz = track.z[p.a] + (track.z[p.b] - track.z[p.a]) * p.f;
  const hw = track.halfW[p.a] + (track.halfW[p.b] - track.halfW[p.a]) * p.f;
  return { gap: Math.hypot(x - cx, z - cz) - hw - track.shoulder, px: cx, pz: cz, i };
}

/** Landmark footprints figures keep out of (the viewpoint's terrace is stood on, not avoided). */
function inLandmark(x: number, z: number): boolean {
  for (const key in LM) {
    if (key === 'viewpoint') continue;
    const l = LM[key as keyof typeof LM];
    const c = Math.cos(l.yaw), s = Math.sin(l.yaw);
    const dx = x - l.x, dz = z - l.z;
    const u = dx * c - dz * s, v = dx * s + dz * c;
    if (Math.abs(u) < l.w / 2 + 0.8 && Math.abs(v) < l.d / 2 + 0.8) return true;
  }
  return false;
}

/** True where (x, z) is on the viewpoint's terrace (LM.viewpoint, 30 x 12 m), `margin` in from its
 *  edges (the retaining wall runs along the far one). */
function onTerrace(x: number, z: number, margin = 0): boolean {
  const v = LM.viewpoint;
  return Math.abs(x - v.x) <= v.w / 2 - margin && Math.abs(z - v.z) <= v.d / 2 - margin;
}

export interface CrowdFigures {
  /** figures placed */
  n: number;
  /** per figure: x, y, z (feet), yaw (local +z toward what it watches), scale */
  pos: Float32Array;
  yaw: Float32Array;
  scale: Float32Array;
  /** per figure: the group index, its circle's index within the group */
  group: Uint16Array;
  circle: Uint16Array;
  /** linear rgb per figure: the coat (dry, and in the rain), the scarf, the skin */
  coat: Float32Array;
  coatWet: Float32Array;
  scarf: Float32Array;
  skin: Float32Array;
  /** per figure: phase 0..1, kind (0 one arm waves, 1 both), hair 0..3, 0 */
  anim: Float32Array;
  /** per group: first figure, count */
  start: Uint32Array;
  count: Uint32Array;
  groups: CrowdGroup[];
  /** figures dropped (no room that keeps every rule) */
  dropped: number;
}

/** Where every figure of the route stands (pure: no GPU). Low keeps every other figure. */
export function placeCrowd(track: Track, preset = 'medium'): CrowdFigures {
  const groups = crowdSpots(track);
  const low = preset === 'low';
  const total = groups.reduce((a, g) => a + g.figures, 0);
  const pos = new Float32Array(total * 3), yaw = new Float32Array(total), scale = new Float32Array(total);
  const group = new Uint16Array(total), circle = new Uint16Array(total);
  const coat = new Float32Array(total * 3), coatWet = new Float32Array(total * 3), scarf = new Float32Array(total * 3), skin = new Float32Array(total * 3);
  const anim = new Float32Array(total * 4);
  const start = new Uint32Array(groups.length), count = new Uint32Array(groups.length);
  const col = new THREE.Color();
  const coats = COATS.map((h) => new THREE.Color(h)), skins = SKINS.map((h) => new THREE.Color(h)), slicker = new THREE.Color(SLICKER);
  let n = 0, dropped = 0;

  groups.forEach((g, gi) => {
    const r = rng(0xc0d5 + gi * 7919);
    start[gi] = n;
    const figs = g.figures;
    // the figures shared out over the circles
    const per = g.circles.map((_c, ci) => Math.floor(((ci + 1) * figs) / g.circles.length) - Math.floor((ci * figs) / g.circles.length));
    const terrace = g.name === 'viewpoint';
    let k = 0;
    g.circles.forEach((c, ci) => {
      const m = per[ci];
      for (let j = 0; j < m; j++, k++) {
        // the same layout on every preset (the random stream is drawn either way); Low skips every other
        let ok = false, x = 0, z = 0;
        for (let tries = 0; tries < 24 && !ok; tries++) {
          // a sunflower spread over the circle, jittered; later tries anywhere in it
          const rad = tries === 0 ? (c.r - 0.45) * Math.sqrt((j + 0.5) / m) : (c.r - 0.45) * Math.sqrt(r());
          const ang = tries === 0 ? j * 2.39996 + r() * 0.5 + ci : r() * Math.PI * 2;
          x = c.x + Math.cos(ang) * rad;
          z = c.z + Math.sin(ang) * rad;
          if (corridorGap(track, x, z).gap < CROWD_DRAW.corridor + 0.05) continue;
          if (glideOff(track, x, z).d < CROWD_DRAW.glide + 0.05) continue;
          if (terrace ? !onTerrace(x, z, 0.6) : inLandmark(x, z)) continue;
          let near = false;
          for (let q = start[gi]; q < n && !near; q++) near = Math.hypot(pos[q * 3] - x, pos[q * 3 + 2] - z) < CROWD_DRAW.spacing;
          if (near) continue;
          ok = true;
        }
        const u = [r(), r(), r(), r(), r(), r(), r(), r(), r(), r(), r()];
        if (!ok) { dropped++; continue; }
        if (low && k % 2 === 1) continue;
        const cg = corridorGap(track, x, z);
        let y = track.terrainHeight(x, z, cg.i);
        if (terrace) y = Math.max(y, LM.viewpoint.y);
        // face the road, or the glide when that's the nearer thing to watch (the reservoir's lawn)
        const gl = glideOff(track, x, z);
        const tx = cg.gap > gl.d ? gl.px : cg.px, tz = cg.gap > gl.d ? gl.pz : cg.pz;
        pos[n * 3] = x; pos[n * 3 + 1] = y - 0.03; pos[n * 3 + 2] = z;
        yaw[n] = Math.atan2(tx - x, tz - z) + (u[0] - 0.5) * 0.7;
        scale[n] = u[1] < 0.07 ? 0.74 + u[2] * 0.08 : 0.93 + u[2] * 0.14;
        group[n] = gi; circle[n] = ci;
        const ck = Math.floor(u[3] * coats.length);
        col.copy(coats[ck]).multiplyScalar(0.9 + u[4] * 0.2);
        coat.set([col.r, col.g, col.b], n * 3);
        if (u[5] < SLICKER_SHARE) col.copy(slicker);
        coatWet.set([col.r, col.g, col.b], n * 3);
        // the scarf: another of the palette, never the coat's own
        col.copy(coats[(ck + 1 + Math.floor(u[6] * (coats.length - 1))) % coats.length]);
        scarf.set([col.r, col.g, col.b], n * 3);
        col.copy(skins[Math.floor(u[7] * skins.length)]);
        skin.set([col.r, col.g, col.b], n * 3);
        anim[n * 4] = u[8]; anim[n * 4 + 1] = u[9] < 0.3 ? 1 : 0; anim[n * 4 + 2] = Math.floor(u[10] * 4); anim[n * 4 + 3] = 0;
        n++;
      }
    });
    count[gi] = n - start[gi];
    // every other figure first, so a group's first half is spread over all of it
    const a = start[gi], m = count[gi];
    const order = Array.from({ length: m }, (_v, j) => a + (j < Math.ceil(m / 2) ? 2 * j : 2 * (j - Math.ceil(m / 2)) + 1));
    for (const [arr, w] of [[pos, 3], [yaw, 1], [scale, 1], [group, 1], [circle, 1], [coat, 3], [coatWet, 3], [scarf, 3], [skin, 3], [anim, 4]] as const) {
      const copy = arr.slice(a * w, (a + m) * w);
      order.forEach((from, j) => { for (let q = 0; q < w; q++) arr[(a + j) * w + q] = copy[(from - a) * w + q]; });
    }
  });
  return { n, pos, yaw, scale, group, circle, coat, coatWet, scarf, skin, anim, start, count, groups, dropped };
}

// ------------------------------------------------------------------------------- the figure

/** One figure, about 1.75 m, feet at the origin, facing +z: 43 triangles, non-indexed, with each
 *  vertex's part (aPart). */
export function figureGeometry(): THREE.BufferGeometry {
  const P: number[] = [], A: number[] = [];
  const tri = (a: number[], b: number[], c: number[], part: number) => { P.push(...a, ...b, ...c); A.push(part, part, part); };
  const quad = (a: number[], b: number[], c: number[], d: number[], part: number) => { tri(a, b, c, part); tri(a, c, d, part); };
  // a ring of `k` points at height y, radii (rx, rz), turned by `rot`, centred on x = cx
  const ring = (k: number, y: number, rx: number, rz: number, rot = 0, cx = 0) =>
    Array.from({ length: k }, (_v, i) => { const a = rot + (i / k) * Math.PI * 2; return [cx + Math.sin(a) * rx, y, Math.cos(a) * rz]; });
  // the legs: a 4-sided column (8)
  { const lo = ring(4, 0, 0.17, 0.1, Math.PI / 4), hi = ring(4, 0.82, 0.19, 0.11, Math.PI / 4);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(lo[i], lo[j], hi[j], hi[i], PART.legs); } }
  // the coat: a 5-sided frustum from the hem to the shoulders (10), its top a scarf collar (5)
  { const lo = ring(5, 0.72, 0.27, 0.19), hi = ring(5, 1.42, 0.23, 0.14), apex = [0, 1.5, 0.01];
    for (let i = 0; i < 5; i++) { const j = (i + 1) % 5; quad(lo[i], lo[j], hi[j], hi[i], PART.coat); tri(hi[i], hi[j], apex, PART.scarf); } }
  // the head: an octahedron, the face below and the hair above (8)
  { const c = 1.6, eq = ring(4, c, 0.11, 0.12), top = [0, c + 0.14, -0.01], bot = [0, c - 0.13, 0.01];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; tri(eq[i], eq[j], top, PART.hair); tri(eq[j], eq[i], bot, PART.face); } }
  // the arms: triangular sleeves from the shoulder to the hand (6 each), hanging at rest
  for (const s of [1, -1]) {
    const sh = ring(3, 1.4, 0.055, 0.055, 0, s * 0.27), hd = ring(3, 0.82, 0.045, 0.045, 0, s * 0.31);
    for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; quad(hd[i], hd[j], sh[j], sh[i], s > 0 ? PART.armR : PART.armL); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('aPart', new THREE.Float32BufferAttribute(A, 1));
  g.computeVertexNormals();
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 2.2);
  return g;
}

/** The figure with each vertex also carrying a bird's shape: aBPos (the bird's vertex) and aBPart
 *  (part, tip; part -1 where the bird has no vertex, which collapses on a bird). */
export function figureAndBirdGeometry(): THREE.BufferGeometry {
  const g = figureGeometry();
  const n = g.getAttribute('position').count;
  const b = birdShape();
  const nb = b.part.length;
  if (nb > n) throw new Error('the bird has more vertices than the figure');
  const pos = new Float32Array(n * 3), part = new Float32Array(n * 2);
  pos.set(b.pos);
  for (let i = 0; i < n; i++) { part[i * 2] = i < nb ? b.part[i] : -1; part[i * 2 + 1] = i < nb ? b.tip[i] : 0; }
  g.setAttribute('aBPos', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aBPart', new THREE.BufferAttribute(part, 2));
  return g;
}

// ------------------------------------------------------------------------------- the material

const VERT_PARS = /* glsl */ `
attribute float aPart;
attribute vec3 aCoat;
attribute vec3 aScarf;
attribute vec3 aSkin;
attribute vec4 aAnim;
uniform float uCrTime;
uniform float uCrWave[${CROWD_DRAW.maxGroups}];
varying vec3 vCrCol;
attribute vec3 aBPos;
attribute vec2 aBPart;
varying float vCrBird;
${BIRD_VERT_PARS}
`;

const VERT = /* glsl */ `
// a bird (aBird.x, its speed, is 0 on a figure)
vCrBird = step(0.5, aBird.x);
float crDrop = vCrBird * step(aBPart.x, -0.5);
if (vCrBird > 0.5) {
  vec3 lfPos = aBPos; float lfPart = aBPart.x, lfTip = aBPart.y;
  ${BIRD_VERT}
  vCrCol = vec3(1.0);
} else {
  float ph = aAnim.x * 6.2832;
  float w = uCrWave[int(aAnim.w + 0.5)];
  float t = uCrTime;
  // the arms: swing out and up about the shoulder while the group waves
  if (aPart > 4.5) {
    float s = aPart < 5.5 ? 1.0 : -1.0;
    float a = 0.06 + 0.04 * sin(t * 1.1 + ph);
    if (s > 0.0 || aAnim.y > 0.5) a += w * (2.35 + 0.45 * sin(t * 9.0 + ph));
    else a += w * 0.25;
    vec2 pv = vec2(s * 0.27, 1.4);
    vec2 v = transformed.xy - pv;
    float th = s * a;
    float c = cos(th), sn = sin(th);
    transformed.xy = pv + vec2(v.x * c - v.y * sn, v.x * sn + v.y * c);
  }
  // the sway, and the bob while waving
  float sway = 0.045 * sin(t * 1.3 + ph) + 0.02 * sin(t * 0.7 + ph * 1.7);
  transformed.x += transformed.y * sway;
  transformed.z += transformed.y * 0.02 * sin(t * 0.9 + ph * 0.6);
  transformed.y += w * 0.06 * max(0.0, sin(t * 7.0 + ph));
  // the colours (linear)
  vec3 hair = aAnim.z < 0.5 ? vec3(0.02, 0.015, 0.012) : aAnim.z < 1.5 ? vec3(0.09, 0.05, 0.025) : aAnim.z < 2.5 ? vec3(0.36, 0.33, 0.3) : vec3(0.42, 0.3, 0.14);
  vec3 legs = mix(vec3(0.025, 0.028, 0.035), vec3(0.06, 0.07, 0.1), fract(aAnim.x * 7.0));
  vCrCol = aPart < 0.5 ? legs : aPart < 1.5 ? aCoat : aPart < 2.5 ? aScarf : aPart < 3.5 ? aSkin : aPart < 4.5 ? hair : aCoat;
}
`;

/** A bird's vertex is in world space already (its instance matrix is zero, for the shadow pass). */
const VERT_BIRD_PROJECT = /* glsl */ `
if (vCrBird > 0.5) {
  mvPosition = modelViewMatrix * vec4(transformed, 1.0);
  gl_Position = crDrop > 0.5 ? vec4(0.0, 0.0, 2.0, 1.0) : projectionMatrix * mvPosition;
}
`;

type CrowdUniforms = { uCrTime: { value: number }; uCrWave: { value: Float32Array } } & BirdUniforms;

function crowdMaterial(uniforms: CrowdUniforms): THREE.MeshLambertMaterial {
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms, { uLights: worldUniforms.uLights });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${VERT_PARS}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${VERT}`)
      .replace('#include <project_vertex>', `#include <project_vertex>\n${VERT_BIRD_PROJECT}`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vCrCol;\nvarying float vCrBird;\nuniform float uLights;\n${BIRD_FRAG_PARS}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= vCrCol;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * 0.16 * uLights;')
      .replace('#include <opaque_fragment>', `if (vCrBird > 0.5) {\n${BIRD_FRAG}\n  outgoingLight = lfCol;\n}\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'bay-crowd-2';
  return m;
}

// ------------------------------------------------------------------------------- the extra

/** The route's drawn crowd and the city's birds: one InstancedMesh, the birds first, then the
 *  figures, refilled from the nearby groups every 0.25 s. */
export function crowdExtras(track: Track, ctx: ExtrasContext): CityExtra[] {
  const preset = ctx.preset.name;
  const F = placeCrowd(track, preset);
  const B = birdInstances(preset), NB = B.n;
  if (!F.n && !NB) return [];
  const G = Math.min(F.groups.length, CROWD_DRAW.maxGroups);
  const reach = preset === 'low' ? CROWD_DRAW.reachLow : CROWD_DRAW.reach;
  const shadowsAllowed = preset === 'high' || preset === 'ultra';

  // prebuilt per-figure matrices (a yaw, a scale and the feet's position) and animation data
  const mats = new Float32Array(F.n * 16), anims = new Float32Array(F.n * 4);
  for (let i = 0; i < F.n; i++) {
    const c = Math.cos(F.yaw[i]), s = Math.sin(F.yaw[i]), k = F.scale[i], o = i * 16;
    mats[o] = c * k; mats[o + 2] = -s * k; mats[o + 5] = k; mats[o + 8] = s * k; mats[o + 10] = c * k;
    mats[o + 12] = F.pos[i * 3]; mats[o + 13] = F.pos[i * 3 + 1]; mats[o + 14] = F.pos[i * 3 + 2]; mats[o + 15] = 1;
    anims[i * 4] = F.anim[i * 4]; anims[i * 4 + 1] = F.anim[i * 4 + 1]; anims[i * 4 + 2] = F.anim[i * 4 + 2];
    anims[i * 4 + 3] = F.group[i];
  }
  // each group's views into the prebuilt arrays, whole and its first half (made once: the refill
  // never allocates)
  const half = (g: number) => Math.ceil(F.count[g] / 2);
  const view = (a: Float32Array, w: number) => [0, 1].map((h) => Array.from({ length: G }, (_v, g) => a.subarray(F.start[g] * w, (F.start[g] + (h ? half(g) : F.count[g])) * w)));
  const vMat = view(mats, 16), vAnim = view(anims, 4), vCoat = view(F.coat, 3), vWet = view(F.coatWet, 3), vScarf = view(F.scarf, 3), vSkin = view(F.skin, 3);
  // each group's circles, flat (x, z, r), for the reach and the wave
  const circ: number[] = [], circFrom = new Uint32Array(G + 1);
  for (let g = 0; g < G; g++) { circFrom[g] = circ.length / 3; for (const c of F.groups[g].circles) circ.push(c.x, c.z, c.r); }
  circFrom[G] = circ.length / 3;
  const circles = new Float32Array(circ);

  const geo = figureAndBirdGeometry();
  const N = NB + F.n;
  const attr = (w: number) => new THREE.InstancedBufferAttribute(new Float32Array(N * w), w).setUsage(THREE.DynamicDrawUsage);
  const iCoat = attr(3), iScarf = attr(3), iSkin = attr(3), iAnim = attr(4);
  geo.setAttribute('aCoat', iCoat); geo.setAttribute('aScarf', iScarf); geo.setAttribute('aSkin', iSkin); geo.setAttribute('aAnim', iAnim);
  // the birds' paths (zero on the figures' instances, which marks them as figures)
  const fl = new Float32Array(N * 4), bd = new Float32Array(N * 4);
  fl.set(B.flock); bd.set(B.bird);
  geo.setAttribute('aFlock', new THREE.InstancedBufferAttribute(fl, 4));
  geo.setAttribute('aBird', new THREE.InstancedBufferAttribute(bd, 4));
  const uniforms: CrowdUniforms = { uCrTime: { value: 0 }, uCrWave: { value: new Float32Array(CROWD_DRAW.maxGroups) }, ...birdUniforms() };
  const mat = crowdMaterial(uniforms);
  // the instance matrices start at zero: the birds' stay so (no shadow), the figures' are refilled
  const mesh = new THREE.InstancedMesh(geo, mat, N);
  (mesh.instanceMatrix.array as Float32Array).fill(0);
  mesh.name = 'bay-crowd';
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.count = NB;
  mesh.visible = NB > 0;
  // the groups are spread over the city and only the near ones are in the buffers: never culled
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;
  mesh.castShadow = ctx.shadows && shadowsAllowed;
  mesh.receiveShadow = false;

  const shown = new Uint8Array(G), want = new Uint8Array(G), wave = uniforms.uCrWave.value;
  const cam = new THREE.Vector3();
  let nextFill = -Infinity, wasWet = -1, lastT = -1;

  /** distance (m) from the camera to group g's nearest circle edge */
  const groupDist = (g: number) => {
    let d = Infinity;
    for (let c = circFrom[g]; c < circFrom[g + 1]; c++) d = Math.min(d, Math.hypot(cam.x - circles[c * 3], cam.z - circles[c * 3 + 1]) - circles[c * 3 + 2]);
    return d;
  };

  function refill(wet: boolean) {
    let changed = wasWet !== (wet ? 1 : 0);
    for (let g = 0; g < G; g++) {
      const d = groupDist(g);
      want[g] = d > reach ? 0 : d > CROWD_DRAW.full ? 1 : 2;
      if (want[g] !== shown[g]) changed = true;
    }
    if (!changed) return;
    wasWet = wet ? 1 : 0;
    let w = NB;
    const m = mesh.instanceMatrix.array as Float32Array;
    for (let g = 0; g < G; g++) {
      shown[g] = want[g];
      if (!want[g]) continue;
      const h = want[g] === 2 ? 0 : 1;
      m.set(vMat[h][g], w * 16);
      (iAnim.array as Float32Array).set(vAnim[h][g], w * 4);
      (iCoat.array as Float32Array).set(wet ? vWet[h][g] : vCoat[h][g], w * 3);
      (iScarf.array as Float32Array).set(vScarf[h][g], w * 3);
      (iSkin.array as Float32Array).set(vSkin[h][g], w * 3);
      w += h ? Math.ceil(F.count[g] / 2) : F.count[g];
    }
    mesh.count = w;
    mesh.visible = w > 0;
    mesh.instanceMatrix.needsUpdate = true;
    iAnim.needsUpdate = true; iCoat.needsUpdate = true; iScarf.needsUpdate = true; iSkin.needsUpdate = true;
  }

  return [{
    object: mesh,
    update(time: number, atm: Atmosphere, camera: THREE.Camera) {
      camera.getWorldPosition(cam);
      if (time >= nextFill || time < lastT) {
        refill(atm.rain > 0);
        nextFill = time + CROWD_DRAW.refill;
      }
      const dt = lastT < 0 ? 0 : Math.max(0, Math.min(0.5, time - lastT));
      lastT = time;
      uniforms.uCrTime.value = time;
      birdUpdate(uniforms, time, atm);
      // each shown group waves while the camera (riding with the cars) is near, easing in and out
      const k = Math.min(1, dt * 2.5);
      for (let g = 0; g < G; g++) {
        const target = shown[g] && groupDist(g) < CROWD_DRAW.wave ? 1 : 0;
        wave[g] = dt === 0 ? target : wave[g] + (target - wave[g]) * k;
      }
    },
    setShadows(on: boolean) { mesh.castShadow = on && shadowsAllowed; },
    dispose() { geo.dispose(); mat.dispose(); },
  }];
}
