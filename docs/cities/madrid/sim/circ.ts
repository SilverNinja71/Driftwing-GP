import { H } from './src/world/heightHook';
import { Track } from './src/world/track';
import { madridHeight } from './madridTerrain';
import * as R from './madridRoutes';
import { stats, print } from './stats';
H.fn = madridHeight;
for (const f of [R.paseoDorado, R.anilloCaldera]) { const d = f(); const t = new Track(d); print(stats(d.id, t)); }
