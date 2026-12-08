// The dawn mist with the proposed fog-layer uniforms (dwFogLow, dwFogFall) against the default layer.
// usage: tsx mist.ts
import { GREECE, at } from './tints';
const layer = (y: number, low: number, fall: number) => 0.3 + (low - 0.3) * Math.exp(-Math.max(y - 2, 0) * fall);
const f = (D: number, d: number, y: number, low: number, fall: number) => 1 - Math.exp(-D * D * d * d * layer(y, low, fall));
const cases: [string, number, number, number, number][] = [
  // name, hour, distance, target y, weather fog
  ['bay surface at 150 m', 5.6, 150, 0, 0.75],
  ['bay surface at 300 m', 5.6, 300, 0, 0.75],
  ['bay surface at 600 m', 5.6, 600, 0, 0.75],
  ['old port -> hairpin 2 bench (60 m up), 400 m', 5.83, 400, 60, 0.75],
  ['old port -> Asprochori (100 m up), 700 m', 5.83, 700, 100, 0.75],
  ['rim (s 1800) -> Kato Poli quay (12 m), 1.3 km, t 0.6', 6.2, 1300, 12, 0.3],
  ['rim (s 1800) -> the Rock top (57 m), 1.3 km, t 0.6', 6.2, 1300, 57, 0.3],
  ['rim -> Temple of Helios (72 m), 1.2 km, t 0.6', 6.2, 1200, 72, 0.3],
];
console.log('case'.padEnd(56), 'default (1.25, 0.012) | mist layer (2.2, 0.04)');
for (const [n, h, d, y, w] of cases) {
  const D = at(GREECE, h, 'fogD') * (1 + w * 2.5);
  console.log(`${n.padEnd(56)} D ${D.toFixed(5)}  ${f(D, d, y, 1.25, 0.012).toFixed(2)}   |   ${f(D, d, y, 2.2, 0.04).toFixed(2)}`);
}
for (const y of [0, 10, 25, 50, 100]) console.log(`layer at y ${y}: default ${layer(y, 1.25, 0.012).toFixed(2)}, mist ${layer(y, 2.2, 0.04).toFixed(2)}`);
