// print s, y, speed and radius at world points on the built route: npx tsx sprobe.ts id x,z x,z ...
import { Track } from './romeTrack';
import { ROME_ROUTES, C } from './romeRoutes';
const id = process.argv[2];
const t = new Track(ROME_ROUTES[id]());
for (const a of process.argv.slice(3)) {
  let x: number, z: number;
  if (a.startsWith('C')) { const p = C(Number(a.slice(1))); x = p.x; z = p.z; } else [x, z] = a.split(',').map(Number);
  const i = t.nearestGlobal(x, z);
  console.log(`${a}: s ${(i * t.ds).toFixed(0)} (${t.x[i].toFixed(1)}, ${t.z[i].toFixed(1)}) y ${t.y[i].toFixed(1)} v ${(t.speed[i] * 3.6).toFixed(0)} km/h r ${(1 / Math.max(1e-6, Math.abs(t.curv[i]))).toFixed(0)} hw ${t.halfW[i].toFixed(1)}`);
}
