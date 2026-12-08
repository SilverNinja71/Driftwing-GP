// Critic: could the Hollow be longer (to read as a log, not a ring)? The road through x -241…-300 on both routes.
import { readFileSync } from 'node:fs';
import { Track, type RouteDef } from '/home/user/driftwing-gp/src/world/track';
import { naturalHeight, zoneAt, plateauWaterAt } from '../sim/src/world/amazon';
const J = JSON.parse(readFileSync(new URL('../routes.json', import.meta.url), 'utf8'));
const land: any = { height: naturalHeight, biome: zoneAt, trees: () => 0.5, noise: () => 0, seaLevel: 0, waters: [], waterAt: plateauWaterAt, fine: () => false, ground: () => {} };
const base = (id: string, closed: boolean, bridgeAbove: number): RouteDef => ({ id, city: 'amazon', land, name: id, area: 'x', theme: 'x', closed, points: J.routes[id].points, width: 12.5, barrier: 'wood', bridgeAbove, minY: 1.5, wingGates: [] } as any);
for (const t of [new Track(base('amazon-canopy', false, 3.5)), new Track(base('amazon-varzea', true, 2))]) {
  const rows: string[] = [];
  for (let i = 0; i < t.n; i++) {
    if (t.x[i] > -225 || t.x[i] < -330 || Math.abs(t.z[i] - 115) > 25) continue;
    if (i % 4) continue;
    rows.push(`s ${t.sAt(i).toFixed(0)} x ${t.x[i].toFixed(1)} z ${t.z[i].toFixed(1)} y ${t.y[i].toFixed(2)} halfW ${t.halfW[i].toFixed(2)} r ${(1 / Math.max(1e-6, Math.abs(t.curv[i]))).toFixed(0)} heading ${(Math.atan2(t.tx[i], t.tz[i]) * 180 / Math.PI).toFixed(0)}`);
  }
  console.log((t as any).def?.id ?? '?'); rows.forEach((r) => console.log('  ' + r));
}
