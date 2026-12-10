// Life and light (CITY.md §11.5-11.10; ATMOSPHERE 7.3, 8.1, 8.2, 8.4-8.6, 9.1): six extras, one draw
// each on Medium (at most 5 in any view, +1 mist at dawn on the loop).
//
//   wildwest-tumbleweeds  one InstancedMesh (6 / 12 / 24 / 32 by preset, 160 triangles each) rolling with
//                         the wind in LAYOUT 4.7's lanes; the only per-frame buffer work in this file is
//                         their ≤ 32 matrices. A weed within reach of the focus car (E6′) hides for 4 s and
//                         leaves a dust puff. The scripted Main Street crossing runs once the camera is on
//                         the grid. Shadows on High and up.
//   wildwest-puffs        one instanced draw of soft camera-facing quads, simulated in the vertex shader
//                         from static attributes and uniforms: the Sundown Mail's steam (mailState(), a
//                         32-slot uniform ring), the forge, five chimneys, the idling engine and the campfires, the dust devils (off on Low)
//                         and the tumbleweeds' hit puffs (a 4-slot ring). W12's backlight is in the shader.
//                         Puffs within 10 m of a glide line, above it, are culled (the glide is never fogged).
//   wildwest-halos        one additive instanced draw, a quad per cityLights(track) entry, sized and flickered
//                         per §8.5; hidden while atm.lights < 0.05 (nothing by day) and not built on Low.
//   wildwest-motes        (Tier 1b) one premultiplied Points draw: the gorge's cotton, sun motes, moths at the
//                         nearest lit lamps, embers, the water tower's drips and the tumbleweeds' twig bits.
//   wildwest-birds        (Tier 1b) one instanced draw of 8-triangle birds flown and flapped in the vertex
//                         shader: vultures on three thermals, two ravens, the gorge's swallows (bats: Tier 2).
//   wildwest-mist         (Tier 1b, loop only) six soft sheets in Rattlesnake Gully and over Boot Hill while
//                         the dawn haze lasts.
//   The motes and the birds are culled in their shaders out of every glide lane and ramp flight zone
//   (keepOuts()); per frame they and the mist change only uniforms.
//
// Every texture is a DataTexture computed here (no canvas), so the whole file builds in Node tests.
import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import type { Atmosphere } from '../../../render/tod';
import type { QualityName } from '../../../core/save';
import { cityLights, HALO, type Light, type LightKind } from '../lights';
import { PLACE } from '../places';
import { PORTALS } from '../routes';
import { mailState, idlerSteam } from './rail';
import { hash3, vnoise } from './geo';
import { GORGE, GULLY } from '../terrain';
import { rampFlightZones } from '../../../world/placements';

// ---------------------------------------------------------------- shared

const SPRINT = 'wildwest-sundown';
const LOOP = 'wildwest-goldspur';

/** Everything loose drifts toward compass 70° (LAYOUT 4.7) at about 5 m/s. Compass = atan2(dx, −dz). */
export const WIND_TO_DEG = 70;
export const WIND_SPEED = 5;
const WX = Math.sin((WIND_TO_DEG * Math.PI) / 180);
const WZ = -Math.cos((WIND_TO_DEG * Math.PI) / 180);

export const TUMBLE_COUNT: Record<QualityName, number> = { low: 6, medium: 12, high: 24, ultra: 32 };
export const PUFF_MAX: Record<QualityName, number> = { low: 250, medium: 500, high: 600, ultra: 800 };
export const STEAM_SLOTS = 32;
export const HIT_SLOTS = 4;
const HIT_SPRITES = 3;

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** A glide line, lip to target (from track.gates). */
interface Glide { ax: number; ay: number; az: number; bx: number; by: number; bz: number }
const glides = (track: Track): Glide[] =>
  track.gates.map((g) => ({ ax: g.start[0], ay: g.start[1], az: g.start[2], bx: g.target[0], by: g.target[1], bz: g.target[2] }));

/** Horizontal distance from (x, z) to a glide line. */
function glideDist(g: Glide, x: number, z: number) {
  const dx = g.bx - g.ax, dz = g.bz - g.az;
  const t = Math.min(1, Math.max(0, ((x - g.ax) * dx + (z - g.az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - g.ax - dx * t, z - g.az - dz * t);
}

/** The alpha-test cut of the tumbleweeds' material (0..255 in the texture). */
const TWIG_CUT = 0.4 * 255;

const TENT = [1 / 8, 3 / 8, 3 / 8, 1 / 8];

/** The share of the twig texture's texels that pass the cut, at every mip level (L9). */
export const TWIG_COVER = 0.3;

/** Scale a mip's alpha so `share` of its texels pass the alpha test: averaged twigs would otherwise fade
 *  below the cut and vanish with distance (or, kept at their max, clot into a solid shell). */
function holdCover(out: Uint8Array, share: number) {
  const n = out.length / 4, a = new Uint8Array(n);
  for (let i = 0; i < n; i++) a[i] = out[i * 4 + 3];
  a.sort();
  // the cut goes at the alpha that lets through the count nearest the share (ties pass together)
  const want = n * share, passing = (v: number) => n - a.findIndex((x) => x >= v);
  let at = a[Math.max(0, Math.min(n - 1, n - Math.round(want)))];
  const above = a.find((x) => x > at);
  if (above !== undefined && Math.abs(passing(above) - want) < Math.abs(passing(at) - want)) at = above;
  if (at <= 0) return;
  const k = TWIG_CUT / at;
  for (let i = 0; i < n; i++) out[i * 4 + 3] = Math.min(255, Math.ceil(out[i * 4 + 3] * k - 1e-3));
}

/** A white-on-transparent RGBA DataTexture with a mip chain built here: each texel's alpha averages its
 *  four parents, and 'cover' then rescales the level so thin strokes survive at a distance. */
function dataTexture(size: number, px: Uint8Array, reduce: 'avg' | 'cover'): THREE.DataTexture {
  const tex = new THREE.DataTexture(px, size, size, THREE.RGBAFormat);
  const mips: { data: Uint8Array; width: number; height: number }[] = [{ data: px, width: size, height: size }];
  let prev = px, s = size;
  while (s > 1) {
    const n = s >> 1, out = new Uint8Array(n * n * 4);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      let sum = 0;
      if (reduce === 'avg') {
        for (let k = 0; k < 4; k++) sum += prev[(((y * 2 + (k >> 1)) * s) + x * 2 + (k & 1)) * 4 + 3] / 4;
      } else {
        // a 4 × 4 tent over the wrapped parent: finer steps than a box, so the cut can be placed
        for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
          const py = (y * 2 - 1 + j + s) % s, px2 = (x * 2 - 1 + i + s) % s;
          sum += prev[(py * s + px2) * 4 + 3] * TENT[i] * TENT[j];
        }
      }
      const o = (y * n + x) * 4;
      out[o] = out[o + 1] = out[o + 2] = 255;
      out[o + 3] = sum;
    }
    if (reduce === 'cover') holdCover(out, TWIG_COVER);
    mips.push({ data: out, width: n, height: n });
    prev = out; s = n;
  }
  tex.mipmaps = mips as unknown as THREE.DataTexture['mipmaps'];
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

/** A soft round sprite, 64²: `lumpy` breaks the disc into billows (puffs); otherwise a halo's glow. */
function softTexture(lumpy: boolean) {
  const S = 64, px = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = (x + 0.5) / S * 2 - 1, v = (y + 0.5) / S * 2 - 1;
    const r = Math.hypot(u, v);
    let a: number;
    if (lumpy) {
      // a dense middle with billowy edges, so a few overlapping puffs read as a plume
      const n = 0.5 + 0.5 * vnoise(u * 3.1 + 7, v * 3.1 + 3, 1.7);
      a = smooth(1, 0.3, r * (0.88 + 0.3 * (1 - n))) * (0.75 + 0.25 * n);
    } else {
      // a hot core and a long soft skirt
      a = Math.max(0, 1 - r) ** 2 * 0.75 + Math.max(0, 1 - r * 3.2) ** 2 * 0.25;
    }
    const o = (y * S + x) * 4;
    px[o] = px[o + 1] = px[o + 2] = 255;
    px[o + 3] = Math.round(Math.min(1, a) * 255);
  }
  const tex = dataTexture(S, px, 'avg');
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/** The camera-facing quad all sprites share (1 × 1, centred). */
function quadGeometry(n: number) {
  const geo = new THREE.InstancedBufferGeometry();
  const quad = new THREE.PlaneGeometry(1, 1);
  geo.index = quad.index;
  geo.setAttribute('position', quad.getAttribute('position'));
  geo.setAttribute('uv', quad.getAttribute('uv'));
  geo.instanceCount = n;
  return geo;
}

const camPos = new THREE.Vector3();

// ---------------------------------------------------------------- tumbleweeds (§11.8)

/** A lane: weeds leave from a point on the spawn line a→b and roll `len` metres along `dir`
 *  (with the wind across a road, along the road where it runs within 45° of the wind). */
export interface Lane {
  id: string;
  a: [number, number];
  b: [number, number];
  dir: [number, number];
  len: number;
  /** share of the route's weeds */
  share: number;
  /** side-to-side weave (m) for the lanes that run along a road */
  weave: number;
}

const along = (x0: number, z0: number, x1: number, z1: number): [number, number] => {
  const l = Math.hypot(x1 - x0, z1 - z0);
  return [(x1 - x0) / l, (z1 - z0) / l];
};

/** LAYOUT 4.7's four lanes, per route. */
export function lanes(routeId: string): Lane[] {
  const wind: [number, number] = [WX, WZ];
  // Main Street (x 0): rolled off the saloon side's boardwalk, across the street to the hotel side
  const main: Lane = { id: 'main', a: [-17, 76], b: [-17, -70], dir: wind, len: 34 / WX, share: 0.5, weave: 0 };
  if (routeId === SPRINT) return [
    main,
    // the Rail Run, x −450 to −150: the road runs 20° off the wind, so they roll along it, east
    { id: 'railrun', a: [-450, -178], b: [-450, -160], dir: along(-450, -169, -150, -162), len: 300, share: 0.25, weave: 2 },
    // the Lake Road and the run-off's first straight, east
    { id: 'lake', a: [-3380, -560], b: [-3380, -542], dir: [1, 0], len: 390, share: 0.25, weave: 2.5 },
  ];
  if (routeId === LOOP) return [
    main,
    // the Chute Straight (x −342 to −352, heading south): across it from the west
    { id: 'chute', a: [-359, -60], b: [-369, 150], dir: wind, len: 34 / WX, share: 0.3, weave: 0 },
    // the Rail Run's town end, x −262 to −150
    { id: 'railrun', a: [-262, -173], b: [-262, -155], dir: along(-262, -164, -150, -162), len: 112, share: 0.2, weave: 2 },
  ];
  return [];
}

/** How many weeds each lane gets out of n (the remainder goes to Main Street, the first lane). */
export function laneCounts(ls: Lane[], n: number): number[] {
  const c = ls.map((l) => Math.floor(n * l.share));
  if (c.length) c[0] += n - c.reduce((a, b) => a + b, 0);
  return c;
}

/** The ground under a lane (road surface on the road), sampled once at build on a 2 m grid. */
class LaneGround {
  x0: number; z0: number; nx: number; nz: number;
  data: Float32Array;
  static readonly CELL = 2;
  constructor(track: Track, lane: Lane) {
    const pts = [lane.a, lane.b, [lane.a[0] + lane.dir[0] * lane.len, lane.a[1] + lane.dir[1] * lane.len],
      [lane.b[0] + lane.dir[0] * lane.len, lane.b[1] + lane.dir[1] * lane.len]];
    const m = lane.weave + 4;
    const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]);
    this.x0 = Math.min(...xs) - m; this.z0 = Math.min(...zs) - m;
    this.nx = Math.ceil((Math.max(...xs) + m - this.x0) / LaneGround.CELL) + 1;
    this.nz = Math.ceil((Math.max(...zs) + m - this.z0) / LaneGround.CELL) + 1;
    this.data = new Float32Array(this.nx * this.nz);
    const hit = { y: 0, nx: 0, ny: 1, nz: 0, surface: 'asphalt' as const, onRoad: true, index: 0, lat: 0 };
    let hint = -1;
    for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++) {
      const x = this.x0 + i * LaneGround.CELL, z = this.z0 + j * LaneGround.CELL;
      if (hint < 0 || (i === 0)) hint = track.nearestGlobal(x, z);
      const g = track.ground(x, z, hint, hit as never);
      hint = g.index;
      this.data[j * this.nx + i] = g.y;
    }
  }
  at(x: number, z: number) {
    const fx = Math.min(this.nx - 1.001, Math.max(0, (x - this.x0) / LaneGround.CELL));
    const fz = Math.min(this.nz - 1.001, Math.max(0, (z - this.z0) / LaneGround.CELL));
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, d = this.data, n = this.nx;
    const a = d[j * n + i] + (d[j * n + i + 1] - d[j * n + i]) * u;
    const b = d[(j + 1) * n + i] + (d[(j + 1) * n + i + 1] - d[(j + 1) * n + i]) * u;
    return a + (b - a) * v;
  }
}

/** One tumbleweed's shape: a lumpy twig shell around a small dark core, 160 triangles, 0.96 m across at
 *  scale 1 (ATMOSPHERE 8.1). The shell's UVs are spherical over the twig texture (two tiles round, with
 *  the seam's triangles carried onto the next tile); the core's all point at the texture's solid block,
 *  so one alpha-tested material serves both. Normals are the sphere's own directions, so the ball shades
 *  round rather than as facets. */
export function tumbleweedGeometry(): THREE.BufferGeometry {
  const part = (sx: number, sy: number, sz: number, lump: number, colour: string, core: boolean, seed: number) => {
    const g = new THREE.IcosahedronGeometry(1, 1); // 80 triangles, not indexed
    const p = g.getAttribute('position') as THREE.BufferAttribute;
    const nr = g.getAttribute('normal') as THREE.BufferAttribute;
    const uv = g.getAttribute('uv') as THREE.BufferAttribute;
    const col = new Float32Array(p.count * 3);
    const c = new THREE.Color(colour);
    const u = [0, 0, 0], pole = [false, false, false];
    for (let t = 0; t < p.count; t += 3) {
      for (let k = 0; k < 3; k++) {
        const i = t + k, x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const l = Math.hypot(x, y, z);
        nr.setXYZ(i, x / l, y / l, z / l);
        const kk = 1 + lump * vnoise(x * 1.7 + seed, y * 1.7, z * 1.7 - seed);
        p.setXYZ(i, x * sx * kk, y * sy * kk, z * sz * kk);
        pole[k] = Math.hypot(x, z) < 1e-6 * l;
        u[k] = (Math.atan2(z, x) / (2 * Math.PI) + 0.5) * 2;
        uv.setY(i, (Math.asin(Math.max(-1, Math.min(1, y / l))) / Math.PI + 0.5) * 1.5);
        col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
      }
      // a triangle across the seam (u runs 0..2) takes its low side onto the next tile
      let lo = Infinity, hi = -Infinity;
      for (let k = 0; k < 3; k++) if (!pole[k]) { lo = Math.min(lo, u[k]); hi = Math.max(hi, u[k]); }
      if (hi - lo > 1) for (let k = 0; k < 3; k++) if (!pole[k] && u[k] < 1) u[k] += 2;
      let mean = 0, m = 0;
      for (let k = 0; k < 3; k++) if (!pole[k]) { mean += u[k]; m++; }
      for (let k = 0; k < 3; k++) {
        if (pole[k]) u[k] = m ? mean / m : 0;
        if (core) uv.setXY(t + k, 0.045, 0.045);
        else uv.setX(t + k, u[k]);
      }
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return g;
  };
  const shell = part(0.55, 0.5, 0.55, 0.25, '#b89a6e', false, 3.1);
  // the core: at most 0.25 m from the centre, darker than the twigs, so it reads as shade inside the ball
  const core = part(0.2, 0.18, 0.2, 0.2, '#5c4630', true, 9.7);
  const out = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'uv', 'color']) {
    const a = shell.getAttribute(name) as THREE.BufferAttribute, b = core.getAttribute(name) as THREE.BufferAttribute;
    const arr = new Float32Array(a.array.length + b.array.length);
    arr.set(a.array as Float32Array); arr.set(b.array as Float32Array, a.array.length);
    out.setAttribute(name, new THREE.BufferAttribute(arr, a.itemSize));
  }
  shell.dispose(); core.dispose();
  out.computeBoundingSphere();
  return out;
}

/** The twig texture: 68 one-pixel strokes, white on transparent, and a solid 6 × 6 block in one corner. */
export function twigTexture() {
  const S = 64, px = new Uint8Array(S * S * 4);
  const plot = (x: number, y: number) => {
    const o = ((((y % S) + S) % S) * S + (((x % S) + S) % S)) * 4;
    px[o] = px[o + 1] = px[o + 2] = 255; px[o + 3] = 255;
  };
  for (let s = 0; s < 68; s++) {
    const x0 = hash3(s, 1, 2) * S, y0 = hash3(s, 3, 4) * S;
    const ang = hash3(s, 5, 6) * Math.PI * 2, len = 8 + hash3(s, 7, 8) * 22;
    const steps = Math.ceil(len);
    // a gentle curve, like a dry stem
    const bend = (hash3(s, 9, 10) - 0.5) * 0.06;
    let x = x0, y = y0, a = ang;
    for (let k = 0; k < steps; k++) { plot(Math.round(x), Math.round(y)); x += Math.cos(a); y += Math.sin(a); a += bend; }
  }
  for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) plot(x, y);
  return dataTexture(S, px, 'cover');
}

/** Shared between the tumbleweeds (which write it) and the puffs (whose shader reads it). */
interface HitRing { slots: THREE.Vector4[]; next: number }

/** The hit reach: within 1.2 m of the car's body (ATMOSPHERE 8.1); `focus` is the car's centre. */
export const HIT_REACH = 1.2 + 1.0;
/** How long a hit weed stays hidden (s). */
export const HIT_HIDE = 4;
/** Weeds keep this far (horizontally) from a glide line. */
export const GLIDE_CLEAR = 12;

export class Tumbleweeds {
  readonly mesh: THREE.InstancedMesh;
  readonly count: number;
  readonly lanes: Lane[];
  private grounds: LaneGround[];
  private lane: Uint8Array;
  private speed: Float32Array;
  private scale: Float32Array;
  private hop: Float32Array;
  private offset: Float32Array;
  private seed: Float32Array;
  private spin: THREE.Quaternion[];
  private hiddenUntil: Float32Array;
  private glides: Glide[];
  /** this frame's centres and radii (for tests and the hit check) */
  readonly px: Float32Array; readonly py: Float32Array; readonly pz: Float32Array; readonly shown: Uint8Array;
  private lastTime = -Infinity;
  // the scripted Main Street crossing at "3" (LAYOUT 5.1)
  private grid: [number, number];
  private scriptAt = -1;
  private scriptDone = false;
  private scriptCycle = -1;
  readonly scripted: number;
  private hiPreset: boolean;
  private tex: THREE.DataTexture;
  // per-frame scratch
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private qr = new THREE.Quaternion();
  private v = new THREE.Vector3();
  private s = new THREE.Vector3();
  private axis = new THREE.Vector3();

  constructor(track: Track, preset: QualityName, shadows: boolean, private hits: HitRing) {
    this.lanes = lanes(track.def.id);
    const counts = laneCounts(this.lanes, this.lanes.length ? TUMBLE_COUNT[preset] : 0);
    this.count = counts.reduce((a, b) => a + b, 0);
    this.grounds = this.lanes.map((l) => new LaneGround(track, l));
    this.glides = glides(track);
    const n = this.count;
    this.lane = new Uint8Array(n);
    this.speed = new Float32Array(n); this.scale = new Float32Array(n); this.hop = new Float32Array(n);
    this.offset = new Float32Array(n); this.seed = new Float32Array(n); this.hiddenUntil = new Float32Array(n).fill(-1);
    this.px = new Float32Array(n); this.py = new Float32Array(n); this.pz = new Float32Array(n); this.shown = new Uint8Array(n);
    this.spin = [];
    let k = 0;
    counts.forEach((c, li) => {
      for (let j = 0; j < c; j++, k++) {
        const h = (a: number) => hash3(k + 1, li + 1, a);
        this.lane[k] = li;
        this.speed[k] = WIND_SPEED * (0.6 + 0.4 * h(1));
        this.scale[k] = 0.7 + 0.6 * h(2);
        this.hop[k] = 0.6 + 0.5 * h(3);
        const period = this.lanes[li].len / this.speed[k];
        this.offset[k] = (j / c + 0.35 * h(4)) * period;
        this.seed[k] = h(5) * 100;
        this.spin.push(new THREE.Quaternion().setFromEuler(new THREE.Euler(h(6) * 6.3, h(7) * 6.3, h(8) * 6.3)));
      }
    });
    this.scripted = this.lanes[0]?.id === 'main' && counts[0] > 0 ? 0 : -1;
    const si = track.startIndex;
    this.grid = [track.x[si], track.z[si]];
    this.tex = twigTexture();
    const mat = new THREE.MeshLambertMaterial({ map: this.tex, vertexColors: true, alphaTest: 0.4, side: THREE.DoubleSide });
    this.mesh = new THREE.InstancedMesh(tumbleweedGeometry(), mat, Math.max(1, n));
    this.mesh.count = n;
    this.mesh.name = 'wildwest-tumbleweeds';
    this.mesh.frustumCulled = false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.hiPreset = preset === 'high' || preset === 'ultra';
    this.setShadows(shadows);
    this.mesh.visible = n > 0;
    for (let i = 0; i < n; i++) this.mesh.setMatrixAt(i, this.m.makeScale(0, 0, 0));
  }

  setShadows(on: boolean) {
    this.mesh.castShadow = on && this.hiPreset;
  }

  /** Where weed k is at `time` (its centre into px/py/pz; shown 0 when it's off its lane). */
  private place(k: number, time: number) {
    const lane = this.lanes[this.lane[k]], ground = this.grounds[this.lane[k]];
    const v = this.speed[k], r = 0.48 * this.scale[k];
    const period = lane.len / v;
    const t = time + this.offset[k];
    const cycle = Math.floor(t / period);
    let d = (t - cycle * period) * v;
    let x: number, z: number;
    const dx = lane.dir[0], dz = lane.dir[1];
    let grow = Math.min(smooth(0, 1.5, d), 1 - smooth(lane.len - 1.5, lane.len, d));
    // the scripted crossing: off the saloon's boardwalk, 12 m ahead of the pole car, west to east
    if (k === this.scripted && this.scriptAt >= 0 && !this.scriptDone) {
      const st = time - this.scriptAt;
      const len = lane.len;
      if (st >= 0 && st * v <= len) {
        d = st * v;
        const z0 = this.grid[1] - 12 - lane.dir[1] * (17 / WX);
        x = -17 + dx * d; z = z0 + dz * d;
        grow = Math.min(smooth(0, 1.5, d), 1 - smooth(len - 1.5, len, d));
        return this.finish(k, time, x, z, dx, dz, d, r, ground, grow);
      }
      if (st * v > len) { this.scriptDone = true; this.scriptCycle = cycle; }
    }
    if (k === this.scripted && this.scriptCycle === cycle) grow = 0; // rests until its next roll
    const b = hash3(this.seed[k], cycle, 0.5);
    x = lane.a[0] + (lane.b[0] - lane.a[0]) * b + dx * d;
    z = lane.a[1] + (lane.b[1] - lane.a[1]) * b + dz * d;
    if (lane.weave) {
      const w = lane.weave * Math.sin(d / 9 + this.seed[k]);
      x += -dz * w; z += dx * w;
    }
    return this.finish(k, time, x, z, dx, dz, d, r, ground, grow);
  }

  private finish(k: number, time: number, x: number, z: number, dx: number, dz: number, d: number, r: number,
    ground: LaneGround, grow: number) {
    const p = this.hop[k];
    const hu = time / p, j = Math.floor(hu), u = hu - j;
    const hopH = (0.3 + 0.9 * hash3(this.seed[k], j, 1.5)) * 4 * u * (1 - u);
    this.px[k] = x; this.pz[k] = z;
    this.py[k] = ground.at(x, z) + r * 0.92 * grow + hopH;
    let show = grow > 0.001 && time >= this.hiddenUntil[k];
    for (const g of this.glides) if (glideDist(g, x, z) < GLIDE_CLEAR) show = false;
    this.shown[k] = show ? 1 : 0;
    // rolling: about the horizontal axis across the motion, d / r radians
    this.axis.set(dz, 0, -dx);
    this.qr.setFromAxisAngle(this.axis, d / r);
    this.q.multiplyQuaternions(this.qr, this.spin[k]);
    const sc = show ? this.scale[k] * grow : 0;
    this.s.set(sc, sc, sc);
    this.v.set(x, this.py[k], z);
    this.m.compose(this.v, this.q, this.s);
    this.mesh.setMatrixAt(k, this.m);
  }

  update(time: number, camera: THREE.Camera, focus?: THREE.Vector3) {
    if (!this.count) return;
    if (time < this.lastTime - 0.5) {
      // a restart or a rewind: every weed back, the crossing ready to run again
      this.hiddenUntil.fill(-1);
      this.scriptAt = -1; this.scriptDone = false; this.scriptCycle = -1;
    }
    this.lastTime = time;
    if (this.scripted >= 0 && this.scriptAt < 0) {
      camPos.setFromMatrixPosition(camera.matrixWorld);
      if (Math.hypot(camPos.x - this.grid[0], camPos.z - this.grid[1]) < 40) this.scriptAt = time + 2;
    }
    for (let k = 0; k < this.count; k++) {
      this.place(k, time);
      if (focus && this.shown[k]) {
        const dx = this.px[k] - focus.x, dz = this.pz[k] - focus.z, dy = this.py[k] - focus.y;
        const reach = HIT_REACH + 0.48 * this.scale[k];
        if (dx * dx + dz * dz < reach * reach && Math.abs(dy) < 3) this.hit(k, time);
      }
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  /** Weed k is hit: it hides for 4 s and leaves a dust puff where it was. */
  hit(k: number, time: number) {
    this.hiddenUntil[k] = time + HIT_HIDE;
    this.shown[k] = 0;
    this.mesh.setMatrixAt(k, this.m.makeScale(0, 0, 0));
    const ring = this.hits;
    ring.slots[ring.next].set(this.px[k], this.py[k], this.pz[k], time);
    ring.next = (ring.next + 1) % ring.slots.length;
  }

  hidden(k: number, time: number) { return time < this.hiddenUntil[k]; }

  dispose() {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
    this.tex.dispose();
    this.mesh.dispose();
  }
}

// ---------------------------------------------------------------- puffs (§11.6)

/** Puff kinds, in the shader's iKind.x. */
export const PUFF = { fixed: 0, steam: 1, hit: 2, devilColumn: 3, devilSkirt: 4 } as const;
/** Steam ring entries (uSteamV.z). */
const STEAM = { stack: 0, cock: 1, idle: 2 } as const;

/** A fixed smoke source (ATMOSPHERE 8.4). */
interface Source { x: number; y: number; z: number; colour: string; to: string; alpha: number; s0: number; s1: number;
  life: number; every: number; rise: number; chimney: boolean }

/** The dust devils' boxes (LAYOUT 4.7, ATMOSPHERE 8.2): centre, height, route. */
export const DEVILS: { x: number; z: number; h: number; route: string }[] = [
  { x: -2950, z: -720, h: 80, route: SPRINT }, // the Sundown Flats, north of the Lake Road
  { x: -3700, z: -640, h: 80, route: SPRINT }, // the Sundown Gap, backlit
  { x: 250, z: 620, h: 70, route: LOOP }, // the badlands, seen from Church Corner
];
const DEVIL_COLUMN = 28, DEVIL_SKIRT = 16;

function sources(track: Track): Source[] {
  const h = (x: number, z: number) => track.def.land.height(x, z);
  const smoke = (x: number, z: number, top: number, chimney: boolean): Source => chimney
    ? { x, z, y: h(x, z) + top, colour: '#b8b0a8', to: '#c8c0b8', alpha: 0.2, s0: 0.6, s1: 3, life: 4, every: 3, rise: 1.1, chimney }
    : { x, z, y: h(x, z) + top, colour: '#8a827a', to: '#9a948c', alpha: 0.3, s0: 0.8, s1: 4, life: 3, every: 1.5, rise: 1.3, chimney };
  const b = PLACE.blacksmith;
  return [
    // the forge's chimney, at the smithy's back
    smoke(b.x - 3, b.z - 3, (b.h ?? 6) + 1.2, false),
    // five stovepipes (LANDMARKS 3.1): the hotel's, the saloon's and three others, at the backs of their roofs
    smoke(PLACE.hotel.x + 5, PLACE.hotel.z - 6, (PLACE.hotel.h ?? 14) + 1, true),
    smoke(PLACE.saloon.x - 5, PLACE.saloon.z + 6, (PLACE.saloon.h ?? 11) + 1, true),
    smoke(PLACE.mercantile.x - 6, PLACE.mercantile.z - 3, (PLACE.mercantile.h ?? 10) + 1, true),
    smoke(PLACE.sheriff.x + 4, PLACE.sheriff.z - 2, (PLACE.sheriff.h ?? 6) + 1.5, true),
    smoke(PLACE.barber.x + 4, PLACE.barber.z + 3, (PLACE.barber.h ?? 6) + 1.5, true),
    // the idling engine at the depot (P4's Tier 1b): a slow white plume, 1 -> 5 m over 3 s, one a second
    idler(track),
    // the campfires (P5's wagon camp): a thin grey column, 0.6 -> 5 m over 4 s, one a second
    ...cityLights(track).filter((l) => l.kind === 'campfire').map((l): Source => ({
      x: l.x, y: l.y + 0.4, z: l.z, colour: '#9a928a', to: '#aaa49c', alpha: 0.35, s0: 0.6, s1: 5, life: 4, every: 1, rise: 1.6, chimney: false,
    })),
  ];
}

/** The idling engine's stack (ATMOSPHERE 8.4): steam `#f2ece4`, opacity 0.35, 1 -> 5 m, 3 s, one per s. */
function idler(track: Track): Source {
  const p = idlerSteam(track);
  return { x: p.x, y: p.y + 0.2, z: p.z, colour: '#f2ece4', to: '#e4ded8', alpha: 0.35, s0: 1, s1: 5, life: 3, every: 1, rise: 0.9, chimney: false };
}

const PUFF_VERTEX = /* glsl */ `
attribute vec4 iKind; attribute vec4 iPos; attribute vec4 iTime; attribute vec4 iSize; attribute vec3 iCol0; attribute vec3 iCol1;
uniform float uTime; uniform float uChimney; uniform vec2 uWind;
uniform vec4 uSteam[${STEAM_SLOTS}]; uniform vec4 uSteamV[${STEAM_SLOTS}]; uniform vec3 uSteamCol[6];
uniform vec4 uHit[${HIT_SLOTS}]; uniform vec3 uHitCol;
uniform vec4 uDevil[3]; uniform vec3 uDevilH;
uniform vec3 uLit; uniform vec3 uSunDir; uniform float uSunUp;
uniform vec4 uGlideA[2]; uniform vec4 uGlideB[2];
varying float vAlpha; varying vec3 vCol;
float grow(float a, float tau) { return 1.0 - exp(-a / tau); }
float h1(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
`;

const PUFF_BEGIN = /* glsl */ `
  float kind = iKind.x;
  vec3 P = vec3(0.0); float S = 0.0; float A = 0.0; vec3 C = iCol0; float back = iSize.w;
  float R = iKind.w * 6.2832 + uTime * (h1(iKind.w + 3.0) - 0.5) * 0.6;
  vec2 W = uWind;
  if (kind < 0.5) {
    // a fixed source: this sprite puffs once every iTime.y seconds, iTime.z out of step
    float t = uTime + iTime.z;
    float n = floor(t / iTime.y);
    float age = t - n * iTime.y;
    if (age < iTime.x) {
      float f = age / iTime.x;
      float j = h1(n * 1.37 + iKind.w * 17.0);
      P = iPos.xyz + vec3(W.x, 0.0, W.y) * (age - grow(age, 1.0)) * 0.5 + vec3(0.0, iTime.w * age, 0.0)
        + vec3(j - 0.5, 0.0, h1(j * 9.1) - 0.5) * 0.6;
      S = mix(iSize.x, iSize.y, grow(age, iTime.x * 0.4));
      A = iSize.z * min(1.0, age * 6.0) * (1.0 - f) * (iPos.w > 0.5 ? uChimney : 1.0);
      C = mix(iCol0, iCol1, f);
    }
  } else if (kind < 1.5) {
    // the Mail's steam: a slot of the ring P7's update writes on each chuff
    int s = int(iKind.y + 0.5);
    vec4 e = uSteam[s]; vec4 v = uSteamV[s];
    float age = uTime - e.w;
    int k = int(v.z + 0.5);
    float life = k == 0 ? 4.0 : (k == 1 ? 1.5 : 3.0);
    if (age >= 0.0 && age < life) {
      float f = age / life;
      if (k == 0) {
        P = e.xyz + vec3(0.0, 4.0 * 1.6 * grow(age, 1.6), 0.0) + vec3(W.x, 0.0, W.y) * (age - grow(age, 1.0));
        S = 1.5 + 7.5 * grow(age, 1.7);
        A = 0.6;
        C = mix(uSteamCol[0], uSteamCol[1], f);
      } else if (k == 1) {
        P = e.xyz + vec3(v.x, 0.0, v.y) * 1.4 * grow(age, 0.35) + vec3(0.0, 0.8 * age, 0.0) + vec3(W.x, 0.0, W.y) * 0.3 * age;
        S = 0.8 + 3.2 * grow(age, 0.5);
        A = 0.5;
        C = mix(uSteamCol[2], uSteamCol[3], f);
      } else {
        P = e.xyz + vec3(0.0, 2.2 * grow(age, 1.5) * 1.5, 0.0) + vec3(W.x, 0.0, W.y) * 0.6 * (age - grow(age, 1.0));
        S = 1.0 + 4.0 * grow(age, 1.2);
        A = 0.35;
        C = mix(uSteamCol[4], uSteamCol[5], f);
      }
      A *= min(1.0, age * 10.0) * (1.0 - f) * (1.0 - f * 0.4);
    }
  } else if (kind < 2.5) {
    // a tumbleweed's hit: a dust puff, 1.5 -> 4 m over 1.4 s
    int s = int(iKind.y + 0.5);
    vec4 e = uHit[s];
    float age = uTime - e.w;
    if (age >= 0.0 && age < 1.4) {
      float f = age / 1.4;
      float a = iKind.z * 2.1 + iKind.w;
      P = e.xyz + vec3(cos(a), 0.15, sin(a)) * (iKind.z > 0.5 ? 0.7 : 0.0) * (0.6 + grow(age, 0.4))
        + vec3(W.x, 0.0, W.y) * 0.25 * age + vec3(0.0, 0.4 * age, 0.0);
      S = 1.5 + 2.5 * grow(age, 0.45);
      A = 0.5 * min(1.0, age * 12.0) * (1.0 - f);
      C = uHitCol;
    }
  } else {
    // a dust devil (ATMOSPHERE 8.2): a spinning column, fastest at its foot, and a skirt of dust
    int d = int(iKind.y + 0.5);
    vec4 D = uDevil[d];
    float H = d == 0 ? uDevilH.x : (d == 1 ? uDevilH.y : uDevilH.z);
    if (D.w > 0.001) {
      vec2 wd = normalize(W);
      if (kind < 3.5) {
        float i = iKind.z;
        float a = fract(i / 27.0 + 3.0 * uTime / H);
        float y = H * pow(a, 1.3), yn = y / H;
        float r = 4.0 + 12.0 * pow(yn, 1.6);
        float th = (2.2 - 1.3 * yn) * uTime + 0.9 * i;
        P = D.xyz + vec3(cos(th) * r + wd.x * 0.15 * H * yn, y, sin(th) * r + wd.y * 0.15 * H * yn);
        S = 3.0 + 0.35 * r;
        A = (0.22 * pow(1.0 - yn, 0.7) + 0.05) * smoothstep(0.0, 0.06, a) * (1.0 - smoothstep(0.93, 1.0, a));
      } else {
        float j = iKind.z;
        float r = 6.0 + 8.0 * h1(j + 11.0);
        float th = 1.5 * uTime + j * 0.393 + h1(j) * 0.5;
        float y = 6.0 * fract(uTime * 0.12 + h1(j + 5.0));
        P = D.xyz + vec3(cos(th) * r, y + 1.0, sin(th) * r);
        S = 6.0 + 4.0 * h1(j + 7.0);
        A = 0.18 * (1.0 - y / 6.0) * smoothstep(0.0, 0.8, y);
      }
      A *= D.w;
    }
  }
  // the glide is never fogged: nothing within 10 m of a glide line, above it
  for (int g = 0; g < 2; g++) {
    vec4 ga = uGlideA[g], gb = uGlideB[g];
    if (ga.w > 0.5) {
      vec2 ab = gb.xz - ga.xz;
      float t = clamp(dot(P.xz - ga.xz, ab) / dot(ab, ab), 0.0, 1.0);
      if (length(P.xz - ga.xz - ab * t) < 10.0 && P.y > mix(ga.y, gb.y, t) - 2.0) A = 0.0;
    }
  }
  if (A <= 0.002) S = 0.0;
  // W12: lit by the sky, and glowing gold between the camera and a low sun
  float bk = max(0.0, dot(normalize(P - cameraPosition), uSunDir));
  vCol = C * uLit * (1.0 + back * bk * bk * bk * bk * uSunUp);
  vec3 cr = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
  vec3 cu = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  float cs = cos(R), sn = sin(R);
  vec2 q = vec2(position.x * cs - position.y * sn, position.x * sn + position.y * cs) * S;
  vec3 transformed = P + cr * q.x + cu * q.y;
  vAlpha = A * smoothstep(0.6, 3.5, length(P - cameraPosition) - S * 0.5);
`;

export class Puffs {
  readonly mesh: THREE.Mesh;
  readonly count: number;
  readonly devils: typeof DEVILS;
  readonly uniforms: {
    uTime: { value: number }; uChimney: { value: number }; uWind: { value: THREE.Vector2 };
    uSteam: { value: THREE.Vector4[] }; uSteamV: { value: THREE.Vector4[] }; uSteamCol: { value: THREE.Color[] };
    uHit: { value: THREE.Vector4[] }; uHitCol: { value: THREE.Color };
    uDevil: { value: THREE.Vector4[] }; uDevilH: { value: THREE.Vector3 };
    uLit: { value: THREE.Color }; uSunDir: { value: THREE.Vector3 }; uSunUp: { value: number };
    uGlideA: { value: THREE.Vector4[] }; uGlideB: { value: THREE.Vector4[] };
  };
  private tex: THREE.DataTexture;
  private nextSteam = 0;
  private lastTime = -Infinity;
  private lastChuff = -1;
  private lastWhistle = -Infinity;
  private lastStack = -1e9;
  private lastIdle = -1e9;
  private lastCock = -1e9;
  private moving = false;
  private land: Track['def']['land'];

  constructor(track: Track, preset: QualityName, readonly hits: HitRing) {
    this.land = track.def.land;
    this.devils = preset === 'low' ? [] : DEVILS.filter((d) => d.route === track.def.id);
    const src = sources(track);
    // the instances, kind by kind
    type Row = { kind: number[]; pos: number[]; time: number[]; size: number[]; c0: THREE.Color; c1: THREE.Color };
    const rows: Row[] = [];
    const dust = new THREE.Color('#c9a477');
    const none = new THREE.Color(1, 1, 1);
    src.forEach((s, si) => {
      const n = Math.ceil(s.life / s.every);
      const c0 = new THREE.Color(s.colour), c1 = new THREE.Color(s.to);
      for (let i = 0; i < n; i++) rows.push({ kind: [PUFF.fixed, si, i, hash3(si, i, 0.3)], pos: [s.x, s.y, s.z, s.chimney ? 1 : 0],
        time: [s.life, n * s.every, i * s.every + hash3(si, 0.7, 0) * s.every, s.rise], size: [s.s0, s.s1, s.alpha, 2.5], c0, c1 });
    });
    for (let i = 0; i < STEAM_SLOTS; i++) rows.push({ kind: [PUFF.steam, i, 0, hash3(i, 2, 0.1)], pos: [0, 0, 0, 0], time: [0, 0, 0, 0], size: [0, 0, 0, 2.5], c0: none, c1: none });
    for (let i = 0; i < HIT_SLOTS; i++) for (let j = 0; j < HIT_SPRITES; j++) {
      rows.push({ kind: [PUFF.hit, i, j, hash3(i, j, 0.9)], pos: [0, 0, 0, 0], time: [0, 0, 0, 0], size: [0, 0, 0, 2.5], c0: dust, c1: dust });
    }
    this.devils.forEach((_, d) => {
      for (let i = 0; i < DEVIL_COLUMN; i++) rows.push({ kind: [PUFF.devilColumn, d, i, hash3(d, i, 0.4)], pos: [0, 0, 0, 0], time: [0, 0, 0, 0], size: [0, 0, 0, 2], c0: dust, c1: dust });
      for (let j = 0; j < DEVIL_SKIRT; j++) rows.push({ kind: [PUFF.devilSkirt, d, j, hash3(d, j, 0.6)], pos: [0, 0, 0, 0], time: [0, 0, 0, 0], size: [0, 0, 0, 2], c0: dust, c1: dust });
    });
    if (rows.length > PUFF_MAX[preset]) rows.length = PUFF_MAX[preset];
    this.count = rows.length;
    const geo = quadGeometry(rows.length);
    const put = (name: string, size: number, get: (r: Row) => number[]) => {
      const arr = new Float32Array(rows.length * size);
      rows.forEach((r, i) => arr.set(get(r), i * size));
      geo.setAttribute(name, new THREE.InstancedBufferAttribute(arr, size));
    };
    put('iKind', 4, (r) => r.kind);
    put('iPos', 4, (r) => r.pos);
    put('iTime', 4, (r) => r.time);
    put('iSize', 4, (r) => r.size);
    put('iCol0', 3, (r) => [r.c0.r, r.c0.g, r.c0.b]);
    put('iCol1', 3, (r) => [r.c1.r, r.c1.g, r.c1.b]);

    const gl = glides(track).slice(0, 2);
    const v4 = (n: number, w = -1e9) => Array.from({ length: n }, () => new THREE.Vector4(0, 0, 0, w));
    this.uniforms = {
      uTime: { value: 0 }, uChimney: { value: 0 }, uWind: { value: new THREE.Vector2(WX * WIND_SPEED, WZ * WIND_SPEED) },
      uSteam: { value: v4(STEAM_SLOTS) }, uSteamV: { value: v4(STEAM_SLOTS, 0) },
      uSteamCol: { value: ['#4a4440', '#8a827a', '#f2ece4', '#f2ece4', '#f2ece4', '#e4ded8'].map((c) => new THREE.Color(c)) },
      uHit: { value: hits.slots }, uHitCol: { value: dust },
      uDevil: { value: v4(3, 0) }, uDevilH: { value: new THREE.Vector3(this.devils[0]?.h ?? 1, this.devils[1]?.h ?? 1, this.devils[2]?.h ?? 1) },
      uLit: { value: new THREE.Color(1, 1, 1) }, uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunUp: { value: 1 },
      uGlideA: { value: [0, 1].map((i) => gl[i] ? new THREE.Vector4(gl[i].ax, gl[i].ay, gl[i].az, 1) : new THREE.Vector4(0, 0, 0, 0)) },
      uGlideB: { value: [0, 1].map((i) => gl[i] ? new THREE.Vector4(gl[i].bx, gl[i].by, gl[i].bz, 1) : new THREE.Vector4(0, 0, 0, 0)) },
    };
    this.tex = softTexture(true);
    const mat = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthWrite: false });
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.uniforms);
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', `#include <common>\n${PUFF_VERTEX}`)
        .replace('#include <begin_vertex>', PUFF_BEGIN);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vAlpha; varying vec3 vCol;')
        .replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.rgb *= vCol;\n  diffuseColor.a *= vAlpha;');
    };
    mat.customProgramCacheKey = () => 'wildwest-puffs';
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.name = 'wildwest-puffs';
    this.mesh.userData.uniforms = this.uniforms; // for inspection in the browser
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 3;
    this.mesh.visible = rows.length > 0;
  }

  private emit(x: number, y: number, z: number, time: number, kind: number, vx = 0, vz = 0) {
    const s = this.nextSteam;
    this.uniforms.uSteam.value[s].set(x, y, z, time);
    this.uniforms.uSteamV.value[s].set(vx, vz, kind, 0);
    this.nextSteam = (s + 1) % STEAM_SLOTS;
  }

  update(time: number, atm: Atmosphere) {
    const u = this.uniforms;
    if (time < this.lastTime - 0.5) {
      // a restart or a rewind: forget every puff in flight
      for (const v of u.uSteam.value) v.w = -1e9;
      for (const v of this.hits.slots) v.w = -1e9;
      this.lastChuff = -1; this.lastWhistle = -Infinity; this.lastStack = this.lastIdle = this.lastCock = -1e9; this.moving = false;
    }
    this.lastTime = time;
    u.uTime.value = time;
    // the light: the sky's ambient plus the sun, and W12's backlight only while the sun is up
    const sd = atm.sunDir;
    const elev = Math.asin(Math.max(-1, Math.min(1, sd.y))) * 180 / Math.PI;
    const sunUp = smooth(-2, 2, elev);
    u.uSunDir.value.copy(sd);
    u.uSunUp.value = sunUp;
    const sun = Math.min(1, atm.sunIntensity / 3.6) * sunUp;
    const env = atm.envIntensity;
    const lit = u.uLit.value, z = atm.zenith, hz = atm.horizon, sc = atm.sunColor;
    lit.setRGB(hz.r * 0.45 * env + z.r * 0.25 * env + sc.r * 0.7 * sun, hz.g * 0.45 * env + z.g * 0.25 * env + sc.g * 0.7 * sun,
      hz.b * 0.45 * env + z.b * 0.25 * env + sc.b * 0.7 * sun);
    // chimneys before 8.5 and after 19.0
    const h = atm.hour;
    u.uChimney.value = Math.min(1, 1 - smooth(8.2, 8.5, h) + smooth(18.8, 19.1, h));
    // the Mail's steam
    const m = mailState();
    if (m.active) {
      const rx = -m.dz, rz = m.dx;
      const cx = m.x - m.dx * 0.8, cy = m.y - 3.2, cz = m.z - m.dz * 0.8;
      if (m.speed > 0.5) {
        if (!this.moving) {
          // the cylinder cocks blow as it pulls out
          for (let i = 0; i < 3; i++) {
            this.emit(cx + rx * 1.3 - m.dx * i, cy, cz + rz * 1.3 - m.dz * i, time + i * 0.15, STEAM.cock, rx * 3, rz * 3);
            this.emit(cx - rx * 1.3 - m.dx * i, cy, cz - rz * 1.3 - m.dz * i, time + i * 0.15, STEAM.cock, -rx * 3, -rz * 3);
          }
          this.moving = true;
        }
        // chuff is the exhaust beat's phase, 0..1: one puff each time it wraps (at most one per 0.11 s)
        if (m.chuff < this.lastChuff && time - this.lastStack >= 0.11) {
          this.emit(m.x, m.y, m.z, time, STEAM.stack);
          this.lastStack = time;
        }
        this.lastChuff = m.chuff;
      } else {
        this.moving = false;
        if (time - this.lastIdle >= 1.6) { this.emit(m.x, m.y, m.z, time, STEAM.idle); this.lastIdle = time; }
        if (time - this.lastCock >= 2.6) {
          this.emit(cx + rx * 1.3, cy, cz + rz * 1.3, time, STEAM.cock, rx * 3, rz * 3);
          this.emit(cx - rx * 1.3, cy, cz - rz * 1.3, time + 0.2, STEAM.cock, -rx * 3, -rz * 3);
          this.lastCock = time;
        }
      }
    }
    // the whistle plume at Depot Corner (steam only: extras have no sound until E8)
    if (m.active && m.whistleAt !== this.lastWhistle && m.whistleAt <= time && time - m.whistleAt < 1) {
      for (let i = 0; i < 4; i++) this.emit(m.x, m.y + 0.3, m.z, time + i * 0.12, STEAM.idle);
      this.lastWhistle = m.whistleAt;
    }
    // the dust devils drift across their boxes toward 70° and re-form upwind (ATMOSPHERE 8.2)
    for (let d = 0; d < this.devils.length; d++) {
      const dv = this.devils[d];
      const a = ((time * 1.5 + d * 47) % 120 + 120) % 120 - 60;
      const w = 6 * Math.sin(time * 0.314 + d * 2.1) + 3 * Math.sin(time * 0.71 + d);
      const x = dv.x + WX * a - WZ * w, z = dv.z + WZ * a + WX * w;
      const fade = smooth(-60, -48, a) * (1 - smooth(48, 60, a));
      u.uDevil.value[d].set(x, this.land.height(x, z), z, fade);
    }
  }

  dispose() {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
    this.tex.dispose();
  }
}

// ---------------------------------------------------------------- halos (§11.10)

/** The flicker per kind (§8.5): [lowest, frequency (Hz), frequency spread]. */
export const FLICKER: Record<LightKind, [number, number, number]> = {
  post: [0.85, 7, 4],
  lantern: [0.85, 7, 4],
  candle: [0.9, 3, 0],
  forge: [0.7, 0.4, 0],
  campfire: [0.75, 5, 4],
  semaphore: [1, 0, 0],
};

/** The gallery's and the portals' lanterns stay lit at 0.6 or more whenever the halos show (W11's fallback). */
export function inGallery(l: Light) {
  if (l.kind !== 'lantern') return false;
  const [a, b] = PORTALS;
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const t = Math.min(1, Math.max(0, ((l.x - a[0]) * dx + (l.z - a[1]) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(l.x - a[0] - dx * t, l.z - a[1] - dz * t) < 15;
}

/** Halos show only above this many `lights` (none by day). */
export const HALO_ON = 0.05;

const HALO_VERTEX = /* glsl */ `
attribute vec3 iPos; attribute vec4 iHalo; attribute vec4 iCol;
uniform float uTime; uniform float uLights; uniform float uFogD;
varying vec3 vCol;
`;
const HALO_BEGIN = /* glsl */ `
  float d = length(iPos - cameraPosition);
  float fogK = exp(-uFogD * uFogD * d * d);
  float L = iCol.w > 0.5 ? max(uLights, 0.6) : uLights;
  float ph = iHalo.y, fr = iHalo.w;
  float n = 0.5 + 0.5 * (0.6 * sin(6.2832 * fr * uTime + ph) + 0.4 * sin(6.2832 * fr * 1.731 * uTime + 2.0 * ph));
  float flick = mix(iHalo.z, 1.0, n);
  float S = iHalo.x * 2.0 * (1.0 + 0.5 * (1.0 - fogK));
  // never a wall of light at the lens
  float nearK = smoothstep(1.0, 4.0, d);
  vCol = iCol.rgb * L * flick * fogK * nearK;
  vec3 P = iPos + (cameraPosition - iPos) / max(d, 0.001) * 0.35;
  vec3 cr = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
  vec3 cu = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  vec3 transformed = P + (cr * position.x + cu * position.y) * S;
`;

export class Halos {
  readonly mesh: THREE.Mesh;
  readonly count: number;
  readonly uniforms = { uTime: { value: 0 }, uLights: { value: 0 }, uFogD: { value: 0 } };
  private tex: THREE.DataTexture;

  constructor(lights: Light[]) {
    this.count = lights.length;
    const geo = quadGeometry(lights.length);
    const pos = new Float32Array(lights.length * 3), halo = new Float32Array(lights.length * 4), col = new Float32Array(lights.length * 4);
    const c = new THREE.Color();
    lights.forEach((l, i) => {
      const spec = HALO[l.kind], [lo, f, spread] = FLICKER[l.kind];
      const ph = l.phase ?? hash3(l.x, l.y, l.z) * 6.2832;
      pos.set([l.x, l.y, l.z], i * 3);
      halo.set([spec.size, ph, lo, f + spread * hash3(l.z, l.x, 0.5)], i * 4);
      c.set(spec.colour);
      col.set([c.r, c.g, c.b, inGallery(l) ? 1 : 0], i * 4);
    });
    geo.setAttribute('iPos', new THREE.InstancedBufferAttribute(pos, 3));
    geo.setAttribute('iHalo', new THREE.InstancedBufferAttribute(halo, 4));
    geo.setAttribute('iCol', new THREE.InstancedBufferAttribute(col, 4));
    this.tex = softTexture(false);
    const mat = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.uniforms);
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', `#include <common>\n${HALO_VERTEX}`)
        .replace('#include <begin_vertex>', HALO_BEGIN);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vCol;')
        .replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.rgb *= vCol * diffuseColor.a;\n  diffuseColor.a = 1.0;');
    };
    mat.customProgramCacheKey = () => 'wildwest-halos';
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.name = 'wildwest-halos';
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 4;
    this.mesh.visible = false;
  }

  update(time: number, atm: Atmosphere) {
    this.uniforms.uTime.value = time;
    this.uniforms.uLights.value = atm.lights;
    this.uniforms.uFogD.value = atm.fogDensity;
    this.mesh.visible = this.count > 0 && atm.lights >= HALO_ON;
  }

  dispose() {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
    this.tex.dispose();
  }
}

// ---------------------------------------------------------------- keep-outs: the flight zones (Tier 1b)

/** Most keep-out capsules a route can have (shader array size). */
export const KEEP_MAX = 16;
/** A keep-out: a horizontal capsule from a to b (half width `half`) over a band from 3 m under the
 *  line a→b to `top` m over it. The glide lanes and the ramps' flight zones (GAMEPLAY 11.4). */
export interface Keep { ax: number; ay: number; az: number; bx: number; by: number; bz: number; half: number; top: number }
/** The glide lane's half width in check-world (8.6 m lane + 4 m). */
export const GLIDE_KEEP = 12.6;

/** Every glide line (its whole arc) and every ramp flight zone (road + 16 m, the road wide plus 4 m),
 *  as capsules for the motes' and the birds' shaders to cull against. */
export function keepOuts(track: Track): Keep[] {
  const out: Keep[] = [];
  for (const g of track.gates) {
    out.push({ ax: g.start[0], ay: g.start[1], az: g.start[2], bx: g.target[0], by: g.target[1], bz: g.target[2], half: GLIDE_KEEP, top: g.apex + 8 });
  }
  for (const z of rampFlightZones(track.def)) {
    const n = Math.max(1, Math.ceil((z.to - z.from) / 30));
    for (let k = 0; k < n; k++) {
      const i = track.idx(Math.round((z.from + ((z.to - z.from) * k) / n) / track.ds));
      const j = track.idx(Math.round((z.from + ((z.to - z.from) * (k + 1)) / n) / track.ds));
      out.push({ ax: track.x[i], ay: track.y[i], az: track.z[i], bx: track.x[j], by: track.y[j], bz: track.z[j],
        half: Math.max(track.halfW[i], track.halfW[j]) + 4, top: z.top + 4 });
    }
  }
  return out;
}

/** The shaders' test, in JS (for the tests): is (x, y, z) inside a keep-out? */
export function keptOut(keeps: Keep[], x: number, y: number, z: number) {
  for (const k of keeps) {
    const dx = k.bx - k.ax, dz = k.bz - k.az;
    const t = Math.min(1, Math.max(0, ((x - k.ax) * dx + (z - k.az) * dz) / Math.max(dx * dx + dz * dz, 1e-4)));
    if (Math.hypot(x - k.ax - dx * t, z - k.az - dz * t) < k.half) {
      const ly = k.ay + (k.by - k.ay) * t;
      if (y > ly - 3 && y < ly + k.top) return true;
    }
  }
  return false;
}

const KEEP_GLSL = /* glsl */ `
uniform vec4 uKeepA[${KEEP_MAX}]; uniform vec4 uKeepB[${KEEP_MAX}];
bool keptOut(vec3 P) {
  for (int k = 0; k < ${KEEP_MAX}; k++) {
    vec4 a = uKeepA[k], b = uKeepB[k];
    if (a.w <= 0.0) break;
    vec2 ab = b.xz - a.xz;
    float t = clamp(dot(P.xz - a.xz, ab) / max(dot(ab, ab), 1e-4), 0.0, 1.0);
    if (length(P.xz - a.xz - ab * t) < a.w) {
      float y = mix(a.y, b.y, t);
      if (P.y > y - 3.0 && P.y < y + b.w) return true;
    }
  }
  return false;
}
`;

function keepUniforms(keeps: Keep[]) {
  if (keeps.length > KEEP_MAX) throw new Error(`wildwest life: ${keeps.length} keep-outs, at most ${KEEP_MAX}`);
  const a = Array.from({ length: KEEP_MAX }, (_, i) => keeps[i] ? new THREE.Vector4(keeps[i].ax, keeps[i].ay, keeps[i].az, keeps[i].half) : new THREE.Vector4(0, 0, 0, 0));
  const b = Array.from({ length: KEEP_MAX }, (_, i) => keeps[i] ? new THREE.Vector4(keeps[i].bx, keeps[i].by, keeps[i].bz, keeps[i].top) : new THREE.Vector4(0, 0, 0, 0));
  return { uKeepA: { value: a }, uKeepB: { value: b } };
}

/** The light a sprite takes from the sky and the sun (as the puffs). */
function litColour(atm: Atmosphere, out: THREE.Color, sunK = 0.7) {
  const elev = Math.asin(Math.max(-1, Math.min(1, atm.sunDir.y))) * 180 / Math.PI;
  const sun = Math.min(1, atm.sunIntensity / 3.6) * smooth(-2, 2, elev);
  const env = atm.envIntensity, z = atm.zenith, hz = atm.horizon, sc = atm.sunColor;
  out.setRGB(hz.r * 0.45 * env + z.r * 0.25 * env + sc.r * sunK * sun, hz.g * 0.45 * env + z.g * 0.25 * env + sc.g * sunK * sun,
    hz.b * 0.45 * env + z.b * 0.25 * env + sc.b * sunK * sun);
  return elev;
}

// ---------------------------------------------------------------- motes (§11.7)

/** Mote types, in the shader's aData.x. Twigs come from the tumbleweeds' hit ring. */
export const MOTE = { cotton: 0, sun: 1, moth: 2, ember: 3, drip: 4, twig: 5 } as const;
/** The buffers by preset (ATMOSPHERE 8.6; the storm motes are cut, D9, so they never fill). */
export const MOTE_MAX: Record<QualityName, number> = { low: 300, medium: 550, high: 800, ultra: 1000 };
export const MOTE_COUNT: Record<QualityName, { cotton: number; sun: number; moth: number; ember: number }> = {
  low: { cotton: 40, sun: 20, moth: 30, ember: 20 },
  medium: { cotton: 120, sun: 40, moth: 60, ember: 40 },
  high: { cotton: 180, sun: 60, moth: 90, ember: 60 },
  ultra: { cotton: 240, sun: 80, moth: 120, ember: 80 },
};
export const MOTHS_PER_LAMP = 6;
export const TWIGS_PER_HIT = 18;
const DRIPS = 4;
/** The lamps moths come to: open flames by the road, not the semaphores, the forge or the church's candles. */
const MOTH_KINDS: LightKind[] = ['post', 'lantern', 'campfire'];

/** The water tower's spout mouth (art/town.ts: swung north over the track, mouth 7.0 m, lip 0.9 m lower). */
export function spoutMouth(track: Track): [number, number, number] {
  const wt = PLACE.waterTower;
  return [wt.x, track.def.land.height(wt.x, wt.z) + 6.1, wt.z - 11.5];
}

const MOTE_VERTEX = /* glsl */ `
attribute vec4 aData; attribute vec4 aExtra;
uniform float uTime; uniform float uViewH; uniform vec2 uWind;
uniform vec3 uLit; uniform vec3 uSunDir; uniform float uSunUp; uniform float uSunMotes;
uniform vec3 uGorge[${GORGE.pts.length}];
uniform vec4 uMoth[20]; uniform vec4 uHit[${HIT_SLOTS}];
uniform float uFogD; uniform vec3 uFogCol; uniform float uLights;
varying vec3 vCol; varying float vA; varying float vKind; varying float vRot;
${KEEP_GLSL}
float h1(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
vec3 wrapBox(vec3 seed, vec3 drift, vec3 box, vec3 centre, out float edge) {
  vec3 rel = mod(seed * box + drift - centre + box * 0.5, box) - box * 0.5;
  vec3 e = abs(rel) / box;
  edge = 1.0 - smoothstep(0.36, 0.5, max(max(e.x, e.y), e.z));
  return centre + rel;
}
float gorgeDist(vec2 p, out float w) {
  float best = 1e9; w = 0.0;
  for (int i = 0; i < ${GORGE.pts.length - 1}; i++) {
    vec2 a = uGorge[i].xy, b = uGorge[i + 1].xy, ab = b - a;
    float t = clamp(dot(p - a, ab) / dot(ab, ab), 0.0, 1.0);
    float d = length(p - a - ab * t);
    if (d < best) { best = d; w = mix(uGorge[i].z, uGorge[i + 1].z, t); }
  }
  return best;
}
void main() {
  float kind = aData.x;
  vec3 P = position; float S = 0.05; float A = 0.0; vec3 C = vec3(1.0); float back = 0.0; float rot = 0.0;
  float edge = 1.0;
  vec2 W = uWind;
  if (kind < 0.5) {
    // cottonwood cotton: a 70 m box of air round the camera (denser near it than a 200 m one), kept to the gorge
    vec3 drift = vec3(W.x * 0.6, 0.3, W.y * 0.6) * uTime + vec3(sin(uTime * 0.37 + aData.z * 40.0), sin(uTime * 0.29 + aData.w * 40.0) * 0.6, cos(uTime * 0.31 + aData.z * 23.0)) * 1.5;
    P = wrapBox(position, drift, vec3(70.0, 30.0, 70.0), cameraPosition - vec3(0.0, 8.0, 0.0), edge);
    float w; float d = gorgeDist(P.xz, w);
    A = 0.7 * edge * (1.0 - smoothstep(w, w + 40.0, d)) * smoothstep(80.0, 84.0, P.y);
    S = 0.24; C = vec3(0.957, 0.941, 0.902) * uLit; back = 4.0;
  } else if (kind < 1.5) {
    // sun motes: a few metres round the camera, seen only against a low sun
    vec3 drift = vec3(W.x * 0.15, 0.05, W.y * 0.15) * uTime + vec3(sin(uTime * 0.7 + aData.z * 30.0), sin(uTime * 0.5 + aData.w * 30.0), cos(uTime * 0.6 + aData.z * 17.0)) * 0.6;
    P = wrapBox(position, drift, vec3(18.0, 8.0, 18.0), cameraPosition, edge);
    float bk = max(0.0, dot(normalize(P - cameraPosition), uSunDir));
    A = 0.6 * edge * uSunMotes * smoothstep(0.6, 0.85, bk);
    S = 0.05; C = vec3(1.0, 0.941, 0.847) * uLit; back = 2.5;
  } else if (kind < 2.5) {
    // moths round the nearest lit lamps
    vec4 m = uMoth[int(aData.y + 0.5)];
    float f = 2.0 + 2.0 * aData.z, r = 0.3 + 0.5 * aData.w;
    P = m.xyz + vec3(sin(uTime * f * 6.2832 * 0.5 + aData.z * 30.0), 0.6 * sin(uTime * f * 6.2832 * 0.37 + aData.w * 20.0), cos(uTime * f * 6.2832 * 0.43 + aData.z * 11.0)) * r;
    A = 0.4 * m.w;
    S = 0.06; C = vec3(0.91, 0.863, 0.753) * 1.6;
  } else if (kind < 3.5) {
    // embers from the forge and the campfires: rise 1.5-3 m/s for 1.5-3 s
    float life = 1.5 + 1.5 * aData.z, cyc = life + 0.6 + 2.0 * aData.w;
    float t = mod(uTime + aData.y * cyc, cyc);
    if (t < life) {
      float f = t / life;
      float up = 1.5 + 1.5 * h1(aData.z * 7.0 + floor((uTime + aData.y * cyc) / cyc));
      P = position + vec3(W.x * 0.25 * t + sin(t * 5.0 + aData.z * 9.0) * 0.3, up * t, W.y * 0.25 * t + cos(t * 4.0 + aData.w * 9.0) * 0.3);
      A = (1.0 - f) * min(1.0, t * 8.0) * (0.35 + 0.65 * uLights);
      C = mix(vec3(1.0, 0.541, 0.227), vec3(1.0, 0.29, 0.102), f) * 2.2;
    }
    S = 0.08;
  } else if (kind < 4.5) {
    // the water tower's drips
    float cyc = 1.4 + 0.8 * aData.z;
    float t = mod(uTime + aData.w * cyc, cyc);
    float fall = 4.9 * t * t;
    if (fall < aExtra.x) { P = position + vec3((aData.z - 0.5) * 0.3, -fall, (aData.w - 0.5) * 0.3); A = 0.7; }
    S = 0.05; C = vec3(0.812, 0.878, 0.878) * uLit;
  } else {
    // twig bits from a tumbleweed's hit: thrown out, falling, 1.2 s
    vec4 e = uHit[int(aData.y + 0.5)];
    float age = uTime - e.w;
    if (age >= 0.0 && age < 1.2) {
      float ang = aData.z * 6.2832, sp = 2.0 + 3.0 * aData.w;
      vec3 v = vec3(cos(ang) * sp, 2.0 + 2.5 * h1(aData.z * 13.0), sin(ang) * sp);
      P = e.xyz + v * age + vec3(0.0, -4.9 * age * age, 0.0);
      P.y = max(P.y, e.y - 0.45);
      A = 0.9 * (1.0 - smoothstep(0.8, 1.2, age));
      rot = aData.z * 6.2832 + age * (6.0 + 8.0 * aData.w);
    }
    S = 0.3; C = vec3(0.612, 0.498, 0.345) * uLit;
  }
  if (keptOut(P)) A = 0.0;
  float bk = max(0.0, dot(normalize(P - cameraPosition), uSunDir));
  C *= 1.0 + back * bk * bk * bk * bk * uSunUp;
  vec4 mv = modelViewMatrix * vec4(P, 1.0);
  gl_Position = projectionMatrix * mv;
  float dist = max(-mv.z, 0.01);
  float px = S * uViewH * 0.5 * projectionMatrix[1][1] / dist;
  gl_PointSize = max(px, 1.5);
  A *= min(1.0, (px / 1.5) * (px / 1.5)) * smoothstep(0.3, 1.0, dist);
  // the scene's exp2 fog: normal motes melt into it, the glowing ones fade
  float fogK = 1.0 - exp(-uFogD * uFogD * dist * dist);
  bool glow = kind > 1.5 && kind < 3.5;
  vCol = glow ? C * (1.0 - fogK) : mix(C, uFogCol, fogK);
  vA = A; vKind = kind; vRot = rot;
  if (A <= 0.002) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}
`;

const MOTE_FRAGMENT = /* glsl */ `
varying vec3 vCol; varying float vA; varying float vKind; varying float vRot;
void main() {
  vec2 c = gl_PointCoord * 2.0 - 1.0;
  float r = length(c), a;
  if (vKind < 0.5) a = 0.45 * (1.0 - smoothstep(0.2, 1.0, r)) + 0.55 * (1.0 - smoothstep(0.2, 0.36, r));
  else if (vKind > 4.5) {
    float cs = cos(vRot), sn = sin(vRot);
    vec2 q = vec2(c.x * cs - c.y * sn, c.x * sn + c.y * cs);
    a = (1.0 - smoothstep(0.08, 0.2, abs(q.y))) * (1.0 - smoothstep(0.75, 1.0, abs(q.x)));
  } else a = 1.0 - smoothstep(0.15, 1.0, r);
  a *= vA;
  if (a < 0.003) discard;
  bool glow = vKind > 1.5 && vKind < 3.5;
  // premultiplied: glowing motes add, the rest cover
  gl_FragColor = vec4(vCol * a, glow ? 0.0 : a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export class Motes {
  readonly points: THREE.Points;
  readonly count: number;
  readonly counts: Record<keyof typeof MOTE, number>;
  readonly uniforms: {
    uTime: { value: number }; uViewH: { value: number }; uWind: { value: THREE.Vector2 };
    uLit: { value: THREE.Color }; uSunDir: { value: THREE.Vector3 }; uSunUp: { value: number }; uSunMotes: { value: number };
    uGorge: { value: THREE.Vector3[] }; uMoth: { value: THREE.Vector4[] }; uHit: { value: THREE.Vector4[] };
    uFogD: { value: number }; uFogCol: { value: THREE.Color }; uLights: { value: number };
    uKeepA: { value: THREE.Vector4[] }; uKeepB: { value: THREE.Vector4[] };
  };
  /** the moth lamps' positions (x, y, z per lamp) */
  private lamps: Float32Array;
  private mothSlots: number;
  private bestD: Float32Array;
  private bestI: Int32Array;
  private size = new THREE.Vector2();

  constructor(track: Track, preset: QualityName, hits: HitRing, lights: Light[], keeps: Keep[]) {
    const id = track.def.id;
    const c = MOTE_COUNT[preset];
    const moths = lights.filter((l) => MOTH_KINDS.includes(l.kind));
    this.lamps = new Float32Array(moths.length * 3);
    moths.forEach((l, i) => this.lamps.set([l.x, l.y + 0.15, l.z], i * 3));
    this.mothSlots = Math.min(20, Math.floor(c.moth / MOTHS_PER_LAMP), moths.length);
    this.bestD = new Float32Array(this.mothSlots);
    this.bestI = new Int32Array(this.mothSlots);
    // ember sources: the forge's chimney (as the puffs' smoke) and any campfire
    const b = PLACE.blacksmith, h = (x: number, z: number) => track.def.land.height(x, z);
    const fires: [number, number, number][] = [[b.x - 3, h(b.x, b.z) + (b.h ?? 6) + 1.4, b.z - 3]];
    for (const l of lights) if (l.kind === 'campfire') fires.push([l.x, l.y + 0.3, l.z]);
    const spout = spoutMouth(track);
    const spoutFall = spout[1] - h(spout[0], spout[2]) - 0.05;

    const pos: number[] = [], data: number[] = [], extra: number[] = [];
    const add = (p: [number, number, number], d: [number, number, number, number], e = 0) => { pos.push(...p); data.push(...d); extra.push(e, 0, 0, 0); };
    let k = 0;
    const H = (a: number) => hash3(k, a, 0.77);
    const counts = { cotton: id === SPRINT ? c.cotton : 0, sun: c.sun, moth: this.mothSlots * MOTHS_PER_LAMP, ember: c.ember, drip: DRIPS, twig: HIT_SLOTS * TWIGS_PER_HIT };
    for (let i = 0; i < counts.cotton; i++, k++) add([H(1), H(2), H(3)], [MOTE.cotton, 0, H(4), H(5)]);
    for (let i = 0; i < counts.sun; i++, k++) add([H(1), H(2), H(3)], [MOTE.sun, 0, H(4), H(5)]);
    for (let i = 0; i < counts.moth; i++, k++) add([0, 0, 0], [MOTE.moth, Math.floor(i / MOTHS_PER_LAMP), H(4), H(5)]);
    for (let i = 0; i < counts.ember; i++, k++) add(fires[i % fires.length], [MOTE.ember, i / counts.ember, H(4), H(5)]);
    for (let i = 0; i < counts.drip; i++, k++) add(spout, [MOTE.drip, i, H(4), i / DRIPS], spoutFall);
    for (let s = 0; s < HIT_SLOTS; s++) for (let j = 0; j < TWIGS_PER_HIT; j++, k++) add([0, 0, 0], [MOTE.twig, s, (j + H(6)) / TWIGS_PER_HIT, H(5)]);
    this.counts = counts;
    this.count = pos.length / 3;
    if (this.count > MOTE_MAX[preset]) throw new Error(`wildwest motes: ${this.count} over ${MOTE_MAX[preset]}`);

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('aData', new THREE.Float32BufferAttribute(data, 4));
    geo.setAttribute('aExtra', new THREE.Float32BufferAttribute(extra, 4));
    this.uniforms = {
      uTime: { value: 0 }, uViewH: { value: 720 }, uWind: { value: new THREE.Vector2(WX * WIND_SPEED, WZ * WIND_SPEED) },
      uLit: { value: new THREE.Color(1, 1, 1) }, uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunUp: { value: 1 }, uSunMotes: { value: 0 },
      uGorge: { value: GORGE.pts.map((p, i) => new THREE.Vector3(p[0], p[1], GORGE.w[i])) },
      uMoth: { value: Array.from({ length: 20 }, () => new THREE.Vector4(0, -1e4, 0, 0)) },
      uHit: { value: hits.slots },
      uFogD: { value: 0 }, uFogCol: { value: new THREE.Color() }, uLights: { value: 0 },
      ...keepUniforms(keeps),
    };
    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms as unknown as Record<string, THREE.IUniform>,
      vertexShader: MOTE_VERTEX, fragmentShader: MOTE_FRAGMENT,
      transparent: true, depthWrite: false,
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    });
    this.points = new THREE.Points(geo, mat);
    this.points.name = 'wildwest-motes';
    this.points.frustumCulled = false;
    this.points.renderOrder = 3;
    this.points.visible = this.count > 0;
    this.points.onBeforeRender = (renderer) => {
      renderer.getDrawingBufferSize(this.size);
      this.uniforms.uViewH.value = this.size.y;
    };
  }

  update(time: number, atm: Atmosphere, camera: THREE.Camera) {
    const u = this.uniforms;
    u.uTime.value = time;
    const elev = litColour(atm, u.uLit.value);
    const sunUp = smooth(-2, 2, elev);
    u.uSunDir.value.copy(atm.sunDir);
    u.uSunUp.value = sunUp;
    // sun motes only while the sun is low (under 20°) and up
    u.uSunMotes.value = sunUp * (1 - smooth(17, 20, elev));
    u.uFogD.value = atm.fogDensity;
    u.uFogCol.value.copy(atm.fogColor);
    u.uLights.value = atm.lights;
    // moths: six at each of the nearest lit lamps, once `lights` passes 0.5
    const on = smooth(0.5, 0.7, atm.lights);
    const n = this.mothSlots;
    if (on > 0 && n > 0) {
      camPos.setFromMatrixPosition(camera.matrixWorld);
      this.bestD.fill(Infinity);
      const L = this.lamps;
      for (let i = 0; i < L.length; i += 3) {
        const dx = L[i] - camPos.x, dy = L[i + 1] - camPos.y, dz = L[i + 2] - camPos.z;
        const d = dx * dx + dy * dy + dz * dz;
        if (d >= this.bestD[n - 1]) continue;
        let j = n - 1;
        while (j > 0 && this.bestD[j - 1] > d) { this.bestD[j] = this.bestD[j - 1]; this.bestI[j] = this.bestI[j - 1]; j--; }
        this.bestD[j] = d; this.bestI[j] = i;
      }
      for (let s = 0; s < n; s++) {
        const i = this.bestI[s];
        if (this.bestD[s] === Infinity) u.uMoth.value[s].w = 0;
        else u.uMoth.value[s].set(L[i], L[i + 1], L[i + 2], on * (1 - smooth(60, 90, Math.sqrt(this.bestD[s]))));
      }
    } else for (let s = 0; s < n; s++) u.uMoth.value[s].w = 0;
  }

  dispose() {
    this.points.geometry.dispose();
    (this.points.material as THREE.Material).dispose();
  }
}

// ---------------------------------------------------------------- birds (§11.9)

/** Bird types, in the shader's iB.x. Bats are Tier 2. */
export const BIRD = { vulture: 0, raven: 1, swallow: 2 } as const;
export const BIRD_COUNT: Record<QualityName, { vulture: number; raven: number; swallow: number }> = {
  low: { vulture: 6, raven: 2, swallow: 0 },
  medium: { vulture: 10, raven: 2, swallow: 40 },
  high: { vulture: 14, raven: 2, swallow: 60 },
  ultra: { vulture: 18, raven: 2, swallow: 80 },
};
/** The vultures' three thermals (ATMOSPHERE 8.5): over the Rail Run, the gorge and the Sundown Grade. */
export const THERMALS: [number, number][] = [[-420, -300], [-1640, -700], [-2500, -760]];
/** The swallows' four flocks: round the Sundown Trestle and the Narrows' walls (x, y, z). */
export const FLOCKS: [number, number, number][] = [[-1628, 118, -500], [-1676, 104, -505], [-1632, 122, -690], [-1664, 98, -660]];

/** One bird, 8 triangles, span 1 (x across, z forward, y up): a tent-shaped body and two wings. */
export function birdGeometry(): THREE.InstancedBufferGeometry {
  const N = [0, 0, 0.42], T = [0, 0, -0.45], L = [-0.07, 0, 0.04], R = [0.07, 0, 0.04], U = [0, 0.05, 0.02];
  const wing = (s: number) => {
    const rf = [0.07 * s, 0, 0.12], rb = [0.07 * s, 0, -0.1], tb = [0.5 * s, 0, -0.06], tf = [0.48 * s, 0, 0.04];
    return [rf, tb, rb, rf, tf, tb];
  };
  const body = [N, L, U, N, U, R, T, U, L, T, R, U];
  const verts = [...body, ...wing(-1), ...wing(1)];
  const pos = new Float32Array(verts.length * 3), w = new Float32Array(verts.length);
  verts.forEach((v, i) => { pos.set(v, i * 3); w[i] = Math.max(0, (Math.abs(v[0]) - 0.07) / 0.43); });
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aWing', new THREE.BufferAttribute(w, 1));
  return g;
}

const BIRD_VERTEX = /* glsl */ `
attribute float aWing; attribute vec4 iA; attribute vec4 iB; attribute vec4 iC;
uniform float uTime; uniform vec3 uVis; uniform vec3 uLit; uniform vec3 uCol[3];
uniform float uRavenT; uniform vec3 uRavenFrom;
varying vec3 vCol;
${KEEP_GLSL}
vec3 birdPos(float t) {
  float type = iB.x;
  if (type < 0.5) {
    // a vulture circling its thermal, rising and sinking a little
    float a = iB.w + iB.z * t;
    return iA.xyz + vec3(cos(a) * iA.w, 3.0 * sin(0.3 * t + iB.y * 6.0), sin(a) * iA.w);
  } else if (type < 1.5) {
    // a raven: off the saloon's roof across Main Street in the countdown, then round the water tower
    float a0 = iB.w;
    vec3 q = iA.xyz + vec3(cos(a0) * iA.w, 0.0, sin(a0) * iA.w);
    float s = t - uRavenT - iB.y * 0.6;
    float D = length(q - uRavenFrom) / 12.0;
    if (uRavenT > -1e8 && s < D) {
      float u = clamp(s / D, 0.0, 1.0);
      return mix(uRavenFrom, q, u) + vec3(0.0, 6.0 * sin(3.1416 * u), 0.0) + vec3(iB.y * 2.0, 0.0, 0.0);
    }
    float a = uRavenT > -1e8 ? a0 + iB.z * (s - D) : a0 + iB.z * t;
    return iA.xyz + vec3(cos(a) * iA.w, 2.0 * sin(0.5 * t + iB.y * 5.0), sin(a) * iA.w);
  }
  // a swallow darting loops round its flock, the flock wandering by the cliff
  vec3 c = iA.xyz + vec3(8.0 * sin(0.05 * t + iC.x * 6.0), 4.0 * sin(0.07 * t + iC.y * 6.0), 8.0 * cos(0.043 * t + iC.x * 4.0));
  float r = iA.w, th = iB.w + iB.z * t;
  vec3 l = vec3(r * cos(th), 0.35 * r * sin(2.0 * th + iC.y * 6.0), 0.8 * r * sin(th));
  float al = 0.2 * t + iC.z * 6.2832, ca = cos(al), sa = sin(al);
  return c + vec3(l.x * ca - l.z * sa, l.y, l.x * sa + l.z * ca);
}
`;

const BIRD_BEGIN = /* glsl */ `
  float type = iB.x;
  vec3 P0 = birdPos(uTime - 0.05), P = birdPos(uTime), P2 = birdPos(uTime + 0.05);
  vec3 F = P2 - P0;
  F = length(F) > 1e-4 ? normalize(F) : vec3(0.0, 0.0, 1.0);
  vec3 Rt = normalize(cross(F, vec3(0.0, 1.0, 0.0)) + vec3(1e-5));
  vec3 Up = cross(Rt, F);
  float turn = dot(P2 - 2.0 * P + P0, Rt) * 400.0;
  // bank into the turn: the inside wing dips
  float bank = clamp(-turn * 0.08, -0.7, 0.7);
  float flap = 0.0, dihedral = 0.0, span = iC.w, vis;
  if (type < 0.5) {
    // gliding with a slow rocking dihedral; two flaps every 20-40 s
    float per = 20.0 + 20.0 * iB.y, ph = mod(uTime + iB.y * 40.0, per);
    flap = ph < 1.4 ? 0.35 * sin(ph * 8.976) : 0.0;
    dihedral = 0.12;
    bank += 0.08 * sin(1.3 * uTime + iB.y * 9.0);
    vis = uVis.x;
  } else if (type < 1.5) {
    float g = step(0.35, fract(uTime * 0.25 + iB.y));
    flap = 0.5 * g * sin(uTime * 25.13 + iB.y * 6.0);
    dihedral = 0.06;
    vis = uVis.y;
  } else {
    float g = step(0.3, fract(uTime * 0.6 + iC.x));
    flap = 0.6 * g * sin(uTime * 75.4 + iC.y * 6.0);
    vis = uVis.z;
  }
  if (keptOut(P)) vis = 0.0;
  float cb = cos(bank), sb = sin(bank);
  vec3 R2 = Rt * cb + Up * sb, U2 = Up * cb - Rt * sb;
  vec3 lp = position * span;
  lp.y += aWing * span * 0.5 * (flap + dihedral);
  vec3 transformed = vis > 0.01 ? P + R2 * lp.x + U2 * lp.y + F * lp.z : vec3(0.0, -1e4, 0.0);
  vCol = (type < 0.5 ? uCol[0] : (type < 1.5 ? uCol[1] : uCol[2])) * uLit;
`;

export class Birds {
  readonly mesh: THREE.Mesh;
  readonly count: number;
  readonly counts: { vulture: number; raven: number; swallow: number };
  readonly uniforms: {
    uTime: { value: number }; uVis: { value: THREE.Vector3 }; uLit: { value: THREE.Color }; uCol: { value: THREE.Color[] };
    uRavenT: { value: number }; uRavenFrom: { value: THREE.Vector3 };
    uKeepA: { value: THREE.Vector4[] }; uKeepB: { value: THREE.Vector4[] };
  };
  /** each bird's anchor (x, y, z, radius) and type, for the tests */
  readonly anchors: { type: number; x: number; y: number; z: number; r: number }[] = [];
  private grid: [number, number];
  private lastTime = -Infinity;
  private armed = true;

  constructor(track: Track, preset: QualityName, keeps: Keep[]) {
    const id = track.def.id, land = track.def.land;
    const c = BIRD_COUNT[preset];
    this.counts = { vulture: c.vulture, raven: c.raven, swallow: id === SPRINT ? c.swallow : 0 };
    const A: number[] = [], B: number[] = [], C: number[] = [];
    let k = 0;
    const H = (a: number) => hash3(k, a, 0.31);
    for (let i = 0; i < this.counts.vulture; i++, k++) {
      const [tx, tz] = THERMALS[i % THERMALS.length];
      const y = land.height(tx, tz) + 60 + 80 * H(1), r = 40 + 30 * H(2);
      A.push(tx, y, tz, r); B.push(BIRD.vulture, H(3), 0.24 * (i % THERMALS.length === 1 ? -1 : 1), H(4) * 6.2832); C.push(0, 0, 0, 1.8);
      this.anchors.push({ type: BIRD.vulture, x: tx, y, z: tz, r });
    }
    const wt = PLACE.waterTower, gy = land.height(wt.x, wt.z);
    for (let i = 0; i < this.counts.raven; i++, k++) {
      const y = gy + 15 + 10 * H(1), r = 20 + 8 * H(2);
      A.push(wt.x, y, wt.z, r); B.push(BIRD.raven, i, 0.45, 0.6 + i * 0.5); C.push(0, 0, 0, 1.0);
      this.anchors.push({ type: BIRD.raven, x: wt.x, y, z: wt.z, r });
    }
    for (let i = 0; i < this.counts.swallow; i++, k++) {
      const [fx, fy, fz] = FLOCKS[i % FLOCKS.length];
      const r = 6 + 12 * H(1), v = 10 + 4 * H(2);
      A.push(fx, fy, fz, r); B.push(BIRD.swallow, H(3), (v / r) * (H(5) < 0.5 ? -1 : 1), H(4) * 6.2832); C.push(H(6), H(7), H(8), 0.32);
      this.anchors.push({ type: BIRD.swallow, x: fx, y: fy, z: fz, r });
    }
    this.count = k;
    const geo = birdGeometry();
    geo.instanceCount = this.count;
    geo.setAttribute('iA', new THREE.InstancedBufferAttribute(new Float32Array(A), 4));
    geo.setAttribute('iB', new THREE.InstancedBufferAttribute(new Float32Array(B), 4));
    geo.setAttribute('iC', new THREE.InstancedBufferAttribute(new Float32Array(C), 4));
    const s = PLACE.saloon;
    this.uniforms = {
      uTime: { value: 0 }, uVis: { value: new THREE.Vector3() }, uLit: { value: new THREE.Color(1, 1, 1) },
      uCol: { value: ['#2a2220', '#141214', '#3a3240'].map((x) => new THREE.Color(x)) },
      uRavenT: { value: -1e9 }, uRavenFrom: { value: new THREE.Vector3(s.x + 4, land.height(s.x, s.z) + (s.h ?? 11) + 0.6, s.z) },
      ...keepUniforms(keeps),
    };
    const si = track.startIndex;
    this.grid = [track.x[si], track.z[si]];
    const mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.uniforms);
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', `#include <common>\n${BIRD_VERTEX}`)
        .replace('#include <begin_vertex>', BIRD_BEGIN);
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vCol;')
        .replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.rgb *= vCol;');
    };
    mat.customProgramCacheKey = () => 'wildwest-birds';
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.name = 'wildwest-birds';
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = false;
    this.mesh.visible = false;
  }

  update(time: number, atm: Atmosphere, camera: THREE.Camera) {
    const u = this.uniforms;
    if (time < this.lastTime - 0.5) { u.uRavenT.value = -1e9; this.armed = true; }
    this.lastTime = time;
    // the ravens leave the saloon's roof once the camera is on the grid (the countdown)
    if (this.armed) {
      camPos.setFromMatrixPosition(camera.matrixWorld);
      if (Math.hypot(camPos.x - this.grid[0], camPos.z - this.grid[1]) < 40) { u.uRavenT.value = time + 1; this.armed = false; }
    }
    u.uTime.value = time;
    litColour(atm, u.uLit.value, 0.5);
    // vultures ride the thermals once the sun is strong; the ravens roost at night; swallows 6.0-19.3
    const h = atm.hour;
    u.uVis.value.set(
      this.counts.vulture ? smooth(1.3, 1.7, atm.sunIntensity) : 0,
      this.counts.raven ? 1 - smooth(0.6, 0.8, atm.lights) : 0,
      this.counts.swallow ? smooth(5.9, 6.1, h) * (1 - smooth(19.2, 19.4, h)) : 0,
    );
    const v = u.uVis.value;
    this.mesh.visible = this.count > 0 && v.x + v.y + v.z > 0.01;
  }

  dispose() {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }
}

// ---------------------------------------------------------------- mist (§11.5)

/** One mist sheet: centre, heading of its length (radians from +x toward +z), size, lift, and whether
 *  it drapes over the ground (Boot Hill) or lies flat across, following the floor along (the gully). */
export interface Sheet { x: number; z: number; ang: number; len: number; wid: number; lift: number; drape: boolean }

/** ATMOSPHERE 7.3's six sheets: four along Rattlesnake Gully's floor, two over Boot Hill. */
export function mistSheets(preset: QualityName): Sheet[] {
  const pts = GULLY.pts;
  const at = (d: number) => {
    let left = d;
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1], L = Math.hypot(bx - ax, bz - az);
      if (left <= L) return { x: ax + ((bx - ax) * left) / L, z: az + ((bz - az) * left) / L, ang: Math.atan2(bz - az, bx - ax) };
      left -= L;
    }
    const [ax, az] = pts[pts.length - 2], [bx, bz] = pts[pts.length - 1];
    return { x: bx, z: bz, ang: Math.atan2(bz - az, bx - ax) };
  };
  const gully = [35, 75, 115, 155].map((d) => ({ ...at(d), len: 50, wid: 22, lift: 3, drape: false }));
  const boot = [
    { x: -50, z: 182, ang: 0.5, len: 40, wid: 30, lift: 1.5, drape: true },
    { x: -30, z: 200, ang: -0.3, len: 40, wid: 30, lift: 1.5, drape: true },
  ];
  return preset === 'low' ? [gully[0], gully[2], boot[0]] : [...gully, ...boot];
}

/** The mist's opacity (ATMOSPHERE 7.3, CITY.md §11.5): only before 7.5 h, as thick as the dawn haze. */
export function mistOpacity(atm: Atmosphere) {
  return 0.35 * smooth(0.0009, 0.0016, atm.fogDensity) * (1 - smooth(7.3, 7.5, atm.hour));
}

/** A 64² tileable soft noise (alpha), for the mist's drifting body. */
function mistNoise() {
  const S = 64, px = new Uint8Array(S * S * 4);
  const oct = (x: number, y: number, n: number, seed: number) => {
    const fx = (x / S) * n, fy = (y / S) * n, i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j;
    const g = (a: number, b: number) => hash3(((a % n) + n) % n, ((b % n) + n) % n, seed);
    const su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v);
    const a = g(i, j) + (g(i + 1, j) - g(i, j)) * su, b = g(i, j + 1) + (g(i + 1, j + 1) - g(i, j + 1)) * su;
    return a + (b - a) * sv;
  };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const n = 0.55 * oct(x, y, 4, 1.3) + 0.3 * oct(x, y, 8, 2.7) + 0.15 * oct(x, y, 16, 4.1);
    const o = (y * S + x) * 4;
    px[o] = px[o + 1] = px[o + 2] = 255;
    px[o + 3] = Math.round(Math.min(1, Math.max(0, (n - 0.2) / 0.6)) * 255);
  }
  return dataTexture(S, px, 'avg');
}

const MIST_VERTEX = /* glsl */ `
attribute vec2 aQ;
uniform vec3 uSunDir;
varying vec2 vQ; varying vec2 vW; varying float vBack;
`;
const MIST_FRAGMENT = /* glsl */ `
uniform sampler2D uNoise; uniform vec2 uDrift; uniform float uOpacity; uniform vec3 uCol; uniform vec3 uSunCol;
varying vec2 vQ; varying vec2 vW; varying float vBack;
`;

export class Mist {
  readonly mesh: THREE.Mesh;
  readonly sheets: Sheet[];
  readonly uniforms = {
    uNoise: { value: null as unknown as THREE.Texture }, uDrift: { value: new THREE.Vector2() }, uOpacity: { value: 0 },
    uCol: { value: new THREE.Color() }, uSunCol: { value: new THREE.Color() }, uSunDir: { value: new THREE.Vector3(0, 1, 0) },
  };
  private tex: THREE.DataTexture;
  private tint = new THREE.Color('#d8c8d8');

  constructor(track: Track, preset: QualityName) {
    const land = track.def.land;
    this.sheets = mistSheets(preset);
    const NU = 8, NV = 4;
    const pos: number[] = [], q: number[] = [], idx: number[] = [];
    for (const s of this.sheets) {
      const base = pos.length / 3;
      const fx = Math.cos(s.ang), fz = Math.sin(s.ang), rx = -fz, rz = fx;
      for (let i = 0; i <= NU; i++) {
        const a = (i / NU - 0.5) * s.len;
        // flat sheets lie `lift` over the floor: the lowest ground across the column
        let floor = Infinity;
        if (!s.drape) for (let j = 0; j <= NV; j++) {
          const b = (j / NV - 0.5) * s.wid;
          floor = Math.min(floor, land.height(s.x + fx * a + rx * b, s.z + fz * a + rz * b));
        }
        for (let j = 0; j <= NV; j++) {
          const b = (j / NV - 0.5) * s.wid;
          const x = s.x + fx * a + rx * b, z = s.z + fz * a + rz * b;
          pos.push(x, (s.drape ? land.height(x, z) : floor) + s.lift, z);
          q.push((i / NU) * 2 - 1, (j / NV) * 2 - 1);
        }
      }
      for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) {
        const a = base + i * (NV + 1) + j, b = a + NV + 1;
        idx.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('aQ', new THREE.Float32BufferAttribute(q, 2));
    geo.setIndex(idx);
    geo.computeBoundingSphere();
    this.tex = mistNoise();
    this.uniforms.uNoise.value = this.tex;
    // one pass for both faces: three.js would otherwise draw a transparent double-sided mesh twice
    const mat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true });
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.uniforms);
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', `#include <common>\n${MIST_VERTEX}`)
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vQ = aQ; vW = transformed.xz; vBack = max(0.0, dot(normalize(transformed - cameraPosition), uSunDir));');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>\n${MIST_FRAGMENT}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
  float disc = 1.0 - smoothstep(0.35, 1.0, length(vQ));
  float n = texture2D(uNoise, (vW - uDrift) / 45.0).a;
  diffuseColor.rgb = uCol + uSunCol * 0.35 * vBack * vBack;
  diffuseColor.a = uOpacity * disc * (0.45 + 0.75 * n);`);
    };
    mat.customProgramCacheKey = () => 'wildwest-mist';
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.name = 'wildwest-mist';
    this.mesh.renderOrder = 2;
    this.mesh.visible = false;
  }

  update(time: number, atm: Atmosphere) {
    const u = this.uniforms;
    const o = mistOpacity(atm);
    u.uOpacity.value = o;
    this.mesh.visible = o > 0.004;
    if (!this.mesh.visible) return;
    // drifting toward 70° at 0.3 m/s
    u.uDrift.value.set(WX * 0.3 * time, WZ * 0.3 * time);
    u.uCol.value.copy(atm.fogColor).lerp(this.tint, 0.5);
    u.uSunCol.value.copy(atm.fogSun);
    u.uSunDir.value.copy(atm.sunDir);
  }

  dispose() {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
    this.tex.dispose();
  }
}

// ---------------------------------------------------------------- the extras

export function extras(track: Track, ctx: ExtrasContext): CityExtra[] {
  const id = track.def.id;
  if (id !== SPRINT && id !== LOOP) return [];
  const preset = ctx.preset.name;
  const hits: HitRing = { slots: Array.from({ length: HIT_SLOTS }, () => new THREE.Vector4(0, 0, 0, -1e9)), next: 0 };
  const weeds = new Tumbleweeds(track, preset, ctx.shadows, hits);
  const puffs = new Puffs(track, preset, hits);
  const out: CityExtra[] = [
    {
      object: weeds.mesh,
      update: (time, _atm, camera, focus) => weeds.update(time, camera, focus),
      setShadows: (on) => weeds.setShadows(on),
      dispose: () => weeds.dispose(),
    },
    {
      object: puffs.mesh,
      update: (time, atm) => puffs.update(time, atm),
      dispose: () => puffs.dispose(),
    },
  ];
  const lights = cityLights(track);
  // Low folds the halos into the lamps' emissive: no halo draw
  if (preset !== 'low') {
    const halos = new Halos(lights);
    out.push({ object: halos.mesh, update: (time, atm) => halos.update(time, atm), dispose: () => halos.dispose() });
  }
  // Tier 1b: the motes and the birds, kept out of every flight; the mist on the loop's dawn
  const keeps = keepOuts(track);
  const motes = new Motes(track, preset, hits, lights, keeps);
  out.push({ object: motes.points, update: (time, atm, camera) => motes.update(time, atm, camera), dispose: () => motes.dispose() });
  const birds = new Birds(track, preset, keeps);
  out.push({ object: birds.mesh, update: (time, atm, camera) => birds.update(time, atm, camera), dispose: () => birds.dispose() });
  if (id === LOOP) {
    const mist = new Mist(track, preset);
    out.push({ object: mist.mesh, update: (time, atm) => mist.update(time, atm), dispose: () => mist.dispose() });
  }
  return out;
}
