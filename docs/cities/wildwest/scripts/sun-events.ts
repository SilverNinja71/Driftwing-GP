// Suns for the suggested events: the dawn race's sunrise over Lone Chimney Butte (seen from the gully
// gate's lip), and the sunset event's deadline (the sun touching the western skyline seen from the
// Rail Run). The game's sun: elev = 0.95 sin(pi dayT) rad, compass = dayT*180 + yaw + 90 (deg),
// dayT = (h - 6.2) / 12.9.
import { naturalHeight, MESAS } from './wwTerrain';
const R = Math.PI / 180;
const sunAt = (h: number, yaw: number) => {
  const dT = (h - 6.2) / 12.9;
  return { elev: (0.95 * Math.sin(dT * Math.PI)) / R, az: (((dT * 180 + yaw / R + 90) % 360) + 360) % 360 };
};
// sunToward for a morning (rising) or evening (setting) sun: the hour at which the elevation matches,
// then the yaw that puts the azimuth on the bearing (as in Japan's DESIGN.md, section 3)
function sunToward(bearing: number, elevDeg: number, morning: boolean) {
  const s = (elevDeg * R) / 0.95;
  const a = Math.asin(Math.min(1, s)) / Math.PI;
  const dT = morning ? a : 1 - a;
  const h = 6.2 + 12.9 * dT;
  const yawDeg = bearing - (dT * 180 + 90);
  return { h, yaw: yawDeg * R, yawDeg };
}
// 1. Dawn: Lone Chimney Butte's top from the gully gate's lip and its landing
const butte = MESAS.find((m) => m.name === 'Lone Chimney Butte')!;
for (const [name, x, z, y] of [['gully lip', -260.9, 215.9, 120.5], ['gully landing', -102.1, 215.6, 120.3]] as [string, number, number, number][]) {
  const eye = y + 1.2, dx = butte.x - x, dz = butte.z - z, d = Math.hypot(dx, dz);
  const bearing = ((Math.atan2(dx, -dz) / R) + 360) % 360, elev = Math.atan2(butte.top - eye, d) / R;
  // the terrain under the line, to check the butte is in view
  let block = -90;
  for (let t = 20; t < d - 150; t += 10) block = Math.max(block, Math.atan2(naturalHeight(x + (dx * t) / d, z + (dz * t) / d) - eye, t) / R);
  const sol = sunToward(bearing, elev, true);
  console.log(`dawn, ${name}: butte top ${d.toFixed(0)} m away, bearing ${bearing.toFixed(2)}, ${elev.toFixed(2)} deg up (terrain in front at most ${block.toFixed(2)} deg) -> sun on the top at ${sol.h.toFixed(3)} h with sunYaw ${sol.yaw.toFixed(4)} (${sol.yawDeg.toFixed(2)} deg)`);
}
// the dawn race: 3 laps of 1,635 m, sweep 5.6 -> h1; the leader's lap-3 lip is at race metre 2 * 1635 + 954.5
const lipT = (2 * 1635 + 954.5) / (3 * 1635);
const dawn = sunToward(89.35, 4.31, true);
const h1 = 5.6 + (dawn.h - 5.6) / lipT;
console.log(`dawn race: lap-3 lip at t ${lipT.toFixed(3)}; for the sun to crown the butte there, sweep 5.6 -> ${h1.toFixed(2)}`);
for (const t of [0, 0.25, 0.5, lipT - 0.05, lipT, 1]) {
  const h = 5.6 + (h1 - 5.6) * t, s = sunAt(h, dawn.yaw);
  console.log(`  t ${t.toFixed(3)}  ${h.toFixed(3)} h  sun ${s.elev.toFixed(2)} deg at ${s.az.toFixed(2)}`);
}
// 2. Sunset: the skyline from the Rail Run, looking west along it
const eyeY = 120.4 + 1.2;
for (const [name, x, z] of [['Rail Run s 300 (-81, -159)', -81, -159], ['Rail Run (-300, -165)', -300, -165]] as [string, number, number][]) {
  const row: string[] = [];
  const sky: Record<number, number> = {};
  for (let b = 268; b <= 278; b += 1) {
    const dx = Math.sin(b * R), dz = -Math.cos(b * R);
    let best = -90;
    for (let d = 30; d <= 4200; d += 10) best = Math.max(best, Math.atan2(naturalHeight(x + dx * d, z + dz * d) - eyeY, d) / R);
    sky[b] = best;
    row.push(`${b}: ${best.toFixed(2)}`);
  }
  console.log(`sunset, ${name}: terrain skyline (deg) ${row.join(', ')}`);
  // when does the sun (yaw 0.0816) meet that skyline (or the far ring's 1.5-1.9 deg, whichever is higher)?
  for (let h = 18.8; h <= 19.1; h += 0.005) {
    const s = sunAt(h, 0.0816), b = Math.round(s.az);
    const line = Math.max(sky[b] ?? -90, 1.5);
    if (s.elev <= line) { console.log(`  sunYaw 0.0816: the sun meets the skyline at ${h.toFixed(3)} h, ${s.elev.toFixed(2)} deg at ${s.az.toFixed(2)}`); break; }
  }
}
