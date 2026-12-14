// P1's checks (CITY.md 5.4 and section 4's heights): the routes, the gates, the ramps and rings,
// the bridges' dressed spans, the land's check values, the events and the BEDS. Empty = fine.

import { Track, glideShape } from '../../../world/track';
import { validateRamps, validateRings, routePlacements } from '../../../world/placements';
import { rainlightRun, lumenLoop } from '../routes';
import { nyNaturalHeight } from '../land';
import { EVENTS, CHAMPIONSHIPS } from '../events';
import { BEDS } from '../places';

const near = (v: number, want: number, tol: number) => Math.abs(v - want) <= tol;

export function audit(): string[] {
  const out: string[] = [];
  const bad = (cond: boolean, msg: string) => { if (!cond) out.push(msg); };
  let t0 = performance.now();
  const sprint = new Track(rainlightRun());
  const msS = performance.now() - t0;
  t0 = performance.now();
  const loop = new Track(lumenLoop());
  const msL = performance.now() - t0;
  bad(msS < 1000 && msL < 1000, `Track builds ${msS.toFixed(0)} / ${msL.toFixed(0)} ms (want < 300 alone; 1 s under a loaded test run)`);
  const ds = sprint.ds;
  bad(near(sprint.raceEnd * ds, 3876, 2), `sprint road ${(sprint.raceEnd * ds).toFixed(0)} (want 3876)`);
  bad(near((sprint.finishIndex - sprint.startIndex) * ds, 3810, 2), `sprint start to finish ${((sprint.finishIndex - sprint.startIndex) * ds).toFixed(0)}`);
  bad(near(loop.n * loop.ds, 2795, 2), `circuit lap ${(loop.n * loop.ds).toFixed(0)} (want 2795)`);
  // gates
  const slip = sprint.gates[0];
  bad(Math.hypot(slip.start[0] - 251.1, slip.start[1] - 6.1, slip.start[2] + 325.8) < 1, `slip lip at ${slip.start.map((v) => v.toFixed(1))}`);
  bad(near(slip.span, 225, 2), `slip span ${slip.span.toFixed(1)}`);
  bad(near(slip.apex, 6.3, 0.3), `slip apex ${slip.apex.toFixed(2)}`);
  for (const [name, t, g] of [['sprint', sprint, sprint.gates[1]], ['circuit', loop, loop.gates[0]]] as const) {
    bad(Math.hypot(g.target[0] + 746, g.target[2]) < 1.5, `${name} leap lands at ${g.target[0].toFixed(1)}, ${g.target[2].toFixed(1)}`);
    bad(near(g.span, 225, 2), `${name} leap span ${g.span.toFixed(1)}`);
    bad(near(g.apex, 11.5, 0.1), `${name} leap apex ${g.apex.toFixed(2)} (needs minApex)`);
    const u = (-640 - g.start[0]) / (g.target[0] - g.start[0]);
    const y = g.start[1] + (g.target[1] - g.start[1]) * u + g.apex * glideShape(u);
    bad(near(y, 24.7, 0.2), `${name} leap line at x -640 is ${y.toFixed(2)} m (want 24.7)`);
    void t;
  }
  for (const t of [sprint, loop]) {
    const id = t.def.id;
    // grade (10 m windows)
    const end = t.closed ? t.n : t.raceEnd;
    const w = Math.round(10 / t.ds);
    let worst = 0;
    for (let i = 0; i + w < end; i++) worst = Math.max(worst, Math.abs(t.y[t.idx(i + w)] - t.y[i]) / (w * t.ds));
    bad(worst <= 0.1, `${id} steepest grade ${(worst * 100).toFixed(1)} %`);
    bad(validateRamps(t).length === 0, `${id} validateRamps: ${validateRamps(t).join('; ')}`);
    bad(validateRings(t).length === 0, `${id} validateRings: ${validateRings(t).join('; ')}`);
    // checkpoints clear of ramps and glides
    const ramps = routePlacements(t.def).ramps;
    for (const c of t.checkpoints) {
      for (const r of ramps) bad(!(c * t.ds >= r.s - 6 && c * t.ds <= r.s + 110), `${id} checkpoint s ${(c * t.ds).toFixed(0)} inside ramp s ${r.s}'s window`);
      bad(!t.inShortcut(c), `${id} checkpoint s ${(c * t.ds).toFixed(0)} inside a glide`);
    }
    // every bridge sample inside a dressed span
    const spans = t.def.dressedSpans ?? [];
    for (let i = 0; i < t.n; i++) {
      if (!t.bridge[i]) continue;
      const s = i * t.ds;
      if (!spans.some((d) => s >= d.from - 0.01 && s <= d.to + 0.01)) { out.push(`${id} bridge sample s ${s.toFixed(0)} outside every dressed span`); break; }
    }
  }
  // the first race's kicker 150-600 m after the start
  const k = routePlacements(sprint.def).ramps[0];
  const raceM = k.s - sprint.startIndex * ds;
  bad(raceM >= 150 && raceM <= 600, `first kicker at race m ${raceM.toFixed(0)}`);
  // land check values (CITY.md 4)
  const H: [number, number, number, string][] = [
    [0, 0, -14.0, 'mid-river'], [-880, 0, 6.4, 'Lumen Square'], [450, -480, 5.3, 'Ropewalk'], [290, -215, -9.8, 'the Ferry Slip'],
    [560, 500, -9.4, 'the canal'], [256, 0, 5.0, 'the Quay'], [-1500, -300, 7.0, "the Aurelian's foot"],
  ];
  for (const [x, z, want, name] of H) {
    const h = nyNaturalHeight(x, z);
    bad(near(h, want, 0.35), `land at ${name} (${x}, ${z}) is ${h.toFixed(2)} (want ${want})`);
  }
  bad(Math.abs(nyNaturalHeight(810, -480) - (sprint.y[0] - 0.2)) < 0.3, 'land under the road start');
  // events: rivals in races only, all classes, the cup's order through the day
  for (const e of EVENTS) {
    const race = e.type === 'sprint' || e.type === 'circuit';
    bad(race ? e.rivals.length === 5 : e.rivals.length === 0, `${e.id} rivals ${e.rivals.length}`);
    bad(e.classes.length === 4, `${e.id} classes`);
  }
  for (let i = 2; i < EVENTS.length; i++) bad(EVENTS[i].sweep.to >= EVENTS[i - 1].sweep.to, `${EVENTS[i].id} ends before ${EVENTS[i - 1].id}`);
  bad(CHAMPIONSHIPS[0].events.join() === EVENTS.map((e) => e.id).join(), 'cup order');
  // BEDS beside their road
  for (const b of BEDS) bad(b.lat[0] >= 15 && b.from < b.to, `bed ${b.route} ${b.from}`);
  return out;
}
