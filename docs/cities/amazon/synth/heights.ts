// Prints the terrain height (naturalHeight) and zone at the points CITY.md section 4.2 pins.
import { naturalHeight, zoneAt } from '../sim/src/world/amazon';
const P: [string, number, number][] = [
  ['mother tree', 78, -508], ['sun terrace', 290, -345], ['turnstile', -565, -42], ['jaguar N', 476.8, -199.8],
  ['jaguar S', 471.2, -168.2], ['falls curtain foot side (150,-472)', 150, -472], ['falls top (150,-480)', 150, -480],
  ['start west (70,478)', 70, 478], ['east stilt (108,540)', 108, 540], ['finish beach (1295,384)', 1295, 384],
  ['forest edge (1295,345)', 1295, 345], ['leap east rim (230,-398)', 230, -398], ['lagoon platform (-235,518)', -235, 518],
  ['caiman sandbar (-360,108)', -360, 108], ['lagoon centre', -235, 575], ['gorge pool (150,-430)', 150, -430],
  ['brink anchor W', 123.4, -505], ['brink anchor E', 171.1, -473.6], ['tepui E', 520, -2900], ['tepui W', -1450, -2650],
  ['flooded hummock probe', -300, 540], ['river mid (600,700)', 600, 700],
];
for (const [n, x, z] of P) console.log(n.padEnd(36), naturalHeight(x, z).toFixed(2), zoneAt(x, z));
