// G1's checks (P3's G1 package; CITY.md 15 P3): the parts build at every level and preset, their
// triangles per level stay within G1's budget (+10 %), every vertex above the road stands at least
// 4 m outside both routes' corridors, and the white monument's nearest vertex at least 12.6 m
// outside. Each check returns [] when it passes, or its failures.

import type * as THREE from 'three';
import { Track } from '../../../world/track';
import { ROUTES } from '../routes';
import { PRESETS } from '../../../render/quality';
import { GROUPS, type PartContext } from '../art/groups';
import { parts } from '../art/g1';

let cache: Track[] | null = null;
const tracks = () => (cache ??= Object.keys(ROUTES).map((id) => new Track(ROUTES[id]())));
const ctxFor = (name: keyof typeof PRESETS): PartContext => ({ land: tracks()[0].def.land, track: tracks()[0], preset: PRESETS[name] });
const tris = (g: THREE.BufferGeometry | null) => (g ? g.getAttribute('position').count / 3 : 0);

/** G1's budgets per level (CITY.md 15 P3) and the allowance */
const BUDGET = [GROUPS.g1.budget, 2400, 900];
const SLACK = 1.1;

/** how far (m) outside a route's corridor a point lies (negative inside), and the road's height there */
function outside(t: Track, x: number, z: number) {
  const i = t.nearestGlobal(x, z);
  const p = t.project(x, z, i);
  const corridor = t.halfW[p.a] + t.shoulder;
  const lat = Math.max(-corridor, Math.min(corridor, p.lat));
  return { d: Math.abs(p.lat) - corridor, roadY: t.roadY(p.a, p.b, p.f, lat), s: t.sAt(i) };
}

/** every vertex of a geometry, deduplicated on a 0.1 m plan grid keeping the highest */
function plan(g: THREE.BufferGeometry): Map<string, [number, number, number]> {
  const m = new Map<string, [number, number, number]>();
  const a = g.getAttribute('position');
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i), y = a.getY(i), z = a.getZ(i);
    const key = `${Math.round(x * 10)},${Math.round(z * 10)}`;
    const o = m.get(key);
    if (!o || o[1] < y) m.set(key, [x, y, z]);
  }
  return m;
}

export const CHECKS: Record<string, () => string[]> = {
  'g1: every part builds at every level on every preset, with the stone attributes'() {
    const out: string[] = [];
    const ps = parts();
    const names = new Set<string>();
    for (const p of ps) {
      if (p.group !== 'g1') out.push(`${p.name}: group ${p.group}`);
      if (names.has(p.name)) out.push(`${p.name}: name used twice`);
      names.add(p.name);
      for (const preset of ['low', 'medium', 'high', 'ultra'] as const) for (const lod of [0, 1, 2] as const) {
        try {
          const g = p.build(lod, ctxFor(preset));
          if (!g) continue;
          for (const at of ['position', 'normal', 'uv', 'color', 'aCell', 'aRM', 'aGlow']) if (!g.getAttribute(at)) out.push(`${p.name} lod ${lod}: no ${at}`);
          const pos = g.getAttribute('position').array as Float32Array;
          if (pos.some((v) => !Number.isFinite(v))) out.push(`${p.name} lod ${lod} (${preset}): a vertex is not finite`);
          g.dispose();
        } catch (e) {
          out.push(`${p.name} lod ${lod} (${preset}) threw: ${(e as Error).message}`);
        }
      }
      // LOD0 carries its detail; a level never has more than the one above it
      const t = [0, 1, 2].map((l) => tris(p.build(l as 0 | 1 | 2, ctxFor('medium'))));
      if (!t[0]) out.push(`${p.name}: nothing at LOD0`);
      if (t[1] > t[0] || t[2] > t[1]) out.push(`${p.name}: levels ${t.join(' / ')} do not fall`);
    }
    if (!ps.length) out.push('no parts');
    return out;
  },
  'g1: triangles per level within G1 13.5 k / 2.4 k / 0.9 k (+10 %), on Medium and Low'() {
    const out: string[] = [];
    for (const preset of ['medium', 'low'] as const) {
      const sum = [0, 0, 0];
      for (const p of parts()) for (const lod of [0, 1, 2] as const) sum[lod] += tris(p.build(lod, ctxFor(preset)));
      sum.forEach((n, l) => { if (n > BUDGET[l] * SLACK) out.push(`${preset} LOD${l}: ${n} triangles > ${BUDGET[l]} + 10 %`); });
    }
    return out;
  },
  'g1: every vertex above the road is 4 m outside both corridors; the monument 12.6 m'() {
    const out: string[] = [];
    for (const p of parts()) for (const lod of [0, 1, 2] as const) {
      const g = p.build(lod, ctxFor('medium'));
      if (!g) continue;
      const monument = p.name === 'g1-vittoriano';
      for (const t of tracks()) {
        let worst = Infinity, where = '';
        for (const [x, y, z] of plan(g).values()) {
          const o = outside(t, x, z);
          if (monument) {
            if (o.d < worst) { worst = o.d; where = `(${x.toFixed(1)}, ${z.toFixed(1)}) s ${o.s.toFixed(0)}`; }
          } else if (y > o.roadY && o.d < worst) { worst = o.d; where = `(${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}) s ${o.s.toFixed(0)}`; }
        }
        const need = monument ? 12.6 : 4;
        if (worst < need) out.push(`${p.name} lod ${lod} on ${t.def.id}: ${worst.toFixed(2)} m outside the corridor at ${where} (needs ${need})`);
      }
      g.dispose();
    }
    return out;
  },
};
