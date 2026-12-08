import { ROUTES } from '/home/user/driftwing-gp/src/world/routes';
import { Track } from '/home/user/driftwing-gp/src/world/track';
import { stats } from './stats-lib';
const out: unknown[] = [];
for (const id of Object.keys(ROUTES)) {
  const t = new Track(ROUTES[id]());
  const s = stats(t as never);
  out.push(s);
  const { cornerList, ...rest } = s;
  console.log(JSON.stringify(rest));
  console.log('  corners (start m, min radius m, turn deg, AI min km/h):', cornerList.map((c) => `${c.at}:${c.r}/${c.turnDeg}/${c.vmin}`).join(' '));
}
