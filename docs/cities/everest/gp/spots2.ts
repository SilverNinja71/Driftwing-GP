// Scratch (GAMEPLAY.md): find open tarn water near the Tarn Gate glide for a water-level camera; Moraine photo spot.
import { naturalHeight, biomeAt, TARN } from '../scripts/everestTerrain';
import { Track } from '../scripts/track';
import { EVEREST_ROUTES } from '../scripts/everestRoutes';
console.log('TARN', JSON.stringify(TARN));
const row: string[] = [];
for (let z = -1020; z <= -860; z += 20) {
  const cells: string[] = [];
  for (let x = -130; x <= -40; x += 15) { const g = naturalHeight(x, z); cells.push(`${x}:${g.toFixed(0)}${biomeAt(x, z, g) === 'tarn' ? 'W' : ''}`); }
  row.push(`z ${z}: ${cells.join(' ')}`);
}
console.log(row.join('\n'));
const t = new Track(EVEREST_ROUTES.windhorse()) as any, c = new Track(EVEREST_ROUTES.basecamp()) as any;
const at = (tr: any, s: number, lat: number) => { const i = Math.round(s / tr.ds) % tr.n; const p = tr.pointAt(i); return [p.x - Math.cos(p.heading) * lat, p.y, p.z + Math.sin(p.heading) * lat, tr.halfW[i]]; };
for (const [n, tr, s, lat] of [['Serac crowd', t, 1450, 24], ['Serac crowd 1440 R22', t, 1440, 22], ['base camp rail R', t, 1300, 20]] as [string, any, number, number][]) {
  const [x, y, z, hw] = at(tr, s, lat);
  let bestC = 1e9; for (let i = 0; i < c.n; i++) { const p = c.pointAt(i); bestC = Math.min(bestC, Math.hypot(p.x - x, p.z - z)); }
  console.log(`${n}: (${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)}) ground ${naturalHeight(x, z).toFixed(1)} halfW ${hw.toFixed(1)}; circuit road ${bestC.toFixed(1)} m away`);
}
