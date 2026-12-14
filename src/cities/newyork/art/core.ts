// New York's look core (CITY.md section 3): the API every art module uses. One city material for
// every building, bridge and girder (per-vertex colour, roughness, metal, glow and window type;
// procedural lit windows after dark; wet terms), one alpha-cut lattice material, and the sinks the
// modules append to: L0 tiles (near detail), L1 sectors (far detail), the hero meshes, the lattice,
// and plain lists of glows, lights and neon that the effect modules draw.
//
// Hiding by distance costs no draw calls and no CPU per lot: every vertex of an L1 lot or a hero
// carries its centre and a mode (aHide), and the vertex shader collapses it when the camera is on
// the wrong side of the switch radius. L0 tiles are whole meshes switched on the CPU with the same
// rule, at most every 0.25 s.
//
// FROZEN API (P2's first commit): modules may add helpers here, never change what exists.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { QualityPreset } from '../../../render/quality';
import type { Atmosphere } from '../../../render/tod';
import type { BandLike } from '../../../game/tvCams';
import type { CityExtra } from '../../artTypes';
import { worldUniforms } from '../../../world/terrainMesh';

// --------------------------------------------------------------------------------------------
// uniforms

/** New York's shared uniforms, set once a frame by the core extra (no allocation). */
export const nyUniforms = {
  uNyWet: { value: 0 },
  uNyLights: { value: 0 },
  uNyRain: { value: 0 },
  uNyFog: { value: 0 },
  uNyHour: { value: 19 },
  uNyTime: { value: 0 },
  /** camera position (world) */
  uNyCam: { value: new THREE.Vector3() },
  /** L0 radius: L0 tiles show and L1 lots hide inside it (m, by preset) */
  uNyNear: { value: 450 },
  /** hero switch radius (near mesh inside, far mesh outside) */
  uNyHero: { value: 600 },
};

/** Detail radii by preset: L0 (near tiles), heroes, L1 (far sectors drawn to the far plane). */
export function radii(p: QualityPreset) {
  switch (p.name) {
    case 'low': return { near: 350, hero: 450 };
    case 'medium': return { near: 450, hero: 600 };
    default: return { near: 600, hero: 800 };
  }
}

// --------------------------------------------------------------------------------------------
// GLSL chunks

/** Shared bob for things that float (boats; the ferry's crowd). `pivot.xyz` is the boat's centre
 *  at the waterline, `pivot.w` its phase. Returns the moved position. */
export const NY_BOB = /* glsl */ `
vec3 nyBob(vec3 p, vec4 pivot, float t) {
  float ph = pivot.w;
  float f = 0.12 + 0.08 * fract(ph * 7.31);
  float y = 0.3 * sin(t * 6.2832 * f + ph * 6.2832);
  float roll = 0.026 * sin(t * 6.2832 * f * 0.8 + ph * 11.0);
  float pitch = 0.012 * sin(t * 6.2832 * f * 1.3 + ph * 5.0);
  vec3 d = p - pivot.xyz;
  // roll about the boat's x axis, pitch about z
  float cr = cos(roll), sr = sin(roll);
  d = vec3(d.x, d.y * cr - d.z * sr, d.y * sr + d.z * cr);
  float cp = cos(pitch), sp = sin(pitch);
  d = vec3(d.x * cp - d.y * sp, d.x * sp + d.y * cp, d.z);
  return pivot.xyz + d + vec3(0.0, y, 0.0);
}
`;

const HASH = /* glsl */ `
float nyHash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
`;

// --------------------------------------------------------------------------------------------
// materials

/**
 * Surface flags per vertex (aSurf):
 *  x roughness 0..1;  y metalness 0..1;
 *  z glow: 0 none; 0 < z < 10 a steady glow of that strength (lamps, lanterns, signs) shown after
 *    dark (x uNyLights); z >= 10: always lit at (z - 10) (screens); class 4 aviation is the
 *    `blink` option (flashes at 0.5 Hz with its own phase);
 *  w windows: 0 none, 1 offices and towers, 2 homes, 3 shops (lit ground-floor fronts), 4 glass
 *    curtain wall (fine grid); lattice material: the pattern (1 truss, 2 railing, 3 grating).
 */
export interface Surf {
  rough?: number;
  metal?: number;
  glow?: number;
  /** always lit (screens, neon in the square), strength */
  lit?: number;
  windows?: 0 | 1 | 2 | 3 | 4;
  /** aviation blink phase 0..1 (flashes at 0.5 Hz); undefined = steady */
  blink?: number;
  /** lattice pattern (lattice kit only) */
  pattern?: 1 | 2 | 3;
}

function patchCity(m: THREE.MeshStandardMaterial, lattice: boolean) {
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, nyUniforms, { uNoise: worldUniforms.uNoise });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
attribute vec4 aSurf;
attribute vec3 aHide;
attribute vec2 aUv;
uniform vec3 uNyCam; uniform float uNyNear; uniform float uNyHero;
varying vec4 vSurf; varying vec2 vNyUv; varying vec3 vNyW; varying vec3 vNyN;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vSurf = aSurf; vNyUv = aUv;
if (aHide.z > 0.5) {
  float dd = distance(aHide.xy, uNyCam.xz);
  bool hide = (aHide.z < 1.5 && dd < uNyNear) || (aHide.z > 1.5 && aHide.z < 2.5 && dd >= uNyHero) || (aHide.z > 2.5 && dd < uNyHero);
  if (hide) transformed = vec3(0.0);
}`)
      .replace('#include <worldpos_vertex>', `#include <worldpos_vertex>
vNyW = (modelMatrix * vec4(transformed, 1.0)).xyz; vNyN = normalize(mat3(modelMatrix) * objectNormal);`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform float uNyWet; uniform float uNyLights; uniform float uNyRain; uniform float uNyTime;
varying vec4 vSurf; varying vec2 vNyUv; varying vec3 vNyW; varying vec3 vNyN;
${HASH}
float nyWin; vec3 nyWc;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
nyWin = 0.0; nyWc = vec3(0.0);
float nyLit = 0.0;
float wt = floor(vSurf.w + 0.5);
${lattice ? `
{
  vec2 u = vNyUv;
  float a = 0.0;
  if (wt < 1.5) { // truss: chords and X braces in 3 m panels
    vec2 f = fract(u / 3.0);
    a = max(step(f.y, 0.12) + step(0.88, f.y), max(step(abs(f.x - f.y), 0.06), step(abs(f.x + f.y - 1.0), 0.06)));
    a = max(a, step(f.x, 0.05));
  } else if (wt < 2.5) { // railing: top rail and bars every 0.15 m
    a = max(step(0.85, fract(u.y / 1.1)), step(fract(u.x / 0.15), 0.25));
  } else { // grating / fire escape
    vec2 f = fract(u / vec2(0.25, 0.9));
    a = max(step(f.x, 0.22), step(f.y, 0.12));
  }
  if (a < 0.5) discard;
}` : `
if (wt > 0.5 && abs(vNyN.y) < 0.5) {
  // window grid in metres: bays 2.4-3.0 m, storeys 3.4 m (glass walls finer)
  vec2 cs = wt > 3.5 ? vec2(1.6, 3.6) : wt > 2.5 ? vec2(4.5, 4.5) : vec2(2.2, 3.4);
  vec2 g = vNyUv / cs; vec2 f = fract(g); vec2 id = floor(g);
  float inset = wt > 3.5 ? 0.06 : 0.3;
  float win = step(inset, f.x) * step(f.x, 1.0 - inset) * step(0.32, f.y) * step(f.y, 0.82);
  // shops: callers put windows: 3 only on ground-floor fronts, so no height test here
  float share = wt < 1.5 ? 0.38 : wt < 2.5 ? 0.55 : wt < 3.5 ? 0.9 : 0.3;
  float h = nyHash(id + floor(vNyW.xz / 40.0) * 7.0);
  nyWin = win;
  nyLit = win * step(h, share * (0.35 + 0.65 * uNyLights)) * uNyLights;
  // each lit window its own lamp: mostly amber to warm tungsten, cool white rare, brightness
  // 0.35..1; a thin frame and a mullion (not on glass walls), and either a drawn blind (a dim
  // band from the top) or a room-depth falloff toward the sides and sill
  float h2 = nyHash(id * 1.73 + floor(vNyW.xz / 40.0) * 3.1 + 11.3);
  float h3 = fract(h2 * 37.17), h4 = fract(h2 * 91.7);
  vec2 lw = vec2((f.x - inset) / (1.0 - 2.0 * inset), (f.y - 0.32) / 0.5);
  float fw = wt > 3.5 ? 0.03 : 0.06;
  float pane = step(fw, lw.x) * step(lw.x, 1.0 - fw) * step(fw * 1.3, lw.y) * step(lw.y, 1.0 - fw * 1.3);
  if (wt < 2.5) pane *= step(0.03, abs(lw.x - 0.5));
  // shop fronts: three lights of glass and a dim display counter along the sill
  else if (wt < 3.5) pane *= step(0.012, abs(fract(lw.x * 3.0 + 0.5) - 0.5)) * mix(0.35, 1.0, step(0.2, lw.y));
  float depth = (1.0 - 0.45 * pow(abs(lw.x - 0.5) * 2.0, 2.0)) * (0.7 + 0.3 * lw.y);
  float blind = step(h4, 0.3) * step(1.0 - (0.25 + 0.5 * h3), lw.y);
  vec3 lamp = mix(vec3(1.0, 0.46, 0.17), vec3(1.0, 0.66, 0.36), h3);
  lamp = mix(lamp, vec3(0.46, 0.52, 0.66), step(0.94, h2));
  nyWc = lamp * (0.35 + 0.65 * h4 * h4 + 0.2 * h3) * mix(0.12, 1.0, pane) * depth * (1.0 - 0.6 * blind);
  // unlit panes: dark blue-grey glass that reflects (more sky in the indirect specular below)
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.035, 0.045, 0.06), win * 0.85);
}`}
// wet surfaces darken
diffuseColor.rgb *= 1.0 - 0.25 * uNyWet * (1.0 - vSurf.y);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor = clamp(vSurf.x * (1.0 - 0.45 * uNyWet * smoothstep(0.6, 0.95, vNyN.y)) , 0.04, 1.0);
roughnessFactor = mix(roughnessFactor, 0.08, nyWin);`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
metalnessFactor = vSurf.y;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{
  float gz = vSurf.z;
  float glow = gz >= 10.0 ? gz - 10.0 : gz * uNyLights;
  vec3 base = diffuseColor.rgb;
  totalEmissiveRadiance += base * glow * 2.0;
${lattice ? '' : `  totalEmissiveRadiance += nyWc * nyLit * 1.1;`}
}`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
${lattice ? '' : `// dark panes mirror the sky a little more than F0 alone gives (wet dusk reads in the glass)
reflectedLight.indirectSpecular *= 1.0 + (2.0 + 2.0 * uNyWet) * nyWin * (1.0 - step(0.001, nyLit));`}`);
    // aviation blink: aHide is spare for it? no: blink rides on aSurf.z's fraction is not enough, so
    // blinking glows are drawn by the glow sprites (c.glows, `blink`); the mesh part stays steady.
  };
  m.customProgramCacheKey = () => (lattice ? 'ny-lattice-1' : 'ny-city-1');
}

/** The shared materials (built once per extras() call, disposed by the core extra). */
export interface NyMaterials {
  city: THREE.MeshStandardMaterial;
  lattice: THREE.MeshStandardMaterial;
}

export function makeMaterials(): NyMaterials {
  const city = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0 });
  patchCity(city, false);
  const lattice = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.4, side: THREE.DoubleSide });
  patchCity(lattice, true);
  return { city, lattice };
}

// --------------------------------------------------------------------------------------------
// the Kit: growable typed arrays of triangles

const _c = new THREE.Color();

export interface PartOpts extends Surf {
  /** sRGB hex colour (default mid grey) */
  colour?: string;
  /** hide centre (x, z) and mode: 1 hide when the camera is within the near radius (L1 lots),
   *  2 hide beyond the hero radius (a hero's near mesh), 3 hide within it (a hero's far mesh) */
  hide?: [number, number, 1 | 2 | 3];
}

class Grow {
  a: Float32Array;
  n = 0;
  constructor(size = 1024) { this.a = new Float32Array(size); }
  push(...v: number[]) {
    if (this.n + v.length > this.a.length) {
      const b = new Float32Array(Math.max(this.a.length * 2, this.n + v.length));
      b.set(this.a); this.a = b;
    }
    for (let i = 0; i < v.length; i++) this.a[this.n++] = v[i];
  }
  view() { return this.a.subarray(0, this.n); }
}

const tv = new THREE.Vector3(), tn = new THREE.Vector3();
const e1 = new THREE.Vector3(), e2 = new THREE.Vector3();

/**
 * Triangles in world space, non-indexed. Every triangle gets: position, normal, colour (linear),
 * aUv (metres: on walls along the wall and up, on flat faces x/z), aSurf, aHide.
 */
export class Kit {
  private pos = new Grow(); private nor = new Grow(); private col = new Grow();
  private uv = new Grow(); private surf = new Grow(); private hid = new Grow();
  get triangles() { return this.pos.n / 9; }

  /** one triangle (world space) */
  tri(ax: number, ay: number, az: number, bx: number, by: number, bz: number, cx: number, cy: number, cz: number, o: PartOpts = {}) {
    e1.set(bx - ax, by - ay, bz - az); e2.set(cx - ax, cy - ay, cz - az);
    tn.crossVectors(e1, e2);
    const L = tn.length();
    if (L < 1e-9) return;
    tn.multiplyScalar(1 / L);
    _c.set(o.colour ?? '#808080');
    const s = [o.rough ?? 0.85, o.metal ?? 0, o.lit !== undefined ? 10 + o.lit : o.glow ?? 0, o.windows ?? o.pattern ?? 0];
    const h = o.hide ?? [0, 0, 0];
    // uv in metres: walls run along their horizontal tangent; flat faces use x/z
    const flat = Math.abs(tn.y) > 0.7;
    const tx = -tn.z, tz = tn.x, tl = Math.hypot(tx, tz) || 1;
    const P = [ax, ay, az, bx, by, bz, cx, cy, cz];
    for (let k = 0; k < 3; k++) {
      const x = P[k * 3], y = P[k * 3 + 1], z = P[k * 3 + 2];
      this.pos.push(x, y, z);
      this.nor.push(tn.x, tn.y, tn.z);
      this.col.push(_c.r, _c.g, _c.b);
      if (flat) this.uv.push(x, z); else this.uv.push((x * tx + z * tz) / tl, y);
      this.surf.push(s[0], s[1], s[2], s[3]);
      this.hid.push(h[0], h[1], h[2]);
    }
  }

  quad(a: THREE.Vector3Like, b: THREE.Vector3Like, c: THREE.Vector3Like, d: THREE.Vector3Like, o: PartOpts = {}) {
    this.tri(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, o);
    this.tri(a.x, a.y, a.z, c.x, c.y, c.z, d.x, d.y, d.z, o);
  }

  /**
   * A box: w along its local x, h up, d along its local z, its base centre at (x, y, z), turned by
   * yaw about y (atan2 convention: local +z goes to (sin yaw, cos yaw)). `bottom` adds the base.
   */
  box(w: number, h: number, d: number, x: number, y: number, z: number, yaw = 0, o: PartOpts = {}, bottom = false) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const P = (lx: number, ly: number, lz: number): [number, number, number] => [x + lx * c + lz * s, y + ly, z - lx * s + lz * c];
    const hw = w / 2, hd = d / 2;
    const v = [
      P(-hw, 0, -hd), P(hw, 0, -hd), P(hw, 0, hd), P(-hw, 0, hd),
      P(-hw, h, -hd), P(hw, h, -hd), P(hw, h, hd), P(-hw, h, hd),
    ];
    const f = (a: number, b: number, cc: number, dd: number) => {
      this.tri(...v[a], ...v[b], ...v[cc], o); this.tri(...v[a], ...v[cc], ...v[dd], o);
    };
    f(3, 2, 6, 7); // +z
    f(1, 0, 4, 5); // -z
    f(2, 1, 5, 6); // +x
    f(0, 3, 7, 4); // -x
    f(4, 7, 6, 5); // top
    if (bottom) f(0, 1, 2, 3);
  }

  /** A beam of w x h cross-section from a to b (its top kept up). */
  beam(a: THREE.Vector3Like, b: THREE.Vector3Like, w: number, h: number, o: PartOpts = {}) {
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
    const len = Math.hypot(dx, dy, dz);
    const g = new THREE.BoxGeometry(w, h, len);
    g.rotateX(-Math.atan2(dy, Math.hypot(dx, dz)));
    g.rotateY(Math.atan2(dx, dz));
    g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    this.geo(g, undefined, o);
    g.dispose();
  }

  /** Any three.js geometry (indexed or not), moved by `m` (world space when omitted). */
  geo(g: THREE.BufferGeometry, m: THREE.Matrix4 | undefined, o: PartOpts = {}) {
    const p = g.getAttribute('position') as THREE.BufferAttribute;
    const idx = g.index;
    const count = idx ? idx.count : p.count;
    const P = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    for (let i = 0; i < count; i += 3) {
      for (let k = 0; k < 3; k++) {
        const vi = idx ? idx.getX(i + k) : i + k;
        tv.fromBufferAttribute(p, vi);
        if (m) tv.applyMatrix4(m);
        P[k * 3] = tv.x; P[k * 3 + 1] = tv.y; P[k * 3 + 2] = tv.z;
      }
      this.tri(P[0], P[1], P[2], P[3], P[4], P[5], P[6], P[7], P[8], o);
    }
  }

  /** The geometry (null when empty). */
  finish(): THREE.BufferGeometry | null {
    if (!this.pos.n) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos.view().slice(), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(this.nor.view().slice(), 3));
    g.setAttribute('color', new THREE.BufferAttribute(this.col.view().slice(), 3));
    g.setAttribute('aUv', new THREE.BufferAttribute(this.uv.view().slice(), 2));
    g.setAttribute('aSurf', new THREE.BufferAttribute(this.surf.view().slice(), 4));
    g.setAttribute('aHide', new THREE.BufferAttribute(this.hid.view().slice(), 3));
    g.computeBoundingSphere();
    g.computeBoundingBox();
    return g;
  }
}

/** Matrix for a part at (x, y, z) turned by yaw (atan2 convention) and scaled. */
export function at(x: number, y: number, z: number, yaw = 0, sx = 1, sy = 1, sz = 1) {
  return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw), new THREE.Vector3(sx, sy, sz));
}

// --------------------------------------------------------------------------------------------
// sinks

/** L0 tiles (near detail, whole meshes switched on the CPU) and L1 sectors (far detail). */
export class TileSink {
  static readonly TILE = 300;
  static readonly SECTOR = 1200;
  readonly near = new Map<string, { kit: Kit; cx: number; cz: number }>();
  readonly far = new Map<string, Kit>();
  /** the L0 tile Kit holding (x, z) */
  nearAt(x: number, z: number): Kit {
    const T = TileSink.TILE;
    const i = Math.floor(x / T), j = Math.floor(z / T), key = `${i},${j}`;
    let t = this.near.get(key);
    if (!t) { t = { kit: new Kit(), cx: (i + 0.5) * T, cz: (j + 0.5) * T }; this.near.set(key, t); }
    return t.kit;
  }
  /** The L0 tile centre for (x, z): an L1 part of a lot standing there passes it as its `hide`. */
  tileCentre(x: number, z: number): [number, number] {
    const T = TileSink.TILE;
    return [(Math.floor(x / T) + 0.5) * T, (Math.floor(z / T) + 0.5) * T];
  }
  /** the L1 sector Kit holding (x, z). Parts of lots that also have an L0 version must pass
   *  `hide: [...tileCentre(x, z), 1]` so they vanish where their tile shows. */
  farAt(x: number, z: number): Kit {
    const S = TileSink.SECTOR;
    const key = `${Math.floor(x / S)},${Math.floor(z / S)}`;
    let k = this.far.get(key);
    if (!k) { k = new Kit(); this.far.set(key, k); }
    return k;
  }
}

/** Hero meshes: a near and a far Kit for the whole city (parts carry their hero's centre). */
export class HeroSink {
  readonly nearKit = new Kit();
  readonly farKit = new Kit();
  /** the near Kit; pass `hide: [x, z, 2]` with the hero's centre on every part */
  near() { return this.nearKit; }
  /** the far Kit; pass `hide: [x, z, 3]` with the hero's centre on every part */
  far() { return this.farKit; }
}

export interface Glow {
  x: number; y: number; z: number;
  /** sRGB hex */
  colour: string;
  /** sprite size (m) */
  size: number;
  intensity: number;
  /** blink frequency (Hz, 0 steady) and phase 0..1 */
  blink?: number; phase?: number;
  /** drawn without fog (aviation lights far away) */
  noFog?: boolean;
  /** shown by day too (screens, the square's neon) */
  always?: boolean;
  /** what it is, so the lights module can animate it ('lamp', 'signal-r', 'signal-a', 'signal-g',
   *  'beacon', 'aviation', 'flood', 'neon', 'work', ...) */
  kind?: string;
}
export interface LightSource {
  x: number; y: number; z: number;
  colour: string;
  /** reach (m) */
  radius: number;
  /** reflection-streak gain (lamps 1, neon 1.6, screens 1.2, signals 1.2) */
  gain: number;
}
export interface NeonSign {
  x: number; y: number; z: number;
  /** facing (atan2 convention: the sign's front looks along (sin yaw, cos yaw)) */
  yaw: number;
  w: number; h: number;
  colour: string;
  /** pictogram name (P4 draws them) */
  picture: string;
  flicker?: boolean;
}

/** Everything an art module gets. */
export interface NyCtx {
  track: Track;
  route: string;
  preset: QualityPreset;
  shadows: boolean;
  mats: NyMaterials;
  tiles: TileSink;
  /** the city-wide lattice mesh (fire escapes, railings, trusses, hangers): pass `pattern` */
  lattice: Kit;
  heroes: HeroSink;
  glows: Glow[];
  lights: LightSource[];
  neon: NeonSign[];
  bands: BandLike[];
  /** both routes' tracks (built once per page load), for structures one route doesn't drive */
  tracks: Record<string, Track>;
}

export type ArtModule = (c: NyCtx) => CityExtra[];

/** Wrap an object as a CityExtra. */
export function extra(object: THREE.Object3D, o: { update?: CityExtra['update']; bands?: BandLike[]; dispose?: () => void; setShadows?: (on: boolean) => void } = {}): CityExtra {
  return {
    object,
    update: o.update,
    bands: o.bands,
    setShadows: o.setShadows,
    dispose: o.dispose ?? (() => {
      object.traverse((ch) => { if ((ch as THREE.Mesh).isMesh) (ch as THREE.Mesh).geometry.dispose(); });
    }),
  };
}

/** Set the shared uniforms from the atmosphere (the core extra calls it every frame). */
export function setUniforms(time: number, atm: Atmosphere, camera: THREE.Camera) {
  const u = nyUniforms;
  u.uNyWet.value = atm.wetness;
  u.uNyLights.value = atm.lights;
  u.uNyRain.value = atm.rain;
  u.uNyFog.value = 1 - atm.visibility;
  u.uNyHour.value = atm.hour;
  u.uNyTime.value = time;
  camera.getWorldPosition(u.uNyCam.value);
}
