import { naturalHeight } from '../scripts/wwTerrain';
const [x, z0, z1, st] = process.argv.slice(2).map(Number);
const out: string[] = [];
for (let z = z0; st > 0 ? z <= z1 : z >= z1; z += st) out.push(`${z}:${naturalHeight(x, z).toFixed(1)}`);
console.log(`x=${x}`, out.join(' '));
