// Where key road-s values on the critic's Paseo fall in the world (for CITY.md's screenshot and test spots).
import { MADRID } from './madridTerrain';
import { Track } from './src/world/track';
import { finalPaseo } from './final';
MADRID.underpass.ramp = 130;
const t = new Track(finalPaseo());
const at = (s: number) => { const i = Math.round(s / t.ds); return `s ${s}: (${t.x[i].toFixed(1)}, ${t.y[i].toFixed(1)}, ${t.z[i].toFixed(1)}) grade ${(t.grade[i]*100).toFixed(1)} %`; };
for (const s of [36, 294, 322, 374, 384, 520, 1028, 1212, 1390, 1500, 1606, 1750, 2000, 2115, 2450, 2840, 2980, 3570, 4092]) console.log(at(s));
for (const z of [-762, -340, 0]) console.log(`z ${z}: s ${t.sAt(t.nearestGlobal(0, z)).toFixed(0)}`);
