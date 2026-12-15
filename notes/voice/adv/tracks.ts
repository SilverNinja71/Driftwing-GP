// Adversarial check: where each route's gates, ramps and drift zones sit relative to the start
// and finish (open routes), so a feature behind the grid or past the line counts for nothing.
import { ROUTES } from '/home/user/dw-wt/voice-count/src/world/routes.ts';
import { Track } from '/home/user/dw-wt/voice-count/src/world/track.ts';
import { rampWindows } from '/home/user/dw-wt/voice-count/src/game/flight.ts';
const only = process.argv.slice(2);
for (const rid of Object.keys(ROUTES)) {
  if (only.length && !only.includes(rid)) continue;
  const t0 = Date.now();
  const t: any = new Track(ROUTES[rid]());
  const ds = t.ds;
  const start = t.closed ? 0 : t.startIndex * ds, finish = t.closed ? t.n * ds : t.finishIndex * ds;
  const raceEnd = t.closed ? t.n * ds : (t.raceEnd ?? t.finishIndex) * ds;
  const gates = t.gates.map((g: any) => Math.round(g.launch * ds));
  const ramps = rampWindows(t).ramps.map((r: any) => `${r.kind}@${Math.round(r.s)}`);
  const zones = (t.zones ?? []).map((z: any) => `${z.name}:${z.from}-${z.to}`);
  console.log([rid, t.closed ? 'closed' : 'open', `n*ds=${Math.round(t.n * ds)}`, `start=${Math.round(start)}`, `finish=${Math.round(finish)}`, `raceEnd=${Math.round(raceEnd)}`, `gates=${gates.join(',')}`, `ramps=${ramps.join(',')}`, `zones=${zones.join(' | ')}`, `${Date.now() - t0}ms`].join('\t'));
}
