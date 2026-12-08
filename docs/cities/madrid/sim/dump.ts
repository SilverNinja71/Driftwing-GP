import { writeFileSync } from 'node:fs';
import { H } from './src/world/heightHook';
import { Track } from './src/world/track';
import { madridHeight, bluffToeX, bluffTopX, riverX, MADRID } from './madridTerrain';
import * as R from './madridRoutes';
H.fn = madridHeight;
const out: any = {};
for (const [k, f] of [['sprint', R.paseoDorado], ['circuit', R.anilloCaldera]] as const) {
  const t = new Track(f());
  const pts: number[][] = [];
  for (let i = 0; i < t.n; i += 2) pts.push([+t.x[i].toFixed(1), +t.z[i].toFixed(1), +t.halfW[i].toFixed(2), +t.y[i].toFixed(1)]);
  out[k] = { pts, raceEnd: t.raceEnd, start: t.startIndex, finish: t.finishIndex, cps: t.checkpoints.map((c) => [t.x[c], t.z[c]]) };
}
const zs: number[][] = [];
for (let z = -2000; z <= 1400; z += 20) zs.push([z, bluffToeX(z), bluffTopX(z), riverX(z)]);
out.bluff = zs;
// a coarse height grid for shading
const grid: number[][] = [];
for (let z = -2000; z <= 1400; z += 20) { const row: number[] = []; for (let x = -2200; x <= 800; x += 20) row.push(+madridHeight(x, z).toFixed(1)); grid.push(row); }
out.grid = { x0: -2200, z0: -2000, step: 20, rows: grid };
writeFileSync('../map.json', JSON.stringify(out));
