// Writes ../routes.json: both RouteDefs (control points with heights), the ramps (with the racing
// line's offset at each lip, so the gameplay team can put a ramp on or off the line) and the rings.
(globalThis as any).__CITY = 'amazon';
import { writeFileSync } from 'node:fs';
import { Track } from './src/world/track';
import { sprint, circuit, RAMPS, RINGS } from './routesAmazon';
const defs = { 'amazon-canopy': sprint(), 'amazon-varzea': circuit() };
const tracks = { 'amazon-canopy': new Track(defs['amazon-canopy']), 'amazon-varzea': new Track(defs['amazon-varzea']) } as Record<string, Track>;
const ramps = RAMPS.map((r) => {
  const t = tracks[r.route]; const i = Math.round(r.at / t.ds);
  return { ...r, lip: [+t.x[i].toFixed(1), +t.y[i].toFixed(1), +t.z[i].toFixed(1)], heading: +(Math.atan2(t.tz[i], t.tx[i]) * 180 / Math.PI).toFixed(1), lineOffset: +t.lineOff[i].toFixed(2), halfW: +t.halfW[i].toFixed(2) };
});
for (const r of ramps) console.log(`${r.name.padEnd(13)} lip ${JSON.stringify(r.lip)} heading ${r.heading} line offset ${r.lineOffset} m (half width ${r.halfW})`);
for (const g of RINGS) { const t = tracks[g.route]; const i = t.nearestGlobal(g.at[0], g.at[2]); console.log(`${g.name.padEnd(13)} nearest road @${(i * t.ds).toFixed(0)} m, ${Math.hypot(t.x[i] - g.at[0], t.z[i] - g.at[2]).toFixed(1)} m off the centreline, ${(g.at[1] - t.y[i]).toFixed(1)} m above the road`); }
writeFileSync(new URL('../routes.json', import.meta.url), JSON.stringify({ note: 'Amazon city (Sumauma Falls): RouteDefs as built by sim/routesAmazon.ts; heights in points are final (profiled).', routes: defs, ramps, rings: RINGS }, null, 1));
console.log('wrote routes.json');
