// Where the scenery's draw calls peak on Medium, and what they are made of. Run: npx tsx worst.ts [sprint|circuit]
(globalThis as any).__CITY = 'amazon';
import { Track } from '../sim/src/world/track';
import { sprint, circuit } from '../sim/routesAmazon';
import { buildCells, frameCost, PRESETS, sunDir } from './view';
import { place, kindCosts, spots, CASTERS, OPTS } from './scatter';
const which = process.argv[2] ?? 'sprint';
const track = new Track(which === 'circuit' ? circuit() : sprint());
const costs = kindCosts();
for (const p of PRESETS.filter((q) => q.name !== 'ultra')) {
  const cells = buildCells(place(track, p.density), costs);
  const res = spots(track, 25).map((s) => ({ s, c: frameCost(cells, costs, p, s.cam, s.focus, sunDir(18.5, -1.25), CASTERS, OPTS) }));
  res.sort((a, b) => b.c.draws - a.c.draws);
  console.log(`[${p.name}] worst draws:`);
  for (const r of res.slice(0, 4)) console.log(`  @${r.s.s} m: ${r.c.draws} draws: ${Object.entries(r.c.drawsBy).sort().map(([k, v]) => `${k} ${v}`).join(', ')}; ${(r.c.tris / 1000).toFixed(0)}k tris`);
  res.sort((a, b) => b.c.tris - a.c.tris);
  console.log(`  worst tris @${res[0].s.s} m: ${(res[0].c.tris / 1000).toFixed(0)}k (${Object.entries(res[0].c.byKind).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(v / 1000).toFixed(0)}k`).join(', ')})`);
}
