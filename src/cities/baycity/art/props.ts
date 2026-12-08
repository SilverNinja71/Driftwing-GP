// The bay city's props (CITY.md sections 8.3 and 8.5): the lamp posts and the Canary date palms,
// merged per 400 m cell (as Japan's are) in `bay-solid`. Check-only kinds (checks.ts) draw nothing:
// the city's districts draw those. The lamps' halos and road pools are added by streetExtras
// (art/streets.ts), which has the track.

import * as THREE from 'three';
import type { PropItem } from '../../../world/propsLayout';
import type { PropsBuild } from '../../../world/meshKit';
import { CHECK_KINDS } from '../checks';
import { Kit, type V3 } from './kit';
import { ATLAS_CELL } from './atlas';
import { solid } from './materials';

const CELL = 400;
const IRON = '#2c3a36', SEAWALL_IRON = '#1f2a33';

/** A double cone ("ball") of radius r centred at (x, y, z). */
function ball(k: Kit, x: number, y: number, z: number, r: number, sides: number) {
  k.cylinder(x, y - r, z, 0.001, r, r, sides, true);
  k.cylinder(x, y, z, r, 0.001, r, sides, true);
}

/** A lamp post in its local frame: base at y 0, local x along the road, +z toward it. */
export function lampShape(k: Kit, kind: string): void {
  const glow: [number, number] = [0, 1];
  if (kind === 'lamp-seawall') {
    k.paint(ATLAS_CELL.plain, SEAWALL_IRON);
    k.cylinder(0, 0, 0, 0.3, 0.22, 0.6, 4, true);           // a flared foot
    k.cylinder(0, 0.6, 0, 0.13, 0.07, 5.25, 5, true);        // the tapered post
    k.beam([-0.85, 5.6, 0], [0.85, 5.6, 0], 0.08, 0.1);      // the cross-arm, along the road
    k.paint(ATLAS_CELL.plain, '#fff0d8', glow);
    for (const sx of [-0.8, 0.8]) ball(k, sx, 5.85, 0, 0.23, 5);
  } else if (kind === 'lamp-hillcrest') {
    k.paint(ATLAS_CELL.plain, IRON);
    k.box(0, 0.25, 0, 0.5, 0.5, 0.5, 0, false);              // the square base
    k.cylinder(0, 0.5, 0, 0.1, 0.07, 3.5, 6, true);          // the fluted post
    k.cylinder(0, 4.0, 0, 0.08, 0.2, 0.1, 4, true);          // the lantern's seat
    k.paint(ATLAS_CELL.plain, '#ffe2b8', glow);
    k.cylinder(0, 4.1, 0, 0.2, 0.3, 0.6, 4, true);           // four panes
    k.paint(ATLAS_CELL.plain, IRON);
    k.cylinder(0, 4.7, 0, 0.36, 0.001, 0.2, 4, false);       // the pyramid cap
  } else {
    k.paint(ATLAS_CELL.plain, IRON);
    k.box(0, 0.25, 0, 0.5, 0.5, 0.5, 0, false);              // the square base
    k.cylinder(0, 0.5, 0, 0.1, 0.07, 3.6, 6, true);          // the fluted post
    k.cylinder(0, 4.1, 0, 0.07, 0.15, 0.08, 6, true);        // the collar
    k.paint(ATLAS_CELL.plain, '#fff4e0', glow);
    ball(k, 0, 4.42, 0, 0.27, 6);                            // the opal globe
  }
}

/** A Canary date palm in its local frame (base at y 0): a ringed trunk, a knob, ten fronds. */
export function palmShape(k: Kit, variant: number): void {
  k.paint(ATLAS_CELL.plain, '#8a7660');
  const top = 10.2;
  k.tube([[0, 0, 0], [0.1, 3.4, 0.05], [0.15, 6.8, 0], [0.1, top, 0]], [0.62, 0.55, 0.5, 0.46], 6);
  k.paint(ATLAS_CELL.plain, '#6f6a45');
  k.cylinder(0.1, top, 0, 0.6, 0.35, 0.8, 6, true);         // the knob
  const leaf = ['#4f6b34', '#5d7a3a', '#47602f'];
  const fronds = 10;
  for (let f = 0; f < fronds; f++) {
    k.paint(ATLAS_CELL.plain, leaf[(f + Math.floor(variant * 7)) % 3]);
    const a = (f / fronds) * Math.PI * 2 + variant * 1.3;
    const ca = Math.cos(a), sa = Math.sin(a);
    const droop = f % 2 ? 0.4 : 0;
    // along the frond: distance out, height over the knob, half width
    const pts: [number, number, number][] = [[0.2, 0.7, 0.12], [1.7, 1.1 - droop, 0.55], [3.2, 0.55 - droop, 0.5], [4.6, -0.9 - droop * 2, 0.05]];
    const P = (d: number, h: number, w: number): V3 => [0.1 + ca * d - sa * w, top + h, sa * d + ca * w];
    for (let s = 0; s < 3; s++) {
      const [d0, h0, w0] = pts[s], [d1, h1, w1] = pts[s + 1];
      const A = P(d0, h0, -w0), B = P(d0, h0, w0), C = P(d1, h1, w1), D = P(d1, h1, -w1);
      k.quad(A, B, C, D);
      k.quad(D, C, B, A); // two-sided
    }
  }
}

/** Draws one prop's shape into k (already transformed); false for kinds drawn elsewhere. */
export function drawProp(k: Kit, kind: string, variant: number): boolean {
  if (CHECK_KINDS.has(kind)) return false;
  if (kind === 'palm') { palmShape(k, Math.floor(variant * 4) / 4); return true; }
  if (kind.startsWith('lamp-')) { lampShape(k, kind); return true; }
  return false;
}

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);

/** The lamp posts and palms of a route, merged per 400 m cell. */
export function buildProps(items: PropItem[], shadows: boolean): PropsBuild {
  const group = new THREE.Group();
  group.name = 'props';
  const cells = new Map<string, Kit>();
  for (const it of items) {
    if (CHECK_KINDS.has(it.kind) || !(it.kind === 'palm' || it.kind.startsWith('lamp-'))) continue;
    const ck = `${Math.floor(it.x / CELL)},${Math.floor(it.z / CELL)}`;
    let kit = cells.get(ck);
    if (!kit) cells.set(ck, (kit = new Kit()));
    const sc = it.scale ?? 1;
    kit.transform(_m.compose(_p.set(it.x, it.y, it.z), _q.setFromAxisAngle(_up, it.rot), _s.set(sc, sc, sc)));
    drawProp(kit, it.kind, it.variant);
  }
  const material = solid();
  const meshes: THREE.Mesh[] = [];
  for (const [ck, kit] of cells) {
    kit.transform(null);
    const mesh = new THREE.Mesh(kit.build(), material);
    mesh.name = `props-${ck}`;
    mesh.castShadow = shadows;
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    group.add(mesh);
    meshes.push(mesh);
  }
  return {
    group,
    update() {},
    setShadows(on) { for (const m of meshes) m.castShadow = on; },
    loadBaked: () => Promise.resolve(),
    dispose() {
      for (const m of meshes) m.geometry.dispose();
      group.clear();
    },
  };
}
