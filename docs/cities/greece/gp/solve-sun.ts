// Solve a sunset event's deadline hour and sunYaw so the sun sits on a landmark seen from a road
// point (the framework's sunToward, with tod.ts's formula: elev = 0.95 sin(pi dayT), az = pi dayT + yaw).
// usage: tsx solve-sun.ts
/** tod.ts's sun, as in ../atmo/sun.ts (copied: importing that script runs its tables) */
function sun(hour: number, yaw: number) {
  const dayT = (hour - 6.2) / 12.9, elev = Math.sin(dayT * Math.PI) * 0.95, az = dayT * Math.PI + yaw;
  return { bearing: Math.atan2(Math.cos(az), Math.sin(az)) * 180 / Math.PI, elev: elev * 180 / Math.PI };
}
const D = 180 / Math.PI;
function solve(name: string, eye: number[], target: number[]) {
  const dx = target[0] - eye[0], dz = target[2] - eye[2], dy = target[1] - eye[1];
  const bearing = Math.atan2(dx, dz), elev = Math.atan2(dy, Math.hypot(dx, dz));
  const dayT = 1 - Math.asin(elev / 0.95) / Math.PI; // afternoon branch
  const hour = 6.2 + 12.9 * dayT;
  const az = Math.atan2(Math.cos(bearing), Math.sin(bearing)); // x = cos az, z = sin az => bearing = atan2(cos az, sin az)
  let yaw = az - Math.PI * dayT;
  yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw));
  const chk = sun(hour, yaw);
  console.log(`${name}: target bearing ${(bearing * D).toFixed(1)}, ${(elev * D).toFixed(2)} deg up, ${Math.hypot(dx, dz).toFixed(0)} m -> deadline ${hour.toFixed(3)} h, sunYaw ${yaw.toFixed(3)} (check: sun ${chk.bearing.toFixed(1)} / ${chk.elev.toFixed(2)})`);
  return { hour, yaw };
}
// the Dig Ramp lip (Akropolis Ring s 1982), eye 1 m above the lip; Parthenon per LANDMARKS P1
const lip = [296.1, 32.2, 270.3];
const p1 = solve('Parthenon cornice (P1 terrace (62, 60, 76)) from the Dig Ramp lip', lip, [62, 75.3, 76]);
solve('Parthenon pediment apex (P1) from the Dig Ramp lip', lip, [62, 78.7, 76]);
solve('Parthenon cornice (LAYOUT terrace (62, 57.5, 44)) from the Dig Ramp lip', lip, [62, 72.8, 44]);
for (const from of [17.7, 17.9]) {
  for (const h of [from, (from + p1.hour) / 2, p1.hour]) { const s = sun(h, p1.yaw); console.log(`  sweep ${from} -> ${p1.hour.toFixed(3)}: at ${h.toFixed(3)} sun ${s.bearing.toFixed(1)} / ${s.elev.toFixed(1)}`); }
}
// where the sun is for the grid and the Lykeion straight with that yaw at the deadline
const s = sun(p1.hour, p1.yaw);
console.log(`at the deadline the sun is at bearing ${s.bearing.toFixed(1)}: relative to the Theatre Straight (heading -91) ${(s.bearing + 91).toFixed(0)} deg, Lykeion straight (heading -90.6) ${(s.bearing + 90.6).toFixed(0)} deg (+ = left)`);
// moon for a night alternative
