import { MADRID } from './madridTerrain';
import { Track } from './src/world/track';
import { nominalFlight, resolveRings, rampFlightZones } from './src/world/placements';
import { finalPaseo } from './final';
MADRID.underpass.ramp = 130;
const def = finalPaseo();
const t = new Track(def);
const f = (a: number[]) => '(' + a.map((v) => v.toFixed(1)).join(', ') + ')';
for (const r of def.ramps) { const nf = nominalFlight(t, r as any); console.log(`ramp s ${r.s}: start ${f(nf.start)} target ${f(nf.target)} apex ${nf.apex.toFixed(1)}`); }
const rr = resolveRings(t) as any[];
console.log(JSON.stringify(rr.map((r) => ({ c: r.centre ?? r.c ?? r.pos ?? r, }))).slice(0, 600));
console.log(JSON.stringify(rampFlightZones(def)));
const i = t.nearestGlobal(0, -1527); console.log('road at z -1527: s', t.sAt(i), 'y', t.y[i].toFixed(2));
