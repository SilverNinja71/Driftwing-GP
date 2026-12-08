// The Leap with a shorter rival gate gap (8 s today): how many rivals glide, and the margins.
(globalThis as any).__CITY = 'amazon';
import { run } from './race';
for (const gap of [8, 5, 4]) for (const [route, laps, w, eff, rv] of [['sprint', 1, 'HUMID_HAZE', 0.935, 'mags,nyx,dario,celeste,rook'], ['circuit', 4, 'RIVER_MIST', 0.92, 'celeste,mags,nyx,dario,pia']] as [string, number, string, number, string][]) for (const seed of [7, 11, 13]) {
  const r = run(route, laps, w, eff, seed, rv.split(','), true, true, gap);
  const gl = r.rows.filter((x) => x.glides).map((x) => `${x.name} ${x.glides}`).join(', ');
  console.log(`gap ${gap} ${route} eff ${eff} seed ${seed}: pilot ${r.player.toFixed(1)}; best ${r.best.toFixed(1)}; margin ${(r.margin * 100).toFixed(1)}%; glides ${gl}; respawns ${r.rows.reduce((a, x) => a + x.resp.length, 0)}`);
}
