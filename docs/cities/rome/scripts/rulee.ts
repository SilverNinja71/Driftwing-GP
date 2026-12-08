// Rule (e) and the rings: every landmark over 10 m against every flight line (the gate's glide and
// the three ramp flights), in plan; and each ring's distance to the nearest landmark footprint.
import { LANDMARKS, footprintDist } from './romeLandmarks';
const flights: [string, [number, number], [number, number]][] = [
  ['gate', [522.5, 290.1], [714.9, 374.1]],
  ['R1', [440.0, 600.1], [440.0, 720.2]],
  ['R2', [256.6, 775.0], [133.0, 709.1]],
  ['R3', [-169.2, 569.2], [-169.0, 449.1]],
];
const rings: [string, number, number][] = [['A', 618.7, 332.1], ['B', 440.0, 660.1], ['C', 194.8, 742.0]];
for (const [name, a, b] of flights) {
  const res: [number, string][] = [];
  for (const lm of LANDMARKS) {
    let best = Infinity;
    for (let k = 0; k <= 200; k++) { const u = k / 200; best = Math.min(best, footprintDist(lm, a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u)); }
    res.push([best, `${lm.name} (${lm.h} m${lm.overhead ? ', overhead' : ''})`]);
  }
  res.sort((p, q) => p[0] - q[0]);
  console.log(`${name}: ` + res.slice(0, 4).map(([d, n]) => `${n} ${d.toFixed(1)} m`).join('; '));
}
for (const [n, x, z] of rings) {
  const res = LANDMARKS.map((lm) => [footprintDist(lm, x, z), lm.name] as [number, string]).sort((p, q) => p[0] - q[0]);
  console.log(`ring ${n}: ` + res.slice(0, 2).map(([d, m]) => `${m} ${d.toFixed(1)} m from its centre`).join('; '));
}
