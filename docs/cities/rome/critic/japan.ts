// The same stats for Japan's live routes, for comparison (read-only import from the game).
import { Track } from '/home/user/driftwing-gp/src/world/track';
import { japan } from '/home/user/driftwing-gp/src/cities/japan/index';
for (const mk of Object.values(japan.routes as any) as any[]) { const def = mk();
  const t: any = new Track(def);
  const ds = t.ds, s0 = t.sAt ? t.sAt(t.startIndex) : 0;
  const raceLen = t.closed ? t.n * ds : t.sAt(t.finishIndex) - s0;
  let minR = 1e9, maxG = 0; const slow: string[] = [];
  for (let i = 0; i <= t.raceEnd; i++) { minR = Math.min(minR, 1 / Math.max(1e-6, Math.abs(t.curv[i]))); maxG = Math.max(maxG, Math.abs(t.grade[i])); }
  for (let a = 0; a < raceLen; a += 150) { let mv = 1e9, ms = 0; for (let q = a; q < Math.min(raceLen, a + 150); q += ds) { const i = t.idx(Math.round((s0 + q) / ds)); if (t.speed[i] < mv) { mv = t.speed[i]; ms = s0 + q; } } if (mv * 3.6 < 110) slow.push(`${ms.toFixed(0)}:${(mv * 3.6).toFixed(0)}`); }
  let s = s0, v = 0, time = 0; while (s < s0 + raceLen && time < 400) { const i = t.idx(Math.round(s / ds)); v = Math.min(v + 6 * (1 - v / 80) * 0.05, t.speed[i]); s += v * 0.05; time += 0.05; }
  for (const g of t.gates) console.log(`  ${def.id} gate span ${g.span.toFixed(0)} apex ${g.apex.toFixed(1)}`); console.log(`${def.id}: race ${raceLen.toFixed(0)} m, clock ${time.toFixed(1)} s, min radius ${minR.toFixed(1)}, max grade ${(maxG * 100).toFixed(1)} %, gates ${t.gates.length}, corners <110: ${slow.join(' ')}`);
}
