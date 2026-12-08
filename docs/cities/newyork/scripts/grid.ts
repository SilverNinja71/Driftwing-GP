// Export the New York land as a grid (height and zone) for the map renderer.
import { writeFileSync } from 'node:fs';
import { nyNaturalHeight, nyZoneAt, EL, GRANITE } from './nycLand';
import { PLACES } from './nycPlaces';
const X0 = -1950, X1 = 1650, Z0 = -1950, Z1 = 1400, STEP = 10;
const zones = ['river', 'wharf', 'heights', 'brooklyn', 'civic', 'lumen', 'midtown', 'downtown', 'manhattan', 'cliffs', 'farshore'];
const h: number[] = [], zn: number[] = [];
for (let z = Z0; z <= Z1; z += STEP) for (let x = X0; x <= X1; x += STEP) { h.push(+nyNaturalHeight(x, z).toFixed(1)); zn.push(zones.indexOf(nyZoneAt(x, z))); }
writeFileSync('/tmp/claude-0/s/739445758018/scratchpad/cities/newyork/out/ny-grid.json', JSON.stringify({ X0, X1, Z0, Z1, STEP, nx: (X1 - X0) / STEP + 1, nz: (Z1 - Z0) / STEP + 1, h, zn, zones, EL, GRANITE, PLACES }));
{
  const X0 = -4600, X1 = 3600, Z0 = -4400, Z1 = 5400, STEP = 40;
  const h: number[] = [], zn: number[] = [];
  for (let z = Z0; z <= Z1; z += STEP) for (let x = X0; x <= X1; x += STEP) { h.push(+nyNaturalHeight(x, z).toFixed(1)); zn.push(zones.indexOf(nyZoneAt(x, z))); }
  writeFileSync('/tmp/claude-0/s/739445758018/scratchpad/cities/newyork/out/ny-world.json', JSON.stringify({ X0, X1, Z0, Z1, STEP, nx: (X1 - X0) / STEP + 1, nz: (Z1 - Z0) / STEP + 1, h, zn, zones }));
}
console.log('grid ok');
