import { naturalHeight } from './romeRegion';
const pts = process.argv.slice(2).map((s) => s.split(',').map(Number));
for (const [x, z] of pts) console.log(x, z, naturalHeight(x, z).toFixed(2));
