// The wash floor between the Washout Trestle and the Bends: position, heading, radius, grade and AI speed.
import { Track } from './track';
import { sundownRun } from './wwRoutes';
const t = new Track(sundownRun({ from: 1758, to: 1966 }, { from: 1114, to: 1634 }));
const compass = (dx: number, dz: number) => ((Math.atan2(dx, -dz) * 180) / Math.PI + 360) % 360;
for (let s = 880; s <= 1120; s += 10) {
  const i = Math.round(s / t.ds), n = t.idx(i + 1);
  console.log(`s ${s} (${t.x[i].toFixed(1)}, ${t.z[i].toFixed(1)}) y ${t.y[i].toFixed(1)} hdg ${compass(t.x[n] - t.x[i], t.z[n] - t.z[i]).toFixed(1)} R ${(1 / Math.max(1e-6, Math.abs(t.curv[i]))).toFixed(0)} grade ${(t.grade[i] * 100).toFixed(1)}% AI ${(t.speed[i] * 3.6).toFixed(0)} km/h halfW ${t.halfW[i].toFixed(1)}`);
}
