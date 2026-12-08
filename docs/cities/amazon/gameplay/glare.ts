// Várzea Dawn glare: share of race time with the sun within 25° of the car's heading and 0-16° up,
// for several sunYaw values. Uses the pilot's speed profile through the track (lap about 55.3 s).
(globalThis as any).__CITY = 'amazon'; (globalThis as any).__OPEN_EDGES = true;
import { Track } from '../sim/src/world/track';
import { circuit } from '../sim/routesAmazon';
const t = new Track(circuit()); (t as any).computeWalls();
const from = Number(process.env.FROM ?? 5.2), to = Number(process.env.TO ?? 6.9), laps = Number(process.env.LAPS ?? 4);
// time per sample from the speed profile, scaled to a 55.3 s lap
const g = (t.gates as any[])[0];
const GLIDE_S = 6.0, GLIDE_COMPASS = 91.2; // 228 m at about 38 m/s, heading east
const dtS: number[] = []; let lap = GLIDE_S;
for (let i = 0; i < t.n; i++) { const skip = i > g.launch && i < g.land; const d = skip ? 0 : t.ds / Math.max(5, t.speed[i]); dtS.push(d); lap += d; }
const k = (55.3 - GLIDE_S) / (lap - GLIDE_S);
for (const yaw of [0, -0.2, -0.4, -0.5, -0.6, -0.7, 0.4, 0.5, 0.6]) {
  let total = 0, glare = 0, glideGlare = 0, glideT = 0, worst = 180;
  const race = 55.3 * laps; // lap 55.3 s
  for (let L = 0; L < laps; L++) for (let i = 0; i < t.n; i++) {
    const isLip = i === g.launch;
    const step = isLip ? GLIDE_S : dtS[i] * k;
    if (step === 0) continue;
    const tt = total; total += step;
    const h = from + (to - from) * (tt / race);
    const dayT = (h - 6.2) / 12.9, az = dayT * Math.PI + yaw;
    const elev = 0.95 * Math.sin(Math.PI * dayT) * 180 / Math.PI;
    const sunBearing = ((90 + az * 180 / Math.PI) % 360 + 360) % 360;
    const head = ((Math.atan2(t.tx[i], t.tz[i]) * 180 / Math.PI) % 360 + 360) % 360; // 0 south, 90 east
    const compass = isLip ? GLIDE_COMPASS : (180 - head + 360) % 360; // atan2(dx,dz): 0 = +z (south) -> compass 180; 90 = east -> 90
    let diff = Math.abs(((sunBearing - compass) % 360 + 540) % 360 - 180);
    const inGlide = isLip;
    if (inGlide) glideT += step;
    if (elev > 0 && elev < 16 && diff < 25) { glare += step; if (inGlide) glideGlare += step; worst = Math.min(worst, diff); }
  }
  console.log(`sunYaw ${yaw.toFixed(1)}: glare ${glare.toFixed(1)} s of ${total.toFixed(0)} s (${(100 * glare / total).toFixed(1)} %), in the lagoon glides ${glideGlare.toFixed(1)} of ${glideT.toFixed(1)} s, closest ${worst === 180 ? '-' : worst.toFixed(1) + '°'}`);
}
