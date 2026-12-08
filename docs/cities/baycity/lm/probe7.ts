import { bayHeight, bayBiome } from '../scripts/bayRegion.ts';
for (const [x, z] of [[20, -40], [20, -50], [20, -56], [18, -80], [18, -92], [60, -30], [-10, -30]]) console.log(x, z, bayHeight(x, z).toFixed(2), bayBiome(x, z));
