// Scratch (GAMEPLAY.md): world positions for proposed crowd groups, photo spots and markers, from (route, s, lateral).
// Lateral convention: right = (-cos h, sin h) in (x, z), checked against the helipad and puja mast (side.ts).
import { Track } from '../scripts/track';
import { EVEREST_ROUTES } from '../scripts/everestRoutes';
import { naturalHeight } from '../scripts/everestTerrain';
const asks: [string, string, number, number][] = [
  ['windhorse', 'Serac crowd', 1462, 15],
  ['windhorse', 'Serac crowd L', 1462, -15],
  ['windhorse', 'Moraine lip', 1316, 0],
  ['windhorse', 'Serac lip', 1484, 0],
  ['windhorse', 'Serac land', 1574, 0],
  ['windhorse', 'ledge head apex', 3880, -6.2],
  ['windhorse', 'ledge s3698 left edge', 3698, -9],
  ['windhorse', 'ledge s3760 left edge', 3760, -9],
  ['windhorse', 'Cathedral S mid', 3470, 0],
  ['windhorse', 'arete mid', 4140, 0],
  ['windhorse', 'Stairs hairpin1', 2542, 0],
  ['windhorse', 'Pilgrims 300', 300, 0],
  ['windhorse', 'gate0 ahead 250', 1654, 0],
  ['windhorse', 'gate1 ahead 250', 3406, 0],
  ['basecamp', 'Snout crowd R', 580, 15],
  ['basecamp', 'Snout crowd L', 580, -15],
  ['basecamp', 'Snout lip', 600, 0],
  ['basecamp', 'Snout land', 670, 0],
  ['basecamp', 'tarn shore 1230', 1230, 0],
  ['basecamp', 'tarn shore 1230 R edge', 1230, 9],
  ['basecamp', 'hairpin apex', 420, 0],
];
const tr: Record<string, any> = {};
for (const [id, name, s, lat] of asks) {
  const t = tr[id] ??= new Track(EVEREST_ROUTES[id]()) as any;
  const i = Math.round(s / t.ds) % t.n;
  const p = t.pointAt(i);
  const h = p.heading;
  const x = p.x - Math.cos(h) * lat, z = p.z + Math.sin(h) * lat;
  const bearing = ((180 - (h * 180) / Math.PI) % 360 + 360) % 360;
  console.log(`${id} ${name.padEnd(24)} s ${s} lat ${lat}: (${x.toFixed(1)}, ${p.y.toFixed(1)}, ${z.toFixed(1)}) ground ${naturalHeight(x, z).toFixed(1)} road y ${p.y.toFixed(1)} bearing ${bearing.toFixed(0)} halfW ${t.halfW[i].toFixed(1)}`);
}
