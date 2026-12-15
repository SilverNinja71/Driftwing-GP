import { writeFileSync } from 'node:fs';
import { it } from 'vitest';
import { careerRun, proxies } from './careerFixture';
import { careerRaces } from '../src/game/careerRules';

// REVIEW (scratch, not committed): the average proxy on every career race from race 4.
const P = proxies();
it('avg on every race from 4', () => {
  const rows: string[] = [];
  let lost = 0, n = 0;
  careerRaces().forEach((def, k) => {
    if (k < 3) return;
    const r = careerRun(def, P.avg, { careerIndex: k, seed: 7, gates: true });
    const best = Math.min(...r.race.racers.filter((o) => o.ai && o.finished).map((o) => o.finishMs));
    n++; if (r.position > 1) lost++;
    rows.push(`race ${k + 1} ${def.id}: avg P${r.position}, margin vs best rival ${((best / r.times.player - 1) * 100).toFixed(1)} %`);
  });
  writeFileSync('/tmp/claude-0/s/739445758018/scratchpad/rv/out/avg-rows.txt', rows.join('\n') + `\nAVG lost ${lost} of ${n}\n`);
}, 900_000);
