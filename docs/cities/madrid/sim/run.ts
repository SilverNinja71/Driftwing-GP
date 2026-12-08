import { H } from './src/world/heightHook';
import { madridHeight, bluffTopX, bluffToeX, riverX } from './madridTerrain';
H.fn = madridHeight;
import { Track } from './src/world/track';
import { stats, print } from './stats';
import * as R from './madridRoutes';
const which = process.argv[2] ?? 'paseoDorado';
const def = (R as any)[which]();
const t = new Track(def);
print(stats(def.id, t));
const every = Number(process.argv[3] ?? 100);
for (let i = 0; i < t.n; i += Math.round(every / t.ds)) {
  console.log(`s=${(i * t.ds).toFixed(0).padStart(5)} x=${t.x[i].toFixed(0).padStart(6)} z=${t.z[i].toFixed(0).padStart(6)} y=${t.y[i].toFixed(1).padStart(6)} nat=${madridHeight(t.x[i], t.z[i]).toFixed(1).padStart(6)} g=${(t.grade[i] * 100).toFixed(1).padStart(5)}% R=${(1 / Math.max(1e-6, Math.abs(t.curv[i]))).toFixed(0).padStart(6)} v=${(t.speed[i] * 3.6).toFixed(0).padStart(4)} hd=${(Math.atan2(t.tx[i], -t.tz[i]) * 57.3 + 360) % 360 | 0}° br=${t.bridge[i]} top=${bluffTopX(t.z[i]).toFixed(0)} toe=${bluffToeX(t.z[i]).toFixed(0)} river=${riverX(t.z[i]).toFixed(0)}`);
}
