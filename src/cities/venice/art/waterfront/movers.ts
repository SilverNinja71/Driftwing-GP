// The movers (CITY.md §9.3): one InstancedMesh per boat type (vaporetti, gondolas with gondolieri,
// launches) in the atlas material, moving along waterfrontLayout's paths and bobbing (0.04 m at
// 0.35 Hz, rolling 1.2° at 0.5 Hz, phase by boat). Matrices are written in update(), no allocations.

import * as THREE from 'three';
import type { CityExtra } from '../../../artTypes';
import type { BuildCtx } from '../contract';
import { toGeometry, type Kit } from '../core/kit';
import type { MoverPath, MoverType } from '../../waterfrontLayout';
import { gondola, gondolier, launch, vaporetto } from './boats';

interface Runner {
  /** the path's points and the running length at each (the loop's closing point repeated) */
  xs: Float32Array; zs: Float32Array; cum: Float32Array; len: number; loop: boolean;
  speed: number; offset: number; phase: number; seg: number;
}

function runnerFor(p: MoverPath, k: number): Runner {
  const pts = p.loop ? [...p.pts, p.pts[0]] : p.pts;
  const xs = new Float32Array(pts.length), zs = new Float32Array(pts.length), cum = new Float32Array(pts.length);
  for (let j = 0; j < pts.length; j++) {
    xs[j] = pts[j][0]; zs[j] = pts[j][1];
    if (j) cum[j] = cum[j - 1] + Math.hypot(xs[j] - xs[j - 1], zs[j] - zs[j - 1]);
  }
  const len = cum[pts.length - 1];
  return { xs, zs, cum, len, loop: p.loop, speed: p.speed, offset: (len * (k + 0.37)) / p.count * (p.loop ? 1 : 2), phase: (xs[0] * 0.37 + k * 1.7) % 6.28, seg: 0 };
}

const KITS: Record<MoverType, () => Kit> = {
  vaporetto: () => vaporetto(0),
  gondola: () => gondola(0).take(gondolier()),
  launch: () => launch(0),
};

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
const ROLL = (1.2 * Math.PI) / 180;

/** The movers' extra, or null when there are none (gondolas are dropped on Low). */
export function buildMovers(ctx: BuildCtx, paths: MoverPath[]): { extra: CityExtra | null; tris: number; draws: number } {
  const group = new THREE.Group();
  group.name = 'venice-movers';
  const meshes: { mesh: THREE.InstancedMesh; runners: Runner[] }[] = [];
  let tris = 0;
  for (const type of ['vaporetto', 'gondola', 'launch'] as MoverType[]) {
    if (type === 'gondola' && ctx.preset === 'low') continue;
    const runners: Runner[] = [];
    for (const p of paths) if (p.type === type) for (let k = 0; k < p.count; k++) runners.push(runnerFor(p, k));
    if (!runners.length) continue;
    const kit = KITS[type]();
    const geo = toGeometry(kit);
    const mesh = new THREE.InstancedMesh(geo, ctx.material, runners.length);
    mesh.name = `mover-${type}`;
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    tris += kit.tris() * runners.length;
    group.add(mesh);
    meshes.push({ mesh, runners });
  }
  if (!meshes.length) return { extra: null, tris: 0, draws: 0 };

  const place = (r: Runner, t: number) => {
    let d = (r.offset + r.speed * t) % (r.loop ? r.len : 2 * r.len);
    if (d < 0) d += r.loop ? r.len : 2 * r.len;
    let back = false;
    if (!r.loop && d > r.len) { d = 2 * r.len - d; back = true; }
    // walk from the last segment (boats move a little each frame)
    const n = r.cum.length;
    let j = Math.min(r.seg, n - 2);
    while (j > 0 && r.cum[j] > d) j--;
    while (j < n - 2 && r.cum[j + 1] < d) j++;
    r.seg = j;
    const segLen = r.cum[j + 1] - r.cum[j] || 1;
    const f = (d - r.cum[j]) / segLen;
    let dx = r.xs[j + 1] - r.xs[j], dz = r.zs[j + 1] - r.zs[j];
    if (back) { dx = -dx; dz = -dz; }
    _p.set(r.xs[j] + (r.xs[j + 1] - r.xs[j]) * f, 0.04 * Math.sin(2.2 * t + r.phase), r.zs[j] + (r.zs[j + 1] - r.zs[j]) * f);
    _e.set(ROLL * Math.sin(3.14 * t + r.phase * 1.3), Math.atan2(-dz, dx), 0);
    _q.setFromEuler(_e);
    _m.compose(_p, _q, _s);
  };
  const update = (t: number) => {
    for (const { mesh, runners } of meshes) {
      for (let k = 0; k < runners.length; k++) { place(runners[k], t); mesh.setMatrixAt(k, _m); }
      mesh.instanceMatrix.needsUpdate = true;
    }
  };
  update(0);
  return {
    tris,
    draws: meshes.length,
    extra: {
      object: group,
      update: () => update(ctx.uniforms.uTime.value),
      dispose: () => { for (const { mesh } of meshes) { mesh.geometry.dispose(); mesh.dispose(); } },
    },
  };
}
