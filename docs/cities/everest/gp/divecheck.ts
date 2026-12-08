// Scratch (GAMEPLAY.md): the contract's rival ramp-dive rule (dive only if the profile 40 m past the landing is more
// than 10 m/s below the rival's speed) on each Everest kicker, at the lip speeds today's AI reaches.
import { Track } from '../scripts/track';
import { EVEREST_ROUTES } from '../scripts/everestRoutes';
const cases: [string, string, number, number, number][] = [
  // route, name, lip s, lip km/h (measured), flight m (contract D at that speed, albatross)
  ['windhorse', 'Moraine', 1316, 233, 90], ['windhorse', 'Serac', 1484, 210, 90], ['basecamp', 'Snout', 600, 119, 66],
];
for (const [id, n, s, kmh, D] of cases) {
  const t = new Track(EVEREST_ROUTES[id]()) as any;
  const land = s + D, i = Math.round((land + 40) / t.ds) % t.n;
  const prof = t.speed[i] * 3.6;
  const row: string[] = [];
  for (let q = land - 20; q <= land + 140; q += 20) row.push(`${q}:${(t.speed[Math.round(q / t.ds) % t.n] * 3.6).toFixed(0)}`);
  console.log(`${id} ${n}: lip s ${s} at ${kmh} km/h, lands about s ${land}; profile at landing + 40 = ${prof.toFixed(0)} km/h (${((kmh - prof) / 3.6).toFixed(1)} m/s under the lip speed: ${(kmh - prof) / 3.6 > 10 ? 'DIVE' : 'no dive'}) | ${row.join(' ')}`);
}
