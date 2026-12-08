// Bay city gameplay check: LAYOUT's ramps and rings, rewritten in the gameplay contract's forms
// (RampSite, RingSite), run through the contract's own validateRamps / validateRings / rampSpots,
// under the proposed height pipeline (and the current one for comparison). Read-only use of the
// layout scripts and the game; run from this folder:
//   npx --prefix /home/user/driftwing-gp tsx check.ts
import { Track as TrackBay, TrackKnobs } from '../scripts/trackBay.ts';
import { lanternCircuit, foglineSprint } from '../scripts/bayRoutes.ts';
import { validateRamps, validateRings, rampSpots, resolveRings, rampFlightZones, nominalFlight, RAMP, type RampSite, type RingSite } from './placements.contract.ts';

const build = (def: any, knobs: boolean) => { TrackKnobs.on = knobs; const t = new TrackBay(def); TrackKnobs.on = false; return t; };
const at = (t: any, s: number) => t.idx(Math.round(s / t.ds));
const f1 = (v: number) => v.toFixed(1);

function crestInfo(t: any, s: number) {
  let kMax = 0, kAt = s;
  for (let q = s - RAMP.crestBefore; q <= s + RAMP.crestAfter; q += t.ds) {
    const k = (t.grade[at(t, q - 4)] - t.grade[at(t, q + 4)]) / 8;
    if (k > kMax) { kMax = k; kAt = q; }
  }
  const s0 = t.sAt(t.startIndex);
  const race = t.closed ? s : s - s0;
  const v0 = Math.min(t.speed[at(t, s)], 55, !t.closed && race < 400 ? Math.sqrt(10 * Math.max(0, race)) : Infinity);
  const vFly = kMax > 0 ? Math.sqrt(9.81 / kMax) : Infinity;
  const y = (d: number) => t.y[at(t, s + d)];
  return `crest s ${s}: grade ${(t.grade[at(t, s - 15)] * 100).toFixed(1)}% -> ${(t.grade[at(t, s + 15)] * 100).toFixed(1)}%, kMax ${kMax.toFixed(4)} (R ${kMax > 0 ? (1 / kMax).toFixed(0) : 'inf'} m at s ${kAt}), lift-off ${f1(vFly)} m/s, v0 ${f1(v0)} m/s, needs <= ${f1(Math.min(RAMP.crestSpeed, v0 - 8))}; y(-20) ${f1(y(-20))} y(0) ${f1(y(0))} y(+20) ${f1(y(20))}`;
}

type Plan = { label: string; ramps: RampSite[]; rings: RingSite[] };
const PLANS: Record<string, Plan[]> = {
  fogline: [
    { label: "LAYOUT's four (3 Fort Hill crests + the Leap)", ramps: [{ s: 2580, kind: 'crest' }, { s: 2740, kind: 'crest' }, { s: 2890, kind: 'crest' }, { s: 3468, kind: 'kicker', len: 11, h: 1.7, style: 'plate' }], rings: [{ gate: 0, t: 0.5 }, { gate: 1, t: 0.5 }, { ramp: 3, t: 0.5 }] },
    { label: 'the Leap alone', ramps: [{ s: 3468, kind: 'kicker', len: 11, h: 1.7, style: 'plate' }], rings: [{ gate: 0, t: 0.5 }, { gate: 1, t: 0.5 }, { ramp: 0, t: 0.5 }] },
    { label: 'crest 2890 alone', ramps: [{ s: 2890, kind: 'crest' }], rings: [] },
    { label: 'crest 2740 alone', ramps: [{ s: 2740, kind: 'crest' }], rings: [] },
    { label: 'crest 2580 alone', ramps: [{ s: 2580, kind: 'crest' }], rings: [] },
  ],
  lantern: [
    { label: "LAYOUT's three (the Leap + 2 Cable Drop crests)", ramps: [{ s: 340, kind: 'kicker', len: 11, h: 1.7, style: 'plate' }, { s: 2681, kind: 'crest' }, { s: 2791, kind: 'crest' }], rings: [{ gate: 0, t: 0.5 }, { ramp: 0, t: 0.5 }] },
    { label: 'the Leap alone', ramps: [{ s: 340, kind: 'kicker', len: 11, h: 1.7, style: 'plate' }], rings: [{ gate: 0, t: 0.5 }, { ramp: 0, t: 0.5 }] },
    { label: 'crest 2681 alone', ramps: [{ s: 2681, kind: 'crest' }], rings: [] },
    { label: 'crest 2791 alone', ramps: [{ s: 2791, kind: 'crest' }], rings: [] },
  ],
};

for (const knobs of [true, false]) {
  console.log(`\n######## ${knobs ? 'PROPOSED pipeline (per-route heightWindow, maxGrade)' : 'CURRENT pipeline (window 24 m, max grade 0.13)'}`);
  for (const mk of [foglineSprint, lanternCircuit]) {
    const base = mk() as any;
    const id = base.id as string;
    // the Drawbridge stand-in was a WingGateDef in LAYOUT's scripts; the contract makes it a ramp
    base.ramps = [];
    const t = build(base, knobs);
    const s0 = t.sAt(t.startIndex);
    console.log(`\n=== ${base.name}: road ${t.length.toFixed(0)} m, race from s ${s0.toFixed(0)}${t.closed ? '' : ` to s ${t.sAt(t.finishIndex).toFixed(0)}`}, gates ${t.gates.map((g: any) => `[kickFrom ${t.sAt(g.kickFrom).toFixed(0)}, lip ${t.sAt(g.launch).toFixed(0)}, land ${t.sAt(g.land).toFixed(0)}, span ${g.span.toFixed(0)}, apex ${g.apex.toFixed(1)}]`).join(' ')}`);
    console.log('  drift zones:', t.zones.map((z: any) => `${z.name} ${z.from.toFixed(0)}-${z.to.toFixed(0)}`).join('; '));
    for (const c of (id === 'fogline' ? [2580, 2740, 2890] : [2681, 2791])) console.log('  ' + crestInfo(t, c));
    for (const p of PLANS[id]) {
      const def = mk() as any;
      def.ramps = p.ramps;
      def.rings = p.rings;
      const tr = build(def, knobs);
      const probs = validateRamps(tr as any);
      const rp = validateRings(tr as any);
      console.log(`  -- ${p.label}: ramps ${probs.length ? 'FAIL' : 'ok'}${p.rings.length ? `, rings ${rp.length ? 'FAIL' : 'ok'}` : ''}`);
      for (const q of probs) console.log('       ' + q);
      for (const q of rp) console.log('       ring: ' + q);
      if (p.rings.length && knobs) {
        const placed = resolveRings(tr as any);
        placed.forEach((r, k) => r && console.log(`       ring ${k} ${JSON.stringify(p.rings[k])}: (${f1(r.x)}, ${f1(r.y)}, ${f1(r.z)}) yaw ${(r.yaw * 180 / Math.PI).toFixed(0)} deg, r ${r.r}`));
        p.ramps.forEach((r, k) => {
          const nf = nominalFlight(tr as any, r);
          console.log(`       ramp ${k} nominal flight: (${nf.start.map(f1).join(', ')}) -> (${nf.target.map(f1).join(', ')}), apex ${f1(nf.apex)}; zone ${JSON.stringify(rampFlightZones(def)[k])}`);
        });
      }
    }
    if (knobs) {
      const def = mk() as any; def.ramps = []; def.rings = [];
      const tr = build(def, knobs);
      console.log('  valid default-kicker lip spots (rampSpots):', rampSpots(tr as any).map((r) => `${r.from.toFixed(0)}-${r.to.toFixed(0)}`).join(', ') || 'none');
    }
  }
}
