import { ROUTES } from '/home/user/driftwing-gp/src/world/routes';
import { Track } from '/home/user/driftwing-gp/src/world/track';
import { stats } from './statsLib';
for (const id of Object.keys(ROUTES)) {
  const t = new Track(ROUTES[id]());
  console.log(JSON.stringify(stats(t as any, id), null, 1));
}
