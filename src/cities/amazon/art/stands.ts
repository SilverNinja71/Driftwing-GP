// The stands as district Parts (CITY.md 9.2; LANDMARKS 16): terraced log benches under a palm-thatch
// roof at the start, the stilt stand over the creek bank, canvas sunshades on the finish beach, a
// raised deck under a lean-to at the forest edge, a timber viewing deck on the Leap's east rim and the
// stilt fishing platform in Lily Lagoon. No stand carries text, flags or logos. Local frames: x along
// the stand, +z its front (the road or the view), y up from the ground under its centre.

import * as THREE from 'three';
import { CELL, V, placeAt, type Kit, type Lod, type Part } from './core';
import { STANDS, type Stand } from '../riverside';
import { COL, canoe, gable, lantern } from './river';

const ROW_RISE = 0.45;

/** Terraced rows: row k's top at `base + 0.2 + k·0.45`, `rows` rows, front row at the front. */
function terraces(kit: Kit, s: Stand, base: number, rows: number, cell = CELL.plank, tint = COL.plank) {
  const step = (s.depth - 2) / (rows - 1);
  for (let k = 0; k < rows; k++) {
    const top = base + 0.2 + k * ROW_RISE, lz = s.depth / 2 - 1 - k * step;
    kit.box({ cell, tint }, s.len - 0.6, top - base + 0.02, step, 0, base + (top - base) / 2, lz);
  }
}

/** Log posts at the given local spots, from `y0` (below the ground, for slopes) to `y1`. */
function posts(kit: Kit, spots: [number, number][], y0: number, y1: number, r: number, lod: Lod) {
  for (const [x, z] of spots) kit.cylinder({ cell: CELL.log, tint: COL.log }, r * 0.9, r, y1 - y0, lod === 0 ? 6 : 4, x, y0, z, true);
}

function benches(kit: Kit, s: Stand, lod: Lod) {
  terraces(kit, s, 0, 3);
  const xs = [-s.len / 2 + 1, 0, s.len / 2 - 1], zs = [s.depth / 2 + 0.2, -s.depth / 2 - 0.2];
  posts(kit, xs.flatMap((x) => zs.map((z) => [x, z] as [number, number])), -1.2, 4.0, 0.18, lod);
  kit.box({ cell: CELL.log, tint: COL.log }, s.len, 0.25, 0.25, 0, 4.0, 0); // the ridge beam
  gable(kit, s.len + 1.6, s.depth / 2 + 1.2, 3.8, 5.5);
  if (lod === 0) for (const x of [-s.len / 2 - 0.6, s.len / 2 + 0.6]) {
    kit.cylinder({ cell: CELL.log, tint: COL.log }, 0.06, 0.08, 3.6, 5, x, -0.5, s.depth / 2, true);
    lantern(kit, V(x, 2.7, s.depth / 2 + 0.3));
  }
}

function stilt(kit: Kit, s: Stand, lod: Lod) {
  // log stilts every 3 m, 2.5 m below the floor and on up to the roof
  const bays = Math.round(s.len / 3);
  const spots: [number, number][] = [];
  for (let i = 0; i <= bays; i += lod === 0 ? 1 : 2) for (const z of [-s.depth / 2, s.depth / 2]) spots.push([-s.len / 2 + i * 3, z]);
  posts(kit, spots, s.floor - 3.5, s.floor + 5.4, 0.17, lod);
  kit.box({ cell: CELL.plank, tint: COL.plank }, s.len, 0.2, s.depth, 0, s.floor + 0.1, 0);
  terraces(kit, s, s.floor, 3);
  // cross braces under the floor
  if (lod === 0) for (let i = 0; i < bays; i += 2) {
    kit.box({ cell: CELL.log, tint: COL.log }, 3.5, 0.12, 0.12, -s.len / 2 + i * 3 + 1.5, s.floor - 1.2, s.depth / 2, 0, 0, 0.6);
  }
  gable(kit, s.len + 1, s.depth / 2 + 1, s.floor + 4.4, s.floor + 6.6);
}

function sunshades(kit: Kit, s: Stand, lod: Lod) {
  kit.box({ cell: CELL.oldPlank, tint: COL.plankOld }, s.len, 0.2, s.depth, 0, 0.1, 0); // a low boardwalk on the sand
  for (let k = 0; k < 5; k++) {
    const x = -s.len / 2 + 5 + k * 10;
    if (lod === 0) posts(kit, [[x - 4.5, 2], [x + 4.5, 2], [x - 4.5, -2], [x + 4.5, -2]], -0.6, 3.0, 0.08, lod);
    // the canvas, sloped down to the front, its tint by turn: sand, faded red, faded green
    kit.box({ cell: CELL.canvas, tint: ['#e8dcc4', '#c8604a', '#e8dcc4', '#5a9a7a', '#e8dcc4'][k] }, 10, 0.06, 4.5, x, 3.0, 0, 0, -0.12);
    // a log bench under each
    if (lod === 0) kit.add('solid', new THREE.CylinderGeometry(0.22, 0.22, 7, 6).rotateZ(Math.PI / 2).translate(x, 0.42, -1.2), { cell: CELL.log, tint: COL.log });
  }
}

function forestDeck(kit: Kit, s: Stand, lod: Lod) {
  const spots: [number, number][] = [];
  for (let x = -s.len / 2; x <= s.len / 2 + 0.01; x += lod === 0 ? 5 : 10) for (const z of [-s.depth / 2, s.depth / 2]) spots.push([x, z]);
  posts(kit, spots, -1.0, s.floor, 0.15, lod);
  kit.box({ cell: CELL.plank, tint: COL.plank }, s.len, 0.2, s.depth, 0, s.floor + 0.1, 0);
  terraces(kit, s, s.floor, 2);
  // the lean-to: posts at the back up to 4 m, at the front to 3 m, thatch sloping between
  if (lod === 0) posts(kit, [[-s.len / 2, -s.depth / 2], [0, -s.depth / 2], [s.len / 2, -s.depth / 2]], s.floor, s.floor + 4.0, 0.14, lod);
  if (lod === 0) posts(kit, [[-s.len / 2, s.depth / 2], [0, s.depth / 2], [s.len / 2, s.depth / 2]], s.floor, s.floor + 3.0, 0.14, lod);
  kit.box({ cell: CELL.thatch, tint: COL.thatch }, s.len + 1.2, 0.22, s.depth + 1.6, 0, s.floor + 3.55, 0, 0, Math.atan2(1, s.depth));
  if (lod === 0) for (const x of [-s.len / 2 - 2.5, s.len / 2 + 2.5]) {
    // a hammock slung between two posts at each end
    posts(kit, [[x, -1.5], [x, 1.5]], -0.6, 2.2, 0.1, lod);
    const p = kit.sag(V(x, 1.8, -1.4), V(x, 1.8, 1.4), 0.7, 6);
    kit.tube({ cell: CELL.hammock, tint: COL.hammock[x < 0 ? 0 : 3] }, p, p.map((_, j) => 0.16 + 0.14 * Math.sin((j / 6) * Math.PI)), 3);
  }
  if (lod === 0) {
    const p = kit.sag(V(-s.len / 2, s.floor + 2.4, -s.depth / 2 + 0.2), V(-s.len / 2 + 5, s.floor + 2.4, -s.depth / 2 + 0.2), 0.5, 5);
    kit.tube({ cell: CELL.hammock, tint: COL.hammock[1] }, p, p.map((_, j) => 0.14 + 0.12 * Math.sin((j / 5) * Math.PI)), 3);
  }
}

function rimDeck(kit: Kit, s: Stand, lod: Lod) {
  // log piles: long at the front, where the rim falls toward the gorge
  const spots: [number, number][] = [];
  for (let x = -s.len / 2; x <= s.len / 2 + 0.01; x += lod === 0 ? 4 : 8) for (const z of [-s.depth / 2, 0, s.depth / 2]) spots.push([x, z]);
  posts(kit, spots, -3.5, s.floor, 0.18, lod);
  kit.box({ cell: CELL.plank, tint: COL.plank }, s.len, 0.2, s.depth, 0, s.floor + 0.1, 0);
  // the thatch shade over the back half
  if (lod === 0) posts(kit, [[-s.len / 2, -s.depth / 2], [s.len / 2, -s.depth / 2], [-s.len / 2, -0.2], [s.len / 2, -0.2]], s.floor, s.floor + 3.4, 0.12, lod);
  kit.box({ cell: CELL.thatch, tint: COL.thatch }, s.len + 1, 0.22, s.depth / 2 + 1.4, 0, s.floor + 3.4, -s.depth / 4, 0, 0.12);
  // its own rope rail on the gorge side (outside the corridor)
  if (lod === 0) {
    const xs: number[] = [];
    for (let x = -s.len / 2; x <= s.len / 2 + 0.01; x += 4) xs.push(x);
    posts(kit, xs.map((x) => [x, s.depth / 2 - 0.1] as [number, number]), s.floor, s.floor + 1.1, 0.07, lod);
    for (let k = 0; k < xs.length - 1; k++) for (const h of [0.55, 1.0]) {
      const p = kit.sag(V(xs[k], s.floor + h, s.depth / 2 - 0.1), V(xs[k + 1], s.floor + h, s.depth / 2 - 0.1), 0.12, 4);
      kit.tube({ cell: CELL.rope, tint: COL.rope, sway: 0.1 }, p, p.map(() => 0.03), 3);
    }
  }
}

function platform(kit: Kit, s: Stand, lod: Lod) {
  // a plank deck on 12 stilts, a thatch shelter over 8 m of it
  const spots: [number, number][] = [];
  for (const x of [-s.len / 2, -s.len / 6, s.len / 6, s.len / 2]) for (const z of [-s.depth / 2, 0, s.depth / 2]) spots.push([x, z]);
  posts(kit, lod === 0 ? spots : spots.filter((_, k) => k % 2 === 0), -1.0, s.floor, 0.16, lod);
  kit.box({ cell: CELL.plank, tint: COL.plank }, s.len, 0.2, s.depth, 0, s.floor + 0.1, 0);
  // the waterline's dark band on the stilts (the high-water mark)
  if (lod === 0) for (const [x, z] of spots) kit.cylinder({ cell: CELL.waterline, tint: '#ffffff' }, 0.17, 0.17, 0.8, 6, x, 0.6, z, true);
  if (lod === 0) posts(kit, [[-8, -3.5], [0, -3.5], [-8, 0.5], [0, 0.5]], s.floor, s.floor + 3.2, 0.12, lod);
}

/** The lagoon platform's dress, in its own frame: shelter roof, net rack, floats, tied canoes. */
function platformDress(kit: Kit, s: Stand, lod: Lod, m: THREE.Matrix4) {
  // thatch gable over the back left 8 m
  kit.at(m.clone().multiply(new THREE.Matrix4().makeTranslation(-4, 0, -1.5)));
  gable(kit, 9, 3, s.floor + 3.0, s.floor + 4.6);
  kit.at(m);
  if (lod !== 0) return;
  // the net rack: three poles and a net drying between them (it moves a little in the wind)
  posts(kit, [[3, -3.2], [6, -3.2], [9, -3.2]], s.floor, s.floor + 2.4, 0.06, lod);
  kit.add('leaf', new THREE.PlaneGeometry(6, 1.6).translate(6, s.floor + 1.5, -3.2), { cell: CELL.leafMoss, tint: '#8d7a55', sway: 0.25, uv: 'keep' });
  kit.box({ cell: CELL.rope, tint: COL.rope }, 6.2, 0.05, 0.05, 6, s.floor + 2.35, -3.2);
  // net floats strung along the front edge
  for (let k = 0; k < 8; k++) kit.box({ cell: CELL.floats, tint: '#ffffff' }, 0.22, 0.22, 0.22, -7 + k * 2, s.floor - 0.05, s.depth / 2 + 0.15);
  // two canoes tied up at the side, on the water, and a ladder down to them
  for (const z of [-1.4, 1.4]) canoe(kit, placeAt(s.len / 2 + 1.4, 0.65, z, z > 0 ? 0.05 : -0.04));
  for (let k = 0; k < 4; k++) kit.box({ cell: CELL.log, tint: COL.log }, 0.08, 0.06, 0.8, s.len / 2 + 0.1, 0.9 + k * 0.4, 0);
  lantern(kit, V(-8, s.floor + 2.6, 0.5));
}

export function stands(): Part[] {
  return STANDS.map((s) => ({
    id: `stand-${s.id}`, district: s.district, cls: 'large', routes: s.routes,
    bands: [{ x: s.x, z: s.z, r: s.len / 2, y0: s.y, y1: s.y + s.floor + 5 }],
    build(lod: Lod, kit: Kit) {
      if (lod === 2) return;
      const m = placeAt(s.x, s.y, s.z, s.rot);
      kit.at(m);
      switch (s.kind) {
        case 'benches': benches(kit, s, lod); break;
        case 'stilt': stilt(kit, s, lod); break;
        case 'sunshades': sunshades(kit, s, lod); break;
        case 'forest-deck': forestDeck(kit, s, lod); break;
        case 'rim-deck': rimDeck(kit, s, lod); break;
        case 'platform': platform(kit, s, lod); platformDress(kit, s, lod, m); break;
      }
      kit.at(null);
    },
  }));
}
