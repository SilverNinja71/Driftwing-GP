// The city's building fabric (P4; CITY.md 8.1, LANDMARKS 10.1-10.3): about 3,000 warm-stone
// buildings (ochre, terracotta, cream and brick façades, zinc mansards, tiled and flat roofs) as
// instances of one geometry, one draw per 800 m tile: the detailed building (about 34 triangles
// drawn) near the camera, a plain shell (10) beyond NEAR_SHARE x the scenery distance, with 10 %
// hysteresis. Shadows come from the shells on the scenery shadow layer: one instanced copy holding
// only the buildings in reach of the sun's shadow box (shadowReach.ts). The 14 churches and the
// Ensanche's corner turrets are one merged mesh. The layout (blocks/layout.ts) is the same for
// both routes and keeps clear of both.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { Atmosphere } from '../../../render/tod';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { SCENERY_SHADOW_LAYER } from '../../../world/scenery';
import { createKit } from './core';
import { M_CITY, ensureAtlasA } from './materials';
import { fabricLayout, type Building } from './blocks/layout';
import { buildingGeometry, farGeometry, M_FABRIC, M_FABRIC_DEPTH } from './blocks/mesh';
import { church, turret } from './blocks/churches';
import { ShadowReach, findSun } from './shadowReach';

export { fabricLayout, fabricOccupied } from './blocks/layout';

/** Tile size (m) and origin of the fabric's draw tiles. */
export const TILE = 800;
const TX0 = -1200, TZ0 = -2000;
/** A tile shows the detailed buildings within this share of the scenery distance (292 m on Medium). */
export const NEAR_SHARE = 0.45;
/** A tile with fewer buildings joins the nearest full tile's draws (the city's sparse edges cost a call each). */
export const MIN_TILE = 100;

export function tileOf(x: number, z: number) {
  return `${Math.floor((x - TX0) / TILE)},${Math.floor((z - TZ0) / TILE)}`;
}

/** The instanced attributes for a set of buildings. */
function instances(list: Building[]) {
  const n = list.length;
  const mat = new Float32Array(n * 16), size = new Float32Array(n * 4), style = new Float32Array(n * 4);
  const m = new THREE.Matrix4();
  const box = new THREE.Box3(), p = new THREE.Vector3();
  list.forEach((b, i) => {
    m.makeRotationY(b.yaw).setPosition(b.x, b.y, b.z);
    m.toArray(mat, i * 16);
    size.set([b.hw * 2, b.h, b.hd * 2, b.seed], i * 4);
    // the cells (storey x 64 + ground floor), tint (the shader's +-8 % in value and warmth), wall class, roof
    style.set([b.storey * 64 + b.ground, b.tint, b.cls, b.roof], i * 4);
    const R = Math.hypot(b.hw, b.hd);
    box.expandByPoint(p.set(b.x - R, b.y - 4, b.z - R)).expandByPoint(p.set(b.x + R, b.y + b.top, b.z + R));
  });
  return {
    n, box,
    matrix: new THREE.InstancedBufferAttribute(mat, 16),
    size: new THREE.InstancedBufferAttribute(size, 4),
    style: new THREE.InstancedBufferAttribute(style, 4),
  };
}

/** A tile's mesh over a template: the template's vertex attributes, the tile's instance attributes. */
function tileMesh(template: THREE.BufferGeometry, inst: ReturnType<typeof instances>, material: THREE.Material, name: string) {
  const g = new THREE.BufferGeometry();
  for (const [k, a] of Object.entries(template.attributes)) g.setAttribute(k, a);
  g.setAttribute('iSize', inst.size);
  g.setAttribute('iStyle', inst.style);
  const mesh = new THREE.InstancedMesh(g, material, inst.n);
  mesh.instanceMatrix = inst.matrix;
  mesh.name = name;
  // the shader moves the vertices: bound the tile by its buildings
  const sphere = inst.box.getBoundingSphere(new THREE.Sphere());
  g.boundingBox = inst.box.clone();
  g.boundingSphere = sphere.clone();
  mesh.boundingBox = inst.box.clone();
  mesh.boundingSphere = sphere;
  mesh.matrixAutoUpdate = false;
  return mesh;
}

/** Fold each tile under MIN_TILE buildings into the full tile whose middle is nearest its own. */
function mergeSparse(byTile: Map<string, Building[]>) {
  const mid = (k: string) => k.split(',').map(Number);
  const full = [...byTile.keys()].filter((k) => byTile.get(k)!.length >= MIN_TILE);
  if (!full.length) return;
  for (const [k, list] of [...byTile]) {
    if (list.length >= MIN_TILE) continue;
    const [i, j] = mid(k);
    let best = full[0], bd = Infinity;
    for (const f of full) {
      const [fi, fj] = mid(f), d = (fi - i) ** 2 + (fj - j) ** 2;
      if (d < bd) { bd = d; best = f; }
    }
    byTile.get(best)!.push(...list);
    byTile.delete(k);
  }
}

interface Tile { box: THREE.Box3; near: THREE.InstancedMesh; far: THREE.InstancedMesh; isNear: boolean }

/** The shadow-only copy of every shell, holding just the buildings in reach of the shadow box. */
function shadowCaster(template: THREE.BufferGeometry, list: Building[]) {
  const n = list.length;
  const all = instances(list);
  const spheres = new Float32Array(n * 4);
  list.forEach((b, i) => spheres.set([b.x, b.y + b.top / 2, b.z, Math.hypot(b.hw, b.hd, b.top / 2 + 4)], i * 4));
  const matrix = new THREE.InstancedBufferAttribute(new Float32Array(n * 16), 16).setUsage(THREE.DynamicDrawUsage);
  const size = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage);
  const style = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage);
  const g = new THREE.BufferGeometry();
  for (const [k, a] of Object.entries(template.attributes)) g.setAttribute(k, a);
  g.setAttribute('iSize', size);
  g.setAttribute('iStyle', style);
  const mesh = new THREE.InstancedMesh(g, M_FABRIC, n);
  mesh.instanceMatrix = matrix;
  mesh.count = 0;
  mesh.visible = false;
  mesh.frustumCulled = false; // it only ever holds buildings in reach of the box
  mesh.name = 'madrid-fabric-shadow';
  mesh.castShadow = true;
  mesh.receiveShadow = false;
  mesh.customDepthMaterial = M_FABRIC_DEPTH;
  mesh.layers.set(SCENERY_SHADOW_LAYER);
  mesh.matrixAutoUpdate = false;
  const reach = new ShadowReach();
  const srcM = all.matrix.array as Float32Array, srcS = all.size.array as Float32Array, srcT = all.style.array as Float32Array;
  const dstM = matrix.array as Float32Array, dstS = size.array as Float32Array, dstT = style.array as Float32Array;
  return {
    mesh,
    /** gather the buildings in reach when the box has moved (enabled: shadows are on) */
    update(sun: THREE.DirectionalLight | null, enabled: boolean) {
      const state = enabled ? reach.check(sun) : 'off';
      if (state === 'off') { reach.reset(); mesh.visible = false; return; }
      if (state === 'keep') return;
      let k = 0;
      for (let i = 0; i < n; i++) {
        if (!reach.inReach(spheres[i * 4], spheres[i * 4 + 1], spheres[i * 4 + 2], spheres[i * 4 + 3])) continue;
        dstM.set(srcM.subarray(i * 16, i * 16 + 16), k * 16);
        dstS.set(srcS.subarray(i * 4, i * 4 + 4), k * 4);
        dstT.set(srcT.subarray(i * 4, i * 4 + 4), k * 4);
        k++;
      }
      mesh.count = k;
      mesh.visible = k > 0;
      if (!k) return;
      for (const [a, w] of [[matrix, 16], [size, 4], [style, 4]] as const) {
        a.clearUpdateRanges();
        a.addUpdateRange(0, k * w);
        a.needsUpdate = true;
      }
    },
  };
}

export function fabric(track: Track, ctx: ExtrasContext): CityExtra[] {
  const low = ctx.preset.name === 'low';
  ensureAtlasA(low);
  const layout = fabricLayout(track);
  const root = new THREE.Group();
  root.name = 'madrid-fabric';
  const nearT = buildingGeometry(), farT = farGeometry();
  const owned: THREE.BufferGeometry[] = [nearT, farT];

  // the buildings, by tile
  const byTile = new Map<string, Building[]>();
  for (const b of layout.buildings) {
    const k = tileOf(b.x, b.z);
    let a = byTile.get(k);
    if (!a) byTile.set(k, (a = []));
    a.push(b);
  }
  mergeSparse(byTile);
  const tiles: Tile[] = [];
  for (const [k, list] of byTile) {
    const inst = instances(list);
    const near = tileMesh(nearT, inst, M_FABRIC, `madrid-fabric-${k}-near`);
    const far = tileMesh(farT, inst, M_FABRIC, `madrid-fabric-${k}-far`);
    for (const m of [near, far]) { m.receiveShadow = true; m.castShadow = false; }
    near.visible = false;
    owned.push(near.geometry, far.geometry);
    root.add(near, far);
    tiles.push({ box: inst.box, near, far, isNear: false });
  }
  const caster = shadowCaster(farT, layout.buildings);
  owned.push(caster.mesh.geometry);
  root.add(caster.mesh);
  let shadowsOn = ctx.shadows;
  let sun: THREE.DirectionalLight | null = null;

  // the churches and turrets: one merged mesh
  const kit = createKit();
  for (const c of layout.churches) church(kit, c);
  for (const b of layout.buildings) if (b.turret) turret(kit, b);
  const g = kit.geometry('city');
  let details: THREE.Mesh | null = null;
  if (g) {
    owned.push(g);
    details = new THREE.Mesh(g, M_CITY);
    details.name = 'madrid-fabric-churches';
    details.receiveShadow = true;
    details.castShadow = false;
    details.matrixAutoUpdate = false;
    root.add(details);
  }
  // the merged mesh spans the city: it casts only while a church or turret is in reach of the shadow box
  const detailSpheres: number[] = [];
  for (const c of layout.churches) detailSpheres.push(c.x, c.y + c.top / 2, c.z, Math.hypot(c.hw, c.hd, c.top / 2) + 8);
  for (const b of layout.buildings) if (b.turret) detailSpheres.push(b.turret.x, b.y + b.turret.top / 2, b.turret.z, b.turret.top / 2 + b.turret.r + 1);
  const detailReach = new ShadowReach();
  const detailShadow = () => {
    if (!details) return;
    const state = shadowsOn ? detailReach.check(sun) : 'off';
    if (state === 'keep') return;
    if (state === 'off') { detailReach.reset(); details.castShadow = false; return; }
    let any = false;
    for (let i = 0; !any && i < detailSpheres.length; i += 4) any = detailReach.inReach(detailSpheres[i], detailSpheres[i + 1], detailSpheres[i + 2], detailSpheres[i + 3]);
    details.castShadow = any;
  };

  const cam = new THREE.Vector3();
  const edge = NEAR_SHARE * ctx.preset.sceneryDistance;
  const update = (_time: number, _atm: Atmosphere, camera: THREE.Camera) => {
    sun ??= findSun(root);
    caster.update(sun, shadowsOn);
    detailShadow();
    cam.setFromMatrixPosition(camera.matrixWorld);
    for (const t of tiles) {
      const d = t.box.distanceToPoint(cam);
      const near = t.isNear ? d <= edge * 1.1 : d <= edge;
      if (near === t.isNear) continue;
      t.isNear = near;
      t.near.visible = near;
      t.far.visible = !near;
    }
  };
  return [{
    object: root,
    update,
    setShadows(on: boolean) {
      shadowsOn = on;
      if (!on) { caster.update(null, false); detailShadow(); }
    },
    dispose() { for (const geo of owned) geo.dispose(); root.clear(); },
  }];
}
