// Terrain meshes around the active route: carved near chunks plus a coarse far ring.

import * as THREE from 'three';
import type { CityDef, GroundSample } from '../cities/types';
import type { Track } from './track';
import { worldNormalGLSL } from '../render/shaderChunks';
import { getTextures } from '../render/textures';

export const worldUniforms = {
  uTime: { value: 0 },
  uWet: { value: 0 },
  uLights: { value: 0 },
  uNoise: { value: null as THREE.Texture | null },
  uDetail: { value: null as THREE.Texture | null },
};

interface ChunkSpec { x0: number; z0: number; size: number; segs: number; carve: boolean; hint: number; far: boolean; gorge: boolean }

export interface TerrainBuild {
  group: THREE.Group;
  material: THREE.MeshStandardMaterial;
  /** squared-distance coverage test for scenery and the far ring */
  nearCovered: (x: number, z: number) => boolean;
  /** Per frame: pick each chunk's level of detail for this camera; `frameHeight` in pixels. */
  update?(camera: THREE.Camera, frameHeight: number): void;
}

/** A city's rock mix and bare-patch colour (CityDef.terrain) as the shader's uniforms; absent, today's constants. */
export function terrainLook(t?: CityDef['terrain']) {
  const bare = t?.bare ? new THREE.Color(t.bare) : new THREE.Color().setRGB(0.3, 0.235, 0.16);
  return { uRockMix: { value: t?.rockMix ?? 0.45 }, uBare: { value: bare } };
}

export function createTerrainMaterial(terrain?: CityDef['terrain']) {
  const look = terrainLook(terrain);
  const tex = getTextures();
  worldUniforms.uNoise.value = tex.noise;
  worldUniforms.uDetail.value = tex.detailNormal;
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, worldUniforms, look);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aKind;\nvarying vec3 vWPos;\nvarying vec3 vWNor;\nvarying vec3 vKind;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvWNor = objectNormal;\nvKind = aKind;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform sampler2D uNoise; uniform sampler2D uDetail; uniform float uWet; uniform float uTime;
uniform float uRockMix; uniform vec3 uBare;
varying vec3 vWPos; varying vec3 vWNor; varying vec3 vKind;
float dwRock;
${worldNormalGLSL}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
  vec4 nA = texture2D(uNoise, vWPos.xz * 0.0023); // ~430 m
  vec4 nB = texture2D(uNoise, vWPos.xz * 0.019);  // ~50 m
  vec4 nC = texture2D(uNoise, vWPos.xz * 0.11);   // ~9 m
  vec4 nD = texture2D(uNoise, vWPos.xz * 0.63);   // ~1.6 m
  vec3 c = diffuseColor.rgb * (0.8 + (nA.r * 0.55 + nB.g * 0.45) * 0.4);
  float veg = vKind.x;
  // grassland: darker scrub patches, paler dry patches, clumps up close, worn earth
  float scrubK = smoothstep(0.56, 0.74, nB.g * 0.7 + nC.r * 0.3) * veg;
  c = mix(c, c * vec3(0.5, 0.66, 0.46), scrubK);
  float dryK = smoothstep(0.58, 0.8, (1.0 - nB.g) * 0.6 + nC.g * 0.4) * veg;
  c = mix(c, c * vec3(1.28, 1.14, 0.86), dryK);
  c *= mix(1.0, 0.8 + nD.a * 0.4, veg);
  float bare = smoothstep(0.72, 0.86, nC.a * 0.7 + (1.0 - nB.b) * 0.3) * veg * 0.55;
  c = mix(c, uBare * (0.85 + nD.r * 0.3), bare);
  // rock: steep faces get layered stone with a ragged edge
  vec3 wn = normalize(vWNor);
  float steep = 1.0 - wn.y;
  dwRock = max(vKind.y, smoothstep(0.3, 0.46, steep + (nC.b - 0.5) * 0.22)) * step(1.2, vWPos.y);
  // layered stone: bands a few metres apart, warped so they never line up like contours, and
  // softened with distance (at mountain scale even bands read as stripes)
  float warp = nA.g * 9.0 + nB.r * 2.5;
  float strata = texture2D(uNoise, vec2((vWPos.y + warp) * 0.045, dot(vWPos.xz, vec2(0.0019, 0.0027)))).r;
  strata = mix(strata, 0.5, smoothstep(120.0, 600.0, distance(vWPos, cameraPosition)) * 0.75);
  vec3 ax = abs(wn);
  float tri = texture2D(uNoise, vWPos.zy * 0.21).g * ax.x + texture2D(uNoise, vWPos.xy * 0.21).g * ax.z + nD.g * ax.y;
  tri /= ax.x + ax.y + ax.z;
  vec3 stone = mix(vec3(0.36, 0.33, 0.29), vec3(0.62, 0.58, 0.52), smoothstep(0.25, 0.75, strata * 0.6 + tri * 0.4));
  stone *= mix(vec3(1.0), vec3(0.44, 0.46, 0.5), vKind.z); // granite inland: greyer and darker
  stone = mix(stone, diffuseColor.rgb, vKind.y * uRockMix);
  c = mix(c, stone, dwRock);
  diffuseColor.rgb = c;
  float shoreK = (1.0 - smoothstep(0.1, 1.4, vWPos.y)) * smoothstep(-1.4, -0.1, vWPos.y);
  float wave = texture2D(uNoise, vWPos.xz * 0.04 + vec2(uTime * 0.015, uTime * 0.01)).b;
  float foam = shoreK * smoothstep(0.5, 0.75, wave + 0.22 * sin(uTime * 1.2 + (vWPos.x + vWPos.z) * 0.06));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.92), foam * 0.75);
  diffuseColor.rgb *= 1.0 - uWet * 0.32;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
  roughnessFactor = mix(roughnessFactor, 0.4, uWet * 0.65);
  roughnessFactor = mix(roughnessFactor, 0.78, dwRock);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  vec3 tdn = texture2D(uDetail, vWPos.xz * 0.16).xyz * 2.0 - 1.0;
  vec3 tdn2 = texture2D(uDetail, vWPos.xz * 0.031).xyz * 2.0 - 1.0;
  normal = dwPerturb(normal, tdn.xy * 0.6 + tdn2.xy * 0.6, 0.6 + dwRock * 0.5);`);
  };
  return mat;
}

/** Heights on the chunk's grid with a one-cell border for normals; null when it is all deep sea. */
function chunkHeights(spec: ChunkSpec, track: Track, nearCovered: (x: number, z: number) => boolean) {
  const { x0, z0, size, segs } = spec;
  const step = size / segs;
  const N = segs + 3; // with a one-cell border for normals
  const H = new Float32Array(N * N);
  let allDeep = true;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = x0 + (i - 1) * step, z = z0 + (j - 1) * step;
    let h: number;
    if (spec.carve) h = track.terrainHeight(x, z);
    else {
      h = track.def.land.height(x, z);
      if (spec.far && nearCovered(x, z)) h -= 25; // tuck the far ring under the near terrain
    }
    H[j * N + i] = h;
    if (h > -9) allDeep = false;
  }
  return allDeep ? null : H;
}

/** `skirt`: which sides (-z, +x, +z, -x) hang a skirt to hide the cracks along them. */
function buildChunk(spec: ChunkSpec, H: Float32Array, track: Track, skirt: boolean[]) {
  const { x0, z0, size, segs } = spec;
  const step = size / segs;
  const N = segs + 3;
  const V = segs + 1;
  const vCount = V * V + V * 4;
  const pos = new Float32Array(vCount * 3), nor = new Float32Array(vCount * 3), col = new Float32Array(vCount * 3);
  const knd = new Float32Array(vCount * 3);
  const c = new THREE.Color();
  const land = track.def.land, theme = track.def.theme;
  const g: GroundSample = { r: 0, g: 0, b: 0, veg: 0, rock: 0, tone: 0 };
  let p = 0;
  const put = (x: number, y: number, z: number, nx: number, ny: number, nz: number, cc: THREE.Color, veg: number, rock: number, tone: number) => {
    pos[p * 3] = x; pos[p * 3 + 1] = y; pos[p * 3 + 2] = z;
    nor[p * 3] = nx; nor[p * 3 + 1] = ny; nor[p * 3 + 2] = nz;
    col[p * 3] = cc.r; col[p * 3 + 1] = cc.g; col[p * 3 + 2] = cc.b;
    knd[p * 3] = veg; knd[p * 3 + 1] = rock; knd[p * 3 + 2] = tone;
    p++;
  };
  for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) {
    const gi = i + 1, gj = j + 1;
    const h = H[gj * N + gi];
    const hl = H[gj * N + gi - 1], hr = H[gj * N + gi + 1], hu = H[(gj - 1) * N + gi], hd = H[(gj + 1) * N + gi];
    let nx = (hl - hr) / (2 * step), nz = (hu - hd) / (2 * step), ny = 1;
    const l = Math.hypot(nx, ny, nz);
    nx /= l; ny /= l; nz /= l;
    const x = x0 + i * step, z = z0 + j * step;
    let rd = 99;
    if (spec.carve) {
      const k = track.nearestGlobal(x, z);
      if (k >= 0) rd = Math.max(0, Math.abs(track.project(x, z, k).lat) - track.halfW[k] - track.shoulder);
    }
    land.ground(x, z, h, ny, rd, theme, g);
    c.setRGB(g.r, g.g, g.b);
    put(x, h, z, nx, ny, nz, c, g.veg, g.rock, g.tone);
  }
  // skirts: copy the border ring 10 m down (only if some side needs one)
  const ring: number[] = [];
  const skirts = skirt.some(Boolean);
  if (skirts) {
    for (let i = 0; i < V; i++) ring.push(i); // top edge j=0
    for (let j = 1; j < V; j++) ring.push(j * V + (V - 1));
    for (let i = V - 2; i >= 0; i--) ring.push((V - 1) * V + i);
    for (let j = V - 2; j >= 1; j--) ring.push(j * V);
  }
  const skirtStart = p;
  for (const r of ring) {
    c.setRGB(col[r * 3], col[r * 3 + 1], col[r * 3 + 2]);
    put(pos[r * 3], pos[r * 3 + 1] - 10, pos[r * 3 + 2], nor[r * 3], nor[r * 3 + 1], nor[r * 3 + 2], c, knd[r * 3], knd[r * 3 + 1], knd[r * 3 + 2]);
  }
  const idx: number[] = [];
  for (let j = 0; j < segs; j++) for (let i = 0; i < segs; i++) {
    const a = j * V + i, b = a + 1, d = a + V, e = d + 1;
    // split each cell along the diagonal whose ends are closest in height, so ridges, rims and
    // cut edges that run across the grid stay straight instead of zig-zagging
    const ha = pos[a * 3 + 1], hb = pos[b * 3 + 1], hd = pos[d * 3 + 1], he = pos[e * 3 + 1];
    if (Math.abs(ha - he) < Math.abs(hb - hd)) idx.push(a, d, e, a, e, b);
    else idx.push(a, d, b, b, d, e);
  }
  const groundCount = idx.length;
  for (let k = 0; k < ring.length; k++) {
    if (!skirt[Math.floor(k / (V - 1))]) continue; // the ring runs round the sides in turn, V - 1 cells each
    const a = ring[k], b = ring[(k + 1) % ring.length];
    const sa = skirtStart + k, sb = skirtStart + ((k + 1) % ring.length);
    idx.push(a, b, sa, b, sb, sa, a, sa, b, b, sa, sb); // both windings: skirts seen from either side
  }
  return { pos: pos.subarray(0, p * 3), nor: nor.subarray(0, p * 3), col: col.subarray(0, p * 3), knd: knd.subarray(0, p * 3), idx, groundCount, count: p };
}

type Chunk = ReturnType<typeof buildChunk>;

// ---- levels of detail ----
// A coarse level keeps every chunk's border ring at full resolution and every f-th line of its
// interior grid, and fans the border cells out to the coarse interior. Its vertices are a subset
// of level 0's (same heights, normals, colours), so all levels share one vertex buffer and differ
// only in their index lists, and any mix of levels between neighbours meets vertex for vertex.

/** Coarsening factors tried for a chunk; each keeps at least two cells across. */
const LOD_FACTORS = [2, 4, 8];
/** Largest projected error (pixels) a coarse level may show: under half a pixel for level views; up
 *  to about 0.58 px in steep shots (tests/suites/terrainLod.ts checks it from the chase camera). */
export const LOD_MAX_PX = 0.5;
/** Going coarser needs this much margin below LOD_MAX_PX, so a chunk at the limit doesn't flip-flop. */
const LOD_HYSTERESIS = 0.8;
/** A coarse surface may rise this far above ground tucked under the near terrain (it sits 25 m down). */
const HIDDEN_RISE = 10;
/** A dropped vertex's colour, normal or ground kind may differ this much from the coarse surface's. */
const SHADE_MAX = 0.02;

/** The grid lines a coarse level keeps across `segs` cells: every f-th, and both borders. */
function coarseLines(segs: number, f: number) {
  const lines = [0];
  for (let i = f; i < segs - f / 2; i += f) lines.push(i);
  lines.push(segs);
  return lines;
}

/** Ground triangles of a coarse level (vertex numbers local to the chunk). */
function coarseGround(pos: Float32Array, segs: number, f: number) {
  const V = segs + 1;
  const lines = coarseLines(segs, f);
  const out: number[] = [];
  const poly: number[] = [];
  for (let bj = 0; bj < lines.length - 1; bj++) for (let bi = 0; bi < lines.length - 1; bi++) {
    const a0 = lines[bi], a1 = lines[bi + 1], b0 = lines[bj], b1 = lines[bj + 1];
    const top = b0 === 0, bottom = b1 === segs, left = a0 === 0, right = a1 === segs;
    const a = b0 * V + a0, b = b0 * V + a1, d = b1 * V + a0, e = b1 * V + a1;
    if (!top && !bottom && !left && !right) {
      // the same diagonal rule as level 0
      const ha = pos[a * 3 + 1], hb = pos[b * 3 + 1], hd = pos[d * 3 + 1], he = pos[e * 3 + 1];
      if (Math.abs(ha - he) < Math.abs(hb - hd)) out.push(a, d, e, a, e, b);
      else out.push(a, d, b, b, d, e);
      continue;
    }
    // round the cell a -> d -> e -> b (level 0's winding), with every vertex of a side that lies
    // on the chunk's border, then fan it from a corner whose two sides are both inside the chunk
    poly.length = 0;
    for (let j = b0; j < b1; j += left ? 1 : b1 - b0) poly.push(j * V + a0);
    const atD = poly.length;
    for (let i = a0; i < a1; i += bottom ? 1 : a1 - a0) poly.push(b1 * V + i);
    const atE = poly.length;
    for (let j = b1; j > b0; j -= right ? 1 : b1 - b0) poly.push(j * V + a1);
    const atB = poly.length;
    for (let i = a1; i > a0; i -= top ? 1 : a1 - a0) poly.push(b0 * V + i);
    const n = poly.length;
    const start = !left && !top ? 0 : !left && !bottom ? atD : !bottom && !right ? atE : atB;
    for (let k = 1; k < n - 1; k++) out.push(poly[start], poly[(start + k) % n], poly[(start + k + 1) % n]);
  }
  return out;
}

/** Height of level 0's surface at grid coordinates (u, w), split as buildChunk splits its cells. */
function fineAt(pos: Float32Array, segs: number, u: number, w: number) {
  const V = segs + 1;
  const i = Math.min(Math.floor(u), segs - 1), j = Math.min(Math.floor(w), segs - 1);
  const s = u - i, t = w - j;
  const a = j * V + i;
  const ha = pos[a * 3 + 1], hb = pos[(a + 1) * 3 + 1], hd = pos[(a + V) * 3 + 1], he = pos[(a + V + 1) * 3 + 1];
  if (Math.abs(ha - he) < Math.abs(hb - hd)) return t >= s ? ha + t * (hd - ha) + s * (he - hd) : ha + s * (hb - ha) + t * (he - hb);
  return s + t <= 1 ? ha + s * (hb - ha) + t * (hd - ha) : he + (1 - s) * (hd - he) + (1 - t) * (hb - he);
}

/**
 * How far a coarse level's ground strays from level 0's, in metres, sampled on the half-cell
 * lattice (cell corners, edge midpoints and centres) over the ground that shows. Infinity when the
 * level would change the look of the ground and not just its shape: a dropped vertex whose colour,
 * normal or ground kind differs by SHADE_MAX or more from what the coarse triangle spreads there
 * (the change would cover whole coarse cells, pixels wide), or ground tucked under the near
 * terrain (`hidden`) rising out of it.
 */
function levelError(ch: Chunk, spec: ChunkSpec, ground: number[], hidden: (x: number, z: number) => boolean) {
  const { pos, col, nor, knd } = ch;
  const { segs, x0, z0, size } = spec;
  const V = segs + 1, step = size / segs;
  let err = 0;
  // two passes: first the look at the vertices (where most levels that fail, fail, and cheaply),
  // then the shape on the half-cell lattice
  for (let pass = 0; pass < 2; pass++) {
    const by = pass === 0 ? 2 : 1;
    for (let t = 0; t < ground.length; t += 3) {
      const A = ground[t], B = ground[t + 1], C = ground[t + 2];
      const ai = A % V, aj = (A - ai) / V, bi = B % V, bj = (B - bi) / V, ci = C % V, cj = (C - ci) / V;
      const det = (bj - cj) * (ai - ci) + (ci - bi) * (aj - cj);
      const ha = pos[A * 3 + 1], hb = pos[B * 3 + 1], hc = pos[C * 3 + 1];
      const a3 = A * 3, b3 = B * 3, c3 = C * 3;
      for (let w2 = 2 * Math.min(aj, bj, cj); w2 <= 2 * Math.max(aj, bj, cj); w2 += by) {
        for (let u2 = 2 * Math.min(ai, bi, ci); u2 <= 2 * Math.max(ai, bi, ci); u2 += by) {
          const u = u2 / 2, w = w2 / 2;
          const l1 = ((bj - cj) * (u - ci) + (ci - bi) * (w - cj)) / det;
          const l2 = ((cj - aj) * (u - ci) + (ai - ci) * (w - cj)) / det;
          const l3 = 1 - l1 - l2;
          if (l1 < -1e-9 || l2 < -1e-9 || l3 < -1e-9) continue;
          const shows = !hidden(x0 + u * step, z0 + w * step);
          if (pass === 0) {
            if (!shows) continue;
            const v3 = (w * V + u) * 3;
            for (let c = 0; c < 3; c++) {
              if (Math.abs(l1 * col[a3 + c] + l2 * col[b3 + c] + l3 * col[c3 + c] - col[v3 + c]) >= SHADE_MAX
                || Math.abs(l1 * nor[a3 + c] + l2 * nor[b3 + c] + l3 * nor[c3 + c] - nor[v3 + c]) >= SHADE_MAX
                || Math.abs(l1 * knd[a3 + c] + l2 * knd[b3 + c] + l3 * knd[c3 + c] - knd[v3 + c]) >= SHADE_MAX) return Infinity;
            }
            continue;
          }
          const dh = l1 * ha + l2 * hb + l3 * hc - fineAt(pos, segs, u, w);
          if (shows) err = Math.max(err, Math.abs(dh));
          else if (dh > HIDDEN_RISE) return Infinity;
        }
      }
    }
  }
  return err;
}

interface ChunkLod {
  /** index lists per level, offset into the group's vertex buffer; level 0 is buildChunk's own */
  lists: (Uint32Array | Uint16Array)[];
  /** where level 0 lies in the group's built index buffer */
  start: number;
  end: number;
  /** each level's error in metres (level 0: none) */
  err: Float32Array;
  /** the chunk's ground that shows, for its distance: min x, y, z, max x, y, z */
  box: Float32Array;
  /** all of the chunk, skirts too, for culling to the view */
  bounds: THREE.Box3;
}

/** A merged mesh's chunks, the level each draws at (CULLED: none) and its index buffer. */
interface LodGroup { geo: THREE.BufferGeometry; index: THREE.BufferAttribute; chunks: ChunkLod[]; level: Uint8Array }
const CULLED = 255;

/**
 * A chunk's levels. Gorges (sheer walls) and the chunks carved for the road keep level 0 only, and
 * so does ground reaching into `shore` (heights where the water line, the surf and the rock line
 * fall): there the slightest change of height moves a line across the ground.
 */
function chunkLod(spec: ChunkSpec, ch: Chunk, base: number, start: number, hidden: (x: number, z: number) => boolean, shore: [number, number]): ChunkLod {
  const off = (list: number[]) => Uint32Array.from(list, (v) => v + base);
  const lists = [new Uint32Array(0)]; // level 0: set once the group's index buffer is built
  const errs = [0];
  const { pos } = ch;
  const V = spec.segs + 1;
  const box = new Float32Array([Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]);
  let onShore = false;
  for (let v = 0; v < V * V; v++) {
    const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2];
    if (y >= shore[0] && y <= shore[1]) onShore = true;
    if (hidden(x, z)) continue;
    box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.min(box[2], z);
    box[3] = Math.max(box[3], x); box[4] = Math.max(box[4], y); box[5] = Math.max(box[5], z);
  }
  const bounds = new THREE.Box3().setFromArray(pos);
  if (box[0] > box[3]) box.set([bounds.min.x, bounds.min.y, bounds.min.z, bounds.max.x, bounds.max.y, bounds.max.z]);
  if (!spec.gorge && !spec.carve && !onShore) {
    const skirts = ch.idx.slice(ch.groundCount);
    for (const f of LOD_FACTORS) {
      if (f > spec.segs / 2) break;
      const ground = coarseGround(pos, spec.segs, f);
      const err = levelError(ch, spec, ground, hidden);
      if (!Number.isFinite(err)) break; // a coarser level only strays further
      lists.push(off(ground.concat(skirts)));
      errs.push(err);
    }
  }
  return { lists, start, end: start + ch.idx.length, err: Float32Array.from(errs), box, bounds };
}

/**
 * The coarsest level whose error, at `ppm` pixels per metre, stays under LOD_MAX_PX; `cur` is the
 * level drawn now (going coarser than it needs a margin).
 */
export function pickLevel(err: ArrayLike<number>, ppm: number, cur: number) {
  for (let l = err.length - 1; l > 0; l--) {
    if (err[l] * ppm < (l > cur ? LOD_MAX_PX * LOD_HYSTERESIS : LOD_MAX_PX)) return l;
  }
  return 0;
}

/** Metres across a merged group of near chunks. */
const NEAR_GROUP = 1024;

export function buildTerrain(track: Track, material: THREE.MeshStandardMaterial, detail = 1): TerrainBuild {
  const group = new THREE.Group();
  group.name = 'terrain';
  let minx = Infinity, maxx = -Infinity, minz = Infinity, maxz = -Infinity;
  for (let i = 0; i < track.n; i++) {
    minx = Math.min(minx, track.x[i]); maxx = Math.max(maxx, track.x[i]);
    minz = Math.min(minz, track.z[i]); maxz = Math.max(maxz, track.z[i]);
  }
  const sub: number[] = [];
  for (let i = 0; i < track.n; i += 8) sub.push(i);
  const distToRoute = (x: number, z: number) => {
    let best = Infinity;
    for (const i of sub) {
      const d = (track.x[i] - x) ** 2 + (track.z[i] - z) ** 2;
      if (d < best) best = d;
    }
    return Math.sqrt(best);
  };
  // ground the water hides all over (a lake bed, a sea floor) needs no fine grid: its edges are
  // still matched to the neighbours' by the skirts
  const sea = track.def.land.seaLevel;
  const submerged = (x0: number, z0: number, size: number) => {
    if (sea === null) return false;
    for (let a = 0; a <= 4; a++) for (let b = 0; b <= 4; b++) {
      if (track.def.land.height(x0 + (size * a) / 4, z0 + (size * b) / 4) > sea - 1.5) return false;
    }
    return true;
  };
  const NEAR = 128;
  const nearR = 820;
  const nx0 = Math.floor((minx - nearR) / NEAR), nx1 = Math.floor((maxx + nearR) / NEAR);
  const nz0 = Math.floor((minz - nearR) / NEAR), nz1 = Math.floor((maxz + nearR) / NEAR);
  const covered = new Set<number>();
  const specs: ChunkSpec[] = [];
  for (let gx = nx0; gx <= nx1; gx++) for (let gz = nz0; gz <= nz1; gz++) {
    const cx = (gx + 0.5) * NEAR, cz = (gz + 0.5) * NEAR;
    const d = distToRoute(cx, cz) - NEAR * 0.71;
    if (d > nearR) continue;
    covered.add(gx * 100003 + gz);
    // a gorge's sheer walls need fine cells wherever they are
    const gorge = track.def.land.fine(gx * NEAR, gz * NEAR, (gx + 1) * NEAR, (gz + 1) * NEAR);
    const carve = d < 70;
    const segs = gorge ? Math.round(44 * detail) : !carve && submerged(gx * NEAR, gz * NEAR, NEAR) ? 8 : d < 170 ? Math.round(32 * detail) : d < 480 ? 16 : 8;
    specs.push({ x0: gx * NEAR, z0: gz * NEAR, size: NEAR, segs: Math.max(8, segs), carve, hint: 0, far: false, gorge });
  }
  const nearCovered = (x: number, z: number) => covered.has(Math.floor(x / NEAR) * 100003 + Math.floor(z / NEAR));
  // far ring
  const FAR = 512, farR = 4200;
  const fx0 = Math.floor((minx - farR) / FAR), fx1 = Math.floor((maxx + farR) / FAR);
  const fz0 = Math.floor((minz - farR) / FAR), fz1 = Math.floor((maxz + farR) / FAR);
  for (let gx = fx0; gx <= fx1; gx++) for (let gz = fz0; gz <= fz1; gz++) {
    // skip far chunks fully covered by near chunks
    let allCovered = true;
    for (let a = 0; a < 4 && allCovered; a++) for (let b = 0; b < 4; b++) {
      if (!nearCovered(gx * FAR + a * NEAR + 1, gz * FAR + b * NEAR + 1)) { allCovered = false; break; }
    }
    if (allCovered) continue;
    // the outer half of the ring is only ever seen kilometres off, through the haze: 64 m cells
    const d = distToRoute((gx + 0.5) * FAR, (gz + 0.5) * FAR) - FAR * 0.71;
    const segs = d > 2200 || submerged(gx * FAR, gz * FAR, FAR) ? 8 : 16;
    specs.push({ x0: gx * FAR, z0: gz * FAR, size: FAR, segs, carve: false, hint: 0, far: true, gorge: false });
  }
  // Heights first, so each chunk knows its neighbours. A side shared with a built chunk on the same
  // grid and height function meets it vertex for vertex, so it needs no skirt: one there only showed
  // far off, as specks where it z-fought with the ground along the seam.
  const heights = specs.map((s) => chunkHeights(s, track, nearCovered));
  const at = new Map<string, number>();
  specs.forEach((s, k) => at.set(`${s.far ? 'f' : 'n'}${s.x0},${s.z0}`, k));
  const twin = (s: ChunkSpec, ox: number, oz: number) => {
    const k = at.get(`${s.far ? 'f' : 'n'}${s.x0 + ox * s.size},${s.z0 + oz * s.size}`);
    return k !== undefined && heights[k] !== null && specs[k].segs === s.segs && specs[k].carve === s.carve;
  };
  // build and merge: near chunks into 1024 m groups, far ones into 4096 m groups (each group leaves
  // out its chunks off screen itself, so larger groups save calls and cost no triangles)
  // the surf and the rock line are drawn around 0 m (terrain shader), the water at sea level
  const shore: [number, number] = [Math.min(0, sea ?? 0) - 2, Math.max(1.5, sea ?? 0) + 2];
  const groups = new Map<string, { pos: number[]; nor: number[]; col: number[]; knd: number[]; idx: number[]; count: number; lods: ChunkLod[] }>();
  for (let k = 0; k < specs.length; k++) {
    const s = specs[k], H = heights[k];
    if (!H) continue;
    const ch = buildChunk(s, H, track, [!twin(s, 0, -1), !twin(s, 1, 0), !twin(s, 0, 1), !twin(s, -1, 0)]);
    const key = s.far ? `f${Math.floor(s.x0 / 4096)},${Math.floor(s.z0 / 4096)}` : `n${Math.floor(s.x0 / NEAR_GROUP)},${Math.floor(s.z0 / NEAR_GROUP)}`;
    let g = groups.get(key);
    if (!g) groups.set(key, (g = { pos: [], nor: [], col: [], knd: [], idx: [], count: 0, lods: [] }));
    const base = g.count, start = g.idx.length;
    for (let i = 0; i < ch.pos.length; i++) { g.pos.push(ch.pos[i]); g.nor.push(ch.nor[i]); g.col.push(ch.col[i]); }
    for (let i = 0; i < ch.knd.length; i++) g.knd.push(ch.knd[i]);
    for (const k of ch.idx) g.idx.push(k + base);
    g.count += ch.count;
    g.lods.push(chunkLod(s, ch, base, start, s.far ? nearCovered : () => false, shore));
  }
  const lodGroups: LodGroup[] = [];
  for (const [key, g] of groups) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(g.pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(g.nor, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(g.col, 3));
    geo.setAttribute('aKind', new THREE.Float32BufferAttribute(g.knd, 3));
    const index = g.count > 65535 ? new THREE.Uint32BufferAttribute(g.idx, 1) : new THREE.Uint16BufferAttribute(g.idx, 1);
    index.setUsage(THREE.DynamicDrawUsage);
    geo.setIndex(index);
    const built = index.array.slice() as Uint16Array | Uint32Array;
    for (const c of g.lods) c.lists[0] = built.subarray(c.start, c.end);
    geo.computeBoundingSphere();
    geo.computeBoundingBox();
    const mesh = new THREE.Mesh(geo, material);
    mesh.name = key;
    mesh.receiveShadow = !key.startsWith('f');
    group.add(mesh);
    lodGroups.push({ geo, index, chunks: g.lods, level: new Uint8Array(g.lods.length) });
  }
  // Per frame, for the view's camera: each chunk out of the view is left out of its mesh's index
  // buffer (the terrain neither casts shadows nor shows in the sky's reflection bake, so the view
  // is the only one that draws it), and each one in it draws at the coarsest level whose error
  // stays under LOD_MAX_PX. A mesh's index buffer is only rewritten when one of its chunks changes.
  const frustum = new THREE.Frustum();
  const viewProj = new THREE.Matrix4();
  const fwd = new THREE.Vector3();
  const update = (camera: THREE.Camera, frameHeight: number) => {
    const lens = camera as THREE.PerspectiveCamera;
    // pixels a metre of error covers at a metre off: half the frame over the lens's half-height
    const k = lens.isPerspectiveCamera ? (frameHeight * 0.5 * lens.zoom) / Math.tan(THREE.MathUtils.degToRad(lens.fov) / 2) : Infinity;
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(viewProj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const cp = camera.position;
    camera.getWorldDirection(fwd);
    const fwdAt = cp.x * fwd.x + cp.y * fwd.y + cp.z * fwd.z;
    for (const g of lodGroups) {
      let first = -1;
      for (let c = 0; c < g.chunks.length; c++) {
        const ch = g.chunks[c], cur = g.level[c];
        let l = CULLED;
        if (frustum.intersectsBox(ch.bounds)) {
          // the box's nearest depth along the view: a vertical error shows no bigger than at that depth
          // anywhere across the frame (straight-line distance would understate it towards the frame's
          // edges): under half a pixel for level views; up to about 0.58 px in steep shots
          const b = ch.box;
          const depth = (b[0] + b[3]) * 0.5 * fwd.x + (b[1] + b[4]) * 0.5 * fwd.y + (b[2] + b[5]) * 0.5 * fwd.z - fwdAt
            - ((b[3] - b[0]) * Math.abs(fwd.x) + (b[4] - b[1]) * Math.abs(fwd.y) + (b[5] - b[2]) * Math.abs(fwd.z)) * 0.5;
          l = ch.err.length < 2 ? 0 : pickLevel(ch.err, k / Math.max(1e-3, depth), cur === CULLED ? 0 : cur);
        }
        if (l !== cur) { g.level[c] = l; if (first < 0) first = c; }
      }
      if (first < 0) continue;
      // the chunks before the first change keep their place: rewrite (and upload) from there on
      const arr = g.index.array as Uint16Array | Uint32Array;
      let n = 0, from = 0;
      for (let c = 0; c < g.chunks.length; c++) {
        if (c === first) from = n;
        if (g.level[c] === CULLED) continue;
        const list = g.chunks[c].lists[g.level[c]];
        if (c >= first) arr.set(list, n);
        n += list.length;
      }
      // queue the range without clearing earlier ones: a frame this mesh isn't drawn leaves its
      // range waiting, and three.js clears the list once it has uploaded them. A list that only got
      // shorter needs no upload: the draw range hides the tail.
      if (n > from) {
        g.index.addUpdateRange(from, n - from);
        g.index.needsUpdate = true;
      }
      g.geo.setDrawRange(0, n);
    }
  };
  return { group, material, nearCovered, update };
}
