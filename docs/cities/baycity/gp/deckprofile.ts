// The AI speed profile, and where rule A6 lets a rival boost: the profile rises >= 4 m/s over the
// next 120 m and its minimum over those 120 m is at least the current speed. Spans are then split by
// the wing gates: a car is in the air from a gate's lip to its landing, and A6 also bars a gate's
// run-up (kickFrom to lip). Ramp lips are listed so a span that runs into one can be spotted.
//   npx --prefix /home/user/driftwing-gp tsx deckprofile.ts
import { Track as TrackBay, TrackKnobs } from '../scripts/trackBay.ts';
import { foglineSprint, lanternCircuit } from '../scripts/bayRoutes.ts';
const build = (def: any) => { TrackKnobs.on = true; const t = new TrackBay(def); TrackKnobs.on = false; return t; };
const routes = [
  { name: 'fogline', mk: foglineSprint, a: 36, b: 3606, rows: [700, 1960], ramps: [2890, 3468] },
  { name: 'lantern', mk: lanternCircuit, a: 0, b: 3200, rows: [0, 520], ramps: [340, 2681] },
];
for (const R of routes) {
  const t: any = build((R.mk as any)());
  const at = (s: number) => t.speed[t.idx(Math.round(s / t.ds))];
  const gates = t.gates.map((g: any) => ({ run: [g.kickFrom * t.ds, g.launch * t.ds], air: [g.launch * t.ds, g.land * t.ds] }));
  const tag = (s: number) => {
    for (const g of gates) { if (s >= g.air[0] && s <= g.air[1]) return 'air'; if (s >= g.run[0] && s < g.run[1]) return 'runup'; }
    return 'ground';
  };
  const row: string[] = [];
  for (let s = R.rows[0]; s <= R.rows[1]; s += 60) row.push(`${s}:${(at(s) * 3.6).toFixed(0)}`);
  const spans: { from: number; to: number; tag: string }[] = [];
  const total: Record<string, number> = { ground: 0, air: 0, runup: 0 };
  for (let s = R.a; s <= R.b; s += 10) {
    const v = at(s); let min = Infinity;
    for (let d = 0; d <= 120; d += 5) min = Math.min(min, at(s + d));
    if (!(at(s + 120) - v >= 4 && min >= v - 1e-6)) continue;
    const k = tag(s); total[k] += 10;
    const last = spans[spans.length - 1];
    if (last && last.tag === k && s - last.to <= 10) last.to = s; else spans.push({ from: s, to: s, tag: k });
  }
  console.log(`${R.name}: length ${t.length.toFixed(0)} m, closed ${t.closed}; gates ${gates.map((g: any) => `run-up ${g.run.map((x: number) => x.toFixed(0)).join('-')} air ${g.air.map((x: number) => x.toFixed(0)).join('-')}`).join('; ')}; ramp lips ${R.ramps.join(', ')}`);
  console.log(`${R.name} profile km/h every 60 m (${R.rows.join('-')}): ${row.join(' ')}`);
  console.log(`${R.name} A6 spans (s from-to, where): ${spans.map((p) => `${p.from}-${p.to} ${p.tag}`).join(', ')}`);
  console.log(`${R.name} boost allowed on the ground: ${total.ground} m; in a glide (no): ${total.air} m; on a gate run-up (no): ${total.runup} m\n`);
}
