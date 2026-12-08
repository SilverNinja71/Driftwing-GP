// Solo pilot (no rivals) in the starter albatross: the base for sunset and time-trial targets.
// npx tsx solo.ts <route sprint|circuit> <laps> <weather> <seed>
(globalThis as any).__CITY = 'amazon';
import { run } from './race';
const [route = 'circuit', laps = '2', w = 'dry', seed = '7'] = process.argv.slice(2);
const r = run(route, Number(laps), w, 0, Number(seed), [], true, true);
const p = r.rows.find((x) => x.name === 'You')!;
console.log(`${route} x${laps} ${w} seed ${seed}: pilot ${r.player.toFixed(2)} s, glides ${p.glides}, respawns ${p.resp.join('/') || 'none'}`);
