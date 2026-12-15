// The career's rivals, raced headless: each career race with the game's own field, the player's car
// driven by an AI stand-in of a chosen standard (tests/careerFixture.ts), over several seeds. It
// reports placings and finishing gaps in races 1–3 (the band and the podium guard) and from race 4
// (no band, the harder fixed pace), and the same route's first race against the race-4 field.
// Calibration: the pilot's margin in each race from race 4 (best rival's time over the pilot's, less
// 1) should be about 2–4 %. --fit races the pilot alone from race 4 at a row of paces (0.01 apart)
// and prints the RACE_PACE table (src/game/rivalPace.ts) with, for each race, the quickest pace at
// which the pilot's smallest margin is still 1.5 % (below the row, if no pace in it gives that): it
// then beats even a rival that glides every gate it does. At that pace it also races the average
// driver, which should lose: where it wins a seed, half a step quicker is tried, and kept if the
// pilot still has its margin there and the average driver loses every seed. The races the average
// driver still wins a seed in are listed at the end.
// (A rival that glides a gate the others miss gains seconds, so a race's margins can sit far apart
// and don't move smoothly with the pace: hence the row, not a formula.) Paste the table, then run
// the full sim to see the other drivers lose most of these races. About 8 minutes for 14 races (two
// ranges at once fit the whole career in that time).
//
//   npx tsx scripts/career-sim.ts [--seeds 4] [--races 1-6] [--drivers pilot,avg,weak,awful] [--difficulty normal]
//   npx tsx scripts/career-sim.ts --fit [--seeds 4] [--races 4-12]

import { careerRun, proxies, type RunResult } from '../tests/careerFixture';
import { careerRaces } from '../src/game/careerRules';
import { RACE_PACE } from '../src/game/rivalPace';
import type { Race } from '../src/game/race';

const args = process.argv.slice(2);
const opt = (name: string, def: string) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : def; };
const seedCount = Math.max(1, Number(opt('--seeds', '4')) || 4);
const seeds = Array.from({ length: seedCount }, (_, i) => 7 + 11 * i);
const races = careerRaces();
const [from, to] = opt('--races', `1-${races.length}`).split('-').map(Number);
const P = proxies();
const drivers = opt('--drivers', 'pilot,avg,weak,awful').split(',') as (keyof typeof P)[];
const difficulty = opt('--difficulty', 'normal') as Race['difficulty'];

const s = (ms: number) => (ms / 1000).toFixed(1);
/** the player's place, gap to the winner (or lead over second, negative) and the field's spread */
function sum(r: RunResult) {
  const done = r.race.racers.filter((o) => o.finished).map((o) => o.finishMs).sort((a, b) => a - b);
  const you = r.times.player;
  const rivals = r.race.racers.filter((o) => o.ai && o.finished).map((o) => o.finishMs);
  const best = Math.min(...rivals);
  return {
    position: r.position, you, respawns: r.respawns,
    gap: you ? you - done[0] || -(best - you) : NaN,
    margin: you ? best / you - 1 : NaN,
    spread: done.length > 1 ? done[done.length - 1] - done[0] : 0,
    finished: done.length, field: r.race.racers.length,
  };
}

interface Row { label: string; k: number; careerIndex: number; driver: string; runs: ReturnType<typeof sum>[] }
const rows: Row[] = [];
function run(label: string, k: number, careerIndex: number) {
  const def = races[k];
  for (const d of drivers) {
    const runs = seeds.map((seed) => sum(careerRun(def, P[d], { careerIndex, seed, gates: true, difficulty })));
    rows.push({ label, k, careerIndex, driver: d, runs });
    const line = runs.map((x) => `P${x.position} ${x.gap >= 0 ? '+' : ''}${s(x.gap)}s`).join(', ');
    const spread = runs.reduce((a, x) => a + x.spread, 0) / runs.length;
    console.log(`  ${d.padEnd(6)} ${line}   field spread ${s(spread)} s${runs.some((x) => x.respawns) ? `, respawns ${runs.map((x) => x.respawns).join('/')}` : ''}`);
  }
}

const t0 = performance.now();
if (args.includes('--fit')) {
  const AIM = 0.015, SLOWEST = 0.86;
  const ROW = Array.from({ length: 13 }, (_, i) => +(0.94 + 0.01 * i).toFixed(2));
  const avgWins: string[] = [];
  const fmt = (f: number) => (Math.round(f * 1000) % 10 ? f.toFixed(3) : f.toFixed(2));
  const table: Record<string, number> = { ...RACE_PACE };
  console.log(`career-sim --fit: the pilot, ${seeds.length} seeds (${seeds.join(', ')}), ${difficulty}; the quickest pace with every margin at least ${(AIM * 100).toFixed(1)} %\n`);
  for (let k = Math.max(3, from - 1); k < Math.min(to, races.length); k++) {
    const def = races[k], was = RACE_PACE[def.id];
    const tried: { f: number; least: number }[] = [];
    const race = (f: number) => {
      RACE_PACE[def.id] = f;
      const m = seeds.map((seed) => sum(careerRun(def, P.pilot, { careerIndex: k, seed, gates: true, difficulty })).margin);
      tried.push({ f, least: Math.min(...m) });
      console.log(`  race ${k + 1} ${def.id.padEnd(22)} pace ${fmt(f)}: margins ${m.map((x) => (x * 100).toFixed(1)).join(', ')} %`);
    };
    for (const f of ROW) {
      race(f);
      // quicker than the first pace that fails isn't trusted, even if it happens to pass
      if (tried.some((x) => x.least >= AIM) && tried[tried.length - 1].least < AIM) break;
    }
    // no pace in the row gives every seed the margin: slower, a step at a time, until one does
    for (let f = +(ROW[0] - 0.02).toFixed(2); !tried.some((x) => x.least >= AIM) && f >= SLOWEST; f = +(f - 0.02).toFixed(2)) race(f);
    const ok = tried.filter((x) => x.least >= AIM);
    let pick = ok.length ? ok[ok.length - 1] : tried.reduce((a, b) => (b.least > a.least ? b : a));
    // the average driver at a pace: its place and margin on each seed
    const avgAt = (f: number) => {
      RACE_PACE[def.id] = f;
      return seeds.map((seed) => sum(careerRun(def, P.avg, { careerIndex: k, seed, gates: true, difficulty })));
    };
    let avg = avgAt(pick.f);
    if (ok.length && avg.some((x) => x.position === 1)) {
      // it wins a seed: half a step quicker, kept if the pilot keeps its margin and it loses them all
      const half = +(pick.f + 0.005).toFixed(3);
      race(half);
      const h = tried[tried.length - 1];
      const avgHalf = h.least >= AIM ? avgAt(half) : [];
      if (avgHalf.length && avgHalf.every((x) => x.position > 1)) { pick = h; avg = avgHalf; }
    }
    table[def.id] = pick.f;
    if (avg.some((x) => x.position === 1)) avgWins.push(`race ${k + 1} ${def.id}`);
    if (was === undefined) delete RACE_PACE[def.id]; else RACE_PACE[def.id] = was;
    console.log(`  race ${k + 1}: ${table[def.id]}${ok.length ? '' : ' (no pace tried gives every seed the margin: the best of them)'}, pilot's least margin ${(pick.least * 100).toFixed(1)} %; average driver ${avg.map((x) => `P${x.position} ${(x.margin * 100).toFixed(1)} %`).join(', ')}`);
  }
  console.log(`\nthe average driver wins a seed in: ${avgWins.length ? avgWins.join(', ') : 'none'}`);
  console.log(`\nexport const RACE_PACE: Record<string, number> = {\n${Object.entries(table).map(([id, f]) => `  '${id}': ${f},`).join('\n')}\n};`);
  console.log(`\n${((performance.now() - t0) / 1000).toFixed(0)} s`);
  process.exit(0);
}
console.log(`career-sim: ${seeds.length} seeds (${seeds.join(', ')}), ${difficulty}; gap = the player's time behind the winner (negative: ahead of second)\n`);
for (let k = from - 1; k < Math.min(to, races.length); k++) {
  console.log(`race ${k + 1} (${races[k].id}, ${races[k].laps} lap${races[k].laps === 1 ? '' : 's'}):`);
  run(`race ${k + 1}`, k, k);
}
if (from <= 1 && races.length > 3) {
  console.log(`\nrace 1's route against the race-4 field (careerIndex 3):`);
  run('race 1 route, race-4 field', 0, 3);
}

console.log('\nsummary');
const banded = rows.filter((r) => r.careerIndex < 3), later = rows.filter((r) => r.careerIndex >= 3);
for (const d of drivers) {
  const b = banded.filter((r) => r.driver === d).flatMap((r) => r.runs);
  const l = later.filter((r) => r.driver === d).flatMap((r) => r.runs);
  const podium = (xs: typeof b) => `${xs.filter((x) => x.position <= 3).length}/${xs.length} podium, ${xs.filter((x) => x.position === 1).length} wins`;
  const mean = (xs: typeof b, f: (x: (typeof b)[number]) => number) => (xs.length ? xs.reduce((a, x) => a + f(x), 0) / xs.length : NaN);
  const parts = [];
  if (b.length) parts.push(`races 1–3: ${podium(b)}, mean spread ${s(mean(b, (x) => x.spread))} s`);
  if (l.length) parts.push(`race 4 on: ${podium(l)}, mean spread ${s(mean(l, (x) => x.spread))} s`);
  console.log(`  ${d.padEnd(6)} ${parts.join(' | ')}`);
}
// From race 4 on there is no band, so a weaker driver should never place ahead of a stronger one
// on the same seed (the drivers are listed strongest first).
const flips: string[] = [];
for (const label of [...new Set(later.map((r) => r.label))]) {
  const byDriver = drivers.map((d) => later.find((r) => r.label === label && r.driver === d)!);
  for (let i = 1; i < byDriver.length; i++) {
    const a = byDriver[i - 1], b = byDriver[i];
    b.runs.forEach((x, j) => {
      if (x.position < a.runs[j].position) flips.push(`${label} seed ${seeds[j]}: ${b.driver} P${x.position}, ${a.driver} P${a.runs[j].position}`);
    });
  }
}
console.log(`  weaker ahead of stronger, race 4 on: ${flips.length ? flips.join('; ') : 'never'}`);
for (const r of later.filter((o) => o.driver === 'pilot' && o.careerIndex === 3)) {
  console.log(`  the pilot's margin, ${r.label}: ${r.runs.map((x) => `${(x.margin * 100).toFixed(1)} %`).join(', ')} (aim: about 2–4 %)`);
}
console.log(`\n${rows.reduce((a, r) => a + r.runs.length, 0)} races in ${((performance.now() - t0) / 1000).toFixed(0)} s`);
