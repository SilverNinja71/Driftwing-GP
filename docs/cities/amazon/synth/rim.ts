// Terrain along the Leap's glide line (z -420) and beside the lip, to place the lip blocks on the rim.
import { naturalHeight, zoneAt } from '../sim/src/world/amazon';
const row = (z: number) => { const o: string[] = []; for (let x = 40; x <= 270; x += 10) o.push(`${x}:${naturalHeight(x, z).toFixed(0)}${zoneAt(x, z)[0]}`); return o.join(' '); };
for (const z of [-440, -432, -425, -420, -410, -400, -395]) console.log(z, row(z));
