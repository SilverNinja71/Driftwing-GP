// Are the fixed cypress groups on land? Run: cd /home/user/driftwing-gp && node_modules/.bin/tsx <this file>
import { isWater, naturalHeight } from '../sim/veniceRegion';
const pts: [string, number, number][] = [];
for (let z = -586; z >= -685; z -= 9) { pts.push(['avenue W', -2606, z]); pts.push(['avenue E', -2594, z]); }
for (let a = 0; a < 12; a++) pts.push(['faro ring', -2050 + 28 * Math.cos((a / 12) * 2 * Math.PI), -770 + 28 * Math.sin((a / 12) * 2 * Math.PI)]);
for (const [x, z] of [[-600, 495], [-607, 501], [-320, 488], [-313, 494], [230, 465], [220, 470]] as [number, number][]) pts.push(['city', x, z]);
const bad = pts.filter(([, x, z]) => isWater(x, z));
console.log(`${pts.length} points, ${bad.length} on water:`, bad.map(([n, x, z]) => `${n} (${x.toFixed(0)}, ${z.toFixed(0)}) h ${naturalHeight(x, z).toFixed(2)}`).join('; '));
