// Rome's landmark groups (CITY.md 3.2-3.3; frozen API): every package gives GroupParts, art.ts
// collects them and calls buildGroups once. Each group is one mesh per LOD in the one stone material,
// switched by the camera's distance to the group's centre at the preset's distances; only LOD0 casts
// shadows. The far group is a single level and casts none.

import * as THREE from 'three';
import type { Land } from '../../types';
import type { Track } from '../../../world/track';
import type { QualityPreset } from '../../../render/quality';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { romeStone } from './stone';

export type GroupId = 'g1' | 'g2' | 'g3' | 'g4' | 'g5' | 'far';
export interface PartContext { land: Land; track: Track; preset: QualityPreset }
export interface GroupPart {
  group: GroupId;
  name: string;                       // unique: tests and budgets key on it
  /** world-space geometry with romeStone's attributes (position, normal, uv, color, aCell, aRM, aGlow);
   *  null when the part has nothing at this LOD */
  build(lod: 0 | 1 | 2, ctx: PartContext): THREE.BufferGeometry | null;
  shadow?: boolean;                   // default true; the far group ignores it
}

/** Centres, radii and LOD0 triangle budgets (LANDMARKS 2). The far group has no centre. */
export const GROUPS: Record<GroupId, { x: number; z: number; r: number; budget: number }> = {
  g1: { x: 20, z: 90, r: 270, budget: 13500 },
  g2: { x: 330, z: 260, r: 190, budget: 4300 },
  g3: { x: 580, z: 400, r: 220, budget: 18100 },
  g4: { x: 330, z: 700, r: 250, budget: 5200 },
  g5: { x: -150, z: 470, r: 250, budget: 8600 },
  far: { x: 0, z: 0, r: 0, budget: 5000 },
};
export const GROUP_IDS = Object.keys(GROUPS) as GroupId[];

/** [to LOD1, to LOD2] in metres by preset name (section 3.2); G3 has its own column. */
const LOD_DIST: Record<string, { groups: [number, number]; g3: [number, number] }> = {
  low: { groups: [250, 840], g3: [336, 840] },
  medium: { groups: [420, 1400], g3: [560, 1400] },
  high: { groups: [520, 1750], g3: [700, 1750] },
  ultra: { groups: [680, 2240], g3: [900, 2240] },
};
/** Groups that cast no shadow on a preset (CITY.md 12.3's cut 3, widened: the lead's go). */
export const SHADOWLESS_ON: Record<string, GroupId[]> = { low: ['g2', 'g4', 'g5'], medium: ['g2', 'g4', 'g5'] };

export function lodDistances(preset: QualityPreset | null | undefined, group: GroupId): [number, number] {
  const d = LOD_DIST[preset?.name ?? 'medium'] ?? LOD_DIST.medium;
  return group === 'g3' ? d.g3 : d.groups;
}

const ATTRS: [string, number, number][] = [
  ['position', 3, 0], ['normal', 3, 0], ['uv', 2, 0], ['color', 3, 1], ['aCell', 1, 0], ['aRM', 2, -1], ['aGlow', 1, 0],
];
/** non-indexed, exactly romeStone's attributes (missing ones filled: white tint, cell 0, 0.88/0, no glow) */
function conform(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const src = g.index ? g.toNonIndexed() : g;
  const n = src.getAttribute('position').count;
  const out = new THREE.BufferGeometry();
  for (const [name, size, fill] of ATTRS) {
    const a = src.getAttribute(name);
    if (a) {
      const arr = new Float32Array(n * size);
      for (let i = 0; i < n; i++) for (let c = 0; c < size; c++) arr[i * size + c] = a.getComponent(i, c);
      out.setAttribute(name, new THREE.BufferAttribute(arr, size));
    } else if (name === 'normal') {
      out.computeVertexNormals();
    } else {
      const arr = new Float32Array(n * size);
      if (fill === -1) for (let i = 0; i < n; i++) { arr[i * 2] = 0.88; arr[i * 2 + 1] = 0; }
      else if (fill) arr.fill(fill);
      out.setAttribute(name, new THREE.BufferAttribute(arr, size));
    }
  }
  if (src !== g) src.dispose();
  return out;
}

/** Concatenate non-indexed geometries with the same attributes into one. */
function concat(gs: THREE.BufferGeometry[]): THREE.BufferGeometry | null {
  if (!gs.length) return null;
  const out = new THREE.BufferGeometry();
  let n = 0;
  for (const g of gs) n += g.getAttribute('position').count;
  if (!n) return null;
  for (const [name, size] of ATTRS) {
    const arr = new Float32Array(n * size);
    let o = 0;
    for (const g of gs) { const a = g.getAttribute(name).array as Float32Array; arr.set(a, o); o += a.length; }
    out.setAttribute(name, new THREE.BufferAttribute(arr, size));
  }
  out.computeBoundingSphere();
  return out;
}

/** One built group: its LOD meshes and switch. Exposed for checks. */
export interface GroupBuild extends CityExtra {
  group: GroupId;
  /** meshes per LOD (index 0..2; the far group has only [0]); a level may hold 0, 1 or 2 meshes
   *  (two when some LOD0 parts don't cast shadows) */
  levels: THREE.Mesh[][];
  /** [to LOD1, to LOD2] (Infinity for the far group) */
  dist: [number, number];
  /** the level shown after the last update */
  level: number;
  /** triangles per level */
  tris: number[];
}

export function buildGroups(parts: GroupPart[], ctx: ExtrasContext, track: Track): CityExtra[] {
  const pctx: PartContext = { land: track.def.land, track, preset: ctx.preset };
  const material = romeStone();
  const out: GroupBuild[] = [];
  for (const id of GROUP_IDS) {
    const mine = parts.filter((p) => p.group === id);
    if (!mine.length) continue;
    const far = id === 'far';
    // on Low and Medium only the heroes cast shadows (the white monument's group and the arena's):
    // the Fori, the Circus and the Tiber groups save their shadow draws
    const quiet = SHADOWLESS_ON[ctx.preset?.name ?? 'medium']?.includes(id) ?? false;
    const nLevels = far ? 1 : 3;
    const levels: THREE.Mesh[][] = [];
    const tris: number[] = [];
    const root = new THREE.Group();
    root.name = `rome-${id}`;
    for (let lod = 0 as 0 | 1 | 2; lod < nLevels; lod = (lod + 1) as 0 | 1 | 2) {
      const cast: THREE.BufferGeometry[] = [], still: THREE.BufferGeometry[] = [];
      for (const p of mine) {
        const g = p.build(lod, pctx);
        if (!g || !g.getAttribute('position')?.count) continue;
        const c = conform(g);
        if (c !== g) g.dispose();
        (lod === 0 && !far && !quiet && p.shadow !== false ? cast : still).push(c);
      }
      const meshes: THREE.Mesh[] = [];
      let t = 0;
      for (const [list, shadow] of [[cast, true], [still, false]] as const) {
        const geo = concat(list);
        for (const g of list) g.dispose();
        if (!geo) continue;
        const m = new THREE.Mesh(geo, material);
        m.name = `rome-${id}-lod${lod}${shadow ? '' : '-noshadow'}`;
        m.castShadow = shadow && ctx.shadows;
        m.userData.castsShadow = shadow;
        m.receiveShadow = !far;
        m.matrixAutoUpdate = false;
        m.updateMatrix();
        m.visible = lod === 0;
        t += geo.getAttribute('position').count / 3;
        meshes.push(m);
        root.add(m);
      }
      levels.push(meshes);
      tris.push(t);
    }
    const G = GROUPS[id];
    const dist: [number, number] = far ? [Infinity, Infinity] : lodDistances(ctx.preset, id);
    // the switch measures from the camera to the centre at the group's mid height
    const s0 = levels[0][0]?.geometry.boundingSphere ?? levels.flat()[0]?.geometry.boundingSphere;
    const cy = s0 ? s0.center.y : 0;
    const d1 = dist[0] * dist[0], d2 = dist[1] * dist[1];
    const build: GroupBuild = {
      group: id, levels, dist, level: 0, tris, object: root,
      update(_time, _atm, camera) {
        if (far) return;
        const e = camera.matrixWorld.elements;
        const dx = e[12] - G.x, dy = e[13] - cy, dz = e[14] - G.z;
        const dd = dx * dx + dy * dy + dz * dz;
        const lv = dd < d1 ? 0 : dd < d2 ? 1 : 2;
        if (lv === build.level) return;
        build.level = lv;
        for (let l = 0; l < levels.length; l++) for (const m of levels[l]) m.visible = l === lv;
      },
      setShadows(on) {
        for (const m of levels[0]) m.castShadow = on && !far && m.userData.castsShadow === true;
      },
      dispose() {
        for (const l of levels) for (const m of l) m.geometry.dispose();
        root.clear();
      },
    };
    out.push(build);
  }
  return out;
}
