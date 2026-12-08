// Writes both RouteDefs to ../routes.json and a compact point listing to ../points.txt.
import { writeFileSync } from 'node:fs';
import { EVEREST_ROUTES } from './everestRoutes';
const out: Record<string, unknown> = {};
let txt = '';
for (const id of Object.keys(EVEREST_ROUTES)) {
  const def = EVEREST_ROUTES[id]();
  out[id] = def;
  txt += `${id}: ${def.points.length} points (x, z, y)\n`;
  const rows: string[] = [];
  for (let i = 0; i < def.points.length; i += 6) rows.push(def.points.slice(i, i + 6).map((p) => `[${p.x}, ${p.z}, ${p.y}]`).join(', '));
  txt += rows.join(',\n') + '\n\n';
}
const dir = '/tmp/claude-0/s/739445758018/scratchpad/cities/everest';
writeFileSync(`${dir}/routes.json`, JSON.stringify(out, null, 1));
writeFileSync(`${dir}/points.txt`, txt);
console.log(txt.split('\n').filter((l) => l.endsWith('(x, z, y)')).join('\n'));
