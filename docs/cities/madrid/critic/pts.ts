import { MADRID } from './madridTerrain';
import { finalPaseo } from './final';
MADRID.underpass.ramp = 130;
const p = finalPaseo();
const f = (v: number) => Number.isInteger(v) ? String(v) : String(+v.toFixed(1));
const items = p.points.map((q: any) => `[${f(q.x)},${f(q.z)}${q.y !== undefined ? ',' + f(q.y) : ''}]`);
let line = '  ', out: string[] = [];
for (const it of items) { if ((line + it + ',').length > 118) { out.push(line); line = '  '; } line += it + ','; }
out.push(line);
console.log(out.join('\n'));
console.log('count', items.length, 'runoff', JSON.stringify(p.runoff), 'closure', JSON.stringify(p.closure));
