import { Track } from './track';
import { EVEREST_ROUTES } from './everestRoutes';
import { stats } from './stats';
for (const id of Object.keys(EVEREST_ROUTES)) {
  const t0 = Date.now();
  const tr = new Track(EVEREST_ROUTES[id]());
  console.log(JSON.stringify(stats(tr, id)), `${Date.now() - t0} ms`);
}
