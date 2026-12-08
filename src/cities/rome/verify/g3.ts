// G3's checks (CITY.md 15 P2; 3.3, 6.3, 6.5): its triangle budget per LOD, the amphitheatre's distance
// from the gate's glide line, the apparato's posts and its clearance over the road, and that every
// part builds on the real circuit. Each returns its failures ([] passes).

import { Track } from '../../../world/track';
import { ROUTES } from '../../../world/routes';
import { PRESETS } from '../../../render/quality';
import type { PartContext } from '../art/groups';
import { parts, apparatoWorld } from '../art/g3';
import { APPARATO } from '../places';

/** CITY.md 3.3: G3's LOD0 / LOD1 / LOD2 triangles, +10 % */
const BUDGET = [18100, 2000, 300];
const SLACK = 1.1;
/** the gate's glide line in plan: the lip and the landing */
const LIP: [number, number] = [522.5, 290.1], LANDING: [number, number] = [714.9, 374.1];
const GLIDE_MIN = 29.6;
/** CITY.md 6.5: the apparato's post centres; its clear over the road; the road's height and corridor */
const POSTS: [number, number][] = [[523.42, 266.46], [509.38, 296.54]];
const CLEAR = 9, ROAD_Y = 15.13, CORRIDOR = 9.1;
const LODS = [0, 1, 2] as const;

let track: Track | null = null;
const ctxFor = (preset = PRESETS.medium): PartContext => {
  track ??= new Track(ROUTES['rome-anello']());
  return { land: track.def.land, track, preset };
};
const tris = (g: { getAttribute(n: string): { count: number } } | null) => (g ? g.getAttribute('position').count / 3 : 0);

function segDist(x: number, z: number, a: [number, number], b: [number, number]) {
  const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz;
  const u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2));
  return Math.hypot(x - a[0] - dx * u, z - a[1] - dz * u);
}

export const CHECKS: Record<string, () => string[]> = {
  'g3: parts are group g3 with unique names'() {
    const out: string[] = [];
    const ps = parts(), names = new Set<string>();
    if (ps.length < 4) out.push(`only ${ps.length} parts`);
    for (const p of ps) {
      if (p.group !== 'g3') out.push(`${p.name} is in ${p.group}`);
      if (names.has(p.name)) out.push(`duplicate name ${p.name}`);
      if (!p.name.startsWith('rome-')) out.push(`${p.name} lacks the rome- prefix`);
      names.add(p.name);
    }
    return out;
  },

  'g3: triangles per LOD within 18.1k / 2.0k / 0.3k (+10 %)'() {
    const out: string[] = [];
    const ctx = ctxFor();
    for (const lod of LODS) {
      let n = 0;
      const each: string[] = [];
      for (const p of parts()) { const t = tris(p.build(lod, ctx)); n += t; each.push(`${p.name} ${t}`); }
      if (n > BUDGET[lod] * SLACK) out.push(`LOD${lod}: ${n} triangles over ${BUDGET[lod] * SLACK} (${each.join(', ')})`);
      if (lod < 2 && n === 0) out.push(`LOD${lod} is empty`);
    }
    return out;
  },

  'g3: every amphitheatre vertex is at least 29.6 m in plan from the gate glide line'() {
    const out: string[] = [];
    const ctx = ctxFor();
    const colo = parts().find((p) => p.name === 'rome-g3-colosseum')!;
    for (const lod of LODS) {
      const g = colo.build(lod, ctx);
      if (!g) { out.push(`LOD${lod}: no geometry`); continue; }
      const pos = g.getAttribute('position');
      let best = Infinity, at = '';
      for (let i = 0; i < pos.count; i++) {
        const d = segDist(pos.getX(i), pos.getZ(i), LIP, LANDING);
        if (d < best) { best = d; at = `(${pos.getX(i).toFixed(1)}, ${pos.getY(i).toFixed(1)}, ${pos.getZ(i).toFixed(1)})`; }
      }
      if (best < GLIDE_MIN) out.push(`LOD${lod}: ${best.toFixed(2)} m at ${at}`);
    }
    return out;
  },

  'g3: the apparato posts stand within 0.1 m of CITY.md 6.5'() {
    const out: string[] = [];
    const ctx = ctxFor();
    for (const lod of [0, 1] as const) {
      const { posts } = apparatoWorld(lod, ctx);
      if (posts.length !== 2) { out.push(`LOD${lod}: ${posts.length} posts`); continue; }
      const centres = posts.map((k) => {
        let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
        for (const [x, , z] of k.verts()) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
        return [(x0 + x1) / 2, (z0 + z1) / 2] as [number, number];
      });
      for (const [px, pz] of POSTS) {
        const d = Math.min(...centres.map(([x, z]) => Math.hypot(x - px, z - pz)));
        if (d > 0.1) out.push(`LOD${lod}: no post within 0.1 m of (${px}, ${pz}); nearest ${d.toFixed(3)} m (${centres.map((c) => c.map((v) => v.toFixed(2)).join(', ')).join(' / ')})`);
      }
    }
    return out;
  },

  'g3: nothing of the apparato over the road is below 9 m clear'() {
    const out: string[] = [];
    const ctx = ctxFor();
    const app = parts().find((p) => p.name === 'rome-g3-apparato')!;
    const c = Math.cos(APPARATO.rot), s = Math.sin(APPARATO.rot);
    for (const lod of LODS) {
      const g = app.build(lod, ctx);
      if (!g) continue;
      const pos = g.getAttribute('position');
      let low = Infinity;
      for (let i = 0; i < pos.count; i++) {
        // local x (across the road) is (cos rot, -sin rot) in (x, z)
        const lx = (pos.getX(i) - APPARATO.x) * c - (pos.getZ(i) - APPARATO.z) * s;
        if (Math.abs(lx) < CORRIDOR) low = Math.min(low, pos.getY(i) - ROAD_Y);
      }
      if (low < CLEAR - 1e-6) out.push(`LOD${lod}: a vertex ${low.toFixed(2)} m over the road inside the corridor`);
    }
    return out;
  },

  'g3: every part builds at every LOD on every preset on the real circuit'() {
    const out: string[] = [];
    for (const preset of Object.values(PRESETS)) {
      const ctx = ctxFor(preset);
      for (const p of parts()) for (const lod of LODS) {
        try {
          const g = p.build(lod, ctx);
          if (lod === 0 && !g) out.push(`${p.name} has no LOD0 on ${preset.name}`);
          if (g) {
            const pos = g.getAttribute('position');
            for (let i = 0; i < pos.count * 3; i++) if (!Number.isFinite((pos.array as Float32Array)[i])) { out.push(`${p.name} LOD${lod} on ${preset.name}: a non-finite vertex`); break; }
            for (const a of ['normal', 'uv', 'color', 'aCell', 'aRM', 'aGlow']) if (!g.getAttribute(a)) out.push(`${p.name} LOD${lod}: no ${a}`);
          }
        } catch (e) {
          out.push(`${p.name} LOD${lod} on ${preset.name} threw: ${(e as Error).message}`);
        }
      }
    }
    return out;
  },
};
