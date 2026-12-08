// The two ponds (CITY.md 4.4, 9): the Fuente de la Diosa's round basin and the Alameda's three-lobed
// lake, each the engine's `Water` on its own outline (one call each, culled off screen and hidden
// beyond POND_SHOW x the scenery distance, where the hollow's banks and the blocks hide it). The land has
// hollows under both (land.ts), so the outlines run a little past the ellipses and the banks hide
// the edge. The canal is the city's water plane and needs nothing here.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import type { WaterBody } from '../../types';
import { Water } from '../../../render/water';
import { WATERS } from '../land';

/** How far past its ellipses a pond's outline runs (share of each radius). */
export const POND_GROW = 1.03;
const RAYS = 96;
/** A pond draws within this share of the scenery distance (1,300 m on Medium). */
export const POND_SHOW = 2;

/** A pond's outline: rays from the middle of its lobes out to the edge of their union, at y 0. */
export function pondShape(body: WaterBody, grow = POND_GROW): { geo: THREE.BufferGeometry; cx: number; cz: number } {
  const ls = body.ellipses ?? [];
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const l of ls) {
    x0 = Math.min(x0, l.x - l.rx); x1 = Math.max(x1, l.x + l.rx);
    z0 = Math.min(z0, l.z - l.rz); z1 = Math.max(z1, l.z + l.rz);
  }
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const inside = (x: number, z: number) => ls.some((l) => ((x - l.x) / (l.rx * grow)) ** 2 + ((z - l.z) / (l.rz * grow)) ** 2 <= 1);
  const reach = Math.hypot(x1 - x0, z1 - z0);
  const pts: THREE.Vector2[] = [];
  for (let k = 0; k < RAYS; k++) {
    const a = (k / RAYS) * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a);
    // the farthest point along the ray still inside the union (0.25 m steps)
    let r = 0;
    for (let t = 0; t <= reach; t += 0.25) if (inside(cx + dx * t, cz + dz * t)) r = t;
    // the shape is drawn in xy and turned flat, where y becomes -z
    pts.push(new THREE.Vector2(dx * r, -dz * r));
  }
  const geo = new THREE.ShapeGeometry(new THREE.Shape(pts), 1).rotateX(-Math.PI / 2);
  geo.computeBoundingSphere();
  return { geo, cx, cz };
}

export function ponds(track: Track, ctx: ExtrasContext): CityExtra[] {
  void track;
  const show = POND_SHOW * ctx.preset.sceneryDistance;
  const cam = new THREE.Vector3();
  return WATERS.map((body) => {
    const { geo, cx, cz } = pondShape(body);
    const water = new Water({ colour: body.colour, ripple: body.calm }, geo);
    water.mesh.position.set(cx, body.level, cz);
    water.mesh.name = `pond-${body.id}`;
    const r = geo.boundingSphere!.radius;
    return {
      object: water.mesh,
      update(_time: number, _atm: unknown, camera: THREE.Camera) {
        cam.setFromMatrixPosition(camera.matrixWorld);
        water.mesh.visible = Math.hypot(cam.x - cx, cam.z - cz) - r <= show;
      },
      dispose: () => water.dispose(),
    };
  });
}
