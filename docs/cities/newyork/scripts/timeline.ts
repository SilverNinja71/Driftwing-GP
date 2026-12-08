// First-race timeline for the Rainlight Run: a standing start on the ideal line, taking both glides.
// Approximation: acceleration a(v) = 7.5 (1 - v / 92) m/s^2, capped by the Track's speed profile;
// a glide flies its span at the lip speed (30..70 m/s, the glide physics range).
import { Track } from './nyTrack';
import { buildRainlight, buildLumen } from './nycRoutes';

for (const [id, b] of [['ny-rainlight', buildRainlight()], ['ny-lumen', buildLumen()]] as const) {
  const t = new Track(b.def);
  const marks = new Map<number, string>();
  let sp = 0;
  const pts = b.path.pts;
  for (let k = 0; k < pts.length; k++) {
    if (k > 0) sp += Math.hypot(pts[k].x - pts[k - 1].x, pts[k].z - pts[k - 1].z);
    if (!pts[k].tag) continue;
    const est = Math.round(sp / t.ds);
    let best = 0, bd = Infinity;
    for (let i = Math.max(0, est - 120); i <= Math.min(t.n - 1, est + 120); i++) { const d = (t.x[i] - pts[k].x) ** 2 + (t.z[i] - pts[k].z) ** 2; if (d < bd) { bd = d; best = i; } }
    marks.set(best, pts[k].tag!);
  }
  const start = t.closed ? t.n - 3 : t.startIndex - 1; // pole position
  let i = start, v = 0, time = 0;
  const out: string[] = [];
  const end = t.closed ? t.n - 1 : t.raceEnd;
  const gates = new Map(t.gates.map((g) => [g.launch, g]));
  let steps = 0;
  while (steps++ < 100000) {
    const ni = t.closed ? (i + 1) % t.n : i + 1;
    if (!t.closed && ni > end) break;
    const g = gates.get(i);
    if (g && v >= g.minSpeed) {
      const vg = Math.min(70, Math.max(30, v));
      const dt = g.span / vg;
      out.push(`${time.toFixed(1).padStart(6)} s  ${(v * 3.6).toFixed(0).padStart(3)} km/h  GLIDE ${g.span.toFixed(0)} m, ${dt.toFixed(1)} s`);
      time += dt; i = g.land; v = vg;
      if (t.closed && i < start && i > 10) { /* wrapped */ }
      continue;
    }
    const a = 7.5 * (1 - v / 92);
    // a car committed to a gate does not brake for the detour corner after the lip
    let vmax = t.speed[ni];
    for (const g of t.gates) { const d = t.forward(ni, g.launch); if (d >= 0 && d < 200 / t.ds) vmax = Math.max(vmax, 75); }
    const vn = Math.min(vmax, Math.sqrt(v * v + 2 * a * t.ds));
    time += t.ds / Math.max(0.5, (v + vn) / 2);
    v = vn; i = ni;
    if (marks.has(i)) out.push(`${time.toFixed(1).padStart(6)} s  ${(v * 3.6).toFixed(0).padStart(3)} km/h  ${String(Math.round(i * t.ds)).padStart(5)} m  ${marks.get(i)}`);
    if (t.closed && i === 0 && time > 10) { out.push(`${time.toFixed(1).padStart(6)} s  lap done (flying lap from the line: see the second lap)`); break; }
  }
  console.log(`## ${id}: standing start, ideal line, taking every glide`);
  console.log(out.join('\n'));
  console.log(`finish/lap at ${time.toFixed(1)} s\n`);
}
