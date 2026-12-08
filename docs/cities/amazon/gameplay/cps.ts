// Checkpoints against this plan's ramp flights (lip - 6 m to landing + 6 m) and the gates' shortcuts.
(globalThis as any).__CITY = 'amazon'; (globalThis as any).__OPEN_EDGES = true;
import { Track } from '../sim/src/world/track';
import { sprint, circuit } from '../sim/routesAmazon';
import { nominalFlight } from './placements';
const plan: Record<string, any[]> = {
  'amazon-canopy': [{ s: 886, kind: 'kicker', len: 14, h: 1.2, style: 'earth' }, { s: 2680, kind: 'kicker', len: 20, h: 1.6, w: 7, style: 'stone' }],
  'amazon-varzea': [{ s: 740, kind: 'kicker', len: 17, h: 1.2, w: 6, style: 'earth' }],
};
for (const d of [sprint(), circuit()]) {
  const t = new Track(d); (t as any).computeWalls();
  const cps = t.checkpoints.map((k) => Math.round(k * t.ds));
  console.log(d.id, 'checkpoints at s', cps.join(', '));
  for (const r of plan[d.id]) {
    const f: any = nominalFlight(t, r);
    const keys = Object.keys(f).join(',');
    const D = f.dist ?? f.D ?? f.length ?? NaN;
    const landS = f.landS ?? (r.s + (Number.isFinite(D) ? D : 70));
    const hit = cps.filter((s) => s >= r.s - 6 && s <= landS + 6);
    console.log(`  ramp ${r.s}: flight keys [${keys}] D ${Number.isFinite(D) ? D.toFixed(1) : '?'} land s ${Number(landS).toFixed(0)} -> checkpoints inside: ${hit.length ? hit.join(', ') : 'none'}`);
  }
  for (const g of t.gates as any[]) console.log(`  gate ${g.launch * t.ds}-${(g.land * t.ds).toFixed(0)}: checkpoints inside: ${cps.filter((s) => s >= g.launch * t.ds - 12 && s <= g.land * t.ds + 12).join(', ') || 'none'}`);
}
