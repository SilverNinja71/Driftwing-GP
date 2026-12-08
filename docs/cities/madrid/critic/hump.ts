// The road's height and grade where R1's flights land (the rail bridge and its 0.8 m hump).
import { MADRID } from './madridTerrain';
import { Track } from './src/world/track';
import { finalPaseo } from './final';
MADRID.underpass.ramp = 130;
const t = new Track(finalPaseo());
const out: string[] = [];
for (let s = 330; s <= 430; s += 6) { const i = Math.round(s / t.ds); out.push(`${s}:${t.y[i].toFixed(2)}/${(t.grade[i] * 100).toFixed(1)}%${t.bridge?.[i] ? 'B' : ''}`); }
console.log(out.join('  '));
console.log('profile speed at s 270, 294, 360, 384, 450, 490:', [270, 294, 360, 384, 450, 490].map((s) => t.speed[Math.round(s / t.ds)].toFixed(1)).join(', '));
