// Track distances (m) of world points and of section ends, for zones, ramps and rings.
(globalThis as any).__CITY = 'amazon';
import { Track } from './src/world/track';
import { sprint, circuit, SPRINT, CIRCUIT } from './routesAmazon';
import { walk, deg } from './lib';
for (const [name, def, secs, x0, z0] of [['sprint', sprint(), SPRINT, 92, 560], ['circuit', circuit(), CIRCUIT, 92, 470]] as const) {
  const t = new Track(def);
  console.log(name, 'length', t.length.toFixed(0), 'start', (t.startIndex * t.ds).toFixed(0), 'finish', (t.finishIndex * t.ds).toFixed(0));
  let x = x0, z = z0, h = deg(-90), y: number | undefined;
  for (const s of secs) {
    const w = walk(x, z, h, s.legs, 15, y); ({ x, z, h } = w.end); y = w.end.y;
    const i = t.nearestGlobal(x, z);
    console.log(`  ${s.name.padEnd(34)} ends at ${(i * t.ds).toFixed(0)} m (${x.toFixed(0)}, ${z.toFixed(0)})`);
  }
}
