import { groundHeight, naturalHeight } from './terrain';
import { SKY_RIFT, CREVASSE } from '../scripts/everestShape';
const pts: [string, number, number][] = [['gompa', 64, 36], ['colonnade', 18, 36], ['village', -62, 30], ['kani', -26, -40], ['White Chorten', 27, -96], ['mani start', 19.5, -150], ['mani end', 19.5, -400], ['Chorten Corner', 32.5, -485.7], ['yak pasture', 150, -655], ['corral', 250, -700], ['base camp', 270, -985], ['puja', 232, -1075], ['helipad', 295, -1215], ['snout', -55, -1410], ['snout hairpin chorten', 147.5, -1374], ['pinnacles', 85, -1580], ['crevasse crowd', 196, -1697], ['ladder', 50, -1820], ['icefall', -40, -2230], ['hairpin1 chorten', 380, -2095], ['hairpin3 chorten', 380, -2326], ['portal', 219.9, -2484.3], ['sky crowd', 193.9, -2902.1], ['rift flags', 215, -2977], ['rift head chorten', 315.3, -2958.2], ['col darchor', 166, -3300], ['col crowd W', 100, -3290], ['col crowd E', 156, -3276], ['tarn crowd', -40, -1045], ['tarn cairns', -205, -820]];
for (const [n, x, z] of pts) console.log(n.padEnd(22), x, z, groundHeight(x, z).toFixed(1));
console.log('SKY_RIFT', JSON.stringify(SKY_RIFT));
console.log('CREVASSE', JSON.stringify(CREVASSE));
for (const x of [205, 210, 217, 225, 230]) { let s = ''; for (let z = -2930; z >= -3040; z -= 5) s += naturalHeight(x, z).toFixed(0) + ' '; console.log('x', x, s); }
