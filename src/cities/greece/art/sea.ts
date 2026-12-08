// The sea ring (CITY.md 10.3, ATMOSPHERE 5.4): one open ring of 360 quads round the camera at
// 0.94 of the far plane, drawn after the sky and before everything else, that carries the sea, the
// far islands and the sun's glitter path past the far plane. Its top edge is the true horizon, so
// the sun sets into the sea. A live crest table (per bearing: the land's highest elevation angle,
// the angle it rises out of the sea at, and its distance) is read from a 128 m grid of the land's
// height and recast from the camera 30 bearings a frame, never all 360 at once.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { fogShared, sunSideGLSL } from '../../../render/shaderChunks';
import { GR_U } from './material';

/** Bearings in the table and quads in the ring. */
export const SEA_COLUMNS = 360;
/** Bearings recast each frame (a full turn every 12 frames). */
export const RECAST_PER_FRAME = 30;
/** Grid spacing of the height table (m). */
export const CREST_CELL = 128;
/** Metres between a ray's samples (half a cell, so no cell is stepped over). */
export const RAY_STEP = 64;
/** How far the table reaches past the route and the rays reach from the camera (m). */
export const CREST_REACH = 6000;
/** The ring's radius as a share of the far plane. */
export const RING_AT = 0.94;
/** Where the rays start, as a share of the far plane: land nearer is real terrain, which draws
 *  over the ring wherever it stands, so the islands straddling the far plane stay whole. */
export const RAY_FROM = 0.5;
/** The ring's lower edge (rad below the horizon): under the water plane's far edge on every preset. */
const BOTTOM = (3 * Math.PI) / 180;
/** The sea's colour (the city's water, index.ts) and the far islands' rock (ATMOSPHERE 5.4). */
const WATER = '#0b4f7d', ROCK = '#3a3430';

/**
 * Per bearing k (bearing k degrees, atan2(dx, dz)): `crest`, the land's highest elevation angle
 * (rad), `base`, the angle where that land rises out of the sea, and `dist`, the crest's distance
 * (m). A bearing with no land has crest = base = 0 and dist = 0.
 */
export class CrestTable {
  readonly crest = new Float32Array(SEA_COLUMNS);
  readonly base = new Float32Array(SEA_COLUMNS);
  readonly dist = new Float32Array(SEA_COLUMNS);
  private x0: number; private z0: number; private nx: number; private nz: number;
  /** each grid cell's highest point: its corners, and inside it on a 43 m lattice near land */
  private peak: Float32Array;
  /** land.height calls the table took */
  readonly samples: number;
  /** how long the table took to build (ms) */
  readonly buildMs: number;

  constructor(height: (x: number, z: number) => number, box: { minx: number; maxx: number; minz: number; maxz: number }, reach = CREST_REACH) {
    const t0 = performance.now();
    const c = CREST_CELL;
    const x0 = (this.x0 = Math.floor((box.minx - reach) / c) * c);
    const z0 = (this.z0 = Math.floor((box.minz - reach) / c) * c);
    const nx = (this.nx = Math.ceil((box.maxx + reach - x0) / c));
    const nz = (this.nz = Math.ceil((box.maxz + reach - z0) / c));
    const corner = new Float32Array((nx + 1) * (nz + 1));
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) corner[j * (nx + 1) + i] = height(x0 + i * c, z0 + j * c);
    let samples = corner.length;
    // a 128 m lattice misses a narrow summit: cells with hills in them look inside too
    this.peak = new Float32Array(nx * nz);
    for (let j = 0; j < nz; j++) {
      for (let i = 0; i < nx; i++) {
        const k = j * (nx + 1) + i;
        let m = Math.max(corner[k], corner[k + 1], corner[k + nx + 1], corner[k + nx + 2]);
        if (m > 10) {
          for (let u = 1; u <= 2; u++) for (let v = 1; v <= 2; v++) m = Math.max(m, height(x0 + (i + u / 3) * c, z0 + (j + v / 3) * c));
          samples += 4;
        }
        this.peak[j * nx + i] = m;
      }
    }
    this.samples = samples;
    this.buildMs = performance.now() - t0;
  }

  /** The highest ground in the grid cell under (x, z); deep sea off the grid. */
  peakAt(x: number, z: number): number {
    const i = Math.floor((x - this.x0) / CREST_CELL), j = Math.floor((z - this.z0) / CREST_CELL);
    if (i < 0 || j < 0 || i >= this.nx || j >= this.nz) return -50;
    return this.peak[j * this.nx + i];
  }

  /** Recasts bearing k from the eye at (x, y, z), from `from` metres out to CREST_REACH. */
  cast(k: number, x: number, y: number, z: number, from: number, reach = CREST_REACH): void {
    const b = (k * Math.PI) / 180, sx = Math.sin(b), sz = Math.cos(b);
    let crest = -Infinity, first = 0, dist = 0;
    for (let r = from; r <= reach; r += RAY_STEP) {
      const h = this.peakAt(x + sx * r, z + sz * r);
      if (h <= 0) continue;
      if (!first) first = r;
      const a = Math.atan2(h - y, r);
      if (a > crest) { crest = a; dist = r; }
    }
    if (!first) { this.crest[k] = 0; this.base[k] = 0; this.dist[k] = 0; return; }
    this.crest[k] = crest;
    this.base[k] = Math.atan2(-y, first);
    this.dist[k] = dist;
  }

  /** Every bearing at once (load time and tests only: frames recast RECAST_PER_FRAME). */
  castAll(x: number, y: number, z: number, from: number, reach = CREST_REACH): void {
    for (let k = 0; k < SEA_COLUMNS; k++) this.cast(k, x, y, z, from, reach);
  }
}

const vert = /* glsl */ `
attribute float aRow;
attribute vec3 aCrest;
uniform float uR;
varying vec3 vDir;
varying vec3 vCrest;
void main() {
  float top = max(aCrest.x, 0.0) + 0.003;
  float el = mix(-${BOTTOM.toFixed(5)}, top, aRow);
  vec3 d = vec3(position.x, tan(el), position.z) * uR;
  vDir = d;
  vCrest = aCrest;
  gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + d, 1.0);
}`;

const frag = /* glsl */ `
uniform vec3 uSunDir, uMoonDir, uSunColor, uWater, uRock, uSky, uFogColor;
uniform float uSunI, uEnv, uFogD, uSeaDist, uStars;
uniform vec3 dwFogSun;
uniform vec4 dwSunView;
uniform vec3 dwSunGlow;
varying vec3 vDir;
varying vec3 vCrest;
${sunSideGLSL}
float fogAt(float d, float y) {
  float h = exp(-max(y - 2.0, 0.0) * 0.012);
  return 1.0 - exp(-uFogD * uFogD * d * d * mix(0.3, 1.25, h));
}
float azGap(vec3 a, vec3 b) {
  float d = atan(a.x, a.z) - atan(b.x, b.z);
  return abs(mod(d + 3.14159265, 6.28318531) - 3.14159265);
}
void main() {
  vec3 dir = normalize(vDir);
  float el = asin(clamp(dir.y, -1.0, 1.0));
  if (el > max(vCrest.x, 0.0)) discard;
  vec3 fogc = mix(uFogColor, dwFogSun, dwSunSide(dir, dwSunView.xyz)) + dwSunGlow * pow(max(dot(dir, dwSunView.xyz), 0.0), 8.0);
  vec3 col;
  if (vCrest.z > 1.0 && el >= vCrest.y && el <= vCrest.x) {
    // an island: dark rock, lit on the side that faces the sun, as hazy as the terrain would be
    vec2 sh = normalize(uSunDir.xz + vec2(1e-5, 0.0));
    float lit = max(dot(-normalize(dir.xz + vec2(1e-5, 0.0)), sh), 0.0) * smoothstep(-0.02, 0.12, uSunDir.y);
    col = uRock * (uSky * uEnv * 0.55 + uSunColor * uSunI * (0.08 + 0.6 * lit) * 0.3183);
    col += uRock * vec3(0.55, 0.65, 1.0) * uStars * 0.04;
    col = mix(col, fogc, fogAt(vCrest.z, cameraPosition.y + vCrest.z * tan(el)));
  } else {
    // the sea: its colour under the sky, the haze of the far plane, and the glitter under the sun
    col = uWater * uSky * uEnv * 0.6;
    col = mix(col, fogc, fogAt(uSeaDist, 0.0));
    float g = azGap(dir, uSunDir) / 0.035;
    col += uSunColor * uSunI * 0.35 * exp(-g * g) * smoothstep(-0.02, 0.03, uSunDir.y);
    float m = azGap(dir, uMoonDir) / 0.035;
    col += vec3(0.27, 0.38, 1.0) * 0.05 * exp(-m * m) * smoothstep(-0.02, 0.05, uMoonDir.y) * uStars;
  }
  gl_FragColor = vec4(col, 1.0);
}`;

const lin = (hex: string) => new THREE.Color(hex);

export function seaRing(track: Track, ctx: ExtrasContext): CityExtra {
  void ctx;
  let minx = Infinity, maxx = -Infinity, minz = Infinity, maxz = -Infinity;
  for (let i = 0; i < track.n; i++) {
    minx = Math.min(minx, track.x[i]); maxx = Math.max(maxx, track.x[i]);
    minz = Math.min(minz, track.z[i]); maxz = Math.max(maxz, track.z[i]);
  }
  const table = new CrestTable(track.def.land.height, { minx, maxx, minz, maxz });
  // the ring: 361 bearings (the last closes it) x 2 rows, 360 quads
  const cols = SEA_COLUMNS + 1;
  const pos = new Float32Array(cols * 2 * 3), row = new Float32Array(cols * 2), crest = new Float32Array(cols * 2 * 3);
  const index: number[] = [];
  for (let k = 0; k < cols; k++) {
    const b = ((k % SEA_COLUMNS) * Math.PI) / 180;
    for (let r = 0; r < 2; r++) {
      const v = k * 2 + r;
      pos[v * 3] = Math.sin(b); pos[v * 3 + 2] = Math.cos(b);
      row[v] = r;
    }
    if (k < SEA_COLUMNS) {
      const a = k * 2, c = a + 2;
      index.push(a, c, a + 1, a + 1, c, c + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aRow', new THREE.BufferAttribute(row, 1));
  const crestAttr = new THREE.BufferAttribute(crest, 3);
  crestAttr.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('aCrest', crestAttr);
  geo.setIndex(index);
  const uniforms = {
    uR: { value: 3000 },
    uSunDir: { value: new THREE.Vector3(0, 1, 0) },
    uMoonDir: { value: new THREE.Vector3(0, -1, 0) },
    uSunColor: { value: new THREE.Color() },
    uWater: { value: lin(WATER) },
    uRock: { value: lin(ROCK) },
    uSky: { value: new THREE.Color() },
    uFogColor: { value: new THREE.Color() },
    uSunI: { value: 1 },
    uEnv: { value: 1 },
    uFogD: { value: 0.0003 },
    uSeaDist: { value: 3000 },
    uStars: { value: 0 },
    dwFogSun: { value: fogShared.sunSide },
    dwSunView: { value: fogShared.sunView },
    dwSunGlow: { value: fogShared.sunGlow },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms, vertexShader: vert, fragmentShader: frag, side: THREE.DoubleSide,
    depthWrite: false, depthTest: true, fog: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'greece-sea-ring';
  mesh.renderOrder = -8;
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;

  const put = (col: number, k: number) => {
    for (let r = 0; r < 2; r++) {
      const v = (col * 2 + r) * 3;
      crest[v] = table.crest[k]; crest[v + 1] = table.base[k]; crest[v + 2] = table.dist[k];
    }
  };
  // bearing 0 is both the ring's first column and its closing one
  const write = (k: number) => {
    put(k, k);
    if (k === 0) put(SEA_COLUMNS, 0);
  };
  // at load: the whole table from the start line (later frames recast it a slice at a time)
  const i0 = track.startIndex;
  table.castAll(track.x[i0], track.y[i0] + 3, track.z[i0], RAY_FROM * 3600);
  for (let k = 0; k < SEA_COLUMNS; k++) write(k);
  let cursor = 0, rush = 0, lx = track.x[i0], lz = track.z[i0];

  return {
    object: mesh,
    update(time, atm, camera) {
      GR_U.uLights.value = atm.lights;
      GR_U.uTime.value = time;
      const far = (camera as THREE.PerspectiveCamera).far ?? 3600;
      const p = camera.position;
      // a camera cut: catch up three times as fast for a few frames (still never a whole turn)
      if (Math.hypot(p.x - lx, p.z - lz) > 150) rush = 4;
      lx = p.x; lz = p.z;
      const per = rush > 0 ? RECAST_PER_FRAME * 3 : RECAST_PER_FRAME;
      if (rush > 0) rush--;
      for (let j = 0; j < per; j++) {
        table.cast(cursor, p.x, p.y, p.z, RAY_FROM * far);
        write(cursor);
        cursor = (cursor + 1) % SEA_COLUMNS;
      }
      crestAttr.needsUpdate = true;
      const u = uniforms;
      u.uR.value = RING_AT * far;
      u.uSeaDist.value = RING_AT * far;
      u.uSunDir.value.copy(atm.sunDir);
      u.uMoonDir.value.copy(atm.moonDir);
      u.uSunColor.value.copy(atm.sunColor);
      u.uSunI.value = atm.sunIntensity;
      u.uEnv.value = atm.envIntensity;
      const sky = u.uSky.value, z = atm.zenith;
      sky.copy(atm.horizon).add(atm.away).multiplyScalar(0.35);
      sky.r += z.r * 0.3; sky.g += z.g * 0.3; sky.b += z.b * 0.3;
      u.uFogColor.value.copy(atm.fogColor);
      u.uFogD.value = atm.fogDensity;
      u.uStars.value = atm.stars;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}
