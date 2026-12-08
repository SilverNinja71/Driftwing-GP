// The glacier: the snout's ice cliff and its portal, the Serac and Snout Kickers' dress, the Pinnacle
// Slalom, the crevasse platform, the ladder bridge, the icefall and the Stairs' hairpin flags
// (LANDMARKS 8, CITY.md 8 and 15 P5). P5b.
//
// Feeds P4's look core: the glacier and stairs zones (merged, LOD0 / LOD1), the instanced pinnacles
// and icefall seracs (counts by preset, CITY.md 8.7) and the city's one flag mesh. The ladders are
// cloth (atlas F cell 6), one small mesh of their own that hides past 400 m. Spots come from
// kits/ice.ts; heights from the raced track's ground.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import {
  Kit, V, sbox, torus, fan, grid, zone, addFlagString, addInstances, defineInstanced, soloMesh,
} from './core';
import { M_CLOTH, PAL } from './materials';
import {
  snoutColumns, SNOUT, pinnacleSpots, icefallSpots, icefallRigging, stairsCairns, kickerDress,
  crevassePlatformSpec, ladderSpec, PINNACLE_CAP, SERAC_CAP,
} from '../kits/ice';
import { SIZES } from '../kits/furniture';

const PI = Math.PI;
const ICE = PAL.iceLight;
const DIRT = '#6f665c';

// ---------------------------------------------------------------- shapes

/** A thin box from a to b (ropes, handlines, logs). */
export function beam(a: THREE.Vector3, b: THREE.Vector3, w: number, h = w) {
  const d = b.clone().sub(a);
  const len = d.length();
  const g = new THREE.BoxGeometry(w, h, len);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d.normalize());
  g.applyQuaternion(q);
  return g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
}

/** An ice pinnacle: a thin twisting fin, 5.2 x 2.6 m at the foot, a point at 10 m (LANDMARKS 8.2). */
export function pinnacleKit(lod = 0) {
  const k = new Kit('pinnacle');
  const n = lod === 0 ? 6 : 4;
  const ring = (y: number, w: number, d: number, tw: number) =>
    Array.from({ length: n }, (_, i) => { const a = (i / n) * PI * 2 + tw; return V(Math.cos(a) * w, y, Math.sin(a) * d); });
  const rows = lod === 0
    ? [ring(-0.6, 2.6, 1.3, 0), ring(1.2, 2.4, 1.2, 0.1), ring(5.5, 1.5, 0.75, 0.25), ring(8.8, 0.5, 0.2, 0.35)]
    : [ring(-0.6, 2.6, 1.3, 0), ring(5.5, 1.5, 0.75, 0.25)];
  const top = V(0.2, 10, 0.05);
  const pos: number[] = [];
  for (let r = 0; r + 1 < rows.length; r++) for (let i = 0; i < n; i++) {
    const a = rows[r][i], b = rows[r][(i + 1) % n], c = rows[r + 1][i], d = rows[r + 1][(i + 1) % n];
    pos.push(a.x, a.y, a.z, c.x, c.y, c.z, b.x, b.y, b.z, b.x, b.y, b.z, c.x, c.y, c.z, d.x, d.y, d.z);
  }
  const last = rows[rows.length - 1];
  for (let i = 0; i < n; i++) { const a = last[i], b = last[(i + 1) % n]; pos.push(a.x, a.y, a.z, top.x, top.y, top.z, b.x, b.y, b.z); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return k.add(g, ICE, 'I');
}

/** An icefall serac: a tilted ice block 6 x 8 x 5 m, its corners jittered (LANDMARKS 8.4). */
export function seracKit() {
  const g = new THREE.BoxGeometry(6, 8, 5, 1, 2, 1);
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    p.setXYZ(i, p.getX(i) * (1 - 0.15 * (y / 8 + 0.5)) + 0.6 * Math.sin(i * 1.7), y + 3.4 + 0.7 * Math.cos(i * 2.3), p.getZ(i) + 0.5 * Math.sin(i * 3.1));
  }
  g.computeVertexNormals();
  return new Kit('serac').add(g, ICE, 'I');
}

/** A packed blue-ice block beside a kicker, its corners jittered. */
function iceBlock(seed: number) {
  const g = new THREE.BoxGeometry(2.4, 1.8, 1.6);
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + 0.25 * Math.sin(i * 2.1 + seed), p.getY(i) + 0.6 + 0.2 * Math.cos(i * 1.3 + seed), p.getZ(i) + 0.2 * Math.sin(i * 3.7 + seed));
  g.computeVertexNormals();
  return g;
}

// ---------------------------------------------------------------- the snout (LANDMARKS 8.1)

const FR = [0, 0.18, 0.41, 0.68, 1];

/** The ice cliff over the glacier's step, its portal and debris strata, in world space. */
function snoutKits(gy: (x: number, z: number) => number) {
  const all = snoutColumns();
  let a = all.findIndex((c) => c.h > 0.3), b = all.length - 1;
  while (b > a && all[b].h <= 0.3) b--;
  a = Math.max(0, a - 1); b = Math.min(all.length - 1, b + 1);
  const cols = all.slice(a, b + 1).reverse(); // east to west: the faces look south (+z)
  const k0 = new Kit('snout'), k1 = new Kit('snout-lod1');
  const face = (rowsF: number[], every: number, strata: boolean, k: Kit) => {
    const use = cols.filter((_, i) => i % every === 0 || i === cols.length - 1);
    const rows: THREE.Vector3[][] = rowsF.map(() => []);
    rows.push([]);
    use.forEach((c, j) => {
      const lean = (10 + 10 * (0.5 + 0.5 * Math.sin(c.x * 0.05))) * PI / 180;
      rowsF.forEach((f, i) => {
        const bulge = i > 0 && i < rowsF.length - 1 ? 1.5 * Math.sin(c.x * 0.21 + i * 1.7) : 0;
        const teeth = i === rowsF.length - 1 ? (j % 2 ? 1.3 : -0.5) * Math.min(1, c.h / 6) : 0;
        rows[i].push(V(c.x, c.y + c.h * f + teeth, c.z - c.h * f * Math.tan(lean) + bulge));
      });
      // the cap: back to the glacier's surface behind the top
      rows[rowsF.length].push(V(c.x, Math.max(c.topY + 0.3, c.y + c.h - 1), SNOUT.topZ - 2));
    });
    k.add(grid(rows), ICE, 'I');
    if (!strata) return;
    // two dirty debris strata just proud of the face
    for (const f of [0.3, 0.55]) {
      const band: THREE.Vector3[][] = [[], []];
      use.forEach((_, j) => {
        for (const [row, df] of [[0, -0.035], [1, 0.035]] as const) {
          // on the face itself (between its rows), 0.9 m proud (over the bulges' diagonals)
          const ff = f + df;
          let i = 0;
          while (i + 2 < rowsF.length && rowsF[i + 1] < ff) i++;
          const t = (ff - rowsF[i]) / (rowsF[i + 1] - rowsF[i]);
          const p = rows[i][j].clone().lerp(rows[i + 1][j], t);
          band[row].push(p.setZ(p.z + 0.9));
        }
      });
      k.add(grid(band), DIRT, 'A', { snow: 0 });
    }
  };
  face(FR, 1, true, k0);
  face([0, 0.41, 1], 3, false, k1);
  // the ice portal: an arched opening 8 m wide and 6 m tall, a dark recess, icicles on its rim
  const c = cols.reduce((p, q) => (Math.abs(q.x - SNOUT.portalX) < Math.abs(p.x - SNOUT.portalX) ? q : p));
  const px = c.x, py = Math.max(c.y + 2, gy(c.x, c.z + 2), gy(c.x, c.z + 4), gy(c.x, c.z + 6)) - 0.2, pz = c.z + 0.7;
  const rim = torus(4, 0.8, 4, 12, PI).scale(1, 1.5, 1).translate(px, py, pz);
  const recess: THREE.Vector3[] = [V(px, py, pz - 0.3)];
  for (let i = 0; i <= 10; i++) { const t = (i / 10) * PI; recess.push(V(px + Math.cos(t) * 3.4, py + Math.sin(t) * 5.2, pz - 0.3)); }
  for (const k of [k0, k1]) {
    k.add(k === k0 ? rim : torus(4, 0.8, 3, 6, PI).scale(1, 1.5, 1).translate(px, py, pz), ICE, 'I');
    k.add(fan(recess), '#16384c', 'A', { snow: 0 });
  }
  for (let i = 1; i < 9; i++) {
    const t = (i / 9) * PI, L = 0.8 + 1.4 * Math.abs(Math.sin(i * 2.7));
    k0.add(new THREE.ConeGeometry(0.16, L, 4).rotateX(PI).translate(px + Math.cos(t) * 3.3, py + Math.sin(t) * 4.9 - L / 2, pz + 0.3), ICE, 'I');
  }
  return [k0, k1] as const;
}

// ---------------------------------------------------------------- kicker dress, the crevasse, the icefall

function kickerKits(gy: (x: number, z: number) => number) {
  const d = kickerDress();
  const k0 = new Kit('kicker-dress'), k1 = new Kit('kicker-dress-lod1');
  d.blocks.forEach((b, i) => {
    const g = iceBlock(i * 1.7).rotateY(b.yaw + i * 0.4).translate(b.x, gy(b.x, b.z) - 0.4, b.z);
    k0.add(g, ICE, 'I');
    k1.add(g.clone(), ICE, 'I');
  });
  for (const m of d.markers) {
    const y = gy(m.x, m.z);
    k0.add(sbox(0.12, 2.2, 0.12, m.x, y, m.z, m.yaw), PAL.orange, 'A', { snow: 0 });
    for (const h of [0.9, 1.6]) k0.add(sbox(0.13, 0.3, 0.13, m.x, y + h, m.z, m.yaw), PAL.black, 'A', { snow: 0 });
    k1.add(sbox(0.12, 2.2, 0.12, m.x, y, m.z, m.yaw), PAL.orange, 'A', { snow: 0 });
  }
  return [k0, k1] as const;
}

/** The crowd platform by the Crevasse Gate: a stone base, a plank deck, a railing on its road side. */
function platformKits(gy: (x: number, z: number) => number) {
  const s = crevassePlatformSpec();
  const y = gy(s.x, s.z);
  const k0 = new Kit('crevasse-platform'), k1 = new Kit('crevasse-platform-lod1');
  for (const k of [k0, k1]) {
    k.add(sbox(10, 1.6, 6, 0, -0.8, 0), PAL.dstone, 'A', { cell: 'dryStone', repeat: [3, 1] });
    k.add(sbox(10.2, 0.25, 6.2, 0, 0.8, 0), PAL.timber, 'A', { cell: 'planks', repeat: [4, 2] });
  }
  for (let i = 0; i <= 5; i++) k0.add(sbox(0.14, 1.0, 0.14, -5 + i * 2, 1.05, -3), PAL.timber);
  for (const x of [-5, 5]) for (const z of [-1, 1, 3]) k0.add(sbox(0.14, 1.0, 0.14, x, 1.05, z - 0.1), PAL.timber);
  k0.add(sbox(10.1, 0.1, 0.12, 0, 2.0, -3), PAL.timber);
  for (const x of [-5, 5]) k0.add(sbox(0.12, 0.1, 6.0, x, 2.0, 0), PAL.timber);
  k0.add(sbox(10.1, 0.5, 0.06, 0, 1.25, -3.02), PAL.red, 'A', { cell: 'railBanner', repeat: [4, 1] });
  // the steps up its back
  for (let i = 0; i < 3; i++) k0.add(sbox(2.4, 0.3 * (i + 1), 0.6, 3, -0.8 + 0, 3.3 + (2 - i) * 0.6), PAL.dstone);
  k0.place(s.x, y, s.z, s.yaw);
  k1.place(s.x, y, s.z, s.yaw);
  return [k0, k1] as const;
}

/** A cloth quad (atlas F cell `cell`): corners a, b along its length (u), width w across, facing up
 *  unless `vertical` (then it stands from a-b up to height w). */
function clothQuad(out: ClothQuads, a: THREE.Vector3, b: THREE.Vector3, w: number, cell: number, vertical = false) {
  const d = b.clone().sub(a);
  const side = vertical ? V(0, w, 0) : V(-d.z, 0, d.x).normalize().multiplyScalar(w / 2);
  const p0 = vertical ? a : a.clone().sub(side), p1 = vertical ? b : b.clone().sub(side);
  const p2 = vertical ? b.clone().add(side) : b.clone().add(side), p3 = vertical ? a.clone().add(side) : a.clone().add(side);
  out.push({ p: [p0, p1, p2, p3], cell });
}

export type ClothQuads = { p: THREE.Vector3[]; cell: number }[];

/** One mesh of cloth quads (M_CLOTH: aCell per vertex, aPhase with the position's sway share), hidden past `hide` metres. */
export function clothExtra(quads: ClothQuads, name: string, hide: number): CityExtra | null {
  if (!quads.length) return null;
  const n = quads.length;
  const pos = new Float32Array(n * 12), uv = new Float32Array(n * 8), cell = new Float32Array(n * 4), phase = new Float32Array(n * 4);
  const idx: number[] = [];
  quads.forEach((q, i) => {
    // M_CLOTH's sway phase is 0.8 x (x + 0.7 z) of the instance's origin plus aPhase: drawn as one
    // instance at the origin, each vertex carries its own position's share (as a plain Mesh read it)
    q.p.forEach((v, j) => { pos.set([v.x, v.y, v.z], i * 12 + j * 3); cell[i * 4 + j] = q.cell; phase[i * 4 + j] = i * 0.7 + (v.x + v.z * 0.7) * 0.8; });
    uv.set([0, 1, 1, 1, 1, 0, 0, 0], i * 8);
    idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('aCell', new THREE.BufferAttribute(cell, 1));
  g.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
  g.setIndex(idx);
  g.computeVertexNormals();
  g.computeBoundingBox();
  g.computeBoundingSphere();
  const mesh = soloMesh(g, M_CLOTH());
  mesh.name = name;
  const bb = g.boundingBox!;
  return {
    object: mesh,
    update(_t, _atm, camera) { mesh.visible = bb.distanceToPoint(camera.position) < hide; },
    dispose() { g.dispose(); mesh.dispose(); },
  };
}

/** The ladder bridge across the crevasse's west end: ladders (cloth), pickets and handlines with flags. */
function ladderBridge(k0: Kit, quads: ClothQuads) {
  const s = ladderSpec();
  for (let i = 0; i < s.n; i++) {
    const z0 = s.zN + i * 3.2, z1 = z0 + 3.2;
    clothQuad(quads, V(s.x, s.y + 0.04 * (i % 2), z0), V(s.x, s.y + 0.04 * (i % 2), z1), 0.5, 6);
  }
  const pick: THREE.Vector3[] = [];
  for (const z of [s.zN - 1, s.zS + 1]) for (const dx of [-0.45, 0.45]) {
    k0.add(sbox(0.06, 1.0, 0.06, s.x + dx, s.y - 0.1, z), PAL.alu, 'A', { snow: 0 });
    pick.push(V(s.x + dx, s.y + 0.9, z));
  }
  for (const [a, b] of [[0, 2], [1, 3]]) {
    k0.add(beam(pick[a], pick[b], 0.03), PAL.rope, 'A', { snow: 0 });
    addFlagString(pick[a], pick[b], { sag: 0.02, spacing: 0.5 });
  }
}

/** The icefall's ladders (cloth) and fixed ropes, red and blue, between pickets on the serac tops. */
function icefallRig(k0: Kit, quads: ClothQuads, gy: (x: number, z: number) => number) {
  const s = icefallSpots();
  const rig = icefallRigging();
  const top = (i: number) => V(s[i].x, gy(s[i].x, s[i].z) - 0.6 + 7.6 * s[i].scale, s[i].z);
  for (const l of rig.ladders) {
    const a = s[l.a];
    if (l.b === null) {
      // up a serac's face: lean against the side facing the icefall's centre
      const dx = -40 - a.x, dz = -2230 - a.z, dl = Math.hypot(dx, dz) || 1;
      const off = 3.3 * a.scale;
      const fx = a.x + (dx / dl) * off, fz = a.z + (dz / dl) * off;
      const y0 = gy(fx, fz);
      const h = Math.min(6.4, 6 * a.scale);
      clothQuad(quads, V(fx, y0, fz), V(fx + (dx / dl) * 0.8, y0 + h, fz + (dz / dl) * 0.8), 0.5, 6);
    } else {
      const p = top(l.a), q = top(l.b);
      if (p.distanceTo(q) > 14) continue;
      clothQuad(quads, p, q, 0.5, 6);
    }
  }
  rig.ropes.forEach(([i, j], n) => {
    const p = top(i), q = top(j);
    if (p.distanceTo(q) > 45) return;
    k0.add(beam(p.clone().setY(p.y + 0.3), q.clone().setY(q.y + 0.3), 0.06), n % 2 ? '#2f5fa8' : '#c8392b', 'A', { snow: 0 });
    for (const v of [p, q]) k0.add(sbox(0.08, 0.6, 0.08, v.x, v.y - 0.2, v.z), PAL.alu, 'A', { snow: 0 });
  });
}

// ---------------------------------------------------------------- the extras

export function iceExtras(track: Track, ctx: ExtrasContext): CityExtra[] {
  void ctx;
  const gy = (x: number, z: number) => track.terrainHeight(x, z);

  // instanced kits (CITY.md 8.7): the core builds them; the counts by preset are the caps
  defineInstanced('pinnacle', { lod0: () => pinnacleKit(0), lod1: () => pinnacleKit(1), material: 'I', cap: PINNACLE_CAP });
  defineInstanced('serac', { lod0: seracKit, material: 'I', cap: SERAC_CAP });
  addInstances('pinnacle', pinnacleSpots().map((p) => ({ x: p.x, y: gy(p.x, p.z) - 0.3, z: p.z, yaw: p.yaw, pitch: p.lean, scale: p.scale })));
  addInstances('serac', icefallSpots().map((p) => ({ x: p.x, y: gy(p.x, p.z) - 0.6, z: p.z, yaw: p.yaw, pitch: p.lean * 0.5, scale: p.scale })));

  // the glacier zone: the snout, the kickers' dress, the crevasse platform and the ladder bridge
  const g0 = new Kit('glacier'), g1 = new Kit('glacier-lod1');
  const [s0, s1] = snoutKits(gy);
  const [d0, d1] = kickerKits(gy);
  const [p0, p1] = platformKits(gy);
  g0.take(s0).take(d0).take(p0);
  g1.take(s1).take(d1).take(p1);
  const quads: ClothQuads = [];
  ladderBridge(g0, quads);
  zone('glacier').add(g0, g1, 'A');

  // the stairs zone: the icefall's rigging; the hairpins' flag strings between their cairns
  const st0 = new Kit('icefall-rig'), st1 = new Kit('icefall-rig-lod1');
  icefallRig(st0, quads, gy);
  zone('stairs').add(st0, st1, 'A');
  const cairns = stairsCairns();
  const stick = SIZES.cairn.height;
  for (let i = 0; i + 1 < cairns.length; i++) {
    const a = cairns[i], b = cairns[i + 1];
    if (a.hairpin !== b.hairpin) continue;
    addFlagString(
      { x: a.x, y: gy(a.x, a.z) + stick * a.scale - 0.1, z: a.z },
      { x: b.x, y: gy(b.x, b.z) + stick * b.scale - 0.1, z: b.z },
      { sag: 0.05, spacing: 0.5 },
    );
  }

  const out: CityExtra[] = [];
  const cloth = clothExtra(quads, 'everest-ice-ladders', 400);
  if (cloth) out.push(cloth);
  return out;
}
