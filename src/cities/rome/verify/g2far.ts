// G2 and the far group's checks (CITY.md 15 P3, 6.3, 6.6): triangle budgets per LOD, the flight rule
// near R0, the corridor rule for every vertex above the road, the far group's 290 m, and the faces'
// winding (the stone material culls back faces). Each returns the failures ([] passes).

import * as THREE from 'three';
import { Track } from '../../../world/track';
import { ROUTES } from '../../../world/routes';
import { PRESETS } from '../../../render/quality';
import type { GroupPart, PartContext } from '../art/groups';
import { parts as g2Parts, toSO, FORI_YAW } from '../art/g2';
import { parts as farParts } from '../art/far';
import { LANDMARKS_AT, R } from '../places';

const IDS = ['rome-anello', 'rome-trionfi'];
let cache: Track[] | null = null;
const tracks = () => (cache ??= IDS.map((id) => new Track(ROUTES[id]())));
const ctxFor = (t: Track, preset = PRESETS.medium): PartContext => ({ land: t.def.land, track: t, preset });

const geoCache = new Map<string, THREE.BufferGeometry | null>();
function built(p: GroupPart, lod: 0 | 1 | 2, preset = PRESETS.medium) {
  const key = `${p.name}/${lod}/${preset.name}`;
  if (!geoCache.has(key)) geoCache.set(key, p.build(lod, ctxFor(tracks()[0], preset)));
  return geoCache.get(key)!;
}
const tris = (g: THREE.BufferGeometry | null) => (g ? g.getAttribute('position').count / 3 : 0);

/** distinct vertices of a geometry */
function verts(g: THREE.BufferGeometry | null): [number, number, number][] {
  if (!g) return [];
  const a = g.getAttribute('position'), seen = new Set<string>(), out: [number, number, number][] = [];
  for (let i = 0; i < a.count; i++) {
    const v: [number, number, number] = [a.getX(i), a.getY(i), a.getZ(i)];
    const key = v.map((c) => c.toFixed(2)).join();
    if (!seen.has(key)) { seen.add(key); out.push(v); }
  }
  return out;
}

/** the road nearest (x, z): its s, its height, the plan distance to its centre line and the corridor's half width */
function road(t: Track, x: number, z: number) {
  const i = t.nearestGlobal(x, z);
  const p = t.project(x, z, i);
  const cx = t.x[p.a] + (t.x[p.b] - t.x[p.a]) * p.f, cz = t.z[p.a] + (t.z[p.b] - t.z[p.a]) * p.f;
  return {
    s: (p.a + p.f) * t.ds,
    y: t.y[p.a] + (t.y[p.b] - t.y[p.a]) * p.f,
    d: Math.hypot(x - cx, z - cz),
    corridor: t.halfW[p.a] + t.shoulder,
  };
}

const BUDGET: Record<string, number[]> = { g2: [4300, 800, 300], far: [5000] };

export const CHECKS: Record<string, () => string[] | Promise<string[]>> = {
  'G2 and the far group stay within their budgets per LOD (+10 %)'() {
    const out: string[] = [];
    for (const [group, ps] of [['g2', g2Parts()], ['far', farParts()]] as const) {
      BUDGET[group].forEach((b, lod) => {
        const n = ps.reduce((acc, p) => acc + tris(built(p, lod as 0 | 1 | 2)), 0);
        if (n > b * 1.1) out.push(`${group} LOD${lod}: ${n} triangles > ${b} + 10 %`);
        if (n === 0) out.push(`${group} LOD${lod}: empty`);
      });
      if (group === 'far' && ps.some((p) => built(p, 1) || built(p, 2))) out.push('far: has more than one level');
      if (group === 'far' && ps.some((p) => p.shadow !== false)) out.push('far: a part casts a shadow');
    }
    return out;
  },
  'near R0 (circuit s 165-285) every G2 vertex over 10 m above the road is 29.1 m from the centre line'() {
    const out: string[] = [];
    const t = tracks()[0];
    for (const p of g2Parts()) for (const lod of [0, 1, 2] as const) {
      let bad = 0, worst = Infinity;
      for (const [x, y, z] of verts(built(p, lod))) {
        const r = road(t, x, z);
        if (r.s < 165 || r.s > 285 || y - r.y <= 10) continue;
        if (r.d < 29.1) { bad++; worst = Math.min(worst, r.d); }
      }
      if (bad) out.push(`${p.name} LOD${lod}: ${bad} vertices, nearest ${worst.toFixed(1)} m`);
    }
    return out;
  },
  'every G2 and far vertex above the road is 4 m outside both corridors'() {
    const out: string[] = [];
    for (const t of tracks()) for (const p of [...g2Parts(), ...farParts()]) for (const lod of [0, 1, 2] as const) {
      let bad = 0, worst = Infinity;
      for (const [x, y, z] of verts(built(p, lod))) {
        const r = road(t, x, z);
        if (y <= r.y) continue;
        const gap = r.d - r.corridor;
        if (gap < 4) { bad++; worst = Math.min(worst, gap); }
      }
      if (bad) out.push(`${t.def.id} ${p.name} LOD${lod}: ${bad} vertices, ${worst.toFixed(1)} m outside`);
    }
    return out;
  },
  'every far vertex is 290 m from both corridors'() {
    const out: string[] = [];
    for (const t of tracks()) for (const p of farParts()) {
      let bad = 0, worst = Infinity;
      for (const [x, , z] of verts(built(p, 0))) {
        const r = road(t, x, z);
        const gap = r.d - r.corridor;
        if (gap < 290) { bad++; worst = Math.min(worst, gap); }
      }
      if (bad) out.push(`${t.def.id} ${p.name}: ${bad} vertices, ${worst.toFixed(0)} m`);
    }
    return out;
  },
  'faces are wound to agree with their normals, on every preset and LOD'() {
    const out: string[] = [];
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), m = new THREE.Vector3();
    for (const preset of [PRESETS.low, PRESETS.medium]) for (const p of [...g2Parts(), ...farParts()]) for (const lod of [0, 1, 2] as const) {
      const g = built(p, lod, preset);
      if (!g) continue;
      const P = g.getAttribute('position'), N = g.getAttribute('normal');
      let bad = 0;
      for (let i = 0; i < P.count; i += 3) {
        a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1); c.fromBufferAttribute(P, i + 2);
        n.subVectors(b, a).cross(m.subVectors(c, a));
        if (n.lengthSq() < 1e-10) continue;
        m.set(0, 0, 0);
        for (let j = 0; j < 3; j++) m.add(b.fromBufferAttribute(N, i + j));
        if (n.dot(m) <= 0) bad++;
      }
      if (bad) out.push(`${preset.name} ${p.name} LOD${lod}: ${bad} triangles wound against their normals`);
    }
    return out;
  },
  'the basilica faces the avenue: its north face, vaults and apse turn outward'() {
    const out: string[] = [];
    const L0 = LANDMARKS_AT.find((l) => l.kind === 'rome-lm-maxentius')!;
    const oN = toSO(L0.x, L0.z).o - 32;
    const g = built(g2Parts().find((p) => p.name === 'g2-maxentius')!, 0)!;
    const P = g.getAttribute('position'), N = g.getAttribute('normal'), cell = g.getAttribute('aCell');
    const ux = Math.cos(-FORI_YAW), uz = Math.sin(-FORI_YAW);
    let wall = 0, wallBad = 0, vault = 0, vaultBad = 0, jamb = 0, jambBad = 0;
    for (let i = 0; i < P.count; i += 3) {
      const cx = (P.getX(i) + P.getX(i + 1) + P.getX(i + 2)) / 3, cz = (P.getZ(i) + P.getZ(i + 1) + P.getZ(i + 2)) / 3;
      const nx = N.getX(i), ny = N.getY(i), nz = N.getZ(i);
      const o = toSO(cx, cz).o, nR = nx * R[0] + nz * R[1];
      // the north wall's outer face: in its plane, facing away from the building (-R)
      if (Math.abs(o - oN) < 0.05 && Math.abs(nR) > 0.9) { wall++; if (nR > 0) wallBad++; }
      // the vaults' coffers face down or across, never up into the masonry
      if (cell.getX(i) === 12) { vault++; if (ny > 0.05) vaultBad++; }
      // a window's jambs (inside the wall's thickness, facing along the wall) face into the window
      if (o > oN + 0.1 && o < oN + 1.5 && Math.abs(nx * ux + nz * uz) > 0.95) {
        // the window's centre: the nearest opening centre along the wall is where the normal points
        const along = (cx - L0.x) * ux + (cz - L0.z) * uz;
        if (Math.abs(along) > 33) continue;
        jamb++;
        const centres = [-30, -23.5, -17, -6.5, 0, 6.5, 17, 23.5, 30];
        const near = centres.reduce((best, q) => (Math.abs(q - along) < Math.abs(best - along) ? q : best));
        if ((near - along) * (nx * ux + nz * uz) < 0) jambBad++;
      }
    }
    if (!wall || wallBad) out.push(`north face: ${wallBad} of ${wall} triangles face into the building`);
    if (!vault || vaultBad) out.push(`vaults: ${vaultBad} of ${vault} coffer triangles face up`);
    if (!jamb || jambBad) out.push(`windows: ${jambBad} of ${jamb} jamb triangles face into the wall`);
    return out;
  },
};
