// Stats for the game's current routes (read-only import from the game repo).
import { ROUTES } from '/home/user/driftwing-gp/src/world/routes';
import { Track } from '/home/user/driftwing-gp/src/world/track';
import { stats, fmt } from './stats-lib';
for (const id of Object.keys(ROUTES)) {
  const t = new Track(ROUTES[id]());
  const d = ROUTES[id]();
  console.log(fmt(`${id} (${d.closed ? 'circuit' : 'sprint'}, width ${d.width ?? 13}, barrier ${d.barrier})`, stats(t as never)));
}
