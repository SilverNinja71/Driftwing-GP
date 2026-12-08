// Scratch (GAMEPLAY.md): ground under candidate replay and photo camera spots (water or land, height).
import { naturalHeight, isWater } from './src/world/veniceRegion';
const spots: [string, number, number][] = [
  ['low Riva s 220, 9 m right', 230, 130], ['Riva quay edge z 133', 230, 133],
  ['crane R2 north of bridge', -333, -120], ['crane R2 north 2', -345, -130], ['crane R2 south', -320, -20],
  ['canal at z -70 x -333', -333, -70], ['canal z -200', -380, -200],
  ['low causeway s 560 south 20 m', -2004, -677], ['low causeway s 560 north 25 m', -2006, -720], ['causeway road s 500', -2064, -692],
  ['Punta crowd spot', -412, 160], ['Molo crowd spot', -200, 108], ['R3 rio north', -660, -170], ['R3 rio', -690, -150],
];
for (const [n, x, z] of spots) console.log(`${n.padEnd(34)} (${x}, ${z}): ${isWater(x, z) ? 'water' : 'land'} h ${naturalHeight(x, z).toFixed(1)}`);
