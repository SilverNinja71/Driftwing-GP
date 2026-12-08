// New York's tree shapes (P5; CITY.md 9, ATMOSPHERE 3.1): the London plane (camouflage bark, three
// broad crowns), the honey locust (an open crown of small gold blobs), the red maple (a tall oval),
// the ailanthus (two or three leaning stems: the wharf weed), privet/sumac shrubs and schist rubble
// whose lowest vertices sit flat at y 0. Every tree carries its own leaf-litter disc. Triangle
// budgets (L0 / L1): plane 340 / 64, locust 300 / 48, maple 320 / 56, ailanthus 260 / 44, shrub
// 80 / 24, rock 60 / 20.
//
// Also the fixed-tree extra: FIXED_TREES (Lantern Avenue's rows, Lamplighter Park, the Courthouse
// plaza, the square's planters) merged into one mesh per 400 m cell; cells farther than 650 m from
// the camera are hidden (checked every 0.25 s, no allocation).

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { C, posHash, blob, assemble, type Part } from '../../../world/treeShapes';
import { FIXED_TREES } from '../trees';
import { extra, nyUniforms, type ArtModule } from './core';

/** The engine drops trees 0.25 m into the ground: the litter disc sits just over it. */
const DISC_Y = 0.31;

/** A stem: an open cylinder of `sides` x `segs`, leaning (lean per metre) and bending. */
function stem(h: number, r0: number, r1: number, sides: number, segs: number, lean: [number, number], bend = 0, at: [number, number, number] = [0, 0, 0]) {
  const g = new THREE.CylinderGeometry(r1, r0, h, sides, segs, true);
  g.translate(0, h / 2, 0);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) / h;
    p.setXYZ(i, p.getX(i) + lean[0] * t * h + t * t * bend + at[0], p.getY(i) + at[1], p.getZ(i) + lean[1] * t * h + at[2]);
  }
  return g;
}

/** A flat, ragged leaf-litter disc (a fan of `n` triangles) of radius r. */
function disc(r: number, n: number) {
  const pos: number[] = [];
  const rr = (k: number) => r * (0.8 + posHash(k, r, n) * 0.4);
  for (let k = 0; k < n; k++) {
    const a0 = (k / n) * Math.PI * 2, a1 = ((k + 1) / n) * Math.PI * 2;
    const r0 = rr(k), r1 = rr((k + 1) % n);
    pos.push(0, DISC_Y, 0, Math.cos(a1) * r1, DISC_Y, Math.sin(a1) * r1, Math.cos(a0) * r0, DISC_Y, Math.sin(a0) * r0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}

const leafPart = (geo: THREE.BufferGeometry, hex: string, sway = 1): Part => ({ geo, colour: C(hex), sway, shade: [0.5, 1.05] });
const barkPart = (geo: THREE.BufferGeometry, hex: string): Part => ({ geo, colour: C(hex), sway: 0, shade: [0.7, 1] });
const litter = (r: number, n: number, hex: string): Part => ({ geo: disc(r, n), colour: C(hex), sway: 0, shade: [1, 1] });

/** London plane: a straight trunk clear to 5.5 m, two limbs, three broad crowns; top 13 m. */
function plane(lod: number) {
  const P: Part[] = [];
  const F = '#6f7a3a', F2 = '#a08a52';
  if (lod) {
    P.push(barkPart(stem(6.5, 0.35, 0.24, 4, 2, [0.02, 0]), '#8a846c'));
    P.push(leafPart(blob(0, [4.2, 3.0, 4.0], [0, 9.2, 0], 0.3), F));
    P.push(leafPart(blob(0, [3.0, 2.4, 3.0], [0.4, 11.0, -0.5], 0.3), F2));
    P.push(litter(5, 8, '#7a5a32'));
  } else {
    P.push(barkPart(stem(6.2, 0.36, 0.26, 6, 3, [0.02, 0.01]), '#6e6a58'));
    P.push(barkPart(stem(3.6, 0.2, 0.1, 4, 2, [0.55, 0.15], 0, [0.05, 5.6, 0]), '#c8c0a8'));
    P.push(barkPart(stem(3.4, 0.18, 0.09, 4, 2, [-0.5, -0.25], 0, [-0.05, 5.4, 0]), '#a8a08a'));
    P.push(leafPart(blob(1, [3.0, 2.3, 2.9], [1.6, 8.6, 0.5], 0.32), F));
    P.push(leafPart(blob(1, [2.9, 2.2, 2.8], [-1.7, 8.3, -0.7], 0.32), F));
    P.push(leafPart(blob(1, [2.8, 2.3, 2.7], [0.1, 10.6, 0.1], 0.3), F2));
    P.push(leafPart(blob(0, [1.8, 1.4, 1.8], [0.3, 7.6, 2.2], 0.3), F));
    P.push(litter(5.2, 12, '#7a5a32'));
  }
  return assemble(P, new THREE.Vector3(0, 9, 0));
}

/** Honey locust: a slim dark trunk and an open crown of small October-gold blobs; top 11 m. */
function locust(lod: number) {
  const P: Part[] = [];
  const F = '#d9b43a', F2 = '#b89a30';
  if (lod) {
    P.push(barkPart(stem(6, 0.22, 0.14, 4, 1, [0.03, 0]), '#3e3630'));
    P.push(leafPart(blob(0, [3.2, 1.9, 3.0], [0, 8.0, 0], 0.4), F));
    P.push(leafPart(blob(0, [2.2, 1.5, 2.2], [0.3, 9.8, 0.2], 0.4), F2));
  } else {
    P.push(barkPart(stem(6.4, 0.22, 0.13, 5, 3, [0.03, -0.01], 0.3), '#3e3630'));
    P.push(leafPart(blob(1, [2.1, 1.4, 2.0], [1.9, 7.4, 0.4], 0.45), F));
    P.push(leafPart(blob(1, [2.0, 1.3, 2.0], [-1.7, 7.9, -0.8], 0.45), F2));
    P.push(leafPart(blob(1, [2.0, 1.5, 1.9], [0.2, 9.7, 0.3], 0.45), F));
    P.push(leafPart(blob(0, [1.5, 1.1, 1.5], [-0.3, 7.2, 1.9], 0.4), F2));
    P.push(litter(4.6, 10, '#8a6a2a'));
  }
  return assemble(P, new THREE.Vector3(0, 8.4, 0));
}

/** Red maple: a short trunk and a tall oval crown in red and orange; top 10 m. */
function maple(lod: number) {
  const P: Part[] = [];
  const F = '#b0442a', F2 = '#d87a2a';
  if (lod) {
    P.push(barkPart(stem(4, 0.28, 0.2, 4, 1, [0, 0.02]), '#4a4038'));
    P.push(leafPart(blob(0, [3.2, 2.7, 3.1], [0, 6.0, 0], 0.3), F));
    P.push(leafPart(blob(0, [2.3, 2.0, 2.3], [0.2, 8.3, -0.1], 0.3), F2));
    P.push(litter(4.4, 8, '#a04a2a'));
  } else {
    P.push(barkPart(stem(4.2, 0.3, 0.2, 6, 3, [0.01, 0.02]), '#4a4038'));
    P.push(barkPart(stem(2.2, 0.12, 0.06, 4, 1, [0.6, 0.2], 0, [0, 3.6, 0]), '#4a4038'));
    P.push(barkPart(stem(2.0, 0.12, 0.06, 4, 1, [-0.5, -0.3], 0, [0, 3.4, 0]), '#4a4038'));
    P.push(leafPart(blob(1, [3.0, 2.2, 2.9], [0, 5.4, 0], 0.28), F));
    P.push(leafPart(blob(1, [2.6, 2.2, 2.6], [0.3, 7.4, 0.2], 0.28), F2));
    P.push(leafPart(blob(1, [1.9, 1.7, 1.9], [-0.1, 8.9, -0.1], 0.28), F));
    P.push(leafPart(blob(0, [1.4, 1.2, 1.4], [1.9, 6.2, -1.2], 0.3), F2));
    P.push(litter(4.4, 8, '#a04a2a'));
  }
  return assemble(P, new THREE.Vector3(0, 6.6, 0));
}

/** Ailanthus: two or three leaning stems with feathery clumps at their tips; top 7 m. */
function ailanthus(lod: number) {
  const P: Part[] = [];
  const F = '#5a6a32', F2 = '#8a8a3a';
  if (lod) {
    P.push(barkPart(stem(5, 0.16, 0.1, 4, 1, [0.12, 0.04]), '#5a5a50'));
    P.push(leafPart(blob(0, [2.4, 1.3, 2.0], [0.9, 5.4, 0.3], 0.4), F));
    P.push(leafPart(blob(0, [1.8, 1.1, 1.8], [-1.0, 4.8, -0.6], 0.4), F2));
  } else {
    P.push(barkPart(stem(5.4, 0.17, 0.08, 4, 2, [0.2, 0.06], 0.3), '#5a5a50'));
    P.push(barkPart(stem(4.8, 0.15, 0.07, 4, 2, [-0.22, -0.1], -0.2), '#5a5a50'));
    P.push(barkPart(stem(3.8, 0.12, 0.06, 4, 2, [0.05, 0.28]), '#5a5a50'));
    P.push(leafPart(blob(1, [1.9, 1.0, 1.6], [1.4, 5.6, 0.4], 0.45), F));
    P.push(leafPart(blob(1, [1.7, 0.95, 1.5], [-1.2, 4.9, -0.6], 0.45), F2));
    P.push(leafPart(blob(0, [1.4, 0.8, 1.3], [0.3, 4.0, 1.1], 0.4), F));
    P.push(leafPart(blob(0, [1.2, 0.8, 1.2], [0.1, 6.2, -0.1], 0.4), F2));
    P.push(litter(3.2, 12, '#7a5a32'));
  }
  return assemble(P, new THREE.Vector3(0, 5, 0));
}

/** Privet or sumac: three or four lumpy blobs (white: the instance colour paints it). */
function shrub(lod: number) {
  const parts: Part[] = [];
  const n = lod ? 1 : 4;
  for (let k = 0; k < n; k++) {
    const a = k * 2.1, d = k === 0 ? 0 : 0.55, r = lod ? 0.85 : 0.7 - k * 0.05;
    parts.push({ geo: blob(0, [r, r * 0.8, r], [Math.cos(a) * d, r * 0.7, Math.sin(a) * d], 0.25), colour: C('#e8ece0'), sway: 0.25, shade: [0.5, 1.05] });
  }
  return assemble(parts, new THREE.Vector3(0, 0.5, 0));
}

/** Schist rubble: a lumpy low boulder; its lowest vertices sit flat at y 0 and the hidden base
 *  triangles are dropped. */
function rock(lod: number) {
  const ico = new THREE.IcosahedronGeometry(1, lod ? 0 : 1);
  const src = ico.index ? ico.toNonIndexed() : ico;
  const p = src.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 0.78 + posHash(x, y, z) * 0.4;
    p.setXYZ(i, x * k * 1.15, y * k * 0.7 + 0.16, z * k);
  }
  const keep: number[] = [];
  for (let i = 0; i < p.count; i += 3) {
    let below = 0;
    for (let v = 0; v < 3; v++) if (p.getY(i + v) <= 0) below++;
    if (below === 3) continue; // a base triangle: never seen
    for (let v = 0; v < 3; v++) keep.push(p.getX(i + v), Math.max(0, p.getY(i + v)), p.getZ(i + v));
  }
  src.dispose(); ico.dispose();
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(keep, 3));
  return assemble([{ geo: g, colour: C('#6f6c66'), sway: 0, shade: [0.62, 1.05] }], null);
}

/** A granite planter box with boxwood (variant 0) or chrysanthemums (1, 2): fixed trees only. */
function planter(variant: number) {
  const box = new THREE.BoxGeometry(1.6, 0.7, 1.6);
  box.translate(0, 0.35 + 0.25, 0);
  const fill = variant === 0 ? '#3a4a2a' : variant === 1 ? '#b0562a' : '#d4a020';
  const top = blob(0, [0.78, variant === 0 ? 0.5 : 0.32, 0.78], [0, 1.0 + 0.25, 0], 0.3);
  return assemble([
    { geo: box, colour: C('#8a8780'), sway: 0, shade: [0.75, 1] },
    { geo: top, colour: C(fill), sway: 0.2, shade: [0.6, 1.05] },
  ], new THREE.Vector3(0, 1.1, 0));
}

/** One kind's shape at scale 1, at a level of detail. */
export function newyorkTree(kind: string, lod: number): THREE.BufferGeometry {
  switch (kind) {
    case 'plane': return plane(lod);
    case 'locust': return locust(lod);
    case 'maple': return maple(lod);
    case 'ailanthus': return ailanthus(lod);
    case 'shrub': return shrub(lod);
    case 'planter': return planter(lod % 3);
    default: return rock(lod);
  }
}

const PRIVET = new THREE.Color('#3e4a2c'), SUMAC = new THREE.Color('#8a3a22');
const ROCK = new THREE.Color('#6f6c66'), GRANITE = new THREE.Color('#8a8780');

/** Per-instance colour (a multiplier on the vertex colours): foliage varies by ±8 %, shrubs are
 *  privet (70 %) or sumac, rocks run from schist toward granite. */
export function newyorkTreeColour(kind: string, t: number, out: THREE.Color) {
  const j = (t * 7.3) % 1;
  if (kind === 'shrub') out.copy(t < 0.7 ? PRIVET : SUMAC).multiplyScalar(1.6 + j * 0.3);
  else if (kind === 'rock') {
    const k = t * 0.9, b = 0.92 + j * 0.12;
    out.setRGB(b * (1 + (GRANITE.r / ROCK.r - 1) * k), b * (1 + (GRANITE.g / ROCK.g - 1) * k), b * (1 + (GRANITE.b / ROCK.b - 1) * k));
  } else out.setRGB(0.92 + t * 0.16, 0.92 + j * 0.16, 0.92 + ((t * 3.1) % 1) * 0.12);
  return out;
}

// --------------------------------------------------------------------------------------------
// the fixed trees

const CELL = 400, SHOW = 650;

/** The fixed trees' extra: one merged mesh per 400 m cell, hidden beyond 650 m. */
export const trees: ArtModule = (c) => {
  const shapes = new Map<string, THREE.BufferGeometry>();
  const shape = (kind: string, variant: number) => {
    const key = kind === 'planter' ? `planter${variant}` : kind;
    let g = shapes.get(key);
    if (!g) { g = newyorkTree(kind, kind === 'planter' ? variant : 0); shapes.set(key, g); }
    return g;
  };
  const cells = new Map<string, THREE.BufferGeometry[]>();
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  const col = new THREE.Color();
  FIXED_TREES.forEach((t, k) => {
    const variant = t.kind === 'planter' ? (k % 5 < 3 ? 0 : 1 + (k % 2)) : 0;
    const g = shape(t.kind, variant).clone();
    const y = c.track.terrainHeight(t.x, t.z) - 0.25;
    m.compose(new THREE.Vector3(t.x, y, t.z), q.setFromAxisAngle(up, t.rot), new THREE.Vector3(t.scale, t.scale, t.scale));
    g.applyMatrix4(m);
    const tint = ((k * 0.618) % 1);
    newyorkTreeColour(t.kind, tint, col);
    const ca = g.getAttribute('color') as THREE.BufferAttribute;
    for (let i = 0; i < ca.count; i++) ca.setXYZ(i, ca.getX(i) * col.r, ca.getY(i) * col.g, ca.getZ(i) * col.b);
    g.deleteAttribute('aSway');
    const key = `${Math.floor(t.x / CELL)},${Math.floor(t.z / CELL)}`;
    let list = cells.get(key);
    if (!list) { list = []; cells.set(key, list); }
    list.push(g);
  });
  for (const g of shapes.values()) g.dispose();
  if (!cells.size) return [];

  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 });
  // wet leaves darken a little and catch the lamps
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uNyWet = nyUniforms.uNyWet;
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uNyWet;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= 1.0 - 0.18 * uNyWet;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.4, uNyWet * 0.7);');
  };
  mat.customProgramCacheKey = () => 'ny-fixed-trees-1';

  const group = new THREE.Group();
  group.name = 'newyork-fixed-trees';
  const meshes: THREE.Mesh[] = [];
  const cx: number[] = [], cz: number[] = [], cr: number[] = [];
  for (const [key, list] of cells) {
    const g = mergeGeometries(list)!;
    list.forEach((p) => p.dispose());
    g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, mat);
    mesh.name = `ny-trees-${key}`;
    mesh.castShadow = c.shadows;
    mesh.receiveShadow = c.shadows;
    mesh.matrixAutoUpdate = false;
    group.add(mesh);
    meshes.push(mesh);
    const b = g.boundingSphere!;
    cx.push(b.center.x); cz.push(b.center.z); cr.push(b.radius);
  }
  // a cell shows while the camera is within 650 m of its trees' bounding circle
  let last = -1;
  const cam = nyUniforms.uNyCam.value;
  return [extra(group, {
    update(time) {
      if (last >= 0 && time - last < 0.25 && time >= last) return;
      last = time;
      for (let k = 0; k < meshes.length; k++) {
        meshes[k].visible = Math.hypot(cam.x - cx[k], cam.z - cz[k]) - cr[k] < SHOW;
      }
    },
    setShadows(on) { for (const mesh of meshes) { mesh.castShadow = on; mesh.receiveShadow = on; } },
    dispose() { for (const mesh of meshes) mesh.geometry.dispose(); mat.dispose(); },
  })];
};
