// G-1 + G-2 (GAMEPLAY.md §2.4): the knee crest rule, plus rule 4's "no braking in the air" window starting at
// a crest's top instead of 25 m before it (a car still accelerating toward a crest is not braking).
//   npx --prefix /home/user/driftwing-gp tsx knee2.ts
import { Track as TrackBay, TrackKnobs } from '../scripts/trackBay.ts';
import { lanternCircuit, foglineSprint } from '../scripts/bayRoutes.ts';
import { validateRamps, validateRings, resolveRings, nominalFlight, rampFlightZones, type RampSite, type RingSite } from './placements.knee2.ts';
const build = (def: any) => { TrackKnobs.on = true; const t = new TrackBay(def); TrackKnobs.on = false; return t; };
const f1 = (v: number) => v.toFixed(1);
const cases: [string, () => any, RampSite[], RingSite[]][] = [
  ['lantern: the Leap + Drop crest 1', lanternCircuit, [{ s: 340, kind: 'kicker', style: 'plate' }, { s: 2681, kind: 'crest' }], [{ gate: 0, t: 0.5 }, { ramp: 0, t: 0.5 }, { ramp: 1, t: 0.5 }]],
  ['lantern: the Leap + Drop crest 2', lanternCircuit, [{ s: 340, kind: 'kicker', style: 'plate' }, { s: 2791, kind: 'crest' }], []],
  ['fogline: Fort Hill bottom crest + the Leap', foglineSprint, [{ s: 2890, kind: 'crest' }, { s: 3468, kind: 'kicker', style: 'plate' }], [{ gate: 0, t: 0.5 }, { gate: 1, t: 0.5 }, { ramp: 0, t: 0.5 }, { ramp: 1, t: 0.5 }]],
  ['fogline: Fort Hill top crest 2580 + the Leap', foglineSprint, [{ s: 2580, kind: 'crest' }, { s: 3468, kind: 'kicker', style: 'plate' }], []],
];
for (const [label, mk, ramps, rings] of cases) {
  const def = mk(); def.ramps = ramps; def.rings = rings;
  const t: any = build(def);
  const p = validateRamps(t), q = rings.length ? validateRings(t) : [];
  console.log(`\n-- ${label}: ramps ${p.length ? 'FAIL' : 'ok'}${rings.length ? `, rings ${q.length ? 'FAIL' : 'ok'}` : ''}`);
  for (const x of [...p, ...q]) console.log('   ' + x);
  if (!p.length) {
    if (rings.length) resolveRings(t).forEach((r, k) => r && console.log(`   ring ${k} ${JSON.stringify(rings[k])}: (${f1(r.x)}, ${f1(r.y)}, ${f1(r.z)}) yaw ${(r.yaw * 180 / Math.PI).toFixed(0)} deg`));
    ramps.forEach((r, k) => { const n = nominalFlight(t, r); console.log(`   ramp ${k} s ${r.s}: nominal (${n.start.map(f1).join(', ')}) -> (${n.target.map(f1).join(', ')}), apex ${f1(n.apex)}, zone ${JSON.stringify(rampFlightZones(def)[k])}`); });
  }
}
