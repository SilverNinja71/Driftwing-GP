// The Akari Shrine's smaller pieces: the vermilion tamagaki fence round the precinct, the sacred
// cedars girdled with shimenawa rope and paper streamers, the purification pavilion (temizuya),
// the bell tower and the rack of wooden prayer plaques (no writing on any of them).

import * as THREE from 'three';
import { gable } from '../../world/meshKit';
import { type Part, box, post, beam, hipRoof, VERMILION, BLACK, GRANITE, TILE, BRONZE, DARK_WOOD, ROPE } from './propKit';

/** A length of tamagaki fence along x, `len` metres: square vermilion posts about 2 m apart with
 *  black caps, a top rail and a low rail (1.4 m). */
export function fence(len: number): Part[] {
  const parts: Part[] = [];
  const n = Math.max(1, Math.round(len / 2));
  for (let i = 0; i <= n; i++) {
    const x = -len / 2 + (len * i) / n;
    parts.push({ geo: box(0.17, 1.65, 0.17, x, 0.57, 0), colour: VERMILION });
    parts.push({ geo: box(0.24, 0.09, 0.24, x, 1.43, 0), colour: BLACK });
  }
  parts.push({ geo: box(len + 0.3, 0.13, 0.12, 0, 1.24, 0), colour: VERMILION });
  parts.push({ geo: box(len + 0.3, 0.1, 0.1, 0, 0.42, 0), colour: VERMILION });
  parts.push({ geo: box(len + 0.3, 0.07, 0.07, 0, 0.83, 0), colour: VERMILION });
  return parts;
}

/** Zigzag paper streamers (shide) hanging from a rope at (x, y, z), facing out along `yaw`. */
function shide(x: number, y: number, z: number, yaw: number): Part {
  const pos: number[] = [];
  const ux = Math.cos(yaw), uz = -Math.sin(yaw);
  const pt = (along: number, down: number) => [x + ux * along, y - down, z + uz * along];
  // three steps of a zigzag, a thin strip each, drawn from both sides
  const steps: [number, number][] = [[0, 0], [0.12, 0.16], [-0.04, 0.32], [0.1, 0.5]];
  for (let k = 0; k < steps.length - 1; k++) {
    const [a0, d0] = steps[k], [a1, d1] = steps[k + 1];
    const p0 = pt(a0 - 0.06, d0), p1 = pt(a0 + 0.06, d0), p2 = pt(a1 + 0.06, d1), p3 = pt(a1 - 0.06, d1);
    pos.push(...p0, ...p1, ...p2, ...p0, ...p2, ...p3, ...p0, ...p2, ...p1, ...p0, ...p3, ...p2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return { geo: g, colour: '#f6f3ea' };
}

/** An old sacred cedar: a thick red-brown trunk, dark drooping tiers up to 24 m, and a straw
 *  shimenawa rope round the trunk with paper streamers. */
export function sacredCedar(variant: number): Part[] {
  const parts: Part[] = [];
  const H = 22 + variant * 4;
  parts.push({ geo: post(0.95, 0.4, -0.4, H * 0.62, 9), colour: '#5e4032' });
  // roots flaring at the foot
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2 + variant;
    parts.push({ geo: beam(new THREE.Vector3(Math.cos(a) * 0.5, 1.2, Math.sin(a) * 0.5), new THREE.Vector3(Math.cos(a) * 1.7, -0.2, Math.sin(a) * 1.7), 0.5, 0.35), colour: '#5e4032' });
  }
  const tiers = 6;
  for (let k = 0; k < tiers; k++) {
    const t = k / tiers;
    const r = 4.6 * (1 - t * 0.72);
    const h = 5.2 * (1 - t * 0.35);
    const base = H * 0.3 + t * H * 0.6;
    const cone = new THREE.ConeGeometry(r, h, 9, 1, false).translate(0, base + h / 2, 0);
    parts.push({ geo: cone, colour: k % 2 ? '#22372a' : '#1e3226' });
  }
  // the shimenawa: a thick straw rope at 2.6 m, its streamers hanging all round
  const rope = new THREE.TorusGeometry(1.0, 0.13, 6, 14).rotateX(Math.PI / 2).translate(0, 2.6, 0);
  parts.push({ geo: rope, colour: ROPE });
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + 0.4;
    parts.push(shide(Math.cos(a) * 1.08, 2.5, Math.sin(a) * 1.08, -a + Math.PI / 2));
  }
  return parts;
}

/** The purification pavilion: four posts under a tiled gable roof over a granite water basin with
 *  bamboo ladles laid across it. Faces +z. 4.6 m. */
export function temizuya(): Part[] {
  const parts: Part[] = [{ geo: box(5.4, 0.25, 4.2, 0, 0.12, 0), colour: GRANITE }];
  for (const x of [-2.2, 2.2]) for (const z of [-1.6, 1.6]) parts.push({ geo: post(0.15, 0.13, 0.25, 3.1, 8, x, z), colour: VERMILION });
  parts.push({ geo: box(5.0, 0.3, 0.3, 0, 3.15, 1.6), colour: VERMILION });
  parts.push({ geo: box(5.0, 0.3, 0.3, 0, 3.15, -1.6), colour: VERMILION });
  parts.push({ geo: gable(4.4, 1.4, 6.4, 0, 3.3, 0, true), colour: TILE });
  parts.push({ geo: box(6.6, 0.18, 0.3, 0, 4.72, 0), colour: '#2e3136' });
  // the basin and its spout
  parts.push({ geo: box(2.6, 0.75, 1.3, 0, 0.62, 0), colour: '#8a8780' });
  parts.push({ geo: box(2.3, 0.04, 1.0, 0, 1.0, 0), colour: '#3d6b5e' });
  parts.push({ geo: beam(new THREE.Vector3(-1.2, 1.6, -0.3), new THREE.Vector3(-0.5, 1.2, -0.1), 0.09, 0.09), colour: '#9aa34e' });
  for (let k = 0; k < 4; k++) parts.push({ geo: beam(new THREE.Vector3(-0.8 + k * 0.5, 1.02, 0.66), new THREE.Vector3(-0.8 + k * 0.5, 1.06, -0.1), 0.04, 0.04), colour: '#b5a45e' });
  return parts;
}

/** The bell tower (shōrō): four splayed posts on a stone base under a hipped roof, a bronze bell
 *  hung in the middle. 8.5 m. */
export function bellTower(): Part[] {
  const parts: Part[] = [{ geo: box(5.6, 1.0, 5.6, 0, 0.5, 0), colour: GRANITE }];
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    parts.push({ geo: beam(new THREE.Vector3(x * 2.3, 1.0, z * 2.3), new THREE.Vector3(x * 1.9, 5.6, z * 1.9), 0.3, 0.3), colour: VERMILION });
  }
  for (const z of [-1.9, 1.9]) parts.push({ geo: box(4.4, 0.3, 0.3, 0, 5.4, z), colour: VERMILION });
  for (const x of [-1.9, 1.9]) parts.push({ geo: box(0.3, 0.3, 4.4, x, 5.4, 0), colour: VERMILION });
  parts.push({ geo: box(4.6, 0.35, 4.6, 0, 5.75, 0), colour: DARK_WOOD });
  parts.push({ geo: hipRoof(3.9, 3.9, 1.4, 0.3, 2.1, 0.7, 2.2, 2.2).translate(0, 5.95, 0), colour: TILE });
  // the bell: a bronze lathe, its striking log beside it
  const bell = new THREE.LatheGeometry([
    new THREE.Vector2(0.01, 1.7), new THREE.Vector2(0.45, 1.66), new THREE.Vector2(0.62, 1.2), new THREE.Vector2(0.66, 0.2),
    new THREE.Vector2(0.74, 0.0),
  ], 10).translate(0, 3.5, 0);
  parts.push({ geo: bell, colour: '#4d5a4a' });
  parts.push({ geo: box(0.08, 0.3, 0.08, 0, 5.3, 0), colour: BLACK });
  parts.push({ geo: new THREE.CylinderGeometry(0.16, 0.16, 1.8, 8).rotateZ(Math.PI / 2).translate(-1.5, 4.0, 0), colour: '#b39a6e' });
  return parts;
}

/** A rack of small wooden prayer plaques (ema), blank, under a little roof. Faces +z. 2.3 m. */
export function emaRack(variant: number): Part[] {
  const parts: Part[] = [];
  for (const x of [-1.8, 1.8]) parts.push({ geo: post(0.07, 0.07, 0, 2.0, 6, x), colour: DARK_WOOD });
  parts.push({ geo: gable(0.9, 0.35, 4.2, 0, 2.0, 0, true), colour: '#4a3426' });
  for (const y of [1.75, 1.35, 0.95]) parts.push({ geo: box(3.6, 0.05, 0.05, 0, y, 0), colour: DARK_WOOD });
  for (let row = 0; row < 3; row++) {
    const y = 1.6 - row * 0.4;
    for (let k = 0; k < 9; k++) {
      const x = -1.55 + k * 0.39 + ((row + variant * 3) % 2) * 0.1;
      parts.push({ geo: box(0.3, 0.2, 0.02, x, y, 0.04 + (k % 2) * 0.01), colour: k % 4 === 1 ? '#c9b07e' : '#d8c296' });
    }
  }
  return parts;
}

/** A tall bronze lantern hung under a pagoda eave's corner (glows after dark). */
export function eaveLantern(x: number, y: number, z: number): Part[] {
  return [
    { geo: post(0.2, 0.2, y - 0.55, y, 6, x, z, false), colour: '#f0c890', glow: 1.4 },
    { geo: post(0.28, 0.06, y, y + 0.2, 6, x, z, false), colour: BRONZE },
    { geo: post(0.25, 0.25, y - 0.62, y - 0.55, 6, x, z, false), colour: BRONZE },
  ];
}
