import { naturalHeight } from '../proto/land';
import { Track } from '../proto/track';
import { ROUTES } from '../proto/routes';
const row: string[] = [];
for (let z = 40; z >= -320; z -= 20) row.push(`${z}:${naturalHeight(-40, z).toFixed(1)}`);
console.log('natural x=-40:', row.join(' '));
const t = new Track(ROUTES['japan-gates']());
const out: string[] = [];
for (let s = 2000; s <= 2400; s += 20) { const i = Math.round(s / t.ds); out.push(`${s}:(${t.z[i].toFixed(0)}) y${t.y[i].toFixed(1)} g${t.terrainHeight(t.x[i], t.z[i]).toFixed(1)}`); }
console.log(out.join('\n'));
