// Venice art module 'raceday' (CITY.md §13.1): the Volo gate's two pylons and the Punta's two
// chevron boards as ArchPieces, and the pennant extra: the three great banners on the Piazza's
// flagstaffs and a swallow-tail pennant on each pylon's vane, double-sided cloth that waves in the
// vertex shader (one draw on every preset).

import * as THREE from 'three';
import type { ArchPiece, ArtModule, BuildCtx } from '../contract';
import type { CityExtra } from '../../../artTypes';
import { Kit, box, cyl, sbox, toGeometry, walls } from '../core/kit';
import { racedayFixed, dressBase } from '../../raceday';
import { GATE_DRESS, LM, QUAY_Y } from '../../places';

// ---- the pylon (LANDMARKS §11, shortened under 10 m: about 400 / 60 triangles) ----

/** Heights in the pylon's frame (0 = its base: the quay, or the water for the south one). */
export const PYLON = {
  base: 2.0, shaft: 4.6, cornice: 0.35, drum: 0.45,
  globeY: 8.35, globeR: 0.95, vane: 0.45,
  /** the stone base runs this far down: under the water to the canal bed for the south pylon,
   *  into the quay for the north one */
  footing: 3.5,
} as const;
const SHAFT0 = PYLON.base, SHAFT1 = SHAFT0 + PYLON.shaft, CORN1 = SHAFT1 + PYLON.cornice;
const GLOBE_TOP = PYLON.globeY + PYLON.globeR;

/** The pylon at LOD0: rusticated base, a shaft with quoins, cornice, drum with its lantern glass,
 *  the gilded globe and a small bronze sail vane (still: the pennant on it waves instead). */
export function pylonKit(): Kit {
  const k = new Kit('pylon-globo');
  k.add(sbox(3, PYLON.base + PYLON.footing, 3, 0, -PYLON.footing, 0), 'T_ISTRIAN');
  k.add(sbox(3.2, 0.3, 3.2, 0, 0, 0), 'SW_ISTRIAN'); // the plinth at the waterline or the paving
  k.add(sbox(3.15, 0.25, 3.15, 0, PYLON.base - 0.25, 0), 'SW_ISTRIAN'); // the base's cap
  k.add(walls(2.2, PYLON.shaft, 2.2, 0, SHAFT0, 0), 'T_ISTRIAN');
  // rusticated corners: three deep-jointed blocks up each edge, proud of the shaft by 5 cm
  const q = 0.5, at = 1.1 - q / 2 + 0.05, blk = (PYLON.shaft - 0.3) / 3;
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    for (let b = 0; b < 3; b++) k.add(sbox(q, blk - 0.12, q, sx * at, SHAFT0 + 0.1 + b * (blk + 0.05), sz * at), 'SW_ISTRIAN');
  }
  k.add(sbox(2.8, PYLON.cornice, 2.8, 0, SHAFT1, 0), 'SW_ISTRIAN');
  k.add(cyl(0.8, 0.85, PYLON.drum, 12, 0, CORN1, 0), 'SW_ISTRIAN');
  k.add(cyl(0.86, 0.86, 0.2, 12, 0, CORN1 + 0.12, 0, true), 'SW_LAMP'); // the lantern's glass
  k.add(new THREE.SphereGeometry(PYLON.globeR, 10, 7).translate(0, PYLON.globeY, 0), 'SW_GOLD');
  k.add(cyl(0.04, 0.04, PYLON.vane, 4, 0, GLOBE_TOP - 0.05, 0, true), 'SW_BRONZE');
  k.add(box(0.5, 0.28, 0.03, -0.27, GLOBE_TOP + 0.24, 0), 'SW_BRONZE'); // the sail, to the west
  return k;
}

/** The pylon at LOD1: base, shaft, cornice and a coarse globe. */
export function pylonKitFar(): Kit {
  const k = new Kit('pylon-globo:1');
  k.add(sbox(3, PYLON.base + PYLON.footing, 3, 0, -PYLON.footing, 0), 'T_ISTRIAN');
  k.add(walls(2.2, PYLON.shaft, 2.2, 0, SHAFT0, 0), 'T_ISTRIAN');
  k.add(sbox(2.8, PYLON.cornice + PYLON.drum, 2.8, 0, SHAFT1, 0), 'SW_ISTRIAN');
  k.add(new THREE.SphereGeometry(PYLON.globeR, 5, 4).translate(0, PYLON.globeY, 0), 'SW_GOLD');
  return k;
}

// ---- the Punta's boards: red-and-white chevrons pointing left, no digits, no text ----

/** A flat face (normal +z) from triangles in the xy plane at depth z. */
function flatTris(tris: [number, number][], z: number): THREE.BufferGeometry {
  const pos = new Float32Array(tris.length * 3), nrm = new Float32Array(tris.length * 3);
  tris.forEach(([x, y], i) => { pos.set([x, y, z], i * 3); nrm.set([0, 0, 1], i * 3); });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(tris.length * 2), 2));
  return g;
}

/** A 1.6 x 1.2 m panel on two posts, 2.4 m to the top; its face (local +z) carries three red
 *  chevrons pointing to local -x, the driver's left as they face it. */
export function boardKit(): Kit {
  const k = new Kit('board-punta');
  const top = 2.4, ph = 1.2, cy = top - ph / 2, d = 0.06;
  for (const px of [-0.6, 0.6]) k.add(cyl(0.05, 0.05, top - 0.1, 6, px, 0, -0.06, true), 'SW_IRON');
  k.add(box(1.6, ph, d, 0, cy, 0), 'SW_WHITE');
  const tris: [number, number][] = [];
  const w = 0.3, hh = 0.42, t = 0.17;
  for (const cx of [-0.45, 0, 0.45]) {
    const x0 = cx - (w + t) / 2;
    const T: [number, number] = [x0, cy], A: [number, number] = [x0 + t, cy];
    const B: [number, number] = [x0 + w + t, cy + hh], C: [number, number] = [x0 + w, cy + hh];
    const D: [number, number] = [x0 + w, cy - hh], E: [number, number] = [x0 + w + t, cy - hh];
    tris.push(T, A, B, T, B, C, T, D, E, T, E, A);
  }
  k.add(flatTris(tris, d / 2 + 0.005), 'SW_VRED');
  return k;
}

// ---- the pennant extra ----

const RED = '#8e1b1b', GOLD = '#d4af37';
/** The cloth flies towards the west-north-west (a sea breeze off the Bacino). */
const FLY = new THREE.Vector2(-1, -0.3).normalize();

/** The flagstaffs FL: three, 14 m apart along the box's long side, 24 m tall (LANDMARKS §7). */
export function flagstaffTops(): [number, number, number][] {
  const b = LM.FL;
  const along = b.d >= b.w ? [0, 1] : [1, 0];
  return [-14, 0, 14].map((o) => [b.x + along[0] * o, QUAY_Y + b.h, b.z + along[1] * o]);
}

interface Cloth { pos: number[]; col: number[]; wave: number[]; nrm: number[] }

/** One quad of cloth from hoist distance u0 to u1, its bottom and top heights at each end. */
function quad(c: Cloth, hoist: [number, number, number], u: [number, number], ya: [number, number], yb: [number, number], colour: THREE.Color, phase: number) {
  const nx = -FLY.y, nz = FLY.x;
  const p = (uu: number, yy: number) => [hoist[0] + FLY.x * uu, hoist[1] + yy, hoist[2] + FLY.y * uu, uu];
  const a = p(u[0], ya[0]), b = p(u[1], yb[0]), cc = p(u[1], yb[1]), d = p(u[0], ya[1]);
  for (const v of [a, b, cc, a, cc, d]) {
    c.pos.push(v[0], v[1], v[2]);
    c.col.push(colour.r, colour.g, colour.b);
    c.wave.push(v[3], nx, nz, phase);
    c.nrm.push(nx, 0, nz);
  }
}

/** A great banner: red with a gold border, hoisted at its top-left corner. */
function banner(c: Cloth, hoist: [number, number, number], L: number, h: number, phase: number) {
  const red = new THREE.Color(RED), gold = new THREE.Color(GOLD), bd = 0.28;
  const us = [0, bd, ...Array.from({ length: 7 }, (_, i) => bd + ((L - 2 * bd) * (i + 1)) / 8), L - bd, L];
  const vs = [-h, -h + bd, -h / 2, -bd, 0];
  for (let i = 0; i + 1 < us.length; i++) {
    for (let j = 0; j + 1 < vs.length; j++) {
      const edge = i === 0 || i === us.length - 2 || j === 0 || j === vs.length - 2;
      quad(c, hoist, [us[i], us[i + 1]], [vs[j], vs[j + 1]], [vs[j], vs[j + 1]], edge ? gold : red, phase);
    }
  }
}

/** A swallow-tail pennant: red with a gold band at the hoist, its fly cut into two tails. */
function swallowTail(c: Cloth, hoist: [number, number, number], L: number, h: number, phase: number) {
  const red = new THREE.Color(RED), gold = new THREE.Color(GOLD), notch = 0.62;
  quad(c, hoist, [0, L * 0.16], [-h, 0], [-h, 0], gold, phase);
  quad(c, hoist, [L * 0.16, L * notch], [-h, 0], [-h, 0], red, phase);
  const n = 3;
  for (let k = 0; k < n; k++) {
    const t0 = k / n, t1 = (k + 1) / n;
    const u0 = L * (notch + (1 - notch) * t0), u1 = L * (notch + (1 - notch) * t1);
    // the notch opens from the middle towards the two tips, at the top and bottom corners
    quad(c, hoist, [u0, u1], [-h / 2 + (t0 * h) / 2, 0], [-h / 2 + (t1 * h) / 2, 0], red, phase);
    quad(c, hoist, [u0, u1], [-h, -h / 2 - (t0 * h) / 2], [-h, -h / 2 - (t1 * h) / 2], red, phase);
  }
}

/** The cloth's geometry, in world space: position, normal, color and aWave (hoist distance in m,
 *  the cloth's normal x and z, a phase). */
export function pennantGeometry(): THREE.BufferGeometry {
  const c: Cloth = { pos: [], col: [], wave: [], nrm: [] };
  flagstaffTops().forEach((t, k) => banner(c, [t[0], t[1] - 0.4, t[2]], 5.6, 3.4, k * 1.7));
  GATE_DRESS.filter((d) => d.kind === 'pylon-globo').forEach((d, k) => {
    const top = dressBase(d) + GLOBE_TOP + PYLON.vane - 0.03;
    swallowTail(c, [d.x, top, d.z], 1.3, 0.4, 0.6 + k * 2.3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(c.pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(c.nrm, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(c.col, 3));
  g.setAttribute('aWave', new THREE.Float32BufferAttribute(c.wave, 4));
  g.computeBoundingSphere();
  return g;
}

/** The pennants: one mesh, double-sided, waving with time and the wind. */
function pennants(ctx: BuildCtx): CityExtra {
  // the look core writes uTime and wind each frame; the cloth keeps a breeze even in a calm
  const uTime = ctx.uniforms.uTime, uWind = { value: 0.35 };
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, side: THREE.DoubleSide });
  material.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uTime;
    sh.uniforms.uWind = uWind;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform float uWind;\nattribute vec4 aWave;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  // cloth: a travelling wave from the hoist, growing towards the fly, faster in a stronger wind
  float wU = aWave.x;
  float wAmp = (0.10 + 0.22 * uWind) * min(wU, 3.0);
  float wPh = uTime * (3.2 + 3.0 * uWind) - wU * 1.9 + aWave.w;
  transformed.xz += aWave.yz * sin(wPh) * wAmp * 0.35;
  transformed.y -= (1.0 - uWind) * 0.06 * wU * wU;`);
  };
  const geo = pennantGeometry();
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = 'venice-pennants';
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  // the cloth moves a little beyond its rest shape
  if (geo.boundingSphere) geo.boundingSphere.radius += 3;
  return {
    object: mesh,
    update() {
      uWind.value = Math.max(0.25, Math.min(1, ctx.uniforms.wind.value));
    },
    dispose() { geo.dispose(); material.dispose(); },
  };
}

// ---- the module ----

export const module: ArtModule = {
  id: 'raceday',
  build(ctx) {
    const fixed = racedayFixed(ctx.track);
    const at = (kind: string) => fixed.map((f, k) => ({ f, d: GATE_DRESS[k] })).filter((e) => e.f.kind === kind)
      .map(({ f, d }) => ({ matrix: new THREE.Matrix4().makeRotationY(f.rot).setPosition(f.x, dressBase(d), f.z) }));
    const pylons: ArchPiece = {
      name: 'pylon-globo', kind: 'dress',
      lods: [toGeometry(pylonKit()), toGeometry(pylonKitFar())],
      instances: at('pylon-globo'), shadow: 'lod1',
    };
    const boards: ArchPiece = {
      name: 'board-punta', kind: 'dress',
      lods: [toGeometry(boardKit())],
      instances: at('board-punta'), shadow: 'none',
    };
    ctx.addPiece(pylons);
    ctx.addPiece(boards);
    return [pennants(ctx)];
  },
};
