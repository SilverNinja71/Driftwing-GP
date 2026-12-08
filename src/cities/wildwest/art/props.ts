// Sundown Mesas' small props (CITY.md §8.1): barrels, crates, hay and reflective markers, on the
// city's atlas, merged in world space into one mesh per 400 m cell as Japan's are (a handful of
// draws). buildProps draws nothing for the 'ww-' kinds: the zone extras draw those (D25).
import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { PropItem } from '../../../world/propsLayout';
import type { PropsBuild } from '../../../world/meshKit';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { PRESETS } from '../../../render/quality';
import { wwMaterials } from './atlas';
import { Model } from './model';
import { box, lathe, cyl, mat4 } from './geo';

/** The small kinds' shapes at scale 1, in the PropItem's frame (front +z, base at y 0). */
function shape(kind: string, variant: number): Model | null {
  const m = new Model(kind);
  switch (kind) {
    case 'barrel':
      // 0.9 m, hoops of iron; a few stand on end, the odd one lies on its side
      m.add(lathe([[0.27, 0], [0.32, 0.45], [0.27, 0.9]], 8), 'R3', { repeat: [2, 1] });
      for (const y of [0.15, 0.75]) m.add(cyl(0.3, 0.3, 0.05, 8, 0, y, 0, true), 'R5', { repeat: [1, 1] });
      m.add(cyl(0.27, 0.27, 0.02, 8, 0, 0.9, 0), 'R1', { repeat: [1, 1] });
      return m;
    case 'crate':
      m.add(box(0.8, 0.7, 0.8, 0, 0.35, 0), 'R3', { repeat: [1, 1] });
      if (variant > 0.5) m.add(box(0.55, 0.45, 0.55, 0.05, 0.925, 0.02, 0.3), 'R3', { repeat: [1, 1] });
      return m;
    case 'hay':
      // two bales, one across the other
      m.add(box(1.1, 0.45, 0.6, 0, 0.225, 0), 'R20', { repeat: [1, 1] });
      m.add(box(1.1, 0.45, 0.6, 0.1, 0.675, 0.05, 0.4 + variant), 'R20', { repeat: [1, 1] });
      return m;
    case 'marker':
      // a white post, 1.2 m, with a red reflector band near the top
      m.add(box(0.12, 1.2, 0.12, 0, 0.6, 0, 0, true), 'F2', { tile: [1, 1] });
      m.add(box(0.13, 0.18, 0.13, 0, 1.0, 0), 'F13c', { tile: [1, 1] });
      return m;
    default:
      return null;
  }
}

const CELL = 400;

export function buildProps(items: PropItem[], shadows: boolean): PropsBuild {
  const group = new THREE.Group();
  group.name = 'wildwest-props';
  const cells = new Map<string, Model>();
  const shapes = new Map<string, Model | null>();
  for (const it of items) {
    if (it.kind.startsWith('ww-')) continue; // the zones draw these
    const key = `${it.kind}:${it.variant > 0.5 ? 1 : 0}`;
    if (!shapes.has(key)) shapes.set(key, shape(it.kind, it.variant));
    const s = shapes.get(key);
    if (!s) continue;
    const ck = `${Math.floor(it.x / CELL)},${Math.floor(it.z / CELL)}`;
    let m = cells.get(ck);
    if (!m) cells.set(ck, (m = new Model(`wildwest-props-${ck}`)));
    m.addModel(s, mat4(it.x, it.y, it.z, it.rot, it.scale ?? 1));
  }
  const meshes: THREE.Mesh[] = [];
  const mats = cells.size ? wwMaterials(PRESETS.medium) : null;
  for (const [ck, m] of cells) {
    const g = m.bake({ cutoutAsOpaque: true }).opaque;
    const mesh = new THREE.Mesh(g, mats!.arch);
    mesh.name = `wildwest-props-${ck}`;
    mesh.castShadow = shadows;
    mesh.receiveShadow = true;
    group.add(mesh);
    meshes.push(mesh);
  }
  return {
    group,
    update() {},
    setShadows(on) {
      for (const mesh of meshes) mesh.castShadow = on;
    },
    loadBaked: () => Promise.resolve(),
    dispose() {
      for (const mesh of meshes) mesh.geometry.dispose();
      mats?.release();
      group.clear();
    },
  };
}

export function extras(_track: Track, _ctx: ExtrasContext): CityExtra[] {
  return [];
}
