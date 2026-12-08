import { naturalHeight, inCanal, isWater } from './src/cities/venice/veniceRegion';
for (const [x, z] of [[-328, 40], [0, 250], [-656, -145], [-500, 100], [147, 90]]) console.log(x, z, naturalHeight(x, z), inCanal(x, z), isWater(x, z));
