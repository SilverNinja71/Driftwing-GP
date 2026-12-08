import { lumbre, abanico, celosia, gnomon, gemelas } from './towers';
import { dump, Kit } from './helpers';
import { madridHeight } from '../sim/madridTerrain';
import { terrain, road, sprint, circuit } from './context';
const f = [[lumbre, 110, -1640, 0], [abanico, -115, -1600, 0], [celosia, 125, -1760, 0.3], [gnomon, -120, -1780, 0]] as const;
const all: Kit[] = [];
for (const lod of [0, 1]) {
  let tot = 0; const per: string[] = [];
  for (const [fn, x, z, yaw] of f) { const k = fn(lod).place(x, madridHeight(x, z), z, yaw); tot += k.tris(); per.push(`${k.name} ${k.tris()} ${JSON.stringify(k.byMat())} top ${k.bbox().max.y.toFixed(0)}`); if (lod === 0) all.push(k); }
  const g = gemelas(lod).place(0, madridHeight(0, -1527), -1527); tot += g.tris(); per.push(`${g.name} ${g.tris()} ${JSON.stringify(g.byMat())} top ${g.bbox().max.y.toFixed(0)} bridge underside ${(g.bbox().max.y).toFixed(0)}`); if (lod === 0) all.push(g);
  console.log(`LOD${lod} total ${tot}\n  ` + per.join('\n  '));
}
const ter = terrain(-400, -1900, 400, -1300, 8, (x, y) => (Math.abs(x) < 160 ? '#c8bca8' : '#b9ad96'));
dump('out/towers', [...all, ter, road(sprint, 0, 400), road(circuit, 400, 1100)]);
