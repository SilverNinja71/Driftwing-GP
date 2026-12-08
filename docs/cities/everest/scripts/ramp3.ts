// Candidate third ramp on the circuit's diagonal after the Snout Hairpin, and the s of every ramp
// and ring on both Tracks (the Track's own s).
import { tracks } from './place';
import { naturalHeight, TARN } from './everestTerrain';
const C = tracks.basecamp, W = tracks.windhorse;
const hdg = (T: any, i: number) => Math.round((Math.atan2(T.tx[i], -T.tz[i]) * 180) / Math.PI + 360) % 360;
for (const s of [600, 610, 620, 630, 650, 700, 730, 760, 800]) {
  const i = Math.round(s / C.ds);
  const tarnR = Math.hypot((C.x[i] - TARN.x) / TARN.rx, (C.z[i] - TARN.z) / TARN.rz);
  console.log(`circuit s ${s}: (${C.x[i].toFixed(1)}, ${C.y[i].toFixed(1)}, ${C.z[i].toFixed(1)}) bearing ${hdg(C, i)} curv ${(C.curv[i] * 1000).toFixed(1)}/km ground ${naturalHeight(C.x[i], C.z[i]).toFixed(1)} tarn r ${tarnR.toFixed(2)}`);
}
for (const [name, x, z] of [['Moraine Kicker', 197.5, -1152.9], ['Kicker Ring', 197.5, -1194.9], ['Serac Kicker', 171.3, -1372.9]] as [string, number, number][]) {
  const iw = W.nearestGlobal(x, z), ic = C.nearestGlobal(x, z);
  console.log(`${name}: sprint s ${(iw * W.ds).toFixed(0)} (bearing ${hdg(W, iw)}), circuit s ${(ic * C.ds).toFixed(0)} (bearing ${hdg(C, ic)}, ${Math.hypot(C.x[ic] - x, C.z[ic] - z).toFixed(1)} m off)`);
}
console.log(`windhorse: startIndex s ${(W.startIndex * W.ds).toFixed(0)}, finish s ${(W.finishIndex * W.ds).toFixed(0)}, raceEnd s ${(W.raceEnd * W.ds).toFixed(0)}, n s ${((W.n - 1) * W.ds).toFixed(0)}`);
console.log(`basecamp: length ${C.length.toFixed(0)}`);
