// Batch of career-tier sims for GAMEPLAY.md (AI concerns): margins, glides and respawns.
(globalThis as any).__CITY = 'amazon';
import { run } from './race';
const cfgs: [string, number, string, number, string, boolean][] = [
  ['sprint', 1, 'HUMID_HAZE', 0.935, 'mags,nyx,dario,celeste,rook', true],
  ['sprint', 1, 'CLOUDBURST', 0.92, 'nyx,dario,celeste,rook,pia', true],
  ['sprint', 1, 'CLOUDBURST', 0.92, 'nyx,dario,celeste,rook,pia', false],
  ['sprint', 1, 'WET', 0.92, 'nyx,dario,celeste,rook,pia', true],
  ['circuit', 4, 'RIVER_MIST', 0.92, 'celeste,mags,nyx,dario,pia', true],
  ['circuit', 4, 'RIVER_MIST', 0.92, 'celeste,mags,nyx,dario,pia', false],
  ['circuit', 4, 'NIGHT_SHOWER', 0.935, 'nyx,mags,celeste,dario,rook', true],
];
const which = process.argv[2] ? process.argv[2].split(',').map(Number) : cfgs.map((_, k) => k);
for (const k of which) {
  const [route, laps, w, eff, rv, g] = cfgs[k];
  for (const seed of [7, 11]) {
    const r = run(route, laps, w, eff, seed, rv.split(','), g, g);
    const resp = r.rows.filter((x) => x.resp.length).map((x) => `${x.name} ${x.resp.join('/')}`).join('; ') || 'none';
    const gl = r.rows.filter((x) => x.glides).map((x) => `${x.name} ${x.glides}`).join(', ') || 'none';
    console.log(`${route} x${laps} ${w} eff ${eff} gates ${g ? 1 : 0} seed ${seed}: pilot ${r.player.toFixed(1)} s P${r.pos}; rivals ${r.rows.filter((x) => x.name !== 'You').map((x) => `${x.name} ${x.t.toFixed(1)}`).join(', ')}; margin ${(r.margin * 100).toFixed(1)}%; glides ${gl}; respawns ${resp}`);
  }
}
