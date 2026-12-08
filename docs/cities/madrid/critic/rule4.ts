import { MADRID } from './madridTerrain';
import { Track } from './src/world/track';
import { finalPaseo } from './final';
MADRID.underpass.ramp = 130;
const t = new Track(finalPaseo());
let m = 1e9, ms = 0;
for (let s = 270; s <= 380; s += 2) { const v = t.speed[Math.round(s / t.ds)]; if (v < m) { m = v; ms = s; } }
console.log(`min profile ${m.toFixed(2)} m/s at s ${ms}; v0 ${Math.sqrt(10 * 234).toFixed(2)}; need >= ${(Math.sqrt(10 * 234) - 2).toFixed(2)}`);
