// Rome's festival banners (CITY.md 7.6, 3.4 and 13; LANDMARKS 5.4; ATMOSPHERE 8.2): six plain
// cloths across the Fori at the vexillum arch props (places.ts VEXILLA_S / vexillumAt). Each is two
// thin bronze-green poles 17 m either side of the road, a crossbar at 15.5 m and one long crimson
// cloth with ivory borders and a thin gold fringe, hanging no lower than 9.5 m over the road. No
// emblem, no lettering. All six are one merged mesh (one draw, about 1.0 k triangles) that sways
// in the vertex shader; update() only sets the time uniform.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import type { BandLike } from '../../../game/tvCams';
import { VEXILLA_S, VEXILLUM, vexillumAt } from '../places';

export const VEX = {
  crimson: '#7A1F1F',
  ivory: '#EFE6D2',
  gold: '#D9A441',
  bronze: '#4D5E4A',
  /** posts' centres from the road's centre line (m) and their radius */
  post: 17,
  postR: 0.22,
  postH: 16,
  bar: 15.5,
  /** the cloth: half width, top, the ivory bands, the fringe, and its lowest point over the road */
  halfW: 13,
  top: 15.32,
  border: 0.6,
  band: 0.5,
  fringe: 0.4,
  clear: 9.5,
  /** margin kept over the clearance (sway along a sloping road) */
  margin: 0.06,
};

/** one arch: its centre on the road, the across-road axis, the road's y there, and the poles */
export interface VexillumSpot { k: number; x: number; z: number; y: number; ax: number; az: number; poles: [number, number][] }

/** The six spots on a track (those the track passes within 10 m of). */
export function vexillaSpots(track: Track): VexillumSpot[] {
  const out: VexillumSpot[] = [];
  const ax = Math.cos(VEXILLUM.rot), az = -Math.sin(VEXILLUM.rot); // local +x: across the road
  for (let k = 0; k < VEXILLA_S.length; k++) {
    const p = vexillumAt(k);
    const i = track.nearestGlobal(p.x, p.z);
    if (i < 0 || Math.hypot(track.x[i] - p.x, track.z[i] - p.z) > 10) continue;
    out.push({ k, x: p.x, z: p.z, y: track.y[i], ax, az, poles: [[p.x - ax * VEX.post, p.z - az * VEX.post], [p.x + ax * VEX.post, p.z + az * VEX.post]] });
  }
  return out;
}

/** The road's (or the ground's) height under a point, for the clearance: the nearest sample's y
 *  and the carved terrain there, whichever is higher. */
export function roadUnder(track: Track, x: number, z: number): number {
  const i = track.nearestGlobal(x, z);
  return Math.max(track.y[i], track.terrainHeight(x, z, i) + 0.25);
}

/** cloth columns across (u from -1 to 1) and rows down: top band, three crimson rows, bottom band, fringe */
const COLS = (() => {
  const b = VEX.border / VEX.halfW;
  const out = [-1, -1 + b];
  for (let i = 1; i < 8; i++) out.push(-1 + b + ((2 - 2 * b) * i) / 8);
  out.push(1 - b, 1);
  return out;
})();

interface Buf { pos: number[]; col: number[]; sway: number[] }

function push(b: Buf, p: number[], c: THREE.Color, sway: number) {
  b.pos.push(p[0], p[1], p[2]);
  b.col.push(c.r, c.g, c.b);
  b.sway.push(sway);
}
function quad(b: Buf, p: number[][], c: THREE.Color, sway: number[]) {
  for (const i of [0, 1, 2, 0, 2, 3]) push(b, p[i], c, sway[i]);
}

function addArch(b: Buf, track: Track, v: VexillumSpot, colours: Record<string, THREE.Color>) {
  const { ax, az } = v;
  const bx = -az, bz = ax; // along the road (horizontal, perpendicular to the span)
  const at = (u: number, y: number, w = 0): number[] => [v.x + ax * u + bx * w, y, v.z + az * u + bz * w];

  // poles: six-sided, from just under the ground to postH over the road, with a small cap
  for (const [px, pz] of v.poles) {
    const y0 = track.terrainHeight(px, pz) - 0.3, y1 = v.y + VEX.postH;
    const ring = (y: number, r: number) => Array.from({ length: 6 }, (_, j) => {
      const a = (j / 6) * Math.PI * 2;
      return [px + Math.cos(a) * r, y, pz + Math.sin(a) * r];
    });
    const lo = ring(y0, VEX.postR), hi = ring(y1, VEX.postR * 0.8);
    for (let j = 0; j < 6; j++) {
      const n = (j + 1) % 6;
      quad(b, [lo[j], lo[n], hi[n], hi[j]], colours.bronze, [0, 0, 0, 0]);
    }
    // a plain knob on top: a six-sided cone, 6
    const tip = [px, y1 + 0.5, pz];
    for (let j = 0; j < 6; j++) {
      const n = (j + 1) % 6;
      for (const p of [hi[j], tip, hi[n]]) push(b, p, colours.bronze, 0);
    }
  }
  // the crossbar: a square bar from post to post, 8
  const yb = v.y + VEX.bar, h = 0.12;
  const c = [at(-VEX.post, yb - h, -h), at(VEX.post, yb - h, -h), at(VEX.post, yb + h, -h), at(-VEX.post, yb + h, -h)];
  const d = [at(-VEX.post, yb - h, h), at(VEX.post, yb - h, h), at(VEX.post, yb + h, h), at(-VEX.post, yb + h, h)];
  quad(b, [c[0], c[1], c[2], c[3]], colours.bronze, [0, 0, 0, 0]);
  quad(b, [d[1], d[0], d[3], d[2]], colours.bronze, [0, 0, 0, 0]);
  quad(b, [c[3], c[2], d[2], d[3]], colours.bronze, [0, 0, 0, 0]);
  quad(b, [d[0], d[1], c[1], c[0]], colours.bronze, [0, 0, 0, 0]);

  // the cloth: its hem sits VEX.clear (plus a margin) over the highest road under it
  let road = v.y;
  for (const u of COLS) {
    const p = at(u * VEX.halfW, 0);
    road = Math.max(road, roadUnder(track, p[0], p[2]));
  }
  const yTop = v.y + VEX.top;
  const yHem = road + VEX.clear + VEX.margin;
  const yFringe = yHem + VEX.fringe;
  const yBand = yFringe + VEX.band;
  const yTopBand = yTop - VEX.band;
  const drop = yTop - yHem;
  const rows = [yTop, yTopBand];
  for (let i = 1; i < 3; i++) rows.push(yTopBand + ((yBand - yTopBand) * i) / 3);
  rows.push(yBand, yFringe, yHem);
  const rowColour = (r: number, cIdx: number) => {
    if (r === rows.length - 2) return colours.gold; // the fringe
    if (r === 0 || r === rows.length - 3) return colours.ivory; // top and bottom bands
    if (cIdx === 0 || cIdx === COLS.length - 2) return colours.ivory; // side borders
    return colours.crimson;
  };
  const sway = (y: number) => Math.pow(Math.max(0, (yTop - y) / drop), 1.3);
  for (let r = 0; r < rows.length - 1; r++) {
    for (let ci = 0; ci < COLS.length - 1; ci++) {
      const u0 = COLS[ci] * VEX.halfW, u1 = COLS[ci + 1] * VEX.halfW, y0 = rows[r + 1], y1 = rows[r];
      quad(b, [at(u0, y0), at(u1, y0), at(u1, y1), at(u0, y1)], rowColour(r, ci), [sway(y0), sway(y0), sway(y1), sway(y1)]);
    }
  }
}

const VERT_PARS = /* glsl */ `
attribute float aSway;
uniform float uTime;
uniform vec2 uAlong;
uniform vec2 uAcross;`;

// 0.3 m at 0.8 Hz along the road, growing toward the hem, with a slow wave across the cloth
const VERT_BODY = /* glsl */ `
float wv = uTime * 5.03 + dot(position.xz, uAcross) * 0.35 + aSway * 1.4;
float sw = (sin(wv) * 0.8 + sin(wv * 1.7 + 1.3) * 0.2) * 0.3 * aSway;
transformed.xz += uAlong * sw;`;

export interface VexillaBuild extends CityExtra {
  mesh: THREE.Mesh;
  uniforms: { uTime: { value: number } };
  spots: VexillumSpot[];
}

export function buildVexilla(track: Track): VexillaBuild {
  const spots = vexillaSpots(track);
  const colours: Record<string, THREE.Color> = {
    crimson: new THREE.Color(VEX.crimson), ivory: new THREE.Color(VEX.ivory), gold: new THREE.Color(VEX.gold), bronze: new THREE.Color(VEX.bronze),
  };
  const b: Buf = { pos: [], col: [], sway: [] };
  for (const v of spots) addArch(b, track, v, colours);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3));
  geometry.setAttribute('aSway', new THREE.Float32BufferAttribute(b.sway, 1));
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  if (geometry.boundingSphere) geometry.boundingSphere.radius += 1;

  const ax = Math.cos(VEXILLUM.rot), az = -Math.sin(VEXILLUM.rot);
  const uniforms = { uTime: { value: 0 }, uAlong: { value: new THREE.Vector2(-az, ax) }, uAcross: { value: new THREE.Vector2(ax, az) } };
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, side: THREE.DoubleSide });
  material.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${VERT_PARS}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${VERT_BODY}`);
  };
  material.customProgramCacheKey = () => 'romeVexilla';

  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'rome-vexilla';
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  const bands: BandLike[] = [];
  for (const v of spots) for (const [x, z] of v.poles) bands.push({ x, z, r: 0.5, y0: v.y - 1, y1: v.y + VEX.postH + 0.5 });

  return {
    object: mesh,
    mesh,
    uniforms: { uTime: uniforms.uTime },
    spots,
    bands,
    update(time: number) {
      uniforms.uTime.value = time;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}

export function extras(track: Track, _ctx: ExtrasContext): CityExtra[] {
  return [buildVexilla(track)];
}
