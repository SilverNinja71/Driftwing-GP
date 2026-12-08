(globalThis as any).__CITY = 'amazon'; (globalThis as any).__OPEN_EDGES = true;
import { Track } from '../sim/src/world/track';
import { sprint, circuit } from '../sim/routesAmazon';
for (const d of [sprint(), circuit()]) {
  const t = new Track(d); (t as any).computeWalls();
  for (const g of t.gates as any[]) console.log(d.id, 'gate side', g.side, 'latIn', g.latIn?.toFixed?.(2), 'latOut', g.latOut?.toFixed?.(2), 'kickFrom s', (g.kickFrom * t.ds), 'launch s', g.launch * t.ds, 'land s', g.land * t.ds, 'halfW at launch', t.halfW[g.launch].toFixed(2), 'speed profile at lip', (t.speed[g.launch] * 3.6).toFixed(0), 'km/h; 20 m after', (t.speed[t.idx(g.launch + 10)] * 3.6).toFixed(0));
}
