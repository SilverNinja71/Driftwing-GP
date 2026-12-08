// Critic: where the engine builds bridges on the Wild West routes (track.bridge), for RouteDef.dressedSpans.
import { Track } from '/home/user/driftwing-gp/src/world/track';
import { sundown, goldspur } from './routes-real';
for (const [id, t] of [['sundown', new Track(sundown())], ['goldspur', new Track(goldspur())]] as const) {
  const spans: [number, number, number][] = [];
  let from = -1, maxH = 0;
  for (let i = 0; i < t.n; i++) {
    const g = t.def.land.height(t.x[i], t.z[i]);
    if (t.bridge[i]) { if (from < 0) { from = i; maxH = 0; } maxH = Math.max(maxH, t.y[i] - g); }
    else if (from >= 0) { spans.push([from * t.ds, i * t.ds, maxH]); from = -1; }
  }
  if (from >= 0) spans.push([from * t.ds, t.n * t.ds, maxH]);
  console.log(id, 'bridges (s from, to, highest deck above ground):', JSON.stringify(spans.map(([a, b, h]) => [Math.round(a), Math.round(b), +h.toFixed(1)])));
  const pillars = []; for (let i = 0; i < t.n; i += 12) if (t.bridge[i]) pillars.push(Math.round(i * t.ds));
  console.log('  engine pillar pairs at s:', JSON.stringify(pillars));
}
