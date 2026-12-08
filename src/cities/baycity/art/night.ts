// The bay city's neon (CITY.md 10.5; ATMOSPHERE 9.4's places, its words replaced by pictures):
// one merged mesh of sign quads over a 1,024 x 512 single-channel atlas (8 x 4 cells of 128 px)
// of tube-line pictures, drawn with paths only (never text), lineWidth 6 and round caps. Each
// sign takes its colour from its vertices; the tubes glow 0.08 + night * 2.4 times the colour and
// read as the colour at 35 % by day. One draw call for every sign in the city.
//
// A picture is drawn in a virtual box of 128 * aspect by 128 px squeezed into its square cell, so
// a 12 x 6 m roof sign or a 0.6 x 2.4 m blade shows round tubes of one width when stretched back.

import * as THREE from 'three';
import { bladeQuads, bladeSigns } from './blades';
import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { LM } from '../places';
import { bayHeight } from '../region';
import { HOTELS, hotelBase } from './heights';

// ------------------------------------------------------------------------------------ the atlas

export const NEON_ATLAS = { w: 1024, h: 512, cols: 8, rows: 4, cell: 128 } as const;

type G = CanvasRenderingContext2D;
/** The path calls a picture makes. */
type Pen = Pick<G, 'moveTo' | 'lineTo' | 'quadraticCurveTo' | 'bezierCurveTo' | 'arc' | 'closePath'>;
/** A picture: its aspect (width / height of the quad it is made for) and its tube paths, in a
 *  box 128 * aspect wide and 128 high (a blade's paths are drawn 4 times larger, in a 128 x 512
 *  virtual box, so its tubes are as thin as the others'). */
interface Picture { name: string; aspect: number; draw(g: Pen, W: number): void }

/** A pen that scales every coordinate (and radius) by f. */
function scaledPen(g: G, f: number): Pen {
  return {
    moveTo: (x, y) => g.moveTo(x * f, y * f),
    lineTo: (x, y) => g.lineTo(x * f, y * f),
    quadraticCurveTo: (a, b, x, y) => g.quadraticCurveTo(a * f, b * f, x * f, y * f),
    bezierCurveTo: (a, b, c, d, x, y) => g.bezierCurveTo(a * f, b * f, c * f, d * f, x * f, y * f),
    arc: (x, y, r, a0, a1, ccw) => g.arc(x * f, y * f, r * f, a0, a1, ccw),
    closePath: () => g.closePath(),
  };
}

const BLADE = 0.25; // 0.6 x 2.4 m

/** A blade's frame: a tube round the edge. */
const frame = (g: Pen, W: number) => { g.moveTo(4, 6); g.lineTo(W - 4, 6); g.lineTo(W - 4, 122); g.lineTo(4, 122); g.closePath(); };

/** Every picture, in atlas order (cells 0..). No letters, numbers or emblems: shapes only. */
export const NEON_PICTURES: Picture[] = [
  { name: 'gull', aspect: 2, draw(g) {
    // a gull gliding, its wings spread in a long shallow M
    g.moveTo(22, 58); g.quadraticCurveTo(58, 26, 96, 50); g.quadraticCurveTo(112, 60, 128, 70);
    g.quadraticCurveTo(144, 60, 160, 50); g.quadraticCurveTo(198, 26, 234, 58);
    // a slim body under the wings' joint, the fanned tail and a small round head with its beak
    g.moveTo(108, 80); g.quadraticCurveTo(130, 94, 156, 82); g.quadraticCurveTo(130, 74, 108, 80);
    g.moveTo(156, 82); g.lineTo(176, 76); g.lineTo(174, 92); g.closePath();
    g.moveTo(106, 80); g.arc(98, 80, 8, 0, Math.PI * 2);
    g.moveTo(90, 80); g.lineTo(78, 84);
  } },
  { name: 'fish', aspect: 2.4, draw(g) {
    // a fat fish swimming left, a forked tail, an eye, a gill and two bubbles
    g.moveTo(60, 64); g.bezierCurveTo(90, 22, 180, 22, 220, 64); g.bezierCurveTo(180, 106, 90, 106, 60, 64);
    g.moveTo(220, 64); g.lineTo(272, 34); g.lineTo(256, 64); g.lineTo(272, 94); g.closePath();
    g.moveTo(98, 56); g.arc(94, 56, 4, 0, Math.PI * 2);
    g.moveTo(130, 44); g.quadraticCurveTo(140, 64, 130, 84);
    g.moveTo(40, 40); g.arc(34, 40, 6, 0, Math.PI * 2);
    g.moveTo(24, 20); g.arc(20, 20, 4, 0, Math.PI * 2);
  } },
  { name: 'sailboat', aspect: 1, draw(g) {
    // a sloop: a tall main, a jib, the hull and the waves
    g.moveTo(62, 14); g.lineTo(62, 88); g.lineTo(26, 88); g.closePath();
    g.moveTo(68, 22); g.lineTo(104, 88); g.lineTo(68, 88); g.closePath();
    g.moveTo(14, 94); g.lineTo(114, 94); g.lineTo(100, 108); g.lineTo(28, 108); g.closePath();
    g.moveTo(10, 120); g.quadraticCurveTo(26, 112, 42, 120); g.quadraticCurveTo(58, 128, 74, 120); g.quadraticCurveTo(90, 112, 106, 120);
  } },
  { name: 'bell', aspect: 1, draw(g) {
    // a hand bell: the dome, the flared lip, the clapper and a loop on top, and two ringing marks
    g.moveTo(30, 96); g.bezierCurveTo(40, 86, 36, 30, 64, 30); g.bezierCurveTo(92, 30, 88, 86, 98, 96); g.closePath();
    g.moveTo(22, 100); g.lineTo(106, 100);
    g.moveTo(70, 112); g.arc(64, 112, 6, 0, Math.PI * 2);
    g.moveTo(64, 30); g.lineTo(64, 22); g.moveTo(70, 16); g.arc(64, 16, 6, 0, Math.PI * 2);
    g.moveTo(16, 46); g.lineTo(24, 54); g.moveTo(112, 46); g.lineTo(104, 54);
  } },
  { name: 'cup', aspect: BLADE, draw(g, W) {
    // a blade: the frame, a cup with its handle on a saucer, low in the blade (the steam is its own cell)
    frame(g, W);
    g.moveTo(8, 80); g.lineTo(23, 80); g.lineTo(20, 104); g.lineTo(11, 104); g.closePath();
    g.moveTo(23, 85); g.quadraticCurveTo(29, 90, 22, 97);
    g.moveTo(6, 111); g.lineTo(26, 111);
  } },
  { name: 'steam', aspect: BLADE, draw(g) {
    // two wisps rising from the cup
    for (const x of [12, 20]) { g.moveTo(x, 72); g.quadraticCurveTo(x - 4, 60, x, 48); g.quadraticCurveTo(x + 4, 36, x, 22); }
  } },
  { name: 'lantern', aspect: BLADE, draw(g, W) {
    // a blade: the frame and a hanging lantern with its hook, cap, glass and flame
    frame(g, W);
    g.moveTo(16, 14); g.lineTo(16, 28);
    g.moveTo(11, 30); g.lineTo(21, 30); g.lineTo(25, 40); g.lineTo(7, 40); g.closePath();
    g.moveTo(9, 40); g.lineTo(9, 86); g.moveTo(23, 40); g.lineTo(23, 86);
    g.moveTo(7, 86); g.lineTo(25, 86); g.lineTo(21, 96); g.lineTo(11, 96); g.closePath();
    g.moveTo(16, 52); g.quadraticCurveTo(21, 64, 16, 76); g.quadraticCurveTo(11, 64, 16, 52);
    g.moveTo(16, 102); g.lineTo(16, 112);
  } },
  // Tier 1b's blades (a cocktail glass, a crab, an oyster, a bowl, a teapot, a star)
  { name: 'cocktail', aspect: BLADE, draw(g, W) {
    frame(g, W);
    g.moveTo(6, 40); g.lineTo(26, 40); g.lineTo(16, 70); g.closePath();
    g.moveTo(16, 70); g.lineTo(16, 98); g.moveTo(9, 100); g.lineTo(23, 100);
    g.moveTo(21, 40); g.lineTo(25, 24);
  } },
  { name: 'crab', aspect: BLADE, draw(g, W) {
    frame(g, W);
    g.moveTo(25, 72); g.arc(16, 72, 9, 0, Math.PI * 2);
    g.moveTo(10, 64); g.lineTo(8, 46); g.moveTo(22, 64); g.lineTo(24, 46);
    g.moveTo(6, 44); g.lineTo(11, 38); g.moveTo(26, 44); g.lineTo(21, 38);
    for (const y of [70, 78, 86]) { g.moveTo(8, y); g.lineTo(6, y + 6); g.moveTo(24, y); g.lineTo(26, y + 6); }
  } },
  { name: 'oyster', aspect: BLADE, draw(g, W) {
    frame(g, W);
    g.moveTo(6, 70); g.quadraticCurveTo(16, 44, 26, 70); g.quadraticCurveTo(16, 84, 6, 70);
    g.moveTo(19, 66); g.arc(16, 66, 3, 0, Math.PI * 2);
    g.moveTo(6, 70); g.quadraticCurveTo(16, 96, 26, 70);
  } },
  { name: 'bowl', aspect: BLADE, draw(g, W) {
    frame(g, W);
    g.moveTo(6, 70); g.lineTo(26, 70); g.quadraticCurveTo(26, 92, 16, 92); g.quadraticCurveTo(6, 92, 6, 70);
    g.moveTo(10, 98); g.lineTo(22, 98);
    for (const x of [12, 20]) { g.moveTo(x, 62); g.quadraticCurveTo(x - 3, 52, x, 42); }
  } },
  { name: 'teapot', aspect: BLADE, draw(g, W) {
    frame(g, W);
    g.moveTo(8, 90); g.quadraticCurveTo(6, 62, 16, 62); g.quadraticCurveTo(26, 62, 24, 90); g.closePath();
    g.moveTo(24, 70); g.quadraticCurveTo(28, 76, 24, 84);
    g.moveTo(8, 72); g.lineTo(5, 62);
    g.moveTo(16, 62); g.lineTo(16, 56);
  } },
  { name: 'star', aspect: BLADE, draw(g, W) {
    frame(g, W);
    for (let k = 0; k <= 10; k++) {
      const a = -Math.PI / 2 + (k * Math.PI) / 5, r = k % 2 ? 4.5 : 10;
      const x = 16 + r * Math.cos(a), y = 64 + r * 4 * Math.sin(a);
      if (k) g.lineTo(x, y); else g.moveTo(x, y);
    }
  } },
];

/** A cell's index by picture name. */
export const cellOf = (name: string) => NEON_PICTURES.findIndex((p) => p.name === name);
/** The last cell stays black: posts sample it. */
export const BLANK_CELL = NEON_ATLAS.cols * NEON_ATLAS.rows - 1;

/** Paint the atlas on a 2D context: black, then each picture's halo and its tube (paths only). */
export function paintNeonAtlas(g: G) {
  const { w, h, cols, cell } = NEON_ATLAS;
  g.fillStyle = '#000';
  g.fillRect(0, 0, w, h);
  NEON_PICTURES.forEach((p, i) => {
    const ox = (i % cols) * cell, oy = Math.floor(i / cols) * cell;
    const W = 128 * p.aspect, f = p.aspect < 1 ? 1 / p.aspect : 1;
    g.save();
    g.beginPath(); g.rect(ox + 2, oy + 2, cell - 4, cell - 4); g.clip();
    g.translate(ox, oy);
    g.scale(cell / (W * f), cell / (128 * f));
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); p.draw(scaledPen(g, f), W);
    // the halo (soft, wide and dim), then the tube itself
    g.strokeStyle = 'rgba(255,255,255,0.16)'; g.lineWidth = 18; g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.22)'; g.lineWidth = 11; g.stroke();
    g.strokeStyle = '#fff'; g.lineWidth = 6; g.stroke();
    g.restore();
  });
}

/** The atlas as a single-channel texture (R8, mipmapped), or the canvas itself where pixels
 *  can't be read back. Rows run top to bottom (flipY false) either way. */
function neonTexture(): THREE.Texture {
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

// ------------------------------------------------------------------------------------ the signs

/** How a quad is drawn: open tubes in the air, tubes on a dark backing panel, plain dark metal
 *  (posts), or open tubes that flicker with the plaza's steam. */
export const KIND = { open: 0, backed: 1, dark: 2, steam: 3 } as const;

export interface SignQuad {
  /** centre, the unit axis along the width (the viewer's right) and the unit axis up */
  c: [number, number, number]; u: [number, number, number]; v: [number, number, number];
  w: number; h: number; cell: number; kind: number; colour: string;
}

export interface HeroSign {
  name: string; picture: string; colour: string;
  /** the centre of the picture */
  x: number; y: number; z: number;
  w: number; h: number;
  /** the unit horizontal axis along the sign's width, to the right of a viewer facing it */
  ux: number; uz: number;
  backed: boolean;
}

const SQ = Math.SQRT1_2;
// the taller hotel (turned 7 degrees): a 12 x 6 m open roof sign straddling the mansard's
// north-west hip, 15 m west and 7.5 m north of the body's centre in the hotel's own frame, facing
// north-west; its bottom clears the hip line (2.8 m over the mansard's foot there) and two legs
// stand on the roof slopes either side
const HB = HOTELS[1], HB_ROOF = hotelBase(1) + HB.h - 6.8;
const toWorld = (lx: number, lz: number): [number, number] => {
  const c = Math.cos(HB.yaw), s = Math.sin(HB.yaw);
  return [lx * c + lz * s, -lx * s + lz * c];
};
const HOTEL_OFF = toWorld(-15, -7.5), HOTEL_U = toWorld(-SQ, SQ);
const HOTEL_C = [HB.x + HOTEL_OFF[0], HB_ROOF + 3.0 + 3, HB.z + HOTEL_OFF[1]] as const;
/** the gull sign's legs: from inside the roof slope (1.2 m over the mansard's foot) to the sign */
export const HOTEL_LEG_Y0 = HB_ROOF + 1.2;
// the plaza's blade: Lantern s 2,950, 15 m left of the centreline (5.5 m past the corridor), the
// blade across the road's line so both directions see it
const PLAZA = { x: 284.15 - 0.797 * 15, z: -573.71 + 0.604 * 15, ux: 0.797, uz: -0.604 };
// Ridge Street's blade: the north-west corner of the crossing at x 180 (the street runs along
// z -80); at road level (the terraced street stands above the ground here)
export const RIDGE_BLADE = { x: 171, z: -95, y: 78.1 };

/** The six hero signs of CITY.md 10.5. */
export const HERO_SIGNS: HeroSign[] = [
  { name: 'hotel', picture: 'gull', colour: '#ff4a3a', x: HOTEL_C[0], y: HOTEL_C[1], z: HOTEL_C[2], w: 12, h: 6, ux: HOTEL_U[0], uz: HOTEL_U[1], backed: false },
  // the clock pier's shed: its south face (z -665), x 167-173, under the eaves (y 12)
  { name: 'pier', picture: 'fish', colour: '#5ab4ff', x: 170, y: 10.75, z: -664.85, w: 6, h: 2.5, ux: 1, uz: 0, backed: true },
  // the yacht club (6 x 18 m along the west mole): its east face, over the basin
  { name: 'yacht', picture: 'sailboat', colour: '#7cf0c0', x: LM.yachtClub.x + LM.yachtClub.w / 2 + 0.15, y: LM.yachtClub.y + 5.2, z: LM.yachtClub.z, w: 3, h: 3, ux: 0, uz: -1, backed: true },
  // the turntable's kiosk sign on its post at the turntable's road side, facing the waterfront
  { name: 'kiosk', picture: 'bell', colour: '#ffd24a', x: LM.turntable.x + 8, y: LM.turntable.y + 3.2, z: LM.turntable.z + 7, w: 1.2, h: 1.2, ux: 1, uz: 0, backed: true },
  { name: 'plaza', picture: 'cup', colour: '#4ad8ff', x: PLAZA.x, y: bayHeight(PLAZA.x, PLAZA.z) + 5.2, z: PLAZA.z, w: 0.6, h: 2.4, ux: PLAZA.ux, uz: PLAZA.uz, backed: true },
  { name: 'ridge', picture: 'lantern', colour: '#ffe8c0', x: RIDGE_BLADE.x, y: RIDGE_BLADE.y + 5.2, z: RIDGE_BLADE.z, w: 0.6, h: 2.4, ux: 0, uz: 1, backed: true },
];

/** Every quad of the hero signs: the pictures, their panels and posts. */
export function signQuads(signs: HeroSign[] = HERO_SIGNS): SignQuad[] {
  const out: SignQuad[] = [];
  const up: [number, number, number] = [0, 1, 0];
  // a dark post: four sides of a square prism from y0 to y1
  const post = (x: number, z: number, y0: number, y1: number, r: number) => {
    for (const [nx, nz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      out.push({ c: [x + nx * r, (y0 + y1) / 2, z + nz * r], u: [-nz, 0, nx], v: up, w: 2 * r, h: y1 - y0, cell: BLANK_CELL, kind: KIND.dark, colour: '#000000' });
    }
  };
  for (const s of signs) {
    const u: [number, number, number] = [s.ux, 0, s.uz];
    const c: [number, number, number] = [s.x, s.y, s.z];
    out.push({ c, u, v: up, w: s.w, h: s.h, cell: cellOf(s.picture), kind: s.backed ? KIND.backed : KIND.open, colour: s.colour });
    if (s.picture === 'cup') out.push({ c, u, v: up, w: s.w, h: s.h, cell: cellOf('steam'), kind: KIND.steam, colour: s.colour });
    if (s.name === 'hotel') {
      // two legs down into the mansard
      // three legs down into the roof slopes and a rail along the sign's foot (it stands, not floats)
      for (const k of [-0.35, 0, 0.35]) post(s.x + s.ux * s.w * k, s.z + s.uz * s.w * k, HOTEL_LEG_Y0, s.y - s.h / 2 + 0.2, 0.22);
      out.push({ c: [s.x, s.y - s.h / 2 - 0.25, s.z], u, v: up, w: s.w + 0.4, h: 0.45, cell: BLANK_CELL, kind: KIND.dark, colour: '#000000' });
    } else if (s.name === 'plaza' || s.name === 'ridge' || s.name === 'kiosk') {
      // the blades and the kiosk's sign stand on slim posts (a house's bracket may take a
      // blade's place later)
      const g = s.name === 'ridge' ? RIDGE_BLADE.y - 4 : bayHeight(s.x, s.z) - 0.2;
      post(s.x, s.z, g, s.y - s.h / 2, 0.06);
    }
  }
  return out;
}

/** The geometry of a list of quads: position, the atlas uv, the colour (linear) and the kind. */
export function signGeometry(qs: SignQuad[]): THREE.BufferGeometry {
  const n = qs.length * 4;
  const P = new Float32Array(n * 3), U = new Float32Array(n * 2), C = new Float32Array(n * 3), K = new Float32Array(n);
  const I = new Uint16Array(qs.length * 6);
  const col = new THREE.Color();
  const { w: AW, h: AH, cols, cell: CS } = NEON_ATLAS;
  const inset = 2;
  const corners: [number, number][] = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]];
  qs.forEach((q, k) => {
    col.set(q.colour);
    const cx = (q.cell % cols) * CS, cy = Math.floor(q.cell / cols) * CS;
    corners.forEach(([a, b], j) => {
      const v = k * 4 + j;
      for (let d = 0; d < 3; d++) P[v * 3 + d] = q.c[d] + q.u[d] * a * q.w + q.v[d] * b * q.h;
      U[v * 2] = (cx + inset + (a + 0.5) * (CS - 2 * inset)) / AW;
      U[v * 2 + 1] = (cy + inset + (0.5 - b) * (CS - 2 * inset)) / AH;
      C[v * 3] = col.r; C[v * 3 + 1] = col.g; C[v * 3 + 2] = col.b;
      K[v] = q.kind;
    });
    I.set([k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3], k * 6);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  geo.setAttribute('aUv', new THREE.BufferAttribute(U, 2));
  geo.setAttribute('aCol', new THREE.BufferAttribute(C, 3));
  geo.setAttribute('aKind', new THREE.BufferAttribute(K, 1));
  geo.setIndex(new THREE.BufferAttribute(I, 1));
  geo.computeBoundingSphere();
  return geo;
}

/** Whether the plaza cup's steam is lit at time t (s): it drops out for 0.08 s three times in a
 *  row (0.12 s apart) every 7 s. */
export function steamOn(t: number): boolean {
  const p = ((t % 7) + 7) % 7;
  return !(p < 0.08 || (p >= 0.2 && p < 0.28) || (p >= 0.4 && p < 0.48));
}

/** The neon's night: smoothstep(0.15, 0.85, lights). */
export function neonNight(lights: number): number {
  const t = Math.min(1, Math.max(0, (lights - 0.15) / 0.7));
  return t * t * (3 - 2 * t);
}

// ------------------------------------------------------------------------------------ the material

const VERT = /* glsl */ `
attribute vec2 aUv; attribute vec3 aCol; attribute float aKind;
varying vec2 vUv; varying vec3 vCol; varying float vKind;
#include <fog_pars_vertex>
void main() {
  vUv = aUv; vCol = aCol; vKind = aKind;
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const FRAG = /* glsl */ `
uniform sampler2D uAtlas;
uniform float uNight; uniform float uSteam;
varying vec2 vUv; varying vec3 vCol; varying float vKind;
#include <fog_pars_fragment>
void main() {
  float v = texture2D(uAtlas, vUv).r;
  float core = smoothstep(0.45, 0.85, v);
  float halo = clamp(v * 2.2, 0.0, 1.0) * (1.0 - core) * uNight;
  // the tube: 35 % of the colour by day, 0.08 + night * 2.4 times the colour lit
  vec3 tube = vCol * (0.35 * (1.0 - uNight) + 0.08 + 2.4 * uNight);
  vec3 panel = vec3(0.016, 0.017, 0.02) * (1.0 - 0.6 * uNight);
  vec3 rgb; float a;
  if (vKind > 1.5 && vKind < 2.5) { rgb = panel; a = 1.0; }
  else if (vKind > 0.5 && vKind < 1.5) { rgb = mix(panel, tube, core) + vCol * halo * 0.7; a = 1.0; }
  else {
    float on = vKind > 2.5 ? uSteam : 1.0;
    a = clamp(core + halo * 0.6, 0.0, 1.0) * on;
    rgb = tube;
  }
  if (a < 0.01) discard;
  gl_FragColor = vec4(rgb, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

/** The cells (m) the signs are gathered into for the view test, and the slack (m) round each. */
export const NEON_CELL = 120, NEON_SLACK = 20;

/** Bounding spheres of the quads gathered into NEON_CELL cells (x, z): what the view test checks. */
export function neonSpheres(qs: SignQuad[]): THREE.Sphere[] {
  const cells = new Map<string, THREE.Vector3[]>();
  for (const q of qs) {
    const key = `${Math.floor(q.c[0] / NEON_CELL)},${Math.floor(q.c[2] / NEON_CELL)}`;
    let pts = cells.get(key);
    if (!pts) cells.set(key, (pts = []));
    for (const [a, b] of [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]) {
      pts.push(new THREE.Vector3(...q.c.map((c, d) => c + q.u[d] * a * q.w + q.v[d] * b * q.h) as [number, number, number]));
    }
  }
  return [...cells.values()].map((pts) => {
    const s = new THREE.Sphere().setFromPoints(pts);
    s.radius += NEON_SLACK;
    return s;
  });
}

const _frustum = new THREE.Frustum(), _pv = new THREE.Matrix4();

/** Whether any of the spheres is in the camera's view. */
export function anyInView(spheres: THREE.Sphere[], camera: THREE.Camera): boolean {
  camera.updateMatrixWorld();
  _pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  _frustum.setFromProjectionMatrix(_pv);
  for (const s of spheres) if (_frustum.intersectsSphere(s)) return true;
  return false;
}

/** The neon: one mesh, one draw, the same for either route (each sign is seen from one route or
 *  the other, and all of them cost a few hundred triangles); skipped while no sign is in view. */
export function nightExtras(track: Track, _ctx: ExtrasContext): CityExtra[] {
  // the hero signs and the houses' blades share one draw
  const quads = [...signQuads(), ...bladeQuads(bladeSigns(track))];
  const geo = signGeometry(quads);
  const spheres = neonSpheres(quads);
  const tex = neonTexture();
  const mat = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uAtlas: { value: null }, uNight: { value: 0 }, uSteam: { value: 1 } }]),
    vertexShader: VERT,
    fragmentShader: FRAG,
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    fog: true,
    // one draw, not three's back-faces-then-front-faces pair: the posts' sides are one flat dark
    // colour and the signs stand apart, so the order of the faces shows nowhere
    forceSinglePass: true,
  });
  mat.uniforms.uAtlas.value = tex;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'bay-neon';
  mesh.renderOrder = 2;
  mesh.frustumCulled = false; // spread over the whole city: tested by its cells in update instead
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  const uNight = mat.uniforms.uNight, uSteam = mat.uniforms.uSteam;
  return [{
    object: mesh,
    update(time, atm, camera) {
      uNight.value = neonNight(atm.lights);
      uSteam.value = steamOn(time) ? 1 : 0;
      mesh.visible = anyInView(spheres, camera);
    },
    dispose() { geo.dispose(); mat.dispose(); tex.dispose(); },
  }];
}
