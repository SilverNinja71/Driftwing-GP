// What one valley-shade update costs: the march toward the sun (about 300 height samples).
import { naturalHeight } from '../scripts/everestTerrain';
let s = 0; const t0 = performance.now();
for (let i = 0; i < 100000; i++) s += naturalHeight(100 + (i % 977) * 3.1, -1000 - (i % 1931) * 2.3);
const per = (performance.now() - t0) / 100000;
console.log(`naturalHeight: ${(per * 1000).toFixed(2)} us per call; one 300-sample march: ${(per * 300).toFixed(3)} ms (checksum ${s.toFixed(0)})`);
