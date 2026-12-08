// The marina's boats (CITY.md 7.1, LANDMARKS 5.15; Tier 1b): 60 boats in three rows of 20 at 22 m
// in x -880 to -462, z -770 to -690, every hull kept 8 m clear of the sea-lion float. 60 % are 10 m
// sloops (masts 9-11 m), the rest 14 m ketches (13-14 m): one shape scaled per boat. A white hull,
// a cabin, a wire-widened mast and a furled sail under a cover in one of five colours; about 35
// triangles each in one InstancedMesh (`bay-cut`'s shader). They bob and roll in the vertex shader
// (Medium and up; none on Low). Anchor lights (halos) on 40 % at night. No names on any hull.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { Kit, hex, type V3 } from './kit';
import { ATLAS_CELL } from './atlas';
import { tintedMaterial, TINT_MARK } from './tinted';
import { glowFor } from './glow';
import { LM } from '../places';

export const MARINA_BOATS = { rows: [-770, -730, -690], x0: -880, dx: 22, perRow: 20, floatClear: 8 };
export const COVERS = ['#2f4a6e', '#3f6b55', '#7a3440', '#b49a6a', '#2f6f74'];
/** the shape's own size at scale 1 (a 10 m sloop): hull length, beam, mast top over the water */
export const BOAT = { length: 10, beam: 3.2, mastTop: 10, mastZ: 1.0 };
export const ANCHOR_LIGHT = '#fff1d6';

export interface Boat { x: number; z: number; yaw: number; scale: number; ketch: boolean; cover: number; light: boolean }

function hash(i: number, k: number): number {
  let h = Math.imul(i + 1, 2654435761) ^ Math.imul(k + 7, 40503);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}

/** A hull's footprint corners at its scale (x, z). */
export function boatFootprint(b: Pick<Boat, 'x' | 'z' | 'yaw' | 'scale'>): [number, number][] {
  const s = Math.sin(b.yaw), c = Math.cos(b.yaw), hw = (BOAT.beam / 2) * b.scale, hl = (BOAT.length / 2) * b.scale;
  return [[-hw, -hl], [hw, -hl], [hw, hl], [-hw, hl]].map(([a, d]) => [b.x + a * c + d * s, b.z - a * s + d * c]);
}

/** The sea-lion float's corners (x, z). */
export function floatFootprint(): [number, number][] {
  const F = LM.seaLions, x0 = F.x - F.w / 2, x1 = F.x + F.w / 2, z0 = F.z - F.d / 2, z1 = F.z + F.d / 2;
  return [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
}

function segDist(ax: number, az: number, bx: number, bz: number, px: number, pz: number) {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
  const u = l2 > 0 ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2)) : 0;
  return Math.hypot(px - ax - u * dx, pz - az - u * dz);
}
/** Gap (m) between two convex quads that don't overlap: the least corner-to-edge distance. */
export function quadGap(a: [number, number][], b: [number, number][]): number {
  let m = Infinity;
  for (const [P, Q] of [[a, b], [b, a]]) for (const [px, pz] of P) for (let i = 0; i < 4; i++) {
    const [x0, z0] = Q[i], [x1, z1] = Q[(i + 1) % 4];
    m = Math.min(m, segDist(x0, z0, x1, z1, px, pz));
  }
  return m;
}
/** Gap (m) from a hull's footprint to the sea-lion float. */
export function floatGap(foot: [number, number][]): number { return quadGap(foot, floatFootprint()); }

/** The 60 boats: bows to the shore or the moles by hash, a ketch where 40 % fall. */
export function marinaBoats(): Boat[] {
  const out: Boat[] = [];
  const M = MARINA_BOATS;
  M.rows.forEach((z, r) => {
    for (let k = 0; k < M.perRow; k++) {
      const i = r * M.perRow + k;
      const x = M.x0 + k * M.dx;
      const ketch = hash(i, 1) < 0.4;
      const yaw = (hash(i, 2) < 0.5 ? 0 : Math.PI) + (hash(i, 3) - 0.5) * 0.12;
      const scale = ketch ? 1.3 + hash(i, 4) * 0.1 : 0.9 + hash(i, 4) * 0.2;
      const b: Boat = { x, z, yaw, scale, ketch, cover: Math.floor(hash(i, 5) * COVERS.length) % COVERS.length, light: hash(i, 6) < 0.4 };
      // a ketch too near the float is a sloop instead (the swell's roll adds half a metre)
      if (b.ketch && floatGap(boatFootprint(b)) < M.floatClear + 0.5) { b.ketch = false; b.scale = 0.9 + hash(i, 4) * 0.2; }
      out.push(b);
    }
  });
  return out;
}

/** The boat's shape at scale 1 (local: x across, y up from the waterline, z along, bow +z). */
export function boatShape(): THREE.BufferGeometry {
  const k = new Kit();
  const L = BOAT.length / 2, B = BOAT.beam / 2, keel = -0.45, deck = 0.9;
  // the hull: a pentagon outline (bow point, shoulders, a square stern) from below the water to the deck
  const o: [number, number][] = [[0, L], [B, L * 0.25], [B * 0.88, -L], [-B * 0.88, -L], [-B, L * 0.25]];
  k.paint(ATLAS_CELL.boatHull, '#f1eee6');
  for (let i = 0; i < o.length; i++) {
    const [ax, az] = o[i], [bx, bz] = o[(i + 1) % o.length];
    // clockwise outline seen from above (bow, starboard, stern...): faces wind outward
    k.quad([ax, keel, az], [ax, deck, az], [bx, deck, bz], [bx, keel, bz]);
  }
  k.paint(ATLAS_CELL.deckPlanks, '#cdbb98');
  k.poly(o.map(([x, z]) => [x, deck, z] as V3).reverse());
  // the cabin
  k.paint(ATLAS_CELL.plain, '#e6e2d8');
  k.box(0, deck + 0.3, -1.0, 1.9, 0.6, 3.0, 0, false);
  // the mast (three sides, wire-widened) and the furled sail's cover along the boom
  k.paint(ATLAS_CELL.plain, '#c9ccd0');
  k.wide = true;
  k.tube([[0, deck, BOAT.mastZ], [0, BOAT.mastTop, BOAT.mastZ]], 0.08, 3);
  k.wide = false;
  k.paint(ATLAS_CELL.plain, TINT_MARK);
  const z0 = BOAT.mastZ - 0.2, z1 = -3.6, y = 2.0, w = 0.2, h = 0.45;
  k.quad([-w, y, z0], [-w, y, z1], [0, y + h, z1], [0, y + h, z0]);
  k.quad([w, y, z1], [w, y, z0], [0, y + h, z0], [0, y + h, z1]);
  k.poly([[-w, y, z1], [w, y, z1], [0, y + h, z1]]);
  k.poly([[w, y, z0], [-w, y, z0], [0, y + h, z0]]);
  return k.build();
}

/** The swell (local space, before the instance matrix): heave, roll about the keel line and a
 *  little pitch, each on the boat's own phase (from its position). */
export const BOB_GLSL = /* glsl */ `
{
  float bph = instanceMatrix[3].x * 0.137 + instanceMatrix[3].z * 0.291;
  float br = 0.035 * sin(uBayTime * 0.83 + bph);
  float bp = 0.012 * sin(uBayTime * 0.61 + bph * 1.7);
  float bh = 0.10 * sin(uBayTime * 1.07 + bph * 2.3);
  float cr = cos(br), sr = sin(br), cp = cos(bp), sp = sin(bp);
  transformed.xy = vec2(transformed.x * cr - transformed.y * sr, transformed.x * sr + transformed.y * cr);
  transformed.yz = vec2(transformed.y * cp - transformed.z * sp, transformed.y * sp + transformed.z * cp);
  transformed.y += bh;
}
`;

/** The marina's extra (Medium and up): one InstancedMesh of 60 boats, hidden beyond D1 of the
 *  marina; the anchor lights go into the track's glow batch. */
export function boatExtras(track: Track, ctx: ExtrasContext): CityExtra[] {
  if (ctx.preset.name === 'low') return [];
  const boats = marinaBoats();
  const geo = boatShape();
  const tints = new Float32Array(boats.length * 3);
  const mat = tintedMaterial('cut', 'boats', BOB_GLSL);
  const mesh = new THREE.InstancedMesh(geo, mat, boats.length);
  mesh.name = 'bay-marina-boats';
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const glow = glowFor(track);
  boats.forEach((b, i) => {
    q.setFromAxisAngle(up, b.yaw);
    m.compose(p.set(b.x, 0, b.z), q, s.setScalar(b.scale));
    mesh.setMatrixAt(i, m);
    tints.set(hex(COVERS[b.cover]), i * 3);
    if (b.light) glow.halo(b.x + Math.sin(b.yaw) * BOAT.mastZ * b.scale, BOAT.mastTop * b.scale + 0.3, b.z + Math.cos(b.yaw) * BOAT.mastZ * b.scale, 1.3, ANCHOR_LIGHT);
  });
  geo.setAttribute('aTint', new THREE.InstancedBufferAttribute(tints, 3));
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
  // the swell moves the parts a little: a margin round the instances
  if (mesh.boundingSphere) mesh.boundingSphere.radius += 2;
  mesh.castShadow = false;
  mesh.receiveShadow = ctx.shadows;
  const cx = -671, cz = -730, reach = ctx.preset.sceneryDistance + 220;
  const cam = new THREE.Vector3();
  let next = 0;
  return [{
    object: mesh,
    update(time: number, _atm, camera: THREE.Camera) {
      if (time < next) return;
      next = time + 0.25;
      camera.getWorldPosition(cam);
      mesh.visible = Math.hypot(cam.x - cx, cam.z - cz) < reach;
    },
    setShadows(on: boolean) { mesh.receiveShadow = on; },
    dispose() { geo.dispose(); mat.dispose(); },
  }];
}
