import { MADRID } from './madridTerrain';
import { Track } from './src/world/track';
import { finalPaseo } from './final';
MADRID.underpass.ramp = 130;
const t = new Track(finalPaseo());
for (let s = 2940; s <= 3700; s += 20) {
  const i = Math.round(s / t.ds);
  const nat = t.def.land.height(t.x[i], t.z[i]);
  console.log(`s ${s} (${t.x[i].toFixed(0)}, ${t.z[i].toFixed(0)}) road ${t.y[i].toFixed(1)} land ${nat.toFixed(1)} grade ${(t.grade[i] * 100).toFixed(1)} ${t.bridge[i] ? 'BRIDGE' : ''}`);
}
// control point s values
for (const [x, z] of [[-902.7, -47.3], [-967.5, -0.4], [-1032.3, 46.5], [-1101.2, 96.3], [-1170.1, 146.2], [-1238.9, 196], [-1307.8, 245.8], [-1402, 313.9], [-1433, 374.7]]) {
  const i = t.nearestGlobal(x, z);
  console.log(`pt (${x}, ${z}) s ${t.sAt(i)} road ${t.y[i].toFixed(2)} land ${t.def.land.height(x, z).toFixed(2)}`);
}
