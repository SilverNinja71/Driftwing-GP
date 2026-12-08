import { Track } from './track';
import { EVEREST_ROUTES } from './everestRoutes';
for (const [id, sp] of [['windhorse', 350], ['basecamp', 360]] as const) {
  const def: any = (EVEREST_ROUTES as any)[id]();
  def.checkpointSpacing = sp;
  const tr: any = new Track(def);
  console.log(id, sp, tr.checkpoints.map((k: number) => Math.round(k * tr.ds)).join(', '));
}
