(globalThis as any).__CITY = 'amazon';
import { run } from './race';
for (const seed of [7, 11]) for (const open of [false, true]) {
  const r = run('circuit', 5, 'FIREFLY_NIGHT', 0.935, seed, 'nyx,mags,celeste,dario,rook'.split(','), true, true, open ? 1.5 : 8, open);
  const gl = r.rows.filter((x) => x.glides).map((x) => `${x.name} ${x.glides}`).join(', ');
  console.log(`finale x5 eff 0.935 seed ${seed} ${open ? 'open gates' : 'planned gates'}: pilot ${r.player.toFixed(1)} P${r.pos}; best ${r.best.toFixed(1)}; margin ${(r.margin * 100).toFixed(1)}%; glides ${gl}; respawns ${r.rows.reduce((a, x) => a + x.resp.length, 0)}`);
}
