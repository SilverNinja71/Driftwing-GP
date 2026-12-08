import { H } from './src/world/heightHook';
import { Track } from './src/world/track';
import { madridHeight } from './madridTerrain';
import * as R from './madridRoutes';
H.fn = madridHeight;
const which = process.argv[2] === 'c' ? R.anilloCaldera() : R.paseoDorado();
const t = new Track(which);
for (const q of process.argv.slice(3)) { const [x, z] = q.split(',').map(Number); const i = t.nearestGlobal(x, z); console.log(`(${x},${z}) -> s=${(i * t.ds).toFixed(0)} x=${t.x[i].toFixed(1)} z=${t.z[i].toFixed(1)} y=${t.y[i].toFixed(1)} v=${(t.speed[i]*3.6).toFixed(0)}`); }
console.log('start', t.startIndex * t.ds, t.x[t.startIndex].toFixed(1), t.z[t.startIndex].toFixed(1), t.y[t.startIndex].toFixed(1), 'finish', t.finishIndex * t.ds, t.x[t.finishIndex].toFixed(1), t.z[t.finishIndex].toFixed(1), t.y[t.finishIndex].toFixed(1), 'raceEnd', t.raceEnd*t.ds, 'n', t.n);
console.log('checkpoints', t.checkpoints.map((c) => (c * t.ds).toFixed(0)).join(' '));
