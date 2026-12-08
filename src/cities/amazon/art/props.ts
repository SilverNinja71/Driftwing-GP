// The Amazon's searched props (LANDMARKS 13, 14 and 19): dugout canoes (beached, drifting, or half
// sunk), bleached driftwood, net racks, laterite ruin blocks, leaning stelae with the sun frieze, and
// dead snags in the flooded water. Everything else the placer hands over (the check-only landmark
// entries, the boats, the stands and the caimans) is drawn by the districts and the extras, so it
// draws nothing here. All of them merge into one mesh in the solid material (and the net racks' nets
// into one in the leaf material): one or two draws for the whole route.

import * as THREE from 'three';
import type { PropItem } from '../../../world/propsLayout';
import type { PropsBuild } from '../../../world/meshKit';
import { CELL, MergeKit, V, placeAt, rng, type Kit } from './core';
import { amzMaterials } from './materials';
import { DRAWN_PROPS } from '../riverside';
import { COL, canoe } from './river';

/** One prop in its own frame (front +z), its variant 0..1. */
function draw(kit: Kit, it: PropItem) {
  const R = rng(Math.floor(it.variant * 1e6) + 1);
  switch (it.kind) {
    case 'canoe': {
      if (it.water) {
        // adrift or half sunk: low in the water, listing
        const sunk = it.variant > 0.5;
        canoe(kit, new THREE.Matrix4().makeRotationZ(sunk ? 0.35 : 0.06).setPosition(0, sunk ? -0.32 : -0.08, 0));
      } else {
        canoe(kit, undefined);
        // a paddle laid across it
        kit.box({ cell: CELL.plank, tint: COL.plankOld }, 1.6, 0.04, 0.14, 0.1, 0.5, 0.6, 0.3);
      }
      break;
    }
    case 'driftwood': {
      const len = 4 + R() * 2, r0 = 0.22 + R() * 0.15, bend = (R() - 0.5) * 0.8;
      const p = [V(0, r0 * 0.6, -len / 2), V(bend, r0 * 0.55, 0), V(0, r0 * 0.5, len / 2)];
      kit.tube({ cell: CELL.driftwood, tint: COL.driftwood }, p, [r0, r0 * 0.85, r0 * 0.6], 7, true);
      // a root stub at the thick end
      kit.tube({ cell: CELL.driftwood, tint: COL.driftwood }, [V(0, r0, -len / 2), V(0.5, r0 + 0.6, -len / 2 - 0.4)], [r0 * 0.5, 0.05], 4);
      break;
    }
    case 'net-rack': {
      for (const x of [-1.5, 0, 1.5]) kit.cylinder({ cell: CELL.log, tint: COL.log }, 0.05, 0.07, 2.6, 5, x, -0.3, 0, true);
      kit.box({ cell: CELL.rope, tint: COL.rope }, 3.2, 0.05, 0.05, 0, 2.2, 0);
      kit.add('leaf', new THREE.PlaneGeometry(3, 1.5).translate(0, 1.4, 0), { cell: CELL.leafMoss, tint: '#8d7a55', sway: 0.25, uv: 'keep' });
      for (let k = 0; k < 5; k++) kit.box({ cell: CELL.floats, tint: '#ffffff' }, 0.18, 0.18, 0.18, -1.2 + k * 0.6, 0.62, 0.02);
      break;
    }
    case 'ruin-block': {
      const w = 0.9 + R() * 0.6, h = 0.6 + R() * 0.6, d = 0.8 + R() * 0.5;
      kit.box({ cell: CELL.laterite, tint: '#9a5a3a', moss: 0.55 }, w, h, d, 0, h / 2 - 0.15, 0, 0, (R() - 0.5) * 0.3, (R() - 0.5) * 0.25);
      break;
    }
    case 'stele': {
      const lean = (R() - 0.5) * 0.3;
      kit.box({ cell: CELL.statue, tint: '#8d8676', moss: 0.6 }, 0.85, 2.6, 0.35, 0, 1.1, 0, 0, 0.06, lean);
      // the carved face: the frieze cell on its front
      kit.box({ cell: CELL.frieze, tint: '#a8a090' }, 0.7, 1.8, 0.02, 0, 1.2, 0.18, 0, 0.06, lean);
      break;
    }
    case 'snag': {
      const h = 4 + R() * 4, tilt = (R() - 0.5) * 0.3;
      const top = V(tilt * h, h, 0);
      kit.tube({ cell: CELL.driftwood, tint: '#9a917e' }, [V(0, -1, 0), V(tilt * h * 0.5, h * 0.5, 0), top], [0.35, 0.25, 0.08], 6);
      for (let k = 0; k < 3; k++) {
        const a = R() * Math.PI * 2, from = V(tilt * h * (0.45 + k * 0.15), h * (0.45 + k * 0.15), 0);
        const to = from.clone().add(V(Math.cos(a) * 1.3, 0.8 + R() * 0.8, Math.sin(a) * 1.3));
        kit.tube({ cell: CELL.driftwood, tint: '#9a917e' }, [from, to], [0.12, 0.04], 4);
      }
      // the high-water mark on the trunk
      kit.cylinder({ cell: CELL.waterline, tint: '#ffffff' }, 0.36, 0.37, 0.9, 6, 0, 0.4, 0, true);
      break;
    }
  }
}

export function buildProps(items: PropItem[], shadows: boolean): PropsBuild {
  const group = new THREE.Group();
  group.name = 'amz-props';
  const mine = items.filter((it) => DRAWN_PROPS.has(it.kind));
  if (!mine.length) return { group, update() {}, setShadows() {}, loadBaked: async () => {}, dispose() {} };
  const kit = new MergeKit('medium');
  for (const it of mine) {
    kit.at(placeAt(it.x, it.y, it.z, it.rot, it.scale ?? 1));
    draw(kit, it);
  }
  kit.at(null);
  const mats = amzMaterials();
  const meshes: THREE.Mesh[] = [];
  for (const m of ['solid', 'leaf'] as const) {
    const geo = kit.merge(m);
    if (!geo) continue;
    const mesh = new THREE.Mesh(geo, m === 'solid' ? mats.solid : mats.leaf);
    mesh.name = `amz-props-${m}`;
    mesh.castShadow = shadows && m === 'solid';
    mesh.receiveShadow = true;
    group.add(mesh);
    meshes.push(mesh);
  }
  return {
    group,
    update() {},
    setShadows(on) { for (const mesh of meshes) mesh.castShadow = on && mesh.material === mats.solid; },
    loadBaked: async () => {},
    dispose() {
      for (const mesh of meshes) mesh.geometry.dispose();
      mats.dispose();
      group.clear();
    },
  };
}
