// Markdown tables of the placement map (PLACES, RAMPS) and the mesas, for LAYOUT.md.
import { PLACES } from './wwPlaces';
import { MESAS } from './wwTerrain';
const GROUPS: [string, string][] = [['town', 'Goldspur (town)'], ['rail', 'The railway'], ['mine', 'Last Chance Mine'], ['gorge', 'Sundown Gorge'], ['west', 'The west bench'], ['flats', 'The Sundown Flats'], ['circuit', 'Goldspur Loop extras'], ['gameplay', 'Spectators'], ['fx', 'Hero cacti and dust devils']];
for (const [g, title] of GROUPS) {
  const rows = PLACES.filter((p) => p.group === g);
  if (!rows.length) continue;
  console.log(`\n**${title}**\n`);
  console.log('| Name | Centre x, z | Half size x × z (rot) | Height | Notes |');
  console.log('|---|---|---|---|---|');
  for (const p of rows) console.log(`| ${p.name} | ${p.x}, ${p.z} | ${p.hx} × ${p.hz}${p.rot ? ` (${p.rot} rad)` : ''} | ${p.h ? p.h + ' m' : '–'} | ${[p.overhead ? `spans the road: ${p.overhead.clear} m headroom` : '', p.note ?? ''].filter(Boolean).join('; ')} |`);
}
console.log('\n**Mesas and buttes** (terrain; top = absolute height)\n');
console.log('| Name | Centre x, z | Top half size x × z, rot | Top | Cliff | Talus reach | Shape p |');
console.log('|---|---|---|---|---|---|---|');
for (const m of MESAS) console.log(`| ${m.name} | ${m.x}, ${m.z} | ${m.rx} × ${m.rz}, ${m.rot} | ${m.top} m | ${m.cliff} m | ${m.talus} m | ${m.p ?? 3} |`);
