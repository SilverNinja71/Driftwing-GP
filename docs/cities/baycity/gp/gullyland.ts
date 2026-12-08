// The end of the Headland Gully glide: ground against the line for the lateral offsets the contract's
// narrowing corridor allows, and the road's own lateral, to see what a late lean meets.
//   npx --prefix /home/user/driftwing-gp tsx gullyland.ts
import { Track as TrackBay, TrackKnobs, glideShape } from '../scripts/trackBay.ts';
import { foglineSprint, lanternCircuit } from '../scripts/bayRoutes.ts';
TrackKnobs.on = true;
for (const [name, t, k] of [['Headland Gully', new TrackBay(foglineSprint()) as any, 0], ['the Hollow', new TrackBay(foglineSprint()) as any, 1], ['the Reservoir', new TrackBay(lanternCircuit()) as any, 0]] as const) {
  const g = t.gates[k];
  const [x0, y0, z0] = g.start, [x1, y1, z1] = g.target;
  const L = Math.hypot(x1 - x0, z1 - z0), fx = (x1 - x0) / L, fz = (z1 - z0) / L;
  const roadH = Math.atan2(t.tx[g.land], t.tz[g.land]), lineH = Math.atan2(fx, fz);
  console.log(`\n${name}: line bearing vs road heading at the landing: ${(((lineH - roadH) * 180) / Math.PI).toFixed(1)} deg; halfW at land ${t.halfW[g.land].toFixed(2)}`);
  for (const tt of [0.85, 0.9, 0.94, 0.97, 0.99]) {
    const row: string[] = [];
    for (const lat of [-3.5, -2, 0, 2, 3.5]) {
      const x = x0 + (x1 - x0) * tt - fz * lat, z = z0 + (z1 - z0) * tt + fx * lat;
      const y = y0 + (y1 - y0) * tt + g.apex * glideShape(tt);
      const gh = t.ground(x, z, g.land);
      row.push(`${lat > 0 ? '+' : ''}${lat}: ${(y - gh.y).toFixed(1)} (${gh.onRoad ? 'road lat ' + gh.lat.toFixed(1) : gh.surface})`);
    }
    console.log(`  t ${tt}: ${row.join(' | ')}`);
  }
}
