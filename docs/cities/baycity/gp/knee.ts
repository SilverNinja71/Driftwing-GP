// The knee-crest amendment (GAMEPLAY.md §2.4, proposal G-1): the contract's rule 10b ("the top stands
// 0.3 m above the road 20 m either side") replaced by "0.3 m above the chord between the road 20 m
// before and 20 m after", so a flat crossing at the head of a steep fall counts. Everything else is the
// contract's code. Also prints the speed profile over the Cable Drop (why its crests fail rule 4).
//   npx --prefix /home/user/driftwing-gp tsx knee.ts
import { Track as TrackBay, TrackKnobs } from '../scripts/trackBay.ts';
import { lanternCircuit, foglineSprint } from '../scripts/bayRoutes.ts';
import { validateRamps, validateRings, resolveRings, nominalFlight, rampFlightZones, type RampSite, type RingSite } from './placements.knee.ts';

const build = (def: any) => { TrackKnobs.on = true; const t = new TrackBay(def); TrackKnobs.on = false; return t; };
const f1 = (v: number) => v.toFixed(1);
const cases: [string, () => any, RampSite[], RingSite[]][] = [
  ['fogline: Fort Hill bottom crest + the Leap', foglineSprint, [{ s: 2890, kind: 'crest' }, { s: 3468, kind: 'kicker', len: 11, h: 1.7, style: 'plate' }], [{ gate: 0, t: 0.5 }, { gate: 1, t: 0.5 }, { ramp: 0, t: 0.5 }, { ramp: 1, t: 0.5 }]],
  ['fogline: Fort Hill middle crest + the Leap', foglineSprint, [{ s: 2740, kind: 'crest' }, { s: 3468, kind: 'kicker', len: 11, h: 1.7, style: 'plate' }], [{ gate: 0, t: 0.5 }, { gate: 1, t: 0.5 }, { ramp: 0, t: 0.5 }, { ramp: 1, t: 0.5 }]],
  ['fogline: both lower crests + the Leap', foglineSprint, [{ s: 2740, kind: 'crest' }, { s: 2890, kind: 'crest' }, { s: 3468, kind: 'kicker', len: 11, h: 1.7, style: 'plate' }], []],
  ['lantern: the Leap + Drop crest 1', lanternCircuit, [{ s: 340, kind: 'kicker', len: 11, h: 1.7, style: 'plate' }, { s: 2681, kind: 'crest' }], []],
  ['lantern: the Leap + Drop crest 2', lanternCircuit, [{ s: 340, kind: 'kicker', len: 11, h: 1.7, style: 'plate' }, { s: 2791, kind: 'crest' }], []],
];
for (const [label, mk, ramps, rings] of cases) {
  const def = mk(); def.ramps = ramps; def.rings = rings;
  const t: any = build(def);
  const p = validateRamps(t), q = rings.length ? validateRings(t) : [];
  console.log(`\n-- ${label}: ramps ${p.length ? 'FAIL' : 'ok'}${rings.length ? `, rings ${q.length ? 'FAIL' : 'ok'}` : ''}`);
  for (const x of [...p, ...q]) console.log('   ' + x);
  if (!p.length && rings.length) {
    resolveRings(t).forEach((r, k) => r && console.log(`   ring ${k} ${JSON.stringify(rings[k])}: (${f1(r.x)}, ${f1(r.y)}, ${f1(r.z)}) yaw ${(r.yaw * 180 / Math.PI).toFixed(0)} deg`));
    ramps.forEach((r, k) => { const n = nominalFlight(t, r); console.log(`   ramp ${k} s ${r.s}: nominal (${n.start.map(f1).join(', ')}) -> (${n.target.map(f1).join(', ')}), apex ${f1(n.apex)}, zone ${JSON.stringify(rampFlightZones(def)[k])}`); });
  }
}
const lt: any = build(lanternCircuit());
const row: string[] = [];
for (let s = 2560; s <= 2960; s += 20) row.push(`${s}:${(lt.speed[lt.idx(Math.round(s / lt.ds))] * 3.6).toFixed(0)}`);
console.log('\nLantern AI speed profile over the Cable Drop (s: km/h):', row.join(' '));
const ft: any = build(foglineSprint());
const row2: string[] = [];
for (let s = 2540; s <= 3060; s += 20) row2.push(`${s}:${(ft.speed[ft.idx(Math.round(s / ft.ds))] * 3.6).toFixed(0)}`);
console.log('Fogline AI speed profile over Fort Hill Steps (s: km/h):', row2.join(' '));
