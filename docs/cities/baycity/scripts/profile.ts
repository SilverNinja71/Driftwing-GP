// Prints the road profile (proposed pipeline) between two distances, and where the player's car hits walls.
import { Track as TrackBay, TrackKnobs } from './trackBay.ts';
import { lanternCircuit, foglineSprint } from './bayRoutes.ts';
import { bayHeight } from './bayRegion.ts';
const [id, a, b, stepArg] = process.argv.slice(2);
const def = id === 'lantern' ? lanternCircuit() : foglineSprint();
TrackKnobs.on = true;
const t: any = new TrackBay(def);
const step = Number(stepArg ?? 10);
for (let s = Number(a); s <= Number(b); s += step) {
  const i = Math.round(s / t.ds);
  console.log(`${s.toString().padStart(5)} m (${t.x[i].toFixed(0)}, ${t.z[i].toFixed(0)}) y ${t.y[i].toFixed(1)} ground ${bayHeight(t.x[i], t.z[i]).toFixed(1)} grade ${(t.grade[i] * 100).toFixed(1)}% R ${(1 / Math.max(1e-6, Math.abs(t.curv[i]))).toFixed(0)} halfW ${t.halfW[i].toFixed(1)} AI ${(t.speed[i] * 3.6).toFixed(0)} ${t.bridge[i] ? 'BRIDGE' : ''}`);
}
