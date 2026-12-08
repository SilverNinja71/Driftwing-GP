// Venice art module 'nature' (CITY.md §10, §11.6): the cypress groups (two InstancedMeshes, one per
// detail level), the far greenery as skyline pieces (the Lido's umbrella pines, the Giardini's tree
// mass, the cemetery islet's cypress wall) and the road lamp posts from lampPosts(track) as ArchPieces
// (Fanale del Molo, Candelabro a tre luci, Lampione del ponte). The tree kind's shape and the props
// live in trees.ts and props.ts beside this file.

import * as THREE from 'three';
import type { ArchPiece, ArtModule, BuildCtx } from '../contract';
import type { CityExtra } from '../../../artTypes';
import { Kit, toGeometry, cyl, cone, lathe, box, pyramid } from '../core/kit';
import { CYPRESSES } from '../../trees';
import { lampPosts, LAMP_HEAD, type LampKind, type LampPost } from '../../lamps';
import { ISLETS } from '../../region';

const CYPRESS_GREEN = '#2c4325', CYPRESS_BARK = '#5b4a3a';
const PINE_GREEN = '#3d5a2c', MASS_GREEN = '#4a6334';

// ---- the cypresses ----

/** A cypress 1 m tall (instances scale it by their height): a slim flame on a short trunk. lod 0 is
 *  a 9 x 9 lathe, lod 1 a 5 x 6 one. */
export function cypressKit(lod: 0 | 1): Kit {
  const rows = lod ? 6 : 9, sides = lod ? 5 : 9;
  const pts: [number, number][] = [];
  for (let k = 0; k <= rows; k++) {
    const t = k / rows;
    // widest a quarter of the way up, tapering to a point
    const w = k === rows ? 0 : 0.03 + 0.1 * Math.sin(Math.PI * Math.pow(Math.max(t, 0.02), 0.55)) * (1 - 0.2 * t);
    pts.push([w, 0.07 + t * 0.93]);
  }
  const k = new Kit(`cypress${lod}`);
  k.add(lathe(pts, sides), 'SW_LEAF', CYPRESS_GREEN);
  k.add(cyl(0.012, 0.016, 0.08, lod ? 4 : 5, 0, 0, 0, true), 'SW_TIMBER', CYPRESS_BARK);
  return k;
}

function cypresses(ctx: BuildCtx): CityExtra[] {
  const out: CityExtra[] = [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const col = new THREE.Color();
  const land = ctx.track.def.land;
  for (const lod of [0, 1] as const) {
    const spots = CYPRESSES.filter((g) => g.lod === lod).flatMap((g) => g.spots);
    if (!spots.length) continue;
    const geo = toGeometry(cypressKit(lod));
    const mesh = new THREE.InstancedMesh(geo, ctx.material, spots.length);
    spots.forEach(([x, z, h], i) => {
      const w = 0.9 + ((i * 0.618) % 1) * 0.25; // a little fatter or slimmer
      m.compose(p.set(x, land.height(x, z) - 0.15, z), q.setFromAxisAngle(up, i * 1.7), s.set(h * w, h, h * w));
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, col.setScalar(0.85 + ((i * 0.381) % 1) * 0.3));
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    mesh.name = `venice-cypress-${lod}`;
    // the mainland and the islet are seen close: they cast (≤ 38, the nearest only, in the shadow
    // box); the city's are seen from 300 m and more, and Low keeps no cypress shadows
    const casts = lod === 0 && ctx.preset !== 'low';
    mesh.castShadow = casts && ctx.shadows;
    mesh.receiveShadow = false;
    out.push({
      object: mesh,
      setShadows: (on) => { mesh.castShadow = casts && on; },
      dispose: () => { geo.dispose(); mesh.dispose(); },
    });
  }
  return out;
}

// ---- far greenery (ATMOSPHERE §3.3: the skyline's silhouettes) ----

const mat = (x: number, y: number, z: number, yaw = 0, sx = 1, sy = 1, sz = sx) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw), new THREE.Vector3(sx, sy, sz));

/** Points every `step` m along a polyline, `inset` m to its right. */
function along(line: [number, number][], step: number, inset: number): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i + 1 < line.length; i++) {
    const [ax, az] = line[i], [bx, bz] = line[i + 1];
    const len = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / len, uz = (bz - az) / len;
    for (let d = step / 2; d < len; d += step) out.push([ax + ux * d - uz * inset, az + uz * d + ux * inset]);
  }
  return out;
}

function farGreenery(ctx: BuildCtx) {
  const land = ctx.track.def.land;
  const ground = (x: number, z: number) => Math.max(0, land.height(x, z));
  // the Lido's umbrella pines: flat crowns on bare sticks along its lagoon shore (LIDO's west edge)
  const pine = new Kit('umbrella-pine');
  pine.add(cyl(0.25, 0.35, 9, 3, 0, 0, 0, true), 'SW_TIMBER', '#5a4636');
  pine.add(cyl(4.2, 5.2, 1.6, 6, 0, 9, 0), 'SW_LEAF', PINE_GREEN);
  const west: [number, number][] = [[1850, -1400], [2200, 700], [2450, 2300]];
  const pines = along(west, 95, 40).map(([x, z], i) => ({ matrix: mat(x, ground(x, z), z, i, 0.85 + ((i * 0.37) % 1) * 0.35, 0.9 + ((i * 0.61) % 1) * 0.25) }));
  // the Giardini's tree mass: a few broad crowns over the gardens' walls
  const mass = new Kit('giardini-mass');
  mass.add(new THREE.IcosahedronGeometry(1, 0).translate(0, 0.6, 0), 'SW_LEAF', MASS_GREEN);
  const crowns: [number, number, number][] = [[720, 40, 16], [770, 95, 18], [830, 55, 20], [890, 100, 17], [935, 45, 19], [980, 0, 16], [1015, -40, 15]];
  const masses = crowns.map(([x, z, r], i) => ({ matrix: mat(x, ground(x, z), z, i * 0.9, r, r * 0.7) }));
  // the cemetery islet's cypress wall: about 60 dark cones round its shore
  const [cx, cz, cr] = ISLETS[0];
  const wall = new Kit('cemetery-cypress');
  wall.add(cone(0.12, 1, 4), 'SW_LEAF', CYPRESS_GREEN);
  const cones = Array.from({ length: 60 }, (_, i) => {
    const a = (i / 60) * Math.PI * 2, r = cr - 14;
    const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
    return { matrix: mat(x, ground(x, z), z, a, 10 + ((i * 0.53) % 1) * 4, 10 + ((i * 0.53) % 1) * 4) };
  });
  const pieces: ArchPiece[] = [
    { name: 'skyline:lido-pines', kind: 'dress', lods: [toGeometry(pine)], instances: pines },
    { name: 'skyline:giardini-mass', kind: 'dress', lods: [toGeometry(mass)], instances: masses },
    { name: 'skyline:cemetery-cypresses', kind: 'dress', lods: [toGeometry(wall)], instances: cones },
  ];
  for (const p of pieces) ctx.addSkyline(p);
}

// ---- the lamp posts (ATMOSPHERE §9.1, LANDMARKS §10) ----

const IRON = 'SW_IRON', GOLD = 'SW_GOLD', GLASS = 'SW_LAMP', STONE = 'SW_ISTRIAN';

/** Fanale del Molo: a 4.2 m cast-iron post, black with a gold ring, a four-sided lantern with a cap. */
function fanale(lod: 0 | 1): Kit {
  const k = new Kit(`fanale${lod}`);
  const s = lod ? 5 : 6;
  k.add(lathe([[0.2, 0], [0.2, 0.35], [0.13, 0.5], [0.09, 0.7]], s), IRON);
  k.add(cyl(0.06, 0.08, 2.75, s, 0, 0.7, 0, true), IRON);
  k.add(cyl(0.11, 0.11, 0.12, s, 0, 2.9, 0, true), GOLD);
  k.add(cyl(0.1, 0.06, 0.2, s, 0, 3.45, 0, true), IRON);
  k.add(box(0.28, 0.45, 0.28, 0, 3.875, 0), GLASS); // the lantern
  k.add(pyramid(0.5, 0.5, 0.28, 0, 4.1, 0), IRON);
  if (!lod) k.add(cone(0.035, 0.12, 4, 0, 4.38, 0), GOLD);
  return k;
}

/** Candelabro a tre luci: a 5.5 m post with three lanterns on scrolled arms. */
function candelabro(lod: 0 | 1): Kit {
  const k = new Kit(`candelabro${lod}`);
  const s = lod ? 5 : 6;
  k.add(lathe([[0.32, 0], [0.32, 0.5], [0.18, 0.7], [0.11, 1.0]], s), STONE);
  k.add(cyl(0.07, 0.1, 3.9, s, 0, 1.0, 0, true), IRON);
  k.add(cyl(0.12, 0.12, 0.12, s, 0, 3.7, 0, true), GOLD);
  for (let a = 0; a < 3; a++) {
    const yaw = (a / 3) * Math.PI * 2;
    const arm = box(0.05, 0.05, 0.75, 0, 4.75, 0.35);
    arm.rotateY(yaw);
    k.add(arm, IRON);
    const x = Math.sin(yaw) * 0.72, z = Math.cos(yaw) * 0.72;
    k.add(cyl(0.12, 0.09, 0.42, lod ? 4 : 5, x, 4.78, z, true), GLASS);
    k.add(cone(0.15, 0.2, 4, x, 5.2, z), IRON);
  }
  k.add(cone(0.12, 0.3, 4, 0, 4.9, 0), IRON);
  return k;
}

/** Lampione del ponte: a slim post with a bracket over the road (+z faces the road). */
function lampione(lod: 0 | 1): Kit {
  const k = new Kit(`lampione${lod}`);
  const h = LAMP_HEAD.lampione;
  k.add(cyl(0.05, 0.09, h + 0.3, lod ? 4 : 6, 0, 0, 0, true), IRON);
  k.add(box(0.05, 0.05, 1.1, 0, h + 0.25, 0.55), IRON);
  if (!lod) k.add(box(0.04, 0.04, 0.62, 0, h - 0.05, 0.28).rotateX(-0.6).translate(0, 0.05, 0.12), IRON); // the brace
  k.add(cyl(0.16, 0.1, 0.22, 4, 0, h, 1.05, true), GLASS);
  k.add(cone(0.2, 0.16, 4, 0, h + 0.22, 1.05), IRON);
  return k;
}

const LAMP_KITS: Record<LampKind, (lod: 0 | 1) => Kit> = { fanale, candelabro, lampione };

/** The lamp posts as one ArchPiece per type. */
export function lampPieces(posts: LampPost[]): ArchPiece[] {
  const out: ArchPiece[] = [];
  for (const kind of Object.keys(LAMP_KITS) as LampKind[]) {
    const list = posts.filter((l) => l.kind === kind);
    if (!list.length) continue;
    out.push({
      name: `lamp:${kind}`,
      kind: 'dress',
      lods: [toGeometry(LAMP_KITS[kind](0)), toGeometry(LAMP_KITS[kind](1))],
      instances: list.map((l) => ({ matrix: mat(l.x, l.y, l.z, l.rot) })),
      shadow: 'none',
    });
  }
  return out;
}

export const module: ArtModule = {
  id: 'nature',
  build(ctx) {
    for (const p of lampPieces(lampPosts(ctx.track))) ctx.addPiece(p);
    farGreenery(ctx);
    return cypresses(ctx);
  },
};
