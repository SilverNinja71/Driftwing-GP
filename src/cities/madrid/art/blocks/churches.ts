// The 14 churches with slate chapiteles (LANDMARKS 10.3) and the Ensanche's corner turrets
// (10.2), built with the look core's Kit into one merged mesh. A church: a 14 x 30 m nave 16 m
// high with a terracotta roof and a round apse, a rose window over the doors, and at its front
// corner a brick bell tower 8 x 8 x 30 m with louvred openings, crowned by the chapitel: a slate
// pyramid, a bulb, a slender needle and an iron weathervane, about 48 m up. Drawn only: nothing
// on them can be hit, and the roads pass beside them.

import * as THREE from 'three';
import type { Kit } from '../core';
import { MAT } from '../materials';
import { CELL_A } from '../atlas';
import type { Building, Church } from './layout';

const STONE_TINTS = ['#efe4cc', '#e8d6b4', '#f2e8d6', '#e3cfa8'];

/** One church, its front (doors, tower) toward local +z, footprint 24 x 40 m. */
export function church(kit: Kit, c: Church) {
  const m = new THREE.Matrix4().makeRotationY(c.yaw).setPosition(c.x, c.y, c.z);
  const at = (x: number, y: number, z: number, yaw = 0) => new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationY(yaw)).premultiply(m);
  const stone = { cls: MAT.STONE, cell: CELL_A.LIMESTONE, tint: STONE_TINTS[c.seed & 3], seed: c.seed };
  const nave = { x: 2, z0: -13, z1: 17, w: 14, h: 16 };
  // the nave, sunk 2 m into the ground for slopes
  kit.box(nave.w, nave.h + 2, nave.z1 - nave.z0, stone, at(nave.x, -2, (nave.z0 + nave.z1) / 2));
  // its roof: a terracotta gable along z
  {
    const r = 5.5, e = 0.5, hw = nave.w / 2 + e, y = nave.h;
    const g = new THREE.BufferGeometry();
    const v = (x: number, yy: number, z: number) => [x, yy, z];
    const z0 = nave.z0 - e, z1 = nave.z1 + e;
    const pos = [
      // west and east slopes
      ...v(-hw, y, z0), ...v(-hw, y, z1), ...v(0, y + r, z1), ...v(-hw, y, z0), ...v(0, y + r, z1), ...v(0, y + r, z0),
      ...v(hw, y, z1), ...v(hw, y, z0), ...v(0, y + r, z0), ...v(hw, y, z1), ...v(0, y + r, z0), ...v(0, y + r, z1),
    ];
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    kit.add('city', g, MAT.BRICK, CELL_A.ROOF_TILES, at(nave.x, 0, 0), { seed: c.seed });
    // the gables (stone triangles front and back)
    const gab = new THREE.BufferGeometry();
    const hw0 = nave.w / 2;
    gab.setAttribute('position', new THREE.Float32BufferAttribute([
      -hw0, y, nave.z1, hw0, y, nave.z1, 0, y + r - 0.3, nave.z1,
      hw0, y, nave.z0, -hw0, y, nave.z0, 0, y + r - 0.3, nave.z0,
    ], 3));
    kit.add('city', gab, MAT.STONE, CELL_A.LIMESTONE, at(nave.x, 0, 0), { tint: stone.tint, seed: c.seed });
  }
  // the apse: a half drum with a tiled half cone
  kit.lathe([[6.2, -2], [6.2, 12], [0.01, 16.5]], 8, { ...stone }, at(nave.x, 0, nave.z0, Math.PI / 2), Math.PI);
  // the rose window and the doors on the front
  kit.quad(5, 5, { cls: MAT.STONE, cell: CELL_A.ROSE_WINDOW, tile: [5, 5], seed: c.seed }, at(nave.x, 8.5, nave.z1 + 0.05));
  kit.quad(4.2, 5.4, { cls: MAT.BRONZE, cell: CELL_A.GROUND_BRONZE_DOORS, tile: [4.2, 5.4], seed: c.seed }, at(nave.x, 0, nave.z1 + 0.05));
  // the bell tower at the front corner
  const tx = -6, tz = 13, T = 8, H = 30;
  kit.box(T, H + 2, T, { cls: MAT.BRICK, cell: CELL_A.BRICK, tint: '#f0d2bc', seed: c.seed }, at(tx, -2, tz));
  kit.box(T + 0.8, 0.8, T + 0.8, { cls: MAT.STONE, cell: CELL_A.CORNICE, tint: stone.tint, tile: [3, 0.8] }, at(tx, H, tz));
  kit.box(T + 0.4, 0.6, T + 0.4, { cls: MAT.STONE, cell: CELL_A.CORNICE, tint: stone.tint, tile: [3, 0.6] }, at(tx, 18, tz));
  // louvred openings on each face
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2;
    const ox = Math.sin(a) * (T / 2 + 0.05), oz = Math.cos(a) * (T / 2 + 0.05);
    kit.quad(3, 5, { cls: MAT.IRON, cell: CELL_A.DARK_GLASS, tile: [3, 5], ao: 0 }, at(tx + ox, 22.5, tz + oz, a));
  }
  // the chapitel: slate pyramid, bulb, needle, weathervane
  const y0 = H + 0.8;
  const slate = { cls: MAT.SLATE, cell: CELL_A.ROOF_SLATE_GILT, tint: '#8f9aa6', ao: 0, seed: c.seed };
  kit.cylinder(1.5, T / 2 * Math.SQRT2 * 0.95, 6, 4, slate, at(tx, y0, tz, Math.PI / 4));
  kit.lathe([[1.5, 0], [2.3, 1.1], [2.1, 2.3], [0.9, 3.4], [0.45, 4]], 8, slate, at(tx, y0 + 6, tz));
  kit.cylinder(0.05, 0.45, 7, 4, slate, at(tx, y0 + 10, tz));
  const iron = { cls: MAT.IRON, cell: CELL_A.FLAT, tint: '#2a2d30', ao: 0 };
  kit.box(0.06, 1.2, 0.06, iron, at(tx, y0 + 16.6, tz));
  kit.box(0.04, 0.35, 0.9, iron, at(tx, y0 + 17.2, tz + 0.2));
}

/** A corner turret: a round mirador from the first floor to above the roof, with a slate cone. */
export function turret(kit: Kit, b: Building) {
  const t = b.turret!;
  const y = b.y + 4.6, h = t.top - 4.6 - 2.6;
  const walls = { cls: b.cls, cell: b.storey, tint: '#f4ead8', seed: b.seed };
  kit.cylinder(t.r, t.r, h, 8, walls, [t.x, y, t.z], true);
  kit.cylinder(0.01, t.r + 0.3, 2.6, 8, { cls: MAT.SLATE, cell: CELL_A.ROOF_SLATE_GILT, tint: '#8f9aa6', ao: 0 }, [t.x, y + h, t.z]);
}
