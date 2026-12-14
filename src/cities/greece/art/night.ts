// Night (CITY.md 8.4 and 10.4): the three lamp shapes (NIGHT_SHAPES, drawn by buildProps in the one
// material, their glass a WINDOW cell the night terms light), and the night billboard batch: one
// additive call of at most 350 glow quads for the lamp heads, the monuments' floodlights and the
// lighthouse. Each glow turns on as `lights` passes its own threshold (0.21-0.35), so the towns
// light up lamp by lamp; the lighthouse flashes every 5 s (a 0.4 s ramp to 3x). The beam and the
// taverna garlands are Tier 2.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import type { PropItem } from '../../../world/propsLayout';
import { hash2 } from '../../../core/rng';
import { LAMP_HEAD, LAMP_LIGHT, LAMP_SIZES, lampThreshold, lampsFixed, corridorGap, type LampKind } from '../lamps';
import { CHURCHES, LIGHTHOUSE, PROPYLAIA, THEATRE } from '../places';
import { CELL, type Baker } from './geo';
import type { Shape } from './props';
import { GR_U } from './material';

// ---- the lamp shapes: origin at the base, +z faces the road ----

const IRON = '#2b2d31', GLASS = '#ffd9a8', LIME = '#f2eee6', STONE = '#cdbfa3';
const cyl = (rt: number, rb: number, h: number, seg = 8) => new THREE.CylinderGeometry(rt, rb, h, seg, 1).translate(0, h / 2, 0);
const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0);
const cap = (r: number, h: number) => new THREE.ConeGeometry(r, h, 4, 1).rotateY(Math.PI / 4).translate(0, h / 2, 0);
const _m = new THREE.Matrix4();
const at = (x: number, y: number, z: number) => _m.makeTranslation(x, y, z);
const glassOpts = (it: PropItem) => ({ cell: CELL.WINDOW, lit: [lampThreshold(it.variant) * 0.55, 0] as [number, number] });

const G = {
  plinth: cyl(0.2, 0.26, 2.0, 8), shaft: cyl(0.06, 0.085, 2.9, 8), collar: cyl(0.12, 0.12, 0.12, 8),
  pane: box(0.34, 0.46, 0.34), frame: box(0.42, 0.05, 0.42), roof: cap(0.34, 0.24), finial: cyl(0.02, 0.04, 0.12, 6),
  wallPost: box(0.38, 2.82 + 1.5, 0.38), arm: box(0.06, 0.06, 0.6), wallPane: box(0.2, 0.28, 0.2), wallRoof: cap(0.2, 0.14),
  pier: box(0.62, 0.72 + 1.5, 0.62), pierCap: box(0.72, 0.08, 0.72), pierPane: box(0.22, 0.24, 0.22), pierRoof: cap(0.22, 0.1),
};

/** Fanari Limani: a 4.2 m cast-iron post with a four-pane lantern. */
const lampPost: Shape = (b: Baker, it) => {
  const metal = { cell: CELL.METAL, noBottom: true };
  b.add(G.plinth, IRON, at(0, -1.5, 0), metal); // 0.5 m above ground, 1.5 m skirt
  b.add(G.shaft, IRON, at(0, 0.5, 0), metal);
  b.add(G.collar, IRON, at(0, 3.38, 0), metal);
  b.add(G.frame, IRON, at(0, 3.47, 0), metal);
  b.add(G.pane, GLASS, at(0, 3.5, 0), glassOpts(it));
  b.add(G.frame, IRON, at(0, 3.96, 0), metal);
  b.add(G.roof, IRON, at(0, 3.98, 0), metal);
  b.add(G.finial, IRON, at(0, 4.08, 0), metal);
};

/** Kandili Toichou: a whitewashed 2.8 m post with a bracket lamp held out over the lane. */
const lampWall: Shape = (b: Baker, it) => {
  b.add(G.wallPost, LIME, at(0, -1.5, 0), { cell: CELL.WHITEWASH, noBottom: true });
  b.add(G.arm, IRON, at(0, 2.64, 0.3), { cell: CELL.METAL });
  b.add(G.wallPane, GLASS, at(0, LAMP_HEAD.lamp_wall.y - 0.14, LAMP_HEAD.lamp_wall.z), glassOpts(it));
  b.add(G.wallRoof, IRON, at(0, LAMP_HEAD.lamp_wall.y + 0.14, LAMP_HEAD.lamp_wall.z), { cell: CELL.METAL });
};

/** Lychnos Skalas: a 1.1 m stone pier with a small lantern on its cap. */
const lampPier: Shape = (b: Baker, it) => {
  b.add(G.pier, STONE, at(0, -1.5, 0), { cell: CELL.ASHLAR, noBottom: true });
  b.add(G.pierCap, STONE, at(0, 0.72, 0), { cell: CELL.ASHLAR });
  b.add(G.pierPane, GLASS, at(0, 0.8, 0), glassOpts(it));
  b.add(G.pierRoof, IRON, at(0, 1.0, 0), { cell: CELL.METAL });
};

export const NIGHT_SHAPES: Record<string, Shape> = { lamp_post: lampPost, lamp_wall: lampWall, lamp_pier: lampPier };

// ---- the billboard batch ----

/** Most glow quads in the batch (CITY.md 10.4). */
export const NIGHT_MAX_QUADS = 350;
/** The lighthouse's period (s) and its flash's rise (s). */
export const FLASH_PERIOD = 5, FLASH_RISE = 0.4;

/** The lighthouse glow's strength at time t (s): 1 at rest, ramping to 3 over 0.4 s every 5 s, then
 *  falling back within about a second. */
export function lighthouseFlash(t: number): number {
  const p = ((t % FLASH_PERIOD) + FLASH_PERIOD) % FLASH_PERIOD;
  const f = p < FLASH_RISE ? p / FLASH_RISE : Math.exp(-(p - FLASH_RISE) * 5);
  return 1 + 2 * f;
}

/** Monuments' floodlights (ATMOSPHERE 9.6): glows at ground level in a ring round each, the
 *  strength of its wash, how many lights. */
const FLOODS: { x: number; z: number; rx: number; rz: number; n: number; strength: number; rot?: number }[] = [
  { x: 62, z: 76, rx: 50, rz: 30, n: 12, strength: 1.0 }, // the Parthenon
  { x: -5, z: 6, rx: 20, rz: 16, n: 5, strength: 0.7 }, // the maiden porch temple
  { x: PROPYLAIA.x, z: PROPYLAIA.z, rx: 30, rz: 26, n: 6, strength: 0.65, rot: PROPYLAIA.rot }, // the Propylaia
  { x: -1960, z: -258, rx: 32, rz: 24, n: 10, strength: 0.6 }, // the Temple of Helios
  { x: THEATRE.x, z: THEATRE.z - 14, rx: 34, rz: 18, n: 6, strength: 0.3 }, // the theatre's lower rows
  ...CHURCHES.filter((c) => c.id === 'bell_tower').map((c) => ({ x: c.x, z: c.z, rx: 7, rz: 7, n: 3, strength: 0.5 })),
];

export interface Glow { x: number; y: number; z: number; size: number; colour: string; power: number; thr: number; kind: 0 | 1 | 2 }

/** Every glow on this route: the lamp heads, the floodlights and the lighthouse. */
export function nightGlows(track: Track): Glow[] {
  const out: Glow[] = [];
  const ground = (x: number, z: number) => track.terrainHeight(x, z);
  for (const l of lampsFixed(track)) {
    const kind = l.kind as LampKind;
    const k = LAMP_SIZES[kind].radius * 0.75;
    // the placer's own base height: the lowest ground under the footprint, less 0.12 (propsLayout)
    const y = Math.min(ground(l.x, l.z), ground(l.x + k, l.z), ground(l.x - k, l.z), ground(l.x, l.z + k), ground(l.x, l.z - k)) - 0.12;
    const h = LAMP_HEAD[kind], v = l.variant ?? 0;
    out.push({
      x: l.x + Math.sin(l.rot) * h.z, y: y + h.y, z: l.z + Math.cos(l.rot) * h.z,
      size: kind === 'lamp_post' ? 0.9 : 0.65, colour: LAMP_LIGHT[kind], power: kind === 'lamp_pier' ? 1.6 : 2.2,
      thr: lampThreshold(v), kind: 0,
    });
  }
  for (const f of FLOODS) {
    const c = Math.cos(f.rot ?? 0), s = Math.sin(f.rot ?? 0);
    for (let k = 0; k < f.n; k++) {
      const a = ((k + 0.5) / f.n) * Math.PI * 2;
      const lx = Math.cos(a) * f.rx, lz = Math.sin(a) * f.rz;
      const x = f.x + lx * c + lz * s, z = f.z - lx * s + lz * c;
      // never on either road
      if (corridorGap(track, x, z) < 1.5) continue;
      const v = hash2(Math.round(x * 3), Math.round(z * 3) + 31);
      out.push({ x, y: ground(x, z) + 0.45, z, size: 0.75, colour: '#ffd9a0', power: 1.1 + f.strength, thr: lampThreshold(v), kind: 1 });
    }
  }
  out.push({
    x: LIGHTHOUSE.x, y: LIGHTHOUSE.y + LIGHTHOUSE.h - 1.6, z: LIGHTHOUSE.z, size: 3.2, colour: '#fff4e0', power: 2.4,
    thr: 0.21, kind: 2,
  });
  return out.slice(0, NIGHT_MAX_QUADS);
}

const vert = /* glsl */ `
attribute vec2 aCorner;
attribute float aSize;
attribute float aThr;
attribute float aKind;
attribute vec3 aColor;
uniform float uLights, uFlash, uFogD;
varying vec2 vUv;
varying vec3 vCol;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  float d = max(-mv.z, 0.1);
  float on = smoothstep(aThr, aThr + 0.03, uLights);
  float beacon = step(1.5, aKind);
  float size = max(aSize, d * 0.0035) * mix(1.0, 0.7 + 0.6 * (uFlash - 1.0) * 0.5, beacon);
  mv.xy += aCorner * size;
  mv.z += min(0.7, d * 0.5); // in front of its own lantern's glass
  float fog = exp(-uFogD * uFogD * d * d * 0.8);
  vCol = aColor * on * fog * mix(1.0, uFlash, beacon);
  vUv = aCorner;
  gl_Position = on > 0.0 ? projectionMatrix * mv : vec4(2.0, 2.0, 2.0, 1.0);
}`;

const frag = /* glsl */ `
varying vec2 vUv;
varying vec3 vCol;
void main() {
  float r2 = dot(vUv, vUv);
  float a = exp(-r2 * 5.0) + 0.7 * exp(-r2 * 45.0);
  if (a < 0.012) discard;
  gl_FragColor = vec4(vCol * a, 1.0);
}`;

export function night(track: Track, ctx: ExtrasContext): CityExtra {
  void ctx;
  const glows = nightGlows(track);
  const n = glows.length;
  const pos = new Float32Array(n * 12), corner = new Float32Array(n * 8), size = new Float32Array(n * 4);
  const thr = new Float32Array(n * 4), kind = new Float32Array(n * 4), colour = new Float32Array(n * 12);
  const index = new Uint16Array(n * 6);
  const c = new THREE.Color();
  const CORNERS = [-1, -1, 1, -1, 1, 1, -1, 1];
  glows.forEach((g, q) => {
    c.set(g.colour).multiplyScalar(g.power);
    for (let v = 0; v < 4; v++) {
      const i = q * 4 + v;
      pos[i * 3] = g.x; pos[i * 3 + 1] = g.y; pos[i * 3 + 2] = g.z;
      corner[i * 2] = CORNERS[v * 2]; corner[i * 2 + 1] = CORNERS[v * 2 + 1];
      size[i] = g.size; thr[i] = g.thr; kind[i] = g.kind;
      colour[i * 3] = c.r; colour[i * 3 + 1] = c.g; colour[i * 3 + 2] = c.b;
    }
    index.set([q * 4, q * 4 + 1, q * 4 + 2, q * 4, q * 4 + 2, q * 4 + 3], q * 6);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aCorner', new THREE.BufferAttribute(corner, 2));
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  geo.setAttribute('aThr', new THREE.BufferAttribute(thr, 1));
  geo.setAttribute('aKind', new THREE.BufferAttribute(kind, 1));
  geo.setAttribute('aColor', new THREE.BufferAttribute(colour, 3));
  geo.setIndex(new THREE.BufferAttribute(index, 1));
  geo.computeBoundingSphere();
  if (geo.boundingSphere) geo.boundingSphere.radius += 8;
  const uniforms = { uLights: { value: 0 }, uFlash: { value: 1 }, uFogD: { value: 0.0003 } };
  const mat = new THREE.ShaderMaterial({
    uniforms, vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false, depthTest: true,
    blending: THREE.AdditiveBlending, fog: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'greece-night';
  mesh.renderOrder = 4;
  mesh.visible = false;
  return {
    object: mesh,
    update(time, atm) {
      GR_U.uLights.value = atm.lights;
      GR_U.uTime.value = time;
      uniforms.uLights.value = atm.lights;
      uniforms.uFlash.value = lighthouseFlash(time);
      uniforms.uFogD.value = atm.fogDensity;
      // nothing is lit below the lowest threshold: no draw call by day
      mesh.visible = n > 0 && atm.lights > 0.21;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}
