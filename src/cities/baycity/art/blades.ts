// The bay city's neon blades (CITY.md 10.5's Tier 1b row): 0.6 x 2.4 m double-sided panels standing
// out from a house's front corner, 4 m up, perpendicular to the front, on 1 in 12 houses (by hash)
// within 40 m of Ridge Street (Lantern 1,791-2,192), of Fort Hill Steps (Fogline 2,559-3,056) and on
// the waterfront's blocks (the grid's lots within 125 m of the waterfront road). Each shows one of six tube
// pictures (a cocktail glass, a crab, an oyster, a bowl, a teapot, a star; night.ts's atlas cells)
// in one of five colours. Pictures only: no letters, numbers or emblems; a picture seen from behind
// is its mirror, which is fine for shapes.
//
// One merged mesh, one draw (hidden while the camera is more than 450 m from them), with night.ts's atlas and shading (0.08 + night * 2.4 times the colour,
// 35 % by day). The quads are night.ts's `SignQuad`s, so they can join the hero signs' mesh later.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import type { Atmosphere } from '../../../render/tod';
import { lots, type Lot } from '../lots';
import { HERO_SIGNS, KIND, NEON_ATLAS, cellOf, neonNight, paintNeonAtlas, signGeometry, type SignQuad } from './night';

export const BLADE_PICTURES = ['cocktail', 'crab', 'oyster', 'bowl', 'teapot', 'star'] as const;
export const BLADE_COLOURS = ['#ff3a5c', '#ff5ad0', '#ffb020', '#ff6a3a', '#c8a0ff'] as const;
/** A blade: 0.6 wide, 2.4 tall, its foot 4 m over the sidewalk, standing 0.15-0.75 m out of the front. */
export const BLADE = { w: 0.6, h: 2.4, up: 4, out: 0.15, inset: 0.25 } as const;
/** Shown only while the camera is this close (m, horizontally) to the blades' bounding box. */
export const BLADE_RANGE = 450;
/** One house in how many carries one. */
export const BLADE_ONE_IN = 12;
/** The streets they line: a route's span and the reach (m) from its centreline. */
export const BLADE_STREETS = [
  { name: 'ridge', route: 'baycity-lantern', from: 1791, to: 2192, reach: 40 },
  { name: 'fortHill', route: 'baycity-fogline', from: 2559, to: 3056, reach: 40 },
] as const;
/** The waterfront's blocks: the grid's lots within 125 m of the waterfront road (z -605), on the
 *  blocks nearest the bay (about 590 lots, so with the two streets' some 60 signs in all). */
export const WATERFRONT_BLOCKS = { roadZ: -605, reach: 125 } as const;

/** A 32-bit hash of a lot's position. */
export function lotHash(l: Pick<Lot, 'x' | 'z'>): number {
  let h = Math.imul(Math.round(l.x * 10) | 0, 0x27d4eb2d) ^ Math.imul(Math.round(l.z * 10) | 0, 0x165667b1);
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

export interface Blade {
  lot: Lot;
  where: 'ridge' | 'fortHill' | 'waterfront';
  /** the picture's centre and its width axis (the front's outward normal) */
  x: number; y: number; z: number; ux: number; uz: number;
  picture: string; colour: string;
}

/** The panel's centre for a lot: at the front corner away from the bay window, 4 m up. */
export function bladeAt(l: Lot): { x: number; y: number; z: number; ux: number; uz: number } {
  const c = Math.cos(l.yaw), s = Math.sin(l.yaw);
  const a = -l.side * (l.w / 2 - BLADE.inset), b = BLADE.out + BLADE.w / 2;
  // local (a across, b out of the front) -> world: R_y(yaw) (a, 0, b)
  return { x: l.x + a * c + b * s, y: l.y + BLADE.up + BLADE.h / 2, z: l.z - a * s + b * c, ux: s, uz: c };
}

/** The least distance from (x, z) to a track's centreline over a span (m), with the half width there. */
function nearest(t: Track, from: number, to: number, x: number, z: number) {
  let m = Infinity, hw = 0;
  const i0 = Math.max(0, Math.floor(from / t.ds)), i1 = Math.min(t.n - 1, Math.ceil(to / t.ds));
  for (let i = i0; i <= i1; i++) {
    const d = Math.hypot(t.x[i] - x, t.z[i] - z);
    if (d < m) { m = d; hw = t.halfW[i]; }
  }
  return { d: m, hw };
}

/** Whether a blade's ends stay the corridor (half width + 2.6) + 4 m off a track's road. */
export function bladeClear(t: Track, b: Pick<Blade, 'x' | 'z' | 'ux' | 'uz'>): boolean {
  for (const k of [-0.5, 0.5]) {
    const x = b.x + b.ux * BLADE.w * k, z = b.z + b.uz * BLADE.w * k;
    const { d, hw } = nearest(t, 0, t.n * t.ds, x, z);
    if (d < hw + 2.6 + 4) return false;
  }
  return true;
}

/** The blades a route shows: its own street's (Ridge Street on Lantern, Fort Hill Steps on Fogline)
 *  and the waterfront's blocks (both routes end or run there). In each place the lots are ranked by
 *  their hash and the first 1 in 12 (at least one) carry a blade, so every place gets its share;
 *  each is kept clear of the route's corridor + 4 m and of the hero signs. */
export function bladeSigns(track: Track): Blade[] {
  const street = BLADE_STREETS.find((s) => s.route === track.def.id);
  const places = new Map<Blade['where'], Lot[]>();
  let bx0 = Infinity, bx1 = -Infinity, bz0 = Infinity, bz1 = -Infinity;
  if (street) {
    for (let i = Math.floor(street.from / track.ds); i <= Math.ceil(street.to / track.ds) && i < track.n; i++) {
      bx0 = Math.min(bx0, track.x[i]); bx1 = Math.max(bx1, track.x[i]); bz0 = Math.min(bz0, track.z[i]); bz1 = Math.max(bz1, track.z[i]);
    }
  }
  const add = (k: Blade['where'], l: Lot) => { let a = places.get(k); if (!a) places.set(k, (a = [])); a.push(l); };
  for (const l of lots(track)) {
    if (street && l.x > bx0 - street.reach && l.x < bx1 + street.reach && l.z > bz0 - street.reach && l.z < bz1 + street.reach
      && nearest(track, street.from, street.to, l.x, l.z).d < street.reach) add(street.name, l);
    else if (l.sector !== 9 && l.z < WATERFRONT_BLOCKS.roadZ + WATERFRONT_BLOCKS.reach) add('waterfront', l);
  }
  const out: Blade[] = [];
  for (const [where, ls] of places) {
    const ranked = ls.map((l) => ({ l, h: lotHash(l) })).sort((a, b) => a.h - b.h);
    const take = Math.max(1, Math.round(ranked.length / BLADE_ONE_IN));
    for (const { l, h } of ranked.slice(0, take)) {
      const p = bladeAt(l);
      if (HERO_SIGNS.some((s) => Math.hypot(s.x - p.x, s.z - p.z) < 6)) continue;
      if (!bladeClear(track, p)) continue;
      const pic = BLADE_PICTURES[(h >>> 8) % BLADE_PICTURES.length];
      const col = BLADE_COLOURS[(h >>> 16) % BLADE_COLOURS.length];
      out.push({ lot: l, where, ...p, picture: pic, colour: col });
    }
  }
  return out;
}

/** The blades as night.ts's sign quads (one backed quad each, seen from both sides). */
export function bladeQuads(blades: Blade[]): SignQuad[] {
  return blades.map((b) => ({
    c: [b.x, b.y, b.z], u: [b.ux, 0, b.uz], v: [0, 1, 0], w: BLADE.w, h: BLADE.h,
    cell: cellOf(b.picture), kind: KIND.backed, colour: b.colour,
  }));
}

// ------------------------------------------------------------------------------------ the mesh

/** night.ts's atlas, painted again here (night.ts keeps its texture to itself). */
function bladeTexture(): THREE.Texture {
  const { w, h } = NEON_ATLAS;
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const g = cv.getContext('2d')!;
  paintNeonAtlas(g);
  let tex: THREE.Texture;
  const img = typeof g.getImageData === 'function' ? g.getImageData(0, 0, w, h) : null;
  if (img && img.data && img.data.length === w * h * 4) {
    const r = new Uint8Array(w * h);
    for (let i = 0; i < r.length; i++) r[i] = img.data[i * 4];
    const d = new THREE.DataTexture(r, w, h, THREE.RedFormat, THREE.UnsignedByteType);
    d.generateMipmaps = true;
    tex = d;
  } else {
    tex = new THREE.CanvasTexture(cv);
  }
  tex.flipY = false;
  tex.colorSpace = THREE.NoColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

// night.ts's shading for a backed sign: the tube over a dark panel, the colour's halo at night
const VERT = /* glsl */ `
attribute vec2 aUv; attribute vec3 aCol;
varying vec2 vUv; varying vec3 vCol;
#include <fog_pars_vertex>
void main() {
  vUv = aUv; vCol = aCol;
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const FRAG = /* glsl */ `
uniform sampler2D uAtlas;
uniform float uNight;
varying vec2 vUv; varying vec3 vCol;
#include <fog_pars_fragment>
void main() {
  float v = texture2D(uAtlas, vUv).r;
  float core = smoothstep(0.45, 0.85, v);
  float halo = clamp(v * 2.2, 0.0, 1.0) * (1.0 - core) * uNight;
  vec3 tube = vCol * (0.35 * (1.0 - uNight) + 0.08 + 2.4 * uNight);
  vec3 panel = vec3(0.016, 0.017, 0.02) * (1.0 - 0.6 * uNight);
  gl_FragColor = vec4(mix(panel, tube, core) + vCol * halo * 0.7, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

/** The blades of a route: one mesh, one draw (none when the route has none). */
export function bladeExtras(track: Track, _ctx: ExtrasContext): CityExtra[] {
  const blades = bladeSigns(track);
  if (!blades.length) return [];
  const geo = signGeometry(bladeQuads(blades));
  const tex = bladeTexture();
  const mat = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uAtlas: { value: null }, uNight: { value: 0 } }]),
    vertexShader: VERT,
    fragmentShader: FRAG,
    side: THREE.DoubleSide,
    fog: true,
  });
  mat.uniforms.uAtlas.value = tex;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'bay-neon-blades';
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  const uNight = mat.uniforms.uNight;
  // each route's blades lie in two clusters (its street and the waterfront): a box round each
  const boxes = [...new Set(blades.map((b) => b.where))].map((w) => {
    const bs = blades.filter((b) => b.where === w);
    return [Math.min(...bs.map((b) => b.x)), Math.max(...bs.map((b) => b.x)), Math.min(...bs.map((b) => b.z)), Math.max(...bs.map((b) => b.z))];
  });
  return [{
    object: mesh,
    update(_time: number, atm: Atmosphere, camera: THREE.Camera) {
      const p = camera.position;
      let near = false;
      for (const [x0, x1, z0, z1] of boxes) {
        const dx = Math.max(x0 - p.x, 0, p.x - x1), dz = Math.max(z0 - p.z, 0, p.z - z1);
        if (dx * dx + dz * dz < BLADE_RANGE * BLADE_RANGE) near = true;
      }
      mesh.visible = near;
      uNight.value = neonNight(atm.lights);
    },
    dispose() { geo.dispose(); mat.dispose(); tex.dispose(); },
  }];
}
