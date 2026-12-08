// R1 moved to s 270 (race m 234, the brief's window being 150–600): every number CITY.md pins for it.
import { MADRID } from './madridTerrain';
import { Track } from './src/world/track';
import { nominalFlight, resolveRings, rampFlightZones, validateRamps, validateRings } from './src/world/placements';
import { finalPaseo } from './final';
MADRID.underpass.ramp = 130;
const S = Number(process.argv[2] ?? 270);
const def = finalPaseo();
def.ramps = [{ ...def.ramps[0], s: S }, def.ramps[1]];
const t = new Track(def);
const f = (a: number[]) => '(' + a.map((v) => v.toFixed(1)).join(', ') + ')';
const nf = nominalFlight(t, def.ramps[0] as any);
console.log(`R1 s ${S}, race m ${S - 36}: nominal start ${f(nf.start)} target ${f(nf.target)} apex ${nf.apex.toFixed(2)}`);
const rr = resolveRings(t) as any[];
console.log('rings', rr.map((r) => f([r.x, r.y, r.z])).join(' '));
console.log('flight zones', JSON.stringify(rampFlightZones(def)));
console.log('problems', [...validateRamps(t), ...validateRings(t)].join(' | ') || 'none');
const v0 = Math.min(Math.sqrt(10 * (S - 36)), 55);
let m = 1e9, ms = 0;
for (let s = S; s <= S + 110; s += 2) { const v = t.speed[Math.round(s / t.ds)]; if (v < m) { m = v; ms = s; } }
console.log(`v0 ${v0.toFixed(1)}; min profile to lip+110 ${m.toFixed(1)} at s ${ms}; spare ${(m - v0 + 2).toFixed(1)}`);
let sb = 0; for (let s = S; s < 600; s += 1) if (t.speed[Math.round(s / t.ds)] < v0) { sb = s; break; }
console.log(`profile first under v0 at s ${sb}; landing at 90 m: s ${S + 90}, z ${t.z[Math.round((S + 90) / t.ds)].toFixed(1)}`);
const g = t.nearestGlobal(0, -1527); console.log('sky-bridge over road s', t.sAt(g));
const L = t.nearestGlobal(0, S === 270 ? -1580 : -1556); console.log('lip world', f([t.x[Math.round(S / t.ds)], t.y[Math.round(S / t.ds)], t.z[Math.round(S / t.ds)]]));
