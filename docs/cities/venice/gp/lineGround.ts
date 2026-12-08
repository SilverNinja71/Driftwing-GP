// Scratch: what lies under the Volo's line near its end (water, quay, asphalt), for the dive window.
import { Track } from './src/world/track';
import { laguna } from './src/world/vroutes';
import { naturalHeight, isWater } from './src/world/veniceRegion';
import { glideShape } from './src/world/track';
const t = new Track(laguna());
const g = t.gates[0];
const hit: any = {};
for (let u = 0.70; u <= 1.0001; u += 0.02) {
  const x = g.start[0] + (g.target[0] - g.start[0]) * u, z = g.start[2] + (g.target[2] - g.start[2]) * u;
  const y = g.start[1] + (g.target[1] - g.start[1]) * u + g.apex * glideShape(u);
  const gr = t.ground(x, z, g.land, hit);
  console.log(`u ${u.toFixed(2)} (${x.toFixed(1)}, ${z.toFixed(1)}) line y ${y.toFixed(1)}  natural ${naturalHeight(x, z).toFixed(1)} water ${isWater(x, z)}  ground y ${gr.y.toFixed(1)} ${gr.surface} onRoad ${gr.onRoad} lat ${gr.lat.toFixed(1)} halfW ${t.halfW[gr.index].toFixed(1)}`);
}
// the Molo's cross-section at x -230: from z 100 to 140
const row: string[] = [];
for (let z = 104; z <= 140; z += 2) row.push(`${z}:${naturalHeight(-230, z).toFixed(1)}${isWater(-230, z) ? 'w' : ''}`);
console.log('Molo cross-section at x -230 (z:natural height):', row.join(' '));
// the Zattere's cross-section at x -430
const row2: string[] = [];
for (let z = 176; z <= 212; z += 2) row2.push(`${z}:${naturalHeight(-430, z).toFixed(1)}${isWater(-430, z) ? 'w' : ''}`);
console.log('Zattere cross-section at x -430:', row2.join(' '));
