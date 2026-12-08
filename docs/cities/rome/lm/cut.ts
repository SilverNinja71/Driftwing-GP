// How far the terrain rises through the Vittoriano's walkable top surfaces (world: x = local x, z = 162 + local z).
import { Track } from '../scripts/romeTrack';
import { ROME_ROUTES } from '../scripts/romeRoutes';
const tr = new Track(ROME_ROUTES['rome-anello']());
const VY = tr.y[tr.nearestGlobal(0, 92)];
const top = (x: number, z: number): [number, string] => {
  const ax = Math.abs(x);
  if (z < -58) return [1.4, 'forecourt'];
  if (z < -28) return ax < 22 ? [1.4 + 9.6 * (z + 58) / 30, 'main stair'] : [11, 'side blocks'];
  if (z < -14) return ax < 30 ? [11, 'altar terrace'] : ax < 42 ? [11 + 11 * (z + 28) / 14, 'lower flights'] : [22, 'side blocks'];
  if (z < 24) {
    if (ax < 24) return z < 14 ? [22, 'terrace two'] : [43, 'podium'];
    if (ax < 40) return [22 + 21 * (z + 14) / 38, 'upper flights'];
    return [43, 'basements'];
  }
  if (z < 40) return [43, 'podium'];
  return [62, 'museum'];
};
const worst: Record<string, [number, number, number]> = {};
for (let z = -66; z <= 66; z += 2) for (let x = -68; x <= 68; x += 2) {
  const g = tr.terrainHeight(x, 162 + z) - VY, [t, name] = top(x, z), d = g - t;
  if (!worst[name] || d > worst[name][0]) worst[name] = [d, x, z];
}
console.log('VY', VY.toFixed(2));
for (const [n, [d, x, z]] of Object.entries(worst)) console.log(n.padEnd(14), (d > 0 ? 'terrain above by ' : 'clear by ') + Math.abs(d).toFixed(1) + ' m', 'at local', x, z);
