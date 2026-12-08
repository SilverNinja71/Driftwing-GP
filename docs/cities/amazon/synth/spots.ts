// Scan the sprint and circuit for kicker lips that pass validateRamps (the contract's copy).
(globalThis as any).__CITY = 'amazon';
(globalThis as any).__OPEN_EDGES = true;
import { Track } from '../sim/src/world/track';
import { sprint, circuit } from '../sim/routesAmazon';
import { validateRamps, rampFlightZones, nominalFlight, type RampSite } from '../gameplay/placements';
const S = new Track(sprint()), C = new Track(circuit());
const turn: RampSite = { s: 886, kind: 'kicker', len: 14, h: 1.2, style: 'earth' };
const temple: RampSite = { s: 2680, kind: 'kicker', len: 20, h: 1.6, w: 7, style: 'stone' };
function scan(t: Track, label: string, from: number, to: number, others: RampSite[], sizes: [number, number][]) {
  for (const [len, h] of sizes) {
    let run: number[] = []; const runs: string[] = []; const why = new Map<string, number>();
    for (let s = from; s <= to; s += 2) {
      const c: RampSite = { s, kind: 'kicker', len, h, style: 'earth' };
      const p = validateRamps(t, [c, ...others]);
      if (!p.length) run.push(s); else { for (const q of p) { const k = q.replace(/[0-9.,−-]+/g, '#'); why.set(k, (why.get(k) ?? 0) + 1); } if (run.length) { runs.push(`${run[0]}–${run[run.length - 1]}`); run = []; } }
    }
    if (run.length) runs.push(`${run[0]}–${run[run.length - 1]}`);
    console.log(`${label} len ${len} h ${h}: OK lips ${runs.join(', ') || 'none'}`);
    console.log('   reasons:', [...why.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, n]) => `${n}× ${k}`).join(' | '));
  }
}
scan(S, 'sprint race m 150-600 (road 186-636)', 186, 636, [turn, temple], [[14, 1.2], [16, 1.5], [12, 1.0], [10, 0.8]]);
scan(S, 'sprint alone road 186-760', 186, 760, [], [[14, 1.2]]);
console.log('sprint flight zones now', JSON.stringify(rampFlightZones({ ...S.def, ramps: [turn, temple] } as any)));
for (const s of [600, 620, 630, 636, 640, 650]) { try { const f = nominalFlight(S, { s, kind: 'kicker', len: 14, h: 1.2 }); console.log('flight', s, 'apex', f.apex.toFixed(1), 'target', f.target.map((v: number) => v.toFixed(1)).join(',')); } catch (e) { console.log('flight', s, String(e)); } }
