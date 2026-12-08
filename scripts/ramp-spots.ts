// Where a kicker fits on each route (or the routes named), by the contract's ramp rules
// (src/world/placements.ts), and any problem with the ramps and rings a route already has.
// npx tsx scripts/ramp-spots.ts [routeId ...]

import { ROUTES } from '../src/world/routes';
import { Track } from '../src/world/track';
import { rampSpots, validateRamps, validateRings } from '../src/world/placements';

const ids = process.argv.slice(2);
for (const id of ids.length ? ids : Object.keys(ROUTES)) {
  const make = ROUTES[id];
  if (!make) { console.log(`${id}: no such route`); continue; }
  const t = new Track(make());
  const s0 = t.closed ? 0 : t.sAt(t.startIndex);
  const spots = rampSpots(t).map((r) => `s ${Math.round(r.from)}-${Math.round(r.to)} (race m ${Math.round(r.from - s0)}-${Math.round(r.to - s0)})`);
  console.log(`${id}: kicker lips at ${spots.join(', ') || 'no spot'}`);
  for (const p of [...validateRamps(t), ...validateRings(t)]) console.log(`  problem: ${p}`);
}
