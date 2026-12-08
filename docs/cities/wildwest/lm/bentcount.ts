// How many bents the Sundown Trestle gets (x -1708..-1596, every 5 m), and their heights.
import { naturalHeight } from '../scripts/wwTerrain';
const cap = 150.5 - 1.3; const hs: number[] = [];
for (let x = -1708; x <= -1596 + 0.01; x += 5) { const h = cap - naturalHeight(x, -510) + 1.0; if (h >= 0.8) hs.push(+h.toFixed(1)); }
console.log(`${hs.length} bents; heights ${hs.join(' ')}; tallest ${Math.max(...hs)}`);
