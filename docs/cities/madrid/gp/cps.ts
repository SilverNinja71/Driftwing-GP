import { H } from '../sim/src/world/heightHook';
import { madridHeight } from '../sim/madridTerrain';
H.fn = madridHeight;
import { Track } from '../sim/src/world/track';
import * as R from '../sim/madridRoutes';
for (const t of [new Track(R.paseoDorado()), new Track(R.anilloCaldera())]) {
  const cps: number[] = (t as any).checkpoints ?? (t as any).cps ?? [];
  console.log(t.def.id ?? '', 'checkpoints s:', cps.map((i: number) => (i * t.ds).toFixed(0)).join(', '));
}
