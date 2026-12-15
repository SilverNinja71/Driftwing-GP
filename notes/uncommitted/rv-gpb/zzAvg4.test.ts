import { writeFileSync } from 'node:fs';
import { it } from 'vitest';
import { careerRun, proxies } from './careerFixture';
import { careerRaces } from '../src/game/careerRules';

// REVIEW (scratch, not committed): the average and weak proxies on career races 1–5, two seeds.
const P = proxies();
it('avg and weak on races 1–5', () => {
  const rows: string[] = [];
  for (const k of [0, 1, 2, 3]) for (const seed of [7, 18]) for (const who of ['avg', 'weak'] as const) {
    const def = careerRaces()[k];
    const r = careerRun(def, P[who], { careerIndex: k, seed, gates: true });
    const best = Math.min(...r.race.racers.filter((o) => o.ai && o.finished).map((o) => o.finishMs));
    rows.push(`race ${k + 1} ${def.id} seed ${seed} ${who}: P${r.position}, margin vs best rival ${((best / r.times.player - 1) * 100).toFixed(1)} %`);
  }
  writeFileSync('/tmp/claude-0/s/739445758018/scratchpad/rv/out/avg-races1to4-gameplay.txt', rows.join('\n') + '\n');
}, 900_000);
