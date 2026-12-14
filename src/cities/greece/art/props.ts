// buildProps (CITY.md 3.4): every placed fixed prop is drawn by its kind's Shape, built in the
// item's own frame (origin at its base, +z its front) and baked with the item's transform into one
// mesh per 500 m cell, in the one Greek material. Check entries (CHECK_KINDS) and the kaikia (their
// own extra) are skipped. The group is named 'props', as Japan's.

import * as THREE from 'three';
import type { PropItem } from '../../../world/propsLayout';
import type { PropsBuild } from '../../../world/meshKit';
import { CHECK_KINDS } from '../sites';
import { Baker } from './geo';
import { greekMaterial, GR_U } from './material';

export type Shape = (b: Baker, item: PropItem) => void;

export const PROP_CELL = 500;
const SKIP = new Set<string>([...CHECK_KINDS, 'kaiki']);
const warned = new Set<string>();

/** Shapes that only depend on these are baked once and reused. */
const keyOf = (it: PropItem) =>
  `${it.kind}|${it.variant.toFixed(4)}|${it.radius.toFixed(2)}|${it.height.toFixed(2)}|${it.arch ? `${it.arch.half},${it.arch.clear},${it.arch.post}` : ''}|${it.underGlide ? 1 : 0}`;

export function buildProps(items: PropItem[], shadows: boolean, shapes: Record<string, Shape>): PropsBuild {
  const group = new THREE.Group();
  group.name = 'props';
  const mat = greekMaterial();
  const cache = new Map<string, THREE.BufferGeometry | null>();
  const cells = new Map<string, Baker>();
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  const at = new THREE.Vector3(), sc = new THREE.Vector3();
  for (const it of items) {
    if (SKIP.has(it.kind)) continue;
    const shape = shapes[it.kind];
    if (!shape) {
      if (!warned.has(it.kind)) { warned.add(it.kind); console.warn(`greece props: no shape for ${it.kind}`); }
      continue;
    }
    const key = keyOf(it);
    let g = cache.get(key);
    if (g === undefined) {
      const b = new Baker();
      shape(b, it);
      g = b.tris ? b.geometry() : null;
      cache.set(key, g);
    }
    if (!g) continue;
    const ck = `${Math.floor(it.x / PROP_CELL)},${Math.floor(it.z / PROP_CELL)}`;
    let cb = cells.get(ck);
    if (!cb) cells.set(ck, (cb = new Baker()));
    const s = it.scale ?? 1;
    m.compose(at.set(it.x, it.y, it.z), q.setFromAxisAngle(up, it.rot), sc.set(s, s, s));
    cb.append(g, m);
  }
  for (const g of cache.values()) g?.dispose();
  const meshes: THREE.Mesh[] = [];
  for (const [ck, b] of cells) {
    const mesh = new THREE.Mesh(b.geometry(), mat);
    mesh.name = `props-${ck}`;
    mesh.castShadow = shadows;
    mesh.receiveShadow = true;
    group.add(mesh);
    meshes.push(mesh);
  }
  return {
    group,
    update(time, lights) {
      GR_U.uLights.value = lights;
      GR_U.uTime.value = time;
    },
    setShadows(on) {
      for (const mesh of meshes) mesh.castShadow = on;
    },
    loadBaked: () => Promise.resolve(),
    dispose() {
      for (const mesh of meshes) mesh.geometry.dispose();
      group.clear();
    },
  };
}

/** A placeholder Shape: a plain box filling the item's footprint (radius x 1.4 wide, its height). */
export function boxShape(colour: string): Shape {
  const g = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const m = new THREE.Matrix4(), v = new THREE.Vector3();
  return (b, it) => {
    const s = it.scale ?? 1;
    const w = (it.radius / s) * 1.4, h = it.height / s;
    m.makeScale(w, h, w);
    m.setPosition(v.set(0, 0, 0));
    b.add(g, colour, m, { noBottom: true });
  };
}
