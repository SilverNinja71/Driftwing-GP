// The bay city's districts (CITY.md section 3.4): one merged mesh per material per level of
// detail, one level visible at a time. The level is picked from the camera's distance to the
// district's bounding sphere every 0.25 s (at once when the camera jumps), with 8 m of hysteresis;
// nothing is built or freed while switching. `packDistricts` puts several districts in one mesh.

import * as THREE from 'three';
import type { QualityName } from '../../../core/save';
import type { QualityPreset } from '../../../render/quality';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { solid, cut, cutDepth, LOOK } from './materials';

export interface DistrictDef {
  name: string;
  centre: [number, number, number];
  radius: number;
  /** L0, L1 (and an optional L2) */
  lods: { solid?: THREE.BufferGeometry; cut?: THREE.BufferGeometry }[];
  /** switch distances: L0 within near[0], L1 within near[1]...; beyond the last, hidden */
  near(p: QualityPreset): number[];
  shadows: 'near' | 'never';
}

/** The layer only the sun's shadow camera draws (the engine's SHADOW_ONLY_LAYER, world/shadowProxy.ts;
 *  not imported, as that module's imports lead back here; a test holds them equal). */
export const SHADOW_ONLY_LAYER = 7;

/** The near band by preset (m); D1 is the preset's sceneryDistance. */
export const D0: Record<QualityName, number> = { low: 90, medium: 160, high: 240, ultra: 320 };

export interface DistrictExtra extends CityExtra {
  /** -1 hidden, 0 = L0, 1 = L1... */
  level: number;
}

export const HYSTERESIS = 8;
/** A camera move (m, |dx| + |dz|) between updates that switches levels at once (a cut). */
export const JUMP = 40;

/** The level for distance d given the switch distances and the current level (-1 hidden):
 *  a level is left only 8 m past its edge, and entered only 8 m inside it. */
export function lodLevel(d: number, near: number[], current: number): number {
  const n = near.length;
  let lvl = current < 0 || current >= n ? n : current;
  while (lvl > 0 && d < near[lvl - 1] - HYSTERESIS) lvl--;
  while (lvl < n && d > near[lvl] + HYSTERESIS) lvl++;
  return lvl >= n ? -1 : lvl;
}

const _cam = new THREE.Vector3();

/** A district: its meshes (one per material per level) and the extra that switches them. */
export function district(def: DistrictDef, ctx: ExtrasContext): DistrictExtra {
  const group = new THREE.Group();
  group.name = 'bay-district-' + def.name;
  const levels: THREE.Mesh[][] = [];
  def.lods.forEach((l, i) => {
    const meshes: THREE.Mesh[] = [];
    for (const [geo, mat] of [[l.solid, solid()], [l.cut, cut()]] as const) {
      if (!geo) continue;
      const m = new THREE.Mesh(geo, mat);
      m.name = `${def.name}-L${i}-${mat === solid() ? 'solid' : 'cut'}`;
      m.matrixAutoUpdate = false;
      m.receiveShadow = ctx.shadows;
      m.castShadow = ctx.shadows && def.shadows === 'near' && i === 0;
      m.visible = false;
      if (mat === cut()) m.customDepthMaterial = cutDepth();
      group.add(m);
      meshes.push(m);
    }
    levels.push(meshes);
  });
  const near = def.near(ctx.preset);
  const cx = def.centre[0], cy = def.centre[1], cz = def.centre[2];
  let next = 0, lx = Infinity, lz = Infinity;
  const show = (lvl: number) => {
    for (let i = 0; i < levels.length; i++) for (const m of levels[i]) m.visible = i === lvl;
  };
  const ex: DistrictExtra = {
    object: group,
    level: -2,
    update(time: number, _atm, camera: THREE.Camera) {
      camera.getWorldPosition(_cam);
      // every 0.25 s, and at once when the camera jumps (a cut, the race's start)
      if (time < next && ex.level !== -2 && Math.abs(_cam.x - lx) + Math.abs(_cam.z - lz) <= JUMP) return;
      next = time + 0.25;
      lx = _cam.x; lz = _cam.z;
      const d = Math.max(0, Math.hypot(_cam.x - cx, _cam.y - cy, _cam.z - cz) - def.radius);
      const lvl = ex.level === -2 ? lodLevel(d, near, -1) : lodLevel(d, near, ex.level);
      if (lvl !== ex.level) { ex.level = lvl; show(lvl); }
    },
    setShadows(on: boolean) {
      levels.forEach((ms, i) => { for (const m of ms) { m.receiveShadow = on; m.castShadow = on && def.shadows === 'near' && i === 0; } });
    },
    dispose() {
      for (const l of def.lods) { l.solid?.dispose(); l.cut?.dispose(); }
    },
  };
  return ex;
}

// ----------------------------------------------------------------------------------- the pack

/** The block ids the pack gives its members (after the fabric's and the street blocks). */
export const PACK_BLOCK0 = 400;
let dropDepthMat: THREE.MeshDepthMaterial | null = null;
/** The shadow material of block-levelled parts: it drops the vertices of the levels their block
 *  isn't showing (LOOK.uBlockLod), as bay-solid's vertex shader does. */
export function dropDepth(): THREE.MeshDepthMaterial {
  if (!dropDepthMat) {
    const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    m.name = 'bay-drop-depth';
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uBlockLod = LOOK.uBlockLod;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aBlock;\nuniform sampler2D uBlockLod;')
        .replace('#include <project_vertex>', `#include <project_vertex>
{
  float bayLevel = mod(aBlock, 4.0);
  float bayIdx = floor(aBlock / 4.0 + 0.001);
  float bayShown = floor(texelFetch(uBlockLod, ivec2(int(bayIdx), 0), 0).r * 255.0 + 0.5);
  if (abs(bayLevel - bayShown) > 0.5) gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
}`);
    };
    m.customProgramCacheKey = () => 'bay-drop-depth-1';
    dropDepthMat = m;
  }
  return dropDepthMat;
}

/** A pack member's table entry while it is hidden (no vertex has level 3). */
const HIDDEN = 3;

export interface PackExtra extends CityExtra {
  /** each member's level (-1 hidden, 0 = L0...), by name */
  levels: Record<string, number>;
}

/**
 * Several districts' solid parts in ONE mesh (CITY.md 12.5: the landmark districts drew one or
 * two calls each). Each member keeps its own levels and switch distances: its vertices carry a
 * block id of its own (PACK_BLOCK0 + its index), and the update writes its level into the look's
 * block table (LOOK.uBlockLod), so the vertex shader drops the levels it isn't showing, as the
 * fabric's do. Shadows as before: a member with shadows 'near' casts from its L0 only, through one
 * shadow-only copy of the casting members' L0 (sharing the pack's buffers, its depth material
 * dropping what isn't shown). Cut parts stay in districts of their own (returned after the pack).
 */
export function packDistricts(name: string, defs: DistrictDef[], ctx: ExtrasContext): CityExtra[] {
  const out: CityExtra[] = [];
  const group = new THREE.Group();
  group.name = 'bay-pack-' + name;
  const parts: THREE.BufferGeometry[] = [];
  // the casting members' L0 first, so one range of the pack holds every part that casts
  const casting = (d: DistrictDef, level: number) => level === 0 && d.shadows === 'near';
  const order: [number, number][] = [];
  for (const first of [true, false]) {
    defs.forEach((d, m) => d.lods.forEach((l, level) => { if (l.solid && casting(d, level) === first) order.push([m, level]); }));
  }
  const keep = new Set(['position', 'uv', 'color', 'aLight', 'aSurf', 'aBlock']);
  let tris = 0, castEnd = 0;
  for (const [m, level] of order) {
    const d = defs[m], g = d.lods[level].solid!;
    const geo = g.index ? g.toNonIndexed() : g.clone();
    for (const k of Object.keys(geo.attributes)) if (!keep.has(k)) geo.deleteAttribute(k);
    const b = geo.getAttribute('aBlock') as THREE.BufferAttribute;
    for (let i = 0; i < b.count; i++) b.setX(i, (PACK_BLOCK0 + m) * 4 + level);
    tris += geo.getAttribute('position').count / 3;
    if (casting(d, level)) castEnd = tris;
    parts.push(geo);
    g.dispose();
  }
  // the cut parts: districts of their own
  for (const d of defs) if (d.lods.some((l) => l.cut)) out.push(district({ ...d, lods: d.lods.map((l) => ({ cut: l.cut })) }, ctx));
  const merged = parts.length ? mergeGeometries(parts, false) : null;
  for (const p of parts) p.dispose();
  const table = LOOK.uBlockLod.value.image.data as Uint8Array;
  const near = defs.map((d) => d.near(ctx.preset));
  const centre = defs.map((d) => d.centre), radius = defs.map((d) => d.radius);
  const level = new Int8Array(defs.length).fill(-2);
  for (let m = 0; m < defs.length; m++) table[PACK_BLOCK0 + m] = HIDDEN;
  LOOK.uBlockLod.value.needsUpdate = true;
  let mesh: THREE.Mesh | null = null;
  let caster: THREE.Mesh | null = null;
  const casts = defs.map((d) => d.shadows === 'near' && !!d.lods[0]?.solid);
  let shadows = ctx.shadows;
  if (merged) {
    merged.computeBoundingBox();
    merged.computeBoundingSphere();
    mesh = new THREE.Mesh(merged, solid());
    mesh.name = `${name}-pack-solid`;
    mesh.matrixAutoUpdate = false;
    mesh.castShadow = false;
    mesh.receiveShadow = ctx.shadows;
    mesh.visible = false;
    group.add(mesh);
    if (castEnd > 0) {
      // one shadow-only copy of the casting members' L0 (sharing the pack's buffers); its depth
      // material drops the vertices of a member not at L0, as the main pass does
      const c = new THREE.BufferGeometry();
      const pos = merged.getAttribute('position') as THREE.BufferAttribute;
      c.setAttribute('position', pos);
      c.setAttribute('aBlock', merged.getAttribute('aBlock'));
      c.setDrawRange(0, castEnd * 3);
      const box = new THREE.Box3(), v = new THREE.Vector3();
      for (let i = 0; i < castEnd * 3; i++) box.expandByPoint(v.fromBufferAttribute(pos, i));
      c.boundingBox = box;
      c.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
      caster = new THREE.Mesh(c, solid());
      caster.name = `${name}-pack-L0-shadow`;
      caster.matrixAutoUpdate = false;
      caster.layers.set(SHADOW_ONLY_LAYER);
      caster.castShadow = true;
      caster.receiveShadow = false;
      caster.customDepthMaterial = dropDepth();
      caster.visible = false;
      group.add(caster);
    }
  }
  const castingNow = () => {
    for (let m = 0; m < defs.length; m++) if (casts[m] && level[m] === 0) return true;
    return false;
  };
  let next = 0, lx = Infinity, lz = Infinity;
  const levels: Record<string, number> = {};
  const pack: PackExtra = {
    object: group,
    levels,
    update(time: number, _atm, camera: THREE.Camera) {
      camera.getWorldPosition(_cam);
      // every 0.25 s, and at once when the camera jumps (a cut, the race's start)
      if (time < next && level[0] !== -2 && Math.abs(_cam.x - lx) + Math.abs(_cam.z - lz) <= JUMP) return;
      next = time + 0.25;
      lx = _cam.x; lz = _cam.z;
      let changed = false, any = false;
      for (let m = 0; m < defs.length; m++) {
        const c = centre[m];
        const d = Math.max(0, Math.hypot(_cam.x - c[0], _cam.y - c[1], _cam.z - c[2]) - radius[m]);
        const lvl = lodLevel(d, near[m], level[m] === -2 ? -1 : level[m]);
        if (lvl !== level[m]) {
          level[m] = lvl;
          levels[defs[m].name] = lvl;
          const s = lvl < 0 ? HIDDEN : lvl;
          if (table[PACK_BLOCK0 + m] !== s) { table[PACK_BLOCK0 + m] = s; changed = true; }
        }
        if (lvl >= 0) any = true;
      }
      if (changed) LOOK.uBlockLod.value.needsUpdate = true;
      if (mesh) mesh.visible = any;
      if (caster) caster.visible = shadows && castingNow();
    },
    setShadows(on: boolean) {
      shadows = on;
      if (mesh) mesh.receiveShadow = on;
      if (caster) caster.visible = on && castingNow();
    },
    dispose() {
      merged?.dispose();
      for (let m = 0; m < defs.length; m++) table[PACK_BLOCK0 + m] = 0;
    },
  };
  return [pack, ...out];
}
