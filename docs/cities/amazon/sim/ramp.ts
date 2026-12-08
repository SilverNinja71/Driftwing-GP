// Ballistic flight off each ramp (no wing): lip height h above the road, lip angle a above the
// road's own slope, at the racing line's speed and at 1.2x it (boost). Reports the landing, the air
// time, the arc's highest point (where a ring would sit), and how far the car rolls after landing
// before the racing line starts braking for the next corner (it can't brake in the air).
(globalThis as any).__CITY = 'amazon';
import { Track } from './src/world/track';
import { sprint, circuit } from './routesAmazon';
const S = new Track(sprint()), C = new Track(circuit());
const G = 9.81;
export function fly(t: Track, name: string, lipM: number, h: number, aDeg: number, quiet = false) {
  const i0 = Math.round(lipM / t.ds);
  const grade = (t.y[i0 + 1] - t.y[i0 - 1]) / (2 * t.ds);
  const out: string[] = [];
  for (const k of [1, 1.2]) {
    const v = t.speed[i0] * k;
    const th = Math.atan(grade) + (aDeg * Math.PI) / 180;
    const vx = v * Math.cos(th), vy0 = v * Math.sin(th);
    let tt = 0, apex = -1e9, apexAt = 0, apexY = 0, land = -1;
    const y0 = t.y[i0] + h;
    for (tt = 0.01; tt < 6; tt += 0.01) {
      const s = vx * tt;
      const y = y0 + vy0 * tt - 0.5 * G * tt * tt;
      const j = i0 + Math.round(s / t.ds);
      const road = t.y[Math.min(j, t.n - 1)];
      if (y - road > apex) { apex = y - road; apexAt = j; apexY = y; }
      if (y <= road && tt > 0.05) { land = j; break; }
    }
    // braking starts where the line's speed first falls after the landing
    let brake = land;
    while (brake + 1 < t.n && t.speed[brake + 1] >= t.speed[brake] - 0.02) brake++;
    out.push(`${name.padEnd(13)} lip @${lipM} m (${t.x[i0].toFixed(0)}, ${t.y[i0].toFixed(1)}, ${t.z[i0].toFixed(0)}), ${h} m at ${aDeg} deg on a ${(grade * 100).toFixed(1)}% road, ${(v * 3.6).toFixed(0)} km/h: lands @${(land * t.ds).toFixed(0)} m (${(land * t.ds - lipM).toFixed(0)} m, ${tt.toFixed(2)} s), apex ${apex.toFixed(1)} m over the road @${(apexAt * t.ds).toFixed(0)} m (${t.x[apexAt].toFixed(0)}, ${apexY.toFixed(1)}, ${t.z[apexAt].toFixed(0)}), then ${((brake - land) * t.ds).toFixed(0)} m before the line brakes`);
  }
  if (!quiet) for (const o of out) console.log(o);
  return out;
}
if (process.argv[1]?.endsWith('ramp.ts')) {
  const which = process.argv[2] ?? 'all';
  if (which === 'scan') {
    for (const m of [2660, 2680, 2700, 2720, 2740, 2760]) fly(S, 'Temple Steps', m, 1.6, 9);
    for (const m of [720, 740, 760, 780]) fly(C, 'Root Hop', m, 1.2, 8);
  } else {
    fly(S, 'Temple Steps', Number(process.argv[3] ?? 2700), 1.6, 9);
    fly(S, 'Beach Launch', 3700, 1.2, 10);
    fly(C, 'Root Hop', Number(process.argv[4] ?? 760), 1.2, 8);
  }
}
