import { MADRID } from './madridTerrain';
import { Track } from './src/world/track';
import { nominalFlight, resolveRings } from './src/world/placements';
import { anillo } from './madrid';
MADRID.underpass.ramp = 130;
const def = anillo();
const t = new Track(def);
for (const r of def.ramps) { const nf = nominalFlight(t, r as any); console.log('anillo ramp', r.s, nf.start.map((v) => v.toFixed(1)).join(','), '->', nf.target.map((v) => v.toFixed(1)).join(',')); }
console.log(JSON.stringify((resolveRings(t) as any[]).map((r) => [r.x.toFixed(1), r.y.toFixed(1), r.z.toFixed(1)])));
