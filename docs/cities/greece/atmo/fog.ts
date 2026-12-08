// Fog on Greece's key sightlines, shared keys against Greece's, with the game's height fog
// (shaderChunks.ts): f = 1 - exp(-D^2 d^2 m), m = mix(0.3, 1.25, exp(-max(y - 2, 0) * 0.012)).
// Weather multiplies D by (1 + fog * 2.5 + rain * 1.6) (tod.ts). usage: tsx fog.ts
import { SHARED, GREECE, at } from './tints';

const m = (y: number) => 0.3 + 0.95 * Math.exp(-Math.max(y - 2, 0) * 0.012);
const fog = (D: number, d: number, y: number) => 1 - Math.exp(-D * D * d * d * m(y));
const lines: [string, number, number, number, number][] = [
  // name, hour, distance (m), target height (m), weather fog
  ['grid -> Temple of Helios (start, 18.68 h)', 18.68, 2062, 72, 0],
  ['grid -> Asprochori, the rim village (18.68 h)', 18.68, 1358, 100, 0],
  ['grid -> windmill row (18.68 h)', 18.68, 1126, 85, 0],
  ['grid -> Kameni (18.68 h)', 18.68, 2594, 30, 0],
  ['Icarus lip -> Temple of Helios (19.01 h)', 19.007, 426, 72, 0],
  ['Balcony -> Kato Poli quay (18.97 h)', 18.967, 1287, 12, 0],
  ['Balcony -> the Rock (18.97 h)', 18.967, 1300, 57, 0],
  ['far plane, sea, Medium (18.68 h)', 18.68, 3600, 0, 0],
  ['far plane, sea, Medium (noon 12.0 h)', 12.0, 3600, 0, 0],
  ['far plane, sea, Low (noon 12.0 h)', 12.0, 2600, 0, 0],
  ['far plane, hill 60 m, Medium (noon)', 12.0, 3600, 60, 0],
  ['Lykeion straight -> Parthenon (10.3 h)', 10.3, 450, 64, 0],
  ['grid -> Temple of Helios (10.3 h)', 10.3, 2062, 72, 0],
  ['dawn, MIST t=0: the bay at 300 m (5.6 h)', 5.6, 300, 0, 0.75],
  ['dawn, MIST t=0: the bay at 1 km (5.6 h)', 5.6, 1000, 0, 0.75],
  ['dawn, MIST t=0: old port -> Asprochori 700 m (5.8 h)', 5.8, 700, 100, 0.75],
  ['dawn, MIST t=0.6: rim -> Kato Poli 1.3 km (6.2 h)', 6.2, 1300, 12, 0.3],
  ['night: Lykeion straight -> floodlit Parthenon (21.5 h)', 21.5, 450, 64, 0],
  ['night: grid -> Temple of Helios (21.5 h)', 21.5, 2062, 72, 0],
];
console.log('sightline'.padEnd(54), 'D shared  fog  |  D Greece  fog');
for (const [name, h, d, y, w] of lines) {
  const k = 1 + w * 2.5;
  const ds = at(SHARED, h, 'fogD') * k, dg = at(GREECE, h, 'fogD') * k;
  console.log(`${name.padEnd(54)} ${ds.toFixed(5)} ${fog(ds, d, y).toFixed(2)} | ${dg.toFixed(5)} ${fog(dg, d, y).toFixed(2)}`);
}
// the fog a far plane needs to hide land at sea level to 90 %
for (const far of [2600, 3600, 4200, 5200]) console.log(`far ${far}: D for 90 % at sea level ${(Math.sqrt(Math.log(10) / 1.25) / far).toFixed(5)}, at 60 m ${(Math.sqrt(Math.log(10) / m(60)) / far).toFixed(5)}`);
