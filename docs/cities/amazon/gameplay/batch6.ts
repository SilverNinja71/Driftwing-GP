// Sprint sims re-run with genuinely open edges (computeWalls() after construction).
// npx tsx batch5.ts <weather> <eff> <seed> <mode: plan|none|open> [rivals]
(globalThis as any).__CITY = 'amazon';
import { run } from './race';
const [w = 'HUMID_HAZE', eff = '0.91', seed = '7', mode = 'plan', rv = 'mags,nyx,dario,celeste,rook'] = process.argv.slice(2);
const g = mode !== 'none';
const t0 = Date.now();
const r = run(process.env.ROUTE ?? 'sprint', Number(process.env.LAPS ?? 1), w, Number(eff), Number(seed), rv.split(','), g, g, 8, mode === 'open');
const resp = r.rows.filter((x) => x.resp.length).map((x) => `${x.name} ${x.resp.join('/')}`).join('; ') || 'none';
const gl = r.rows.filter((x) => x.glides).map((x) => `${x.name} ${x.glides}`).join(', ') || 'none';
console.log(`${process.env.ROUTE ?? 'sprint'} x${process.env.LAPS ?? 1} ${w} eff ${eff} ${mode} seed ${seed}: pilot ${r.player.toFixed(1)} s P${r.pos}; rivals ${r.rows.filter((x) => x.name !== 'You').map((x) => `${x.name} ${Number.isFinite(x.t) ? x.t.toFixed(1) : 'DNF'}`).join(', ')}; margin ${(r.margin * 100).toFixed(1)}%; glides ${gl}; respawns ${resp} [${((Date.now() - t0) / 1000).toFixed(0)} s]`);
