// Open edges: the racing line's lateral offset and the speed profile where the river side has no barrier.
// Run: cd .../cities/newyork && TMPDIR=$PWD/.tmp /home/user/driftwing-gp/node_modules/.bin/tsx gp/edges.ts
import { Track } from '../scripts/nyTrack';
import { buildRainlight, buildLumen } from '../scripts/nycRoutes';
const R = new Track(buildRainlight().def), L = new Track(buildLumen().def);
const idx = (t: Track, s: number) => { const n = t.x.length, i = Math.round(s / t.ds); return t.closed ? ((i % n) + n) % n : Math.max(0, Math.min(n - 1, i)); };
for (const [name, t, a, b] of [['ny-rainlight Quay', R, 840, 1110], ['ny-lumen River Drive', L, 1400, 1700]] as const) {
  const row: string[] = [];
  for (let s = a; s <= b; s += 10) { const i = idx(t, s); row.push(`${s}: line ${t.lineOff[i].toFixed(1)} / halfW ${t.halfW[i].toFixed(1)} / ${(t.speed[i] * 3.6).toFixed(0)} km/h`); }
  console.log(`## ${name}\n${row.join('\n')}`);
}
// checkpoints of both routes
for (const [name, t] of [['ny-rainlight', R], ['ny-lumen', L]] as const) {
  const cps = (t as any).checkpoints as number[] | undefined;
  console.log(`${name} checkpoints (s):`, cps ? cps.map((i) => Math.round(i * t.ds)).join(', ') : 'n/a', ' length', (t.x.length * t.ds).toFixed(0));
}
