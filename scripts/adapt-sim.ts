// The rivals learning the player over a whole career (src/game/aiAdapt.ts), raced headless: for each
// standard of driver (tests/careerFixture.ts), every career race in order, the saved pace factor
// carried from race to race exactly as the game does after each finish. It prints, per race, the
// player's place, the margin it measured and the factor the next race gets, then a summary.
//
//   npx tsx scripts/adapt-sim.ts [--drivers pilot,avg,weak,awful] [--seed 7] [--races 1-30]

import { careerRun, proxies } from '../tests/careerFixture';
import { careerRaces } from '../src/game/careerRules';
import { nextAdapt, raceMargin } from '../src/game/aiAdapt';

const args = process.argv.slice(2);
const opt = (name: string, def: string) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : def; };
const P = proxies();
const drivers = opt('--drivers', 'pilot,avg,weak,awful').split(',') as (keyof typeof P)[];
const seed = Number(opt('--seed', '7'));
const races = careerRaces();
const [from, to] = opt('--races', `1-${races.length}`).split('-').map(Number);
const pct = (x: number) => `${x >= 0 ? '+' : ''}${(x * 100).toFixed(1)}%`;

for (const d of drivers) {
  let adapt = 1, wins = 0, podiums = 0;
  const line: string[] = [];
  for (let k = from - 1; k < to; k++) {
    let margin: number | null = null;
    const r = careerRun(races[k], P[d], {
      careerIndex: k, seed: seed + k, gates: true, adapt,
      onStep: (race, events) => { if (margin === null && events.some((e) => e.type === 'finish')) margin = raceMargin(race); },
    });
    if (r.position === 1) wins++;
    if (r.position <= 3) podiums++;
    const before = adapt;
    adapt = nextAdapt(adapt, margin);
    line.push(`  ${String(k + 1).padStart(2)} ${races[k].id.padEnd(26)} P${r.position}  margin ${margin === null ? '   -  ' : pct(margin).padStart(6)}  rivals ${pct(before - 1).padStart(6)} -> ${pct(adapt - 1)}`);
  }
  console.log(`${d}: ${wins} wins, ${podiums} podiums of ${to - from + 1}; rivals end at ${pct(adapt - 1)}`);
  console.log(line.join('\n'));
}
