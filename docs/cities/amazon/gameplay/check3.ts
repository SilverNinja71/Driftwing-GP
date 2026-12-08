// The final placement set: validateRamps and validateRings on both routes, resolved ring points and flight zones.
(globalThis as any).__CITY = 'amazon'; (globalThis as any).__OPEN_EDGES = true;
import { Track } from '../sim/src/world/track';
import { sprint, circuit } from '../sim/routesAmazon';
import { validateRamps, validateRings, nominalFlight, resolveRings, rampFlightZones, type RampSite, type RingSite } from './placements';
const S = new Track(sprint()), C = new Track(circuit());
const turn: RampSite = { s: 886, kind: 'kicker', len: 14, h: 1.2, style: 'earth' };
const temple: RampSite = { s: 2680, kind: 'kicker', len: 20, h: 1.6, w: 7, style: 'stone' };
const root: RampSite = { s: 740, kind: 'kicker', len: 17, h: 1.2, w: 6, style: 'earth' };
function check(t: Track, label: string, ramps: RampSite[], rs: RingSite[]) {
  (t.def as any).ramps = ramps; (t.def as any).rings = rs;
  console.log(`${label}: ramps ${validateRamps(t, ramps).join(' | ') || 'OK'}; rings ${validateRings(t).join(' | ') || 'OK'}`);
  resolveRings(t).forEach((q, k) => console.log(`   ring ${k}: ${q ? `(${q.x.toFixed(1)}, ${q.y.toFixed(1)}, ${q.z.toFixed(1)}) yaw ${q.yaw.toFixed(3)} r ${q.r}` : 'null'}`));
  for (const r of ramps) { const f = nominalFlight(t, r); console.log(`   ramp ${r.s}: flight from (${f.start.map((v) => v.toFixed(1)).join(', ')}) to (${f.target.map((v) => v.toFixed(1)).join(', ')}), apex ${f.apex.toFixed(1)} m`); }
  console.log('   flight zones', JSON.stringify(rampFlightZones(t.def)));
}
check(S, 'sprint', [turn, temple], [{ ramp: 0, t: 0.5 }, { gate: 0, t: 0.475, lat: -5 }, { ramp: 1, t: 0.55 }]);
check(C, 'circuit', [root], [{ gate: 0, t: 0.48, lat: 4, r: 4 }, { ramp: 0, t: 0.5 }]);
