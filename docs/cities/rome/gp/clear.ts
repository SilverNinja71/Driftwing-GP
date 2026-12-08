// Rule (e)-style clearances for the chosen ramps: each landmark over 10 m tall against each ramp's
// flight zone (road metres lip-15 .. lip+105, the whole asphalt): metres from the asphalt's edge.
// Also the car's height at the aqueduct for R1 at a range of lip speeds.
import { Track } from '../scripts/romeTrack';
import { ROME_ROUTES } from '../scripts/romeRoutes';
import { LANDMARKS, footprintDist } from '../scripts/romeLandmarks';
const PLAN: Record<string, number[]> = { 'rome-anello': [1323, 2263], 'rome-trionfi': [286, 660] };
for (const id of Object.keys(PLAN)) {
  const t: any = new Track(ROME_ROUTES[id]());
  for (const lip of PLAN[id]) {
    const rows: string[] = [];
    for (const lm of LANDMARKS as any[]) {
      if (lm.h <= 10) continue;
      let best = Infinity;
      for (let s = lip - 15; s <= lip + 105; s += t.ds) {
        const i = t.idx(Math.round(s / t.ds));
        best = Math.min(best, footprintDist(lm, t.x[i], t.z[i]) - t.halfW[i]);
      }
      if (best < 60) rows.push(`${lm.name} ${best.toFixed(1)} m`);
    }
    console.log(`${id} lip ${lip}: ${rows.join('; ') || 'nothing within 60 m'}`);
  }
}
// R1: height over the road where the flight passes the aqueduct (s 1383), D = clamp(90 v/35, 30, 90)
const t: any = new Track(ROME_ROUTES['rome-anello']());
const at = (s: number) => t.idx(Math.round(s / t.ds));
for (const v of [25, 28, 31, 34, 38, 42]) {
  const D = Math.min(90, Math.max(30, 90 * v / 35)), apex = Math.min(10, Math.max(4, 0.12 * D));
  const u = 60 / D, y0 = t.y[at(1323)] + 1.5, y1 = t.y[at(1323 + D)] + 0.3;
  const y = u <= 1 ? y0 + (y1 - y0) * u + apex * 16 * u * u * (1 - u) * (1 - u) : NaN;
  console.log(`R1 lip ${v} m/s (${(v * 3.6).toFixed(0)} km/h): flight ${D.toFixed(0)} m, ${(D / v).toFixed(1)} s; at the arch t ${u.toFixed(2)}, ${(y - t.y[at(1383)]).toFixed(1)} m over the road`);
}
