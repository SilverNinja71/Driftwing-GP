// Verify the Amazon routes: the same stats as the coast routes, the wing gate rules from
// tests/routes.test.ts, bridge spans (with the drop under them) and the open (no-barrier) stretches.
(globalThis as any).__CITY = 'amazon';
import { Track, GLIDE } from './src/world/track';
import { stats, fmt } from './stats';
import { sprint, circuit } from './routesAmazon';
import { naturalHeight } from './src/world/amazon';

export function report(t: Track, id: string) {
  console.log(fmt(stats(t, id)));
  for (const g of t.gates) {
    const road = t.forward(g.launch, g.land) * t.ds;
    const ok = road > g.span * 1.15 && g.span > 120 && g.span < 230 && g.apex <= GLIDE.maxApex && t.forward(g.kickFrom, g.launch) > 0 && !t.inShortcut(t.startIndex) && t.checkpoints.every((c) => !t.inShortcut(c));
    const lipH = t.headingAt ? 0 : 0;
    const roadHdg = Math.atan2(t.tx[g.launch], t.tz[g.launch]);
    let herr = Math.abs(roadHdg - g.bearing); if (herr > Math.PI) herr = 2 * Math.PI - herr;
    console.log(`  gate @${(g.launch * t.ds).toFixed(0)} m -> @${(g.land * t.ds).toFixed(0)} m: span ${g.span.toFixed(0)} m, road around ${road.toFixed(0)} m (x${(road / g.span).toFixed(2)}), apex ${g.apex.toFixed(1)} m, lip y ${g.start[1].toFixed(1)} -> target y ${g.target[1].toFixed(1)}, side ${g.side}, heading error ${(herr * 57.3).toFixed(1)} deg, ${ok ? 'PASSES the route tests' : 'FAILS'}`);
  }
  // bridge runs
  const runs: { a: number; b: number }[] = [];
  for (let i = 0; i < t.n; i++) if (t.bridge[i]) { if (runs.length && runs[runs.length - 1].b === i - 1) runs[runs.length - 1].b = i; else runs.push({ a: i, b: i }); }
  for (const r of runs) {
    let drop = 0, minAbove = Infinity;
    for (let i = r.a; i <= r.b; i++) { const d = t.y[i] - naturalHeight(t.x[i], t.z[i]); drop = Math.max(drop, d); }
    let water = 0; for (let i = r.a; i <= r.b; i++) if (naturalHeight(t.x[i], t.z[i]) < 0) water += t.ds;
    console.log(`  bridge ${(r.a * t.ds).toFixed(0)}-${(r.b * t.ds).toFixed(0)} m (${((r.b - r.a + 1) * t.ds).toFixed(0)} m) at (${t.x[r.a].toFixed(0)},${t.z[r.a].toFixed(0)})->(${t.x[r.b].toFixed(0)},${t.z[r.b].toFixed(0)}), deck y ${t.y[r.a].toFixed(1)}..${t.y[r.b].toFixed(1)}, max drop under it ${drop.toFixed(1)} m${water ? `, over water ${water.toFixed(0)} m` : ''}`);
  }
  // open stretches
  const zones = (t.def.barrierZones ?? []).filter((z) => z.kind === 'none');
  for (const z of zones) console.log(`  no barrier ${z.from}-${z.to} m (${z.to - z.from} m)`);
}

if (process.argv[1]?.endsWith('verify.ts')) {
  report(new Track(sprint()), 'sumauma');
  try { report(new Track(circuit()), 'varzea'); } catch (e) { console.log('circuit:', (e as Error).message); }
}
