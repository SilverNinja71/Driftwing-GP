// Critic's check: route numbers, gates, ramps, rings and overheads with the real engine, against Japan.
import { Track } from '/home/user/driftwing-gp/src/world/track';
import { ROUTES } from '/home/user/driftwing-gp/src/world/routes';
import { validateRamps, validateRings, rampFlightZones, resolveRings, rampSpots, nominalFlight, routePlacements } from '/home/user/driftwing-gp/src/world/placements';
import { stats } from './stats-lib';
import { sundown, goldspur } from './routes-real';

const show = (t: Track) => {
  const s = stats(t as never) as Record<string, unknown>;
  console.log(JSON.stringify(s));
};

const tracks: [string, Track][] = [
  ['wildwest-sundown', new Track(sundown())],
  ['wildwest-goldspur', new Track(goldspur())],
  ...Object.keys(ROUTES).map((id) => [id, new Track(ROUTES[id]())] as [string, Track]),
];
for (const [id, t] of tracks) {
  console.log(`\n== ${id}: length ${t.length.toFixed(0)} m, n ${t.n}, raceEnd s ${(t.raceEnd * t.ds).toFixed(0)}, start s ${t.sAt(t.startIndex)}, finish s ${t.sAt(t.finishIndex)}`);
  show(t);
  t.gates.forEach((g, k) => console.log(`  gate ${k}: lip s ${t.sAt(g.launch)} land s ${t.sAt(g.land)} span ${g.span.toFixed(1)} apex ${g.apex.toFixed(1)} side ${g.side} minSpeed ${g.minSpeed} lip y ${g.start[1].toFixed(1)} target y ${g.target[1].toFixed(1)} bearing ${(((g.bearing * 180) / Math.PI + 360) % 360).toFixed(1)} AI speed at lip ${(t.speed[g.launch] * 3.6).toFixed(0)} km/h`));
  const p = routePlacements(t.def);
  if (p.ramps.length || p.rings.length) {
    console.log('  validateRamps:', JSON.stringify(validateRamps(t)));
    console.log('  validateRings:', JSON.stringify(validateRings(t)));
    console.log('  flight zones:', JSON.stringify(rampFlightZones(t.def)));
    console.log('  rings:', JSON.stringify(resolveRings(t).map((r) => r && { x: +r.x.toFixed(1), y: +r.y.toFixed(1), z: +r.z.toFixed(1) })));
    p.ramps.forEach((r, k) => { const f = nominalFlight(t, r); console.log(`  ramp ${k} s ${r.s}: lip (${f.start.map((v) => v.toFixed(1)).join(', ')}) AI speed ${(t.speed[Math.round(r.s / t.ds)] * 3.6).toFixed(0)} km/h`); });
  }
  if (id.startsWith('wildwest')) console.log('  rampSpots (default kicker lips):', JSON.stringify(rampSpots(t).filter((r) => r.to - r.from >= 0).map((r) => [r.from, r.to])));
}
