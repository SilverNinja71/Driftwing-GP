// Scratch (GAMEPLAY.md): the contract's own validateRamps / rampSpots / validateRings (extracted from
// contract.patch into ./contract/placements.ts, unchanged) run on Everest's two routes (LAYOUT's Track copy).
import { Track } from '../scripts/track';
import { EVEREST_ROUTES } from '../scripts/everestRoutes';
import { rampSpots, validateRamps, validateRings, resolveRings, nominalFlight, RAMP } from './contract/placements';

const cands: Record<string, any[][]> = {
  windhorse: [
    [{ s: 1316, kind: 'kicker', style: 'planks' }],
    [{ s: 1540, kind: 'kicker', style: 'stone' }],
    [{ s: 1316, kind: 'kicker', style: 'planks' }, { s: 1540, kind: 'kicker', style: 'stone' }],
  ],
  basecamp: [
    [{ s: 192, kind: 'kicker', style: 'planks' }],
  ],
};
for (const id of ['windhorse', 'basecamp']) {
  const def = EVEREST_ROUTES[id]() as any;
  const t = new Track(def) as any;
  const kmh = (s: number) => (t.speed[t.idx(Math.round(s / t.ds))] * 3.6).toFixed(0);
  console.log(`== ${id}: closed ${t.closed} n ${t.n} ds ${t.ds} start s ${t.sAt(t.startIndex).toFixed(0)} finish s ${t.sAt(t.finishIndex).toFixed(0)} zones ${t.zones.map((z: any) => z.name + ' ' + z.from.toFixed(0) + '-' + z.to.toFixed(0)).join('; ')}`);
  console.log('  gates: ' + t.gates.map((g: any) => `kickFrom ${t.sAt(g.kickFrom).toFixed(0)} launch ${t.sAt(g.launch).toFixed(0)} land ${t.sAt(g.land).toFixed(0)}`).join(' | '));
  const spots = rampSpots(t);
  console.log('  rampSpots (default kicker lip): ' + (spots.map((r) => `${r.from.toFixed(0)}-${r.to.toFixed(0)}`).join(', ') || 'none'));
  for (const c of cands[id]) {
    console.log(`  candidate ${JSON.stringify(c.map((r) => r.s))}: ` + (validateRamps(t, c).join(' / ') || 'PASS'));
    for (const r of c) console.log(`     profile at lip ${kmh(r.s)} km/h, +30 ${kmh(r.s + 30)}, +60 ${kmh(r.s + 60)}, +90 ${kmh(r.s + 90)}, +110 ${kmh(r.s + 110)}`);
  }
  // profile scan for diagnosis
  const scan = (a: number, b: number, st = 10) => { const o: string[] = []; for (let s = a; s <= b; s += st) o.push(`${s}:${kmh(s)}`); return o.join(' '); };
  if (id === 'basecamp') { console.log('  profile 0-360: ' + scan(0, 360)); console.log('  profile 1150-1470: ' + scan(1150, 1470)); console.log('  profile 1600-2117: ' + scan(1600, 2110, 20)); }
  else { console.log('  profile 1000-1700: ' + scan(1000, 1700, 20)); console.log('  profile 0-520: ' + scan(0, 520, 20)); console.log('  profile 1900-2340: ' + scan(1900, 2340, 20)); }
}
