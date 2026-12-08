// The river's built things as district Parts (CITY.md 9.1; LANDMARKS 13 and 19): the riverboat (one
// recreio model placed twice, with its hammocks and deck lights), the beach torches along the
// finish and the boardwalk lanterns through the flooded forest. No lettering on any hull. Also the
// small recipes the stands and the searched props share: the dugout, a thatch gable, a lantern.

import * as THREE from 'three';
import { CELL, V, placeAt, rng, type Kit, type Lod, type Part } from './core';
import { BOATS, lamps } from '../riverside';

/** LANDMARKS 2.1's colours this package uses. */
export const COL = {
  plank: '#8a6a48', plankOld: '#6e5a44', log: '#5e4a36', logEnd: '#b89468', rope: '#b9a57a', thatch: '#a88a52',
  hull: '#e8e4da', stripe: '#2f6fb0', waterline: '#3a3a36', hammock: ['#d8402e', '#e8b72e', '#2e9a6a', '#3a6ad0', '#c84a9a'],
  driftwood: '#c8bba4', canvas: '#e8dcc4', ember: '#ff9a3a', glass: '#ffcf7a', dark: '#2a221a',
};

/** A dugout canoe 6.5 m long along local z (bow +z), its gunwale 0.45 m up. */
export function canoe(kit: Kit, m: THREE.Matrix4 | undefined, lod: Lod = 0) {
  const g = new THREE.LatheGeometry(
    ([[0.02, -3.25], [0.35, -2.4], [0.45, -0.5], [0.45, 1.2], [0.33, 2.6], [0.02, 3.25]] as [number, number][]).map(([r, y]) => new THREE.Vector2(r, y)),
    lod === 0 ? 6 : 4,
  );
  // lay it along z, flatten it, and open its top (the hollow reads as a dark inside)
  g.rotateX(Math.PI / 2).scale(1, 0.55, 1).translate(0, 0.25, 0);
  kit.add('solid', g, { cell: CELL.log, tint: (_x, _y, _z, _nx, ny) => (ny > 0.7 ? COL.dark : COL.log), m });
}

/** A gable roof along local x: eaves `half` either side of the ridge line at `eave`, ridge at `ridge`. */
export function gable(kit: Kit, len: number, half: number, eave: number, ridge: number, cell = CELL.thatch, tint = COL.thatch) {
  const rise = ridge - eave, slope = Math.hypot(half, rise), a = Math.atan2(rise, half);
  for (const s of [-1, 1]) kit.box({ cell, tint }, len, 0.22, slope, 0, eave + rise / 2, (s * half) / 2, 0, s * a);
}

/** A hurricane lantern hung at `at`: its glass glows at night, with a halo. */
export function lantern(kit: Kit, at: THREE.Vector3, halo = 1.6) {
  kit.box({ cell: CELL.lantern, glow: CELL.lantern, tint: '#ffffff' }, 0.24, 0.32, 0.24, at.x, at.y, at.z);
  kit.box({ tint: COL.dark }, 0.3, 0.06, 0.3, at.x, at.y + 0.19, at.z);
  kit.glow('halo', at, halo);
}

/** The two-deck river boat (a recreio), 24 m, bow +z: a white hull with a blue stripe, open decks
 *  slung with hammocks, a pilot house and a flat roof; six deck lights at night. */
function riverboat(kit: Kit, lod: Lod, gangway: boolean) {
  const plan: [number, number][] = [[-2.7, -12], [2.7, -12], [2.8, 6], [1.6, 10.5], [0, 12.2], [-1.6, 10.5], [-2.8, 6]];
  kit.prism({ cell: CELL.hull, tint: (_x, y) => (y > 0.35 && y < 0.6 ? COL.stripe : y < -0.6 ? COL.waterline : '#ffffff') }, plan, -1.2, 2.0);
  kit.prism({ cell: CELL.plank, tint: COL.plank }, plan.map(([x, z]) => [x * 0.98, z * 0.98] as [number, number]), 0.8, 0.12);
  if (lod === 2) { kit.box({ tint: COL.hull }, 5.2, 4.6, 18, 0, 0.9 + 2.3, -2); return; }
  for (const [y0, zs] of [[0.92, [-11, -7, -3, 1, 5]], [3.3, [-10, -6, -2, 2, 5]]] as const) {
    if (lod === 0) for (const z of zs) for (const x of [-2.55, 2.55]) kit.box({ tint: COL.hull }, 0.14, 2.3, 0.14, x, y0 + 1.15, z);
    else kit.box({ tint: COL.hull }, 5.1, 2.0, 15.5, 0, y0 + 1.15, -3, 0, 0, 0); // closed-in box for the far view
    kit.box({ tint: COL.hull }, 5.6, 0.14, 17.5, 0, y0 + 2.37, -2.5); // the deck above, then the roof
  }
  // the pilot house, its windows and its blue roof
  kit.box({ tint: COL.hull }, 3.0, 2.0, 3.0, 0, 6.75, 3.2);
  kit.box({ cell: CELL.window, glow: CELL.windowGlow, tint: '#ffffff' }, 3.06, 0.7, 2.2, 0, 7.0, 3.5);
  kit.box({ tint: COL.stripe }, 3.3, 0.12, 3.4, 0, 7.81, 3.2);
  // the stripe's band round the upper deck's edge
  kit.box({ cell: CELL.stripe, tint: '#ffffff' }, 5.66, 0.3, 17.56, 0, 5.55, -2.5);
  if (lod === 0) {
    kit.box({ tint: COL.hull }, 5.3, 0.9, 0.08, 0, 3.75, -11.6); // the stern rail panel
    for (const x of [-2.6, 2.6]) kit.box({ tint: COL.hull }, 0.06, 0.9, 16.5, x, 3.75, -3); // the upper deck's rails
    const R = rng(4);
    for (let i = 0; i < 16; i++) { // hammocks slung across both decks
      const z = -10 + (i % 8) * 2, y = i < 8 ? 2.6 : 5.0;
      const p = kit.sag(V(-2.3, y, z + (R() - 0.5) * 0.4), V(2.3, y, z + (R() - 0.5) * 0.4), 0.8, 6);
      kit.tube({ cell: CELL.hammock, tint: COL.hammock[(i * 3) % 5] }, p, p.map((_, j) => 0.18 + 0.12 * Math.sin((j / 6) * Math.PI)), 3);
    }
    // six deck lights
    for (let k = 0; k < 6; k++) {
      const at = V(k % 2 ? 2.4 : -2.4, k < 3 ? 2.9 : 5.3, -9 + (k % 3) * 7);
      kit.box({ cell: CELL.windowGlow, glow: CELL.windowGlow, tint: '#ffffff' }, 0.2, 0.2, 0.2, at.x, at.y, at.z);
      kit.glow('window', at, 1.4);
    }
    // a mooring post line or an anchor line off the bow
    kit.tube({ cell: CELL.rope, tint: COL.rope }, [V(0, 1.1, 12.0), V(0, 0.2, 14.5), V(0, -0.6, 17)], [0.05, 0.05, 0.05], 3);
  }
  if (gangway) {
    // a plank gangway from the bow down to the sand
    kit.box({ cell: CELL.plank, tint: COL.plankOld }, 1.0, 0.1, 7.6, 0, 0.55, 15.6, 0, -0.08);
  }
}

/** A beach torch: a 2.4 m pole with a fibre-wrapped head and its flame (LANDMARKS 13). */
function torch(kit: Kit, lod: Lod, x: number, y: number, z: number) {
  kit.cylinder({ cell: CELL.log, tint: COL.log }, 0.06, 0.08, 2.6, lod === 0 ? 5 : 4, x, y - 0.2, z, true);
  kit.cylinder({ cell: CELL.thatch, tint: '#7a6040' }, 0.16, 0.1, 0.35, lod === 0 ? 6 : 4, x, y + 2.25, z, false);
  if (lod === 0) {
    kit.add('solid', new THREE.ConeGeometry(0.15, 0.45, 5).translate(x, y + 2.83, z), { cell: CELL.flame, glow: CELL.flame, tint: '#ffffff' });
    kit.glow('flame', V(x, y + 2.8, z), 1.5);
  }
}

/** A boardwalk lantern: a post out of the water to deck height, an arm and a hanging lantern. */
function lanternPost(kit: Kit, lod: Lod, x: number, y: number, z: number, post: number) {
  kit.cylinder({ cell: CELL.log, tint: COL.log }, 0.08, 0.1, post + 0.5, lod === 0 ? 5 : 4, x, y - 0.5, z, true);
  if (lod !== 0) return;
  kit.box({ cell: CELL.log, tint: COL.log }, 0.08, 0.08, 0.6, x, y + post - 0.1, z);
  lantern(kit, V(x, y + post - 0.45, z), 1.5);
}

export function river(): Part[] {
  const parts: Part[] = BOATS.map((b, k) => ({
    id: `riverboat-${k + 1}`, district: b.district, cls: 'large', keepLod1: true,
    build(lod: Lod, kit: Kit) {
      kit.at(placeAt(b.x, 0, b.z, b.rot));
      riverboat(kit, lod, b.district === 'finish');
      kit.at(null);
    },
  }));
  parts.push({
    id: 'beach-torches', district: 'finish', cls: 'large', routes: ['amazon-canopy'],
    build(lod, kit, track) {
      if (lod === 2) return;
      for (const l of lamps(track)) if (l.kind === 'torch') torch(kit, lod, l.x, l.y, l.z);
    },
  });
  parts.push({
    id: 'boardwalk-lanterns', district: 'lagoon', cls: 'large', routes: ['amazon-varzea'],
    build(lod, kit, track) {
      if (lod === 2) return;
      for (const l of lamps(track)) if (l.kind === 'lantern') lanternPost(kit, lod, l.x, l.y, l.z, l.post);
    },
  });
  return parts;
}
