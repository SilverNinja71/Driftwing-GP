// Rome's ramps and rings against the gameplay contract (placements.ts): valid kicker spots, the
// proposed sites' problems, flight zones, ring positions, and lip speeds and clock times.
// Usage (from the game repo, read-only): npx tsx <this file> [ramps json per route]
import { Track } from '../scripts/romeTrack';
import { ROME_ROUTES } from '../scripts/romeRoutes';
import { validateRamps, rampSpots, validateRings, resolveRings, nominalFlight, rampFlightZones, RAMP } from '/tmp/claude-0/s/739445758018/scratchpad/gameplay/cc/src/world/placements';

type Ramp = { s: number; kind: 'kicker' | 'crest'; flight?: number; len?: number; h?: number; style?: string };
type Ring = Record<string, number>;
const PLAN: Record<string, { ramps: Ramp[]; rings: Ring[] }> = JSON.parse(process.argv[2] ?? '{}');

for (const id of ['rome-anello', 'rome-trionfi']) {
  const def: any = ROME_ROUTES[id]();
  const plan = PLAN[id] ?? { ramps: [], rings: [] };
  def.ramps = plan.ramps; def.rings = plan.rings;
  const t: any = new Track(def);
  const s0 = t.sAt(t.startIndex), raceLen = t.closed ? t.n * t.ds : t.sAt(t.finishIndex) - s0;
  console.log(`\n== ${id}: start s ${s0.toFixed(0)}, finish s ${t.closed ? '-' : t.sAt(t.finishIndex).toFixed(0)}, race ${raceLen.toFixed(0)} m, gates ${t.gates.map((g: any) => `kick ${t.sAt(g.kickFrom).toFixed(0)} lip ${t.sAt(g.launch).toFixed(0)} land ${t.sAt(g.land).toFixed(0)} apex ${g.apex.toFixed(1)} span ${g.span.toFixed(0)}`).join('; ')}`);
  console.log('valid default-kicker lips:', rampSpots(t).map((r: any) => `${r.from.toFixed(0)}-${r.to.toFixed(0)}`).join(', '));
  // clock from a standing start (scripts/clock.ts), the road all the way
  const clock = (target: number) => {
    let s = s0, v = 0, time = 0;
    while (s < target && time < 200) {
      const i = t.idx(Math.round(s / t.ds));
      v = Math.min(v + 6 * (1 - v / 80) * 0.05, t.speed[i]);
      s += v * 0.05; time += 0.05;
    }
    return { time, v };
  };
  const kmh = (v: number) => (v * 3.6).toFixed(0);
  plan.ramps.forEach((r, k) => {
    const nf = nominalFlight(t, r as any);
    const c = clock(r.s);
    const prof = [-20, 0, 30, 60, 90, 110, 150, 200].map((d) => `${d}:${kmh(t.speed[t.idx(Math.round((r.s + d) / t.ds))])}`).join(' ');
    console.log(`ramp ${k} lip s ${r.s} (race m ${(t.closed ? r.s : r.s - s0).toFixed(0)}), flight ${r.flight ?? RAMP.flight}: start (${nf.start.map((v: number) => v.toFixed(1)).join(', ')}) target (${nf.target.map((v: number) => v.toFixed(1)).join(', ')}) apex ${nf.apex.toFixed(1)}; clock ${c.time.toFixed(1)} s at ${kmh(c.v)} km/h; profile km/h ${prof}`);
  });
  console.log('flight zones:', rampFlightZones(def).map((z: any) => `${z.from}-${z.to} (top ${z.top})`).join(', '));
  const rp = validateRamps(t);
  console.log('ramp problems:', rp.length ? '\n  ' + rp.join('\n  ') : 'none');
  resolveRings(t).forEach((p: any, k: number) => {
    if (!p) return console.log(`ring ${k}: unresolved`);
    const i = t.nearestGlobal(p.x, p.z);
    console.log(`ring ${k}: (${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}) yaw ${p.yaw.toFixed(3)} r ${p.r}; road s ${t.sAt(i).toFixed(0)} y ${t.y[i].toFixed(1)}: centre ${(p.y - t.y[i]).toFixed(1)} m up, bottom ${(p.y - p.r - t.y[i]).toFixed(1)} m, top ${(p.y + p.r - t.y[i]).toFixed(1)} m over the road`);
  });
  const rg = validateRings(t);
  console.log('ring problems:', rg.length ? '\n  ' + rg.join('\n  ') : 'none');
  // marks for the first 30 s and the set pieces
  const marks = id === 'rome-anello' ? [100, 200, 300, 396, 414, 680, 800, 1070, 1300, 1443, 1525, 1763, 2263, 2453, 2595, 2752, 2897, 3150] : [100, 200, 286, 300, 400, 500, 660, 780, 850, 998, 1149, 1286, 1968, 2235, 2876, 3030];
  console.log('clock:', marks.map((m) => { const c = clock(m); return `${m}:${c.time.toFixed(1)}s/${kmh(c.v)}`; }).join(' '));
}
