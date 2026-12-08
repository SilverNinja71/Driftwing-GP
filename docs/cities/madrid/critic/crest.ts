import { MADRID } from './madridTerrain';
import { Track } from './src/world/track';
import { finalPaseo } from './final';
MADRID.underpass.ramp = 130;
const t = new Track(finalPaseo());
const sAtZ = (z: number) => t.sAt(t.nearestGlobal(0, z));
for (const z of [-762, -730, -715, -600, -500, -385, -370, -300]) console.log(`z ${z}: s ${sAtZ(z).toFixed(0)} y ${t.y[t.nearestGlobal(0, z)].toFixed(2)}`);
// vertical curvature (1/m) over 10 m windows between z -800 and -250: the sharpest crest and dip
let crest = 0, crestS = 0, dip = 0, dipS = 0;
const w = 5;
for (let i = t.nearestGlobal(0, -800); i < t.nearestGlobal(0, -250); i++) {
  const k = (t.grade[i + w] - t.grade[i - w]) / (2 * w * t.ds);
  if (k < crest) { crest = k; crestS = t.sAt(i); }
  if (k > dip) { dip = k; dipS = t.sAt(i); }
}
console.log(`sharpest crest ${(1 / -crest).toFixed(0)} m radius at s ${crestS}; sharpest dip ${(1 / dip).toFixed(0)} m radius at s ${dipS}`);
// lift-off speed on a crest of radius R: v = sqrt(g R)
console.log(`lift-off speed at that crest ${Math.sqrt(9.81 / -crest).toFixed(1)} m/s; profile speed there ${(t as any).speed ? '' : ''}`);
let c2 = 0, c2s = 0;
for (let i = Math.round(1560 / t.ds); i < Math.round(1700 / t.ds); i++) { const k = (t.grade[i + w] - t.grade[i - w]) / (2 * w * t.ds); if (k < c2) { c2 = k; c2s = t.sAt(i); } }
const vi = Math.round(c2s / t.ds);
console.log(`exit crest ${(1 / -c2).toFixed(0)} m radius at s ${c2s}: lift-off ${Math.sqrt(9.81 / -c2).toFixed(1)} m/s vs profile ${t.speed[vi].toFixed(1)} m/s; at s 1250 profile ${t.speed[625].toFixed(1)} m/s`);
