// Proposal check: free gates with no player priority and no one-at-a-time hold (spacing `gap` s).
(globalThis as any).__CITY = 'amazon';
import { run } from './race';
const mode = process.argv[2] ?? 'all';
for (const [route, laps, w, eff, rv] of [['sprint', 1, 'HUMID_HAZE', 0.935, 'mags,nyx,dario,celeste,rook'], ['sprint', 1, 'HUMID_HAZE', 0.91, 'mags,nyx,dario,celeste,rook'], ['circuit', 4, 'RIVER_MIST', 0.92, 'celeste,mags,nyx,dario,pia']] as [string, number, string, number, string][]) {
  if (mode !== 'all' && !route.startsWith(mode)) continue;
  for (const seed of [7, 11, 13]) {
    const base = run(route, laps, w, eff, seed, rv.split(','), false, false);
    const r = run(route, laps, w, eff, seed, rv.split(','), true, true, 1.5, true);
    const gl = r.rows.filter((x) => x.glides).map((x) => `${x.name} ${x.glides}`).join(', ');
    console.log(`${route} eff ${eff} seed ${seed}: no gates: pilot ${base.player.toFixed(1)} best ${base.best.toFixed(1)} margin ${(base.margin * 100).toFixed(1)}% | open gates: pilot ${r.player.toFixed(1)} P${r.pos} best ${r.best.toFixed(1)} margin ${(r.margin * 100).toFixed(1)}%; glides ${gl}; respawns ${r.rows.reduce((a, x) => a + x.resp.length, 0)}; rivals ${r.rows.filter((x) => x.name !== 'You').map((x) => x.t.toFixed(1)).join(' ')}`);
  }
}
