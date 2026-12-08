// Stats for the five current coast routes (the comparison baseline).
import { ROUTES } from '/home/user/driftwing-gp/src/world/routes.ts';
import { Track } from '/home/user/driftwing-gp/src/world/track.ts';
import { stats, fmt } from './trackstats.ts';

for (const id of Object.keys(ROUTES)) {
  const t = new Track(ROUTES[id]());
  const s = stats(t);
  console.log(fmt(s));
  const cr = s.crests.filter((c) => c.vTakeoff < 60).map((c) => `${c.s.toFixed(0)}m R${c.R.toFixed(0)} take-off ${(c.vTakeoff * 3.6).toFixed(0)} km/h (AI ${(c.vProfile * 3.6).toFixed(0)})`);
  if (cr.length) console.log('    crests:', cr.join('; '));
  console.log('    width param', t.def.width ?? 13, 'barrier', t.def.barrier, 'gates', t.gates.map((g) => `span ${g.span.toFixed(0)} m, apex ${g.apex.toFixed(1)}, dy ${(g.target[1] - g.start[1]).toFixed(1)}`).join('; '));
}
