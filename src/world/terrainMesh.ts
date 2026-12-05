// Terrain meshes around the active route: carved near chunks plus a coarse far ring.

import * as THREE from 'three';
import { naturalHeight, biomeAt, regionNoise, shoreZ, gorgeAtPoint, gorgeInRect } from './region';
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

const C = (hex: string) => new THREE.Color(hex);
const PAL = {
  sand: C('#c9b48c'), wetSand: C('#8f7d60'), shallow: C('#4fa3a0'), deep: C('#1d4a5e'),
  dryGrass: C('#a39a5c'), olive: C('#67713f'), green: C('#55703a'), forest: C('#3c4a2b'), needles: C('#5a4a33'),
  limestone: C('#b8a78f'), granite: C('#6e6c69'), alpine: C('#738448'), snow: C('#e9eef2'), dirt: C('#7d6a52'),
  cityGround: C('#6b6862'), moss: C('#4d5f2c'),
};
const tmp = new THREE.Color(), tmp2 = new THREE.Color();
/** What the ground is made of at the last colorFor() call: vegetation and rock, 0..1, and the
 *  rock's tone: 0 pale limestone, 1 grey granite, more for granite darkened by spray. */
const kind = { veg: 0, rock: 0, tone: 0 };

function colorFor(x: number, z: number, h: number, ny: number, roadDist: number, out: THREE.Color, inland: boolean) {
  const biome = biomeAt(x, z);
  const n = regionNoise(x, z, 0.012) * 0.5 + 0.5;
  kind.veg = 0; kind.rock = 0;
  // inland rock is granite (the coast's limestone gives way to it on the way into the forest)
  kind.tone = THREE.MathUtils.smoothstep(shoreZ(x) - z, 560, 760);
  if (h < -0.3) {
    out.copy(PAL.shallow).lerp(PAL.deep, THREE.MathUtils.smoothstep(-h, 0.5, 14));
    return out;
  }
  if (h < 2.2 && biome !== 'city') {
    out.copy(PAL.wetSand).lerp(PAL.sand, THREE.MathUtils.smoothstep(h, 0.1, 1.6));
    return out;
  }
  kind.veg = biome === 'city' ? 0.3 : 1;
  switch (biome) {
    case 'forest': out.copy(PAL.forest).lerp(PAL.needles, n * 0.6); break;
    case 'mountain': {
      out.copy(PAL.alpine).lerp(PAL.forest, n * 0.5);
      // the forest floor fades into alpine grass over 1700-1900 m inland, so the biome line isn't a seam;
      // only on the inland routes: the coast routes' far hills keep the colours they had
      const f = inland ? 1 - THREE.MathUtils.smoothstep(shoreZ(x) - z, 1700, 1900) : 0;
      if (f > 0) out.lerp(tmp2.copy(PAL.forest).lerp(PAL.needles, n * 0.6), f);
      break;
    }
    case 'city': out.copy(PAL.cityGround).lerp(PAL.olive, n * 0.3); break;
    case 'harbour': out.copy(PAL.olive).lerp(PAL.dryGrass, n); break;
    default: out.copy(PAL.dryGrass).lerp(PAL.olive, n * 0.8); break;
  }
  // rock on steep faces
  const rock = THREE.MathUtils.smoothstep(1 - ny, 0.22, 0.42);
  if (rock > 0) {
    tmp.copy(biome === 'mountain' || biome === 'forest' ? PAL.granite : PAL.limestone);
    tmp.multiplyScalar(0.85 + n * 0.3);
    out.lerp(tmp, rock);
  }
  kind.rock = rock;
  kind.veg *= 1 - rock;
  // a gorge: dark wet stone just above the water, stains where water runs down the walls, and
  // moss higher up. Stains and moss follow the gorge, so they hang straight down its walls.
  const gq = gorgeAtPoint(x, z);
  if (gq) {
    const above = h - gq.water;
    const wet = 1 - THREE.MathUtils.smoothstep(above, 0.8, 6);
    const k = gq.along / 7 + gq.side * 31;
    const stain = rock * THREE.MathUtils.smoothstep(regionNoise(k, 0, 1), 0.15, 0.55);
    out.multiplyScalar((1 - 0.45 * wet) * (1 - 0.3 * stain));
    kind.tone = Math.min(1.45, kind.tone + 0.4 * wet + 0.3 * stain);
    const moss = THREE.MathUtils.smoothstep(regionNoise(k * 0.6 + 11, above * 0.04, 1), 0.05, 0.5);
    out.lerp(PAL.moss, rock * moss * THREE.MathUtils.smoothstep(above, 9, 24) * 0.75);
  }
  if (h > 430) {
    const snow = THREE.MathUtils.smoothstep(h + n * 60, 430, 520) * (1 - rock * 0.6);
    out.lerp(PAL.snow, snow);
    kind.veg *= 1 - snow;
  }
  // worn verges near the road
  if (roadDist < 12) {
    out.lerp(tmp2.copy(PAL.dirt), (1 - roadDist / 12) * 0.55);
    kind.veg *= 0.4 + 0.6 * roadDist / 12;
  }
  return out;
}

interface ChunkSpec { x0: number; z0: number; size: number; segs: number; carve: boolean; hint: number; far: boolean }

export interface TerrainBuild {
  group: THREE.Group;
  material: THREE.MeshStandardMaterial;
  /** squared-distance coverage test for scenery and the far ring */
  nearCovered: (x: number, z: number) => boolean;
}

export function createTerrainMaterial() {
  const tex = getTextures();
  worldUniforms.uNoise.value = tex.noise;
  worldUniforms.uDetail.value = tex.detailNormal;
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, worldUniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aKind;\nvarying vec3 vWPos;\nvarying vec3 vWNor;\nvarying vec3 vKind;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvWNor = objectNormal;\nvKind = aKind;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform sampler2D uNoise; uniform sampler2D uDetail; uniform float uWet; uniform float uTime;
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
  c = mix(c, vec3(0.3, 0.235, 0.16) * (0.85 + nD.r * 0.3), bare);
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
  stone = mix(stone, diffuseColor.rgb, vKind.y * 0.45);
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
      h = naturalHeight(x, z);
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
  const inland = track.def.theme === 'forest' || track.def.theme === 'mountain';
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
    colorFor(x, z, h, ny, rd, c, inland);
    put(x, h, z, nx, ny, nz, c, kind.veg, kind.rock, kind.tone);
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
  for (let k = 0; k < ring.length; k++) {
    if (!skirt[Math.floor(k / (V - 1))]) continue; // the ring runs round the sides in turn, V - 1 cells each
    const a = ring[k], b = ring[(k + 1) % ring.length];
    const sa = skirtStart + k, sb = skirtStart + ((k + 1) % ring.length);
    idx.push(a, b, sa, b, sb, sa, a, sa, b, b, sa, sb); // both windings: skirts seen from either side
  }
  return { pos: pos.subarray(0, p * 3), nor: nor.subarray(0, p * 3), col: col.subarray(0, p * 3), knd: knd.subarray(0, p * 3), idx, count: p };
}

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
    const gorge = gorgeInRect(gx * NEAR, gz * NEAR, (gx + 1) * NEAR, (gz + 1) * NEAR);
    const segs = gorge ? Math.round(44 * detail) : d < 170 ? Math.round(32 * detail) : d < 480 ? 16 : 8;
    specs.push({ x0: gx * NEAR, z0: gz * NEAR, size: NEAR, segs: Math.max(8, segs), carve: d < 70, hint: 0, far: false });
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
    specs.push({ x0: gx * FAR, z0: gz * FAR, size: FAR, segs: 16, carve: false, hint: 0, far: true });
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
  // build and merge: near chunks into 512 m groups, far ones into 2048 m groups (a far chunk is
  // cheap, so drawing fewer, larger groups costs a few triangles off screen and saves calls)
  const groups = new Map<string, { pos: number[]; nor: number[]; col: number[]; knd: number[]; idx: number[]; count: number }>();
  for (let k = 0; k < specs.length; k++) {
    const s = specs[k], H = heights[k];
    if (!H) continue;
    const ch = buildChunk(s, H, track, [!twin(s, 0, -1), !twin(s, 1, 0), !twin(s, 0, 1), !twin(s, -1, 0)]);
    const key = s.far ? `f${Math.floor(s.x0 / 2048)},${Math.floor(s.z0 / 2048)}` : `n${Math.floor(s.x0 / 512)},${Math.floor(s.z0 / 512)}`;
    let g = groups.get(key);
    if (!g) groups.set(key, (g = { pos: [], nor: [], col: [], knd: [], idx: [], count: 0 }));
    const base = g.count;
    for (let i = 0; i < ch.pos.length; i++) { g.pos.push(ch.pos[i]); g.nor.push(ch.nor[i]); g.col.push(ch.col[i]); }
    for (let i = 0; i < ch.knd.length; i++) g.knd.push(ch.knd[i]);
    for (const k of ch.idx) g.idx.push(k + base);
    g.count += ch.count;
  }
  for (const [key, g] of groups) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(g.pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(g.nor, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(g.col, 3));
    geo.setAttribute('aKind', new THREE.Float32BufferAttribute(g.knd, 3));
    geo.setIndex(g.count > 65535 ? new THREE.Uint32BufferAttribute(g.idx, 1) : new THREE.Uint16BufferAttribute(g.idx, 1));
    geo.computeBoundingSphere();
    geo.computeBoundingBox();
    const mesh = new THREE.Mesh(geo, material);
    mesh.name = key;
    mesh.receiveShadow = !key.startsWith('f');
    group.add(mesh);
  }
  return { group, material, nearCovered };
}
