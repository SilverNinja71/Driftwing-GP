import { naturalHeight, gorgeAt, RAILWAY } from '../scripts/wwTerrain';
const z = Number(process.argv[2] ?? -510);
const x0 = Number(process.argv[3] ?? -1560), x1 = Number(process.argv[4] ?? -1760), step = Number(process.argv[5] ?? 2);
const row: string[] = [];
for (let x = x0; step > 0 ? x <= x1 : x >= x1; x += step) row.push(`${x}:${naturalHeight(x, z).toFixed(1)}`);
console.log(`z ${z}:`, row.join(' '));
