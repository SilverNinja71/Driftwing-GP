// Life and light (CITY.md §11.6, §11.8, §11.10; ATMOSPHERE 8.1, 8.2, 8.4, 9.1): three extras,
// one draw each on Medium.
//
//   wildwest-tumbleweeds  one InstancedMesh (6 / 12 / 24 / 32 by preset, 160 triangles each) rolling with
//                         the wind in LAYOUT 4.7's lanes; the only per-frame buffer work in this file is
//                         their ≤ 32 matrices. A weed within reach of the focus car (E6′) hides for 4 s and
//                         leaves a dust puff. The scripted Main Street crossing runs once the camera is on
//                         the grid. Shadows on High and up.
//   wildwest-puffs        one instanced draw of soft camera-facing quads, simulated in the vertex shader
//                         from static attributes and uniforms: the Sundown Mail's steam (mailState(), a
//                         32-slot uniform ring), the forge and five chimneys, the dust devils (off on Low)
//                         and the tumbleweeds' hit puffs (a 4-slot ring). W12's backlight is in the shader.
//                         Puffs within 10 m of a glide line, above it, are culled (the glide is never fogged).
//   wildwest-halos        one additive instanced draw, a quad per cityLights(track) entry, sized and flickered
//                         per §8.5; hidden while atm.lights < 0.05 (nothing by day) and not built on Low.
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
import { mailState } from './rail';
import { hash3, vnoise } from './geo';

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

/** A white-on-transparent RGBA DataTexture with a mip chain built here (`reduce` picks each texel's
 *  alpha from its four parents), so thin strokes survive at a distance. */
function dataTexture(size: number, px: Uint8Array, reduce: 'avg' | 'keep'): THREE.DataTexture {
  const tex = new THREE.DataTexture(px, size, size, THREE.RGBAFormat);
  const mips: { data: Uint8Array; width: number; height: number }[] = [{ data: px, width: size, height: size }];
  let prev = px, s = size;
  while (s > 1) {
    const n = s >> 1, out = new Uint8Array(n * n * 4);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      let sum = 0, max = 0;
      for (let k = 0; k < 4; k++) {
        const a = prev[(((y * 2 + (k >> 1)) * s) + x * 2 + (k & 1)) * 4 + 3];
        sum += a; if (a > max) max = a;
      }
      const o = (y * n + x) * 4;
      out[o] = out[o + 1] = out[o + 2] = 255;
      out[o + 3] = reduce === 'avg' ? sum / 4 : (max + sum / 4) / 2;
    }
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

/** One tumbleweed's shape: a lumpy twig shell around a denser core, 160 triangles, 0.96 m across at scale 1
 *  (ATMOSPHERE 8.1). The shell's UVs are spherical over the twig texture; the core's all point at the
 *  texture's solid block, so one alpha-tested material serves both. */
export function tumbleweedGeometry(): THREE.BufferGeometry {
  const part = (sx: number, sy: number, sz: number, lump: number, colour: string, core: boolean, seed: number) => {
    const g = new THREE.IcosahedronGeometry(1, 1); // 80 triangles, not indexed
    const p = g.getAttribute('position') as THREE.BufferAttribute;
    const uv = g.getAttribute('uv') as THREE.BufferAttribute;
    const col = new Float32Array(p.count * 3);
    const c = new THREE.Color(colour);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const k = 1 + lump * vnoise(x * 1.7 + seed, y * 1.7, z * 1.7 - seed);
      p.setXYZ(i, x * sx * k, y * sy * k, z * sz * k);
      if (core) uv.setXY(i, 0.045, 0.045);
      else uv.setXY(i, (Math.atan2(z, x) / (2 * Math.PI) + 0.5) * 2, (Math.asin(Math.max(-1, Math.min(1, y))) / Math.PI + 0.5) * 1.5);
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  };
  const shell = part(0.55, 0.5, 0.55, 0.25, '#b89a6e', false, 3.1);
  const core = part(0.36, 0.32, 0.36, 0.4, '#8a6f4c', true, 9.7);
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

/** The twig texture: 60 one-pixel strokes, white on transparent, and a solid 6 × 6 block in one corner. */
function twigTexture() {
  const S = 64, px = new Uint8Array(S * S * 4);
  const plot = (x: number, y: number) => {
    const o = ((((y % S) + S) % S) * S + (((x % S) + S) % S)) * 4;
    px[o] = px[o + 1] = px[o + 2] = 255; px[o + 3] = 255;
  };
  for (let s = 0; s < 60; s++) {
    const x0 = hash3(s, 1, 2) * S, y0 = hash3(s, 3, 4) * S;
    const ang = hash3(s, 5, 6) * Math.PI * 2, len = 8 + hash3(s, 7, 8) * 22;
    const steps = Math.ceil(len);
    // a gentle curve, like a dry stem
    const bend = (hash3(s, 9, 10) - 0.5) * 0.06;
    let x = x0, y = y0, a = ang;
    for (let k = 0; k < steps; k++) { plot(Math.round(x), Math.round(y)); x += Math.cos(a); y += Math.sin(a); a += bend; }
  }
  for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) plot(x, y);
  return dataTexture(S, px, 'keep');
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
  ];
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
  // Low folds the halos into the lamps' emissive: no halo draw
  if (preset !== 'low') {
    const halos = new Halos(cityLights(track));
    out.push({ object: halos.mesh, update: (time, atm) => halos.update(time, atm), dispose: () => halos.dispose() });
  }
  return out;
}
