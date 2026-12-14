// Lake Kagami's shore and countryside pieces: reed beds at the waterline, a boathouse with its pier
// and moored boats, a jetty in Heron Inlet, thatched farmhouses (minka), wooden bollards along
// Lantern Street, and the vermilion railing and crest lanterns of the causeway's hump bridge.

import * as THREE from 'three';
import { gable } from '../../world/meshKit';
import { type Part, box, post, hipRoof, shoji, VERMILION, BLACK, TIMBER, BRONZE, GOLD, DARK_WOOD, GRANITE } from './propKit';

/** A reed clump: narrow blades leaning out from the middle, green with straw tips, and a few
 *  brown seed heads. About 2 m. */
export function reeds(variant: number): Part[] {
  const pos: number[] = [], heads: Part[] = [];
  const n = 9;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 * 2.6 + variant * 4;
    const d = 0.1 + ((k * 0.37 + variant) % 1) * 0.55;
    const h = 1.4 + ((k * 0.61 + variant * 2) % 1) * 0.9;
    const bx = Math.cos(a) * d, bz = Math.sin(a) * d;
    const tx = bx + Math.cos(a) * h * 0.28, tz = bz + Math.sin(a) * h * 0.28;
    const w = 0.07, px = -Math.sin(a) * w, pz = Math.cos(a) * w;
    const b0 = [bx - px, 0, bz - pz], b1 = [bx + px, 0, bz + pz], t = [tx, h, tz];
    pos.push(...b0, ...b1, ...t, ...b0, ...t, ...b1);
    if (k % 4 === 1) heads.push({ geo: post(0.05, 0.05, h * 0.78, h * 0.78 + 0.3, 5, bx + (tx - bx) * 0.8, bz + (tz - bz) * 0.8, false), colour: '#5a3e26' });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return [{ geo: g, colour: variant < 0.5 ? '#6f7f3e' : '#87884a' }, ...heads];
}

/** A small wooden rowing boat, its bow along +x. */
function boat(x: number, z: number, yaw: number, colour: string): Part[] {
  const hull = new THREE.CylinderGeometry(0.75, 0.55, 4.4, 8, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(Math.PI);
  const p = hull.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / 2.2; // -1 stern .. 1 bow
    const pinch = 1 - 0.7 * Math.max(0, u) ** 2;
    p.setXYZ(i, p.getX(i), p.getY(i) * 0.6 + 0.35 + 0.2 * Math.max(0, u) ** 2, p.getZ(i) * pinch);
  }
  hull.computeVertexNormals();
  const parts: Part[] = [
    { geo: hull, colour },
    { geo: box(0.25, 0.06, 1.1, 0.4, 0.32, 0), colour: '#7a5a3e' },
    { geo: box(0.25, 0.06, 1.1, -0.9, 0.32, 0), colour: '#7a5a3e' },
  ];
  for (const q of parts) q.geo.rotateY(yaw).translate(x, 0, z);
  return parts;
}

/** A boathouse on the shore, open to the lake (+z) under a tiled gable roof, with a plank pier
 *  out over the water and two boats tied up. Its base is the water's surface. */
export function boathouse(): Part[] {
  const parts: Part[] = [];
  const W = 9, D = 10;
  for (const x of [-W / 2, W / 2]) for (const z of [-D / 2, 0, D / 2]) parts.push({ geo: post(0.16, 0.14, -2.5, 3.6, 6, x, z), colour: TIMBER });
  parts.push({ geo: box(W, 3.2, 0.12, 0, 2.0, -D / 2), colour: '#6a4a34' });
  for (const x of [-W / 2, W / 2]) parts.push({ geo: box(0.12, 3.2, D, x, 2.0, 0), colour: '#6a4a34' });
  parts.push({ geo: box(W + 0.6, 0.2, D + 0.6, 0, 3.7, 0), colour: DARK_WOOD });
  parts.push({ geo: gable(W + 1.8, 2.8, D + 2.2, 0, 3.8, 0), colour: '#3b3f46' });
  parts.push({ geo: box(0.3, 0.25, D + 2.3, 0, 6.65, 0), colour: '#2e3136' });
  // a walkway along each side inside, and the pier out from the right one
  for (const x of [-W / 2 + 0.7, W / 2 - 0.7]) parts.push({ geo: box(1.3, 0.12, D, x, 0.55, 0), colour: '#8a6a4a' });
  parts.push({ geo: box(1.6, 0.12, 18, W / 2 - 0.9, 0.55, D / 2 + 9), colour: '#8a6a4a' });
  for (let k = 0; k < 5; k++) for (const dx of [-0.75, 0.75]) parts.push({ geo: post(0.1, 0.1, -2.5, 0.5, 5, W / 2 - 0.9 + dx, D / 2 + 2 + k * 4), colour: TIMBER });
  // a paper lantern at the pier's end
  parts.push({ geo: post(0.06, 0.05, 0.55, 2.4, 5, W / 2 - 0.2, D / 2 + 17.6), colour: TIMBER });
  parts.push({ geo: post(0.2, 0.2, 1.9, 2.35, 6, W / 2 + 0.05, D / 2 + 17.6, false), colour: '#f2e6d0', glow: 1.5 });
  parts.push(...boat(-1.2, 1.5, Math.PI / 2 + 0.05, '#7a5136'));
  parts.push(...boat(W / 2 + 1.4, D / 2 + 8, Math.PI / 2 - 0.12, '#4f5e6b'));
  parts.push(...boat(W / 2 - 3.1, D / 2 + 13, Math.PI / 2 + 0.2, '#7a5136'));
  return parts;
}

/** A plank jetty on posts reaching `len` metres out along +z from the bank, with a boat. */
export function jetty(len: number): Part[] {
  const parts: Part[] = [{ geo: box(1.4, 0.12, len, 0, 0.5, len / 2), colour: '#8a6a4a' }];
  for (let z = 1; z < len; z += 3.5) for (const dx of [-0.65, 0.65]) parts.push({ geo: post(0.09, 0.09, -2.5, 0.45, 5, dx, z), colour: TIMBER });
  parts.push(...boat(1.6, len - 3, Math.PI / 2 + 0.1, '#6b4a34'));
  return parts;
}

/** A thatched farmhouse (minka): dark timber and plaster under a steep, thick thatch hip roof
 *  with a smoke vent, a veranda along the front (+z) and lit shoji. About 9 m. */
export function minka(variant: number): Part[] {
  const W = 12 + variant * 3, D = 8;
  const parts: Part[] = [
    { geo: box(W, 0.5, D, 0, 0.25, 0), colour: GRANITE },
    { geo: box(W, 2.8, D, 0, 1.9, 0), colour: '#d8ccb4' },
    { geo: box(W + 0.1, 0.25, D + 0.1, 0, 3.2, 0), colour: TIMBER },
    { geo: box(W + 0.1, 0.25, D + 0.1, 0, 0.6, 0), colour: TIMBER },
    { geo: box(W, 0.18, 1.2, 0, 0.75, D / 2 + 0.6), colour: '#6a4a34' },
    // the thatch: a steep hip, thick at the eaves, and the vent gable on top
    { geo: hipRoof(W / 2 + 1.3, D / 2 + 1.3, W / 2 - 2.4, 0.6, 4.6, 0.25, W / 2, D / 2).translate(0, 3.35, 0), colour: '#7d6a4a' },
    { geo: gable(2.2, 1.3, W - 4.0, 0, 7.9, 0, true), colour: '#2e2a26' },
  ];
  for (const x of [-W / 2, -W / 6, W / 6, W / 2]) parts.push({ geo: box(0.25, 2.8, 0.25, x, 1.9, D / 2), colour: TIMBER });
  parts.push(...shoji(W / 3 - 0.6, 1.9, -W / 3, 1.75, D / 2 + 0.04, 0.5));
  parts.push(...shoji(W / 3 - 0.6, 1.9, W / 3, 1.75, D / 2 + 0.04, 0.5));
  parts.push({ geo: box(W / 3 - 0.6, 2.0, 0.06, 0, 1.6, D / 2 + 0.04), colour: '#3a2a1e' });
  return parts;
}

/** A wooden bollard with a black cap (Lantern Street's edge, instead of a rail). */
export function bollard(): Part[] {
  return [
    { geo: post(0.13, 0.12, -0.2, 0.9, 6), colour: '#5a3b28' },
    { geo: post(0.15, 0.04, 0.9, 1.02, 6, 0, 0, false), colour: BLACK },
  ];
}

/** A length of the hump bridge's lacquered railing along x, `len` metres: vermilion posts with
 *  bronze onion caps at its ends, a top rail and a mid rail. 1.25 m. */
export function bridgeRail(len: number, caps: boolean): Part[] {
  // it stands just behind the stone parapet (0.98 m), so its rails show above it
  const parts: Part[] = [];
  const n = Math.max(1, Math.round(len / 1.6));
  for (let i = 0; i <= n; i++) parts.push({ geo: box(0.16, 1.9, 0.16, -len / 2 + (len * i) / n, 0.8, 0), colour: VERMILION });
  parts.push({ geo: box(len + 0.2, 0.15, 0.17, 0, 1.68, 0), colour: VERMILION });
  parts.push({ geo: box(len + 0.2, 0.1, 0.1, 0, 1.25, 0), colour: VERMILION });
  if (caps) {
    for (const x of [-len / 2, len / 2]) {
      parts.push({ geo: new THREE.SphereGeometry(0.17, 8, 6).scale(1, 1.2, 1).translate(x, 1.92, 0), colour: BRONZE });
      parts.push({ geo: post(0.04, 0.01, 2.1, 2.3, 6, x, 0, false), colour: BRONZE });
    }
  }
  return parts;
}

/** A tall lacquered lantern post for the hump bridge's crest: a vermilion post, a bronze roof and
 *  a paper light box that glows after dark. 3.4 m. */
export function crestLantern(): Part[] {
  return [
    { geo: post(0.14, 0.12, -0.2, 2.5, 8), colour: VERMILION },
    { geo: box(0.55, 0.65, 0.55, 0, 2.85, 0), colour: '#f3e2c0', glow: 3 },
    { geo: hipRoof(0.5, 0.5, 0.08, 0.08, 0.32, 0.08, 0.3, 0.3).translate(0, 3.2, 0), colour: BRONZE },
    { geo: new THREE.SphereGeometry(0.07, 6, 4).translate(0, 3.6, 0), colour: GOLD },
  ];
}

/** The far-bank marker of Heron Inlet's glide: a small vermilion torii on a stone step at the
 *  water's edge, lit by two lanterns. 7 m. */
export function inletGate(): Part[] {
  const parts: Part[] = [{ geo: box(6.4, 0.5, 2.4, 0, 0.0, 0), colour: GRANITE }];
  for (const x of [-2.4, 2.4]) {
    parts.push({ geo: post(0.2, 0.18, 0, 5.6, 8, x), colour: VERMILION });
    parts.push({ geo: post(0.23, 0.23, -0.6, 0.6, 8, x), colour: BLACK });
  }
  parts.push({ geo: box(5.9, 0.3, 0.26, 0, 4.4, 0), colour: VERMILION });
  const L = 3.6;
  const kasagi = new THREE.BoxGeometry(2 * L, 0.42, 0.42, 10, 1, 1);
  const p = kasagi.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + 5.75 + 0.4 * Math.pow(Math.abs(p.getX(i)) / L, 3));
  kasagi.computeVertexNormals();
  parts.push({ geo: kasagi, colour: BLACK });
  parts.push({ geo: box(6.6, 0.26, 0.3, 0, 5.4, 0), colour: VERMILION });
  for (const x of [-3.4, 3.4]) {
    parts.push({ geo: post(0.1, 0.1, 0, 1.0, 6, x, 0.6), colour: GRANITE });
    parts.push({ geo: box(0.32, 0.32, 0.32, x, 1.2, 0.6), colour: '#ffd9a0', glow: 3 });
    parts.push({ geo: post(0.3, 0.06, 1.36, 1.6, 6, x, 0.6, false), colour: GRANITE });
  }
  return parts;
}

