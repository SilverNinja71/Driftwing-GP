// Hydrangea Bends' centreline (s 2,100-2,650) with half-widths, and where x 236-241 / 359-364 meet the corridor + 4 m.
import { Track } from '/home/user/driftwing-gp/src/world/track.ts';
import { engineFields, lantern } from './bay.ts';
engineFields(true);
const t: any = new Track(lantern({ gradeBrake: false }));
let line = '';
for (let i = 0; i < t.n; i++) { const s = t.sAt(i); if (s >= 2100 && s <= 2650 && i % 5 === 0) line += `s ${s.toFixed(0)} (${t.x[i].toFixed(1)}, ${t.z[i].toFixed(1)}) hw ${t.halfW[i].toFixed(2)} y ${t.y[i].toFixed(1)}\n`; }
console.log(line);
// x extent of the corridor + 4 m between z -190 and -90
let minX = Infinity, maxX = -Infinity;
for (let i = 0; i < t.n; i++) { const s = t.sAt(i); if (s < 2192 || s > 2600) continue; const e = t.halfW[i] + t.shoulder + 4; minX = Math.min(minX, t.x[i] - e); maxX = Math.max(maxX, t.x[i] + e); }
console.log(`corridor + 4 m on the bends spans x ${minX.toFixed(1)} to ${maxX.toFixed(1)} (rough: centre +- (hw + 6.6))`);
engineFields(false);
