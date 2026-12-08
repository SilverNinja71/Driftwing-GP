// Scratch (GAMEPLAY.md): where each route's checkpoints fall, against the gate shortcuts and the ramp flight spans.
import { Track } from '../scripts/track';
import { EVEREST_ROUTES } from '../scripts/everestRoutes';
const spans: Record<string, [string, number, number][]> = {
  windhorse: [['Moraine flight', 1316 - 6, 1316 + 90 + 6], ['Serac flight', 1484 - 6, 1484 + 90 + 6]],
  basecamp: [['Snout flight', 600 - 6, 600 + 90 + 6]],
};
for (const id of ['windhorse', 'basecamp']) {
  const t = new Track(EVEREST_ROUTES[id]()) as any;
  const cps = t.checkpoints.map((i: number) => Math.round(i * t.ds));
  console.log(`${id}: ds ${t.ds}, ${cps.length} checkpoints at s ${cps.join(', ')}`);
  for (const g of t.gates) console.log(`  gate shortcut s ${Math.round((g.launch - 6) * t.ds)}..${Math.round((g.land + 6) * t.ds)}`);
  for (const [n, a, b] of spans[id]) { const hit = cps.filter((s: number) => s >= a && s <= b); console.log(`  ${n} s ${a}..${b}: ${hit.length ? 'checkpoint at ' + hit.join(', ') : 'clear'}`); }
  const dup = cps.filter((s: number, k: number) => k > 0 && s === cps[k - 1]); if (dup.length) console.log(`  duplicate checkpoints at s ${dup.join(', ')}`);
}
