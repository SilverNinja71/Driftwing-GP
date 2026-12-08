/** tod.ts's sun (as in ../atmo/sun.ts, copied: importing that script runs its tables and reads its
 *  logs from the working folder). Bearing atan2(x, z) in degrees, elevation in degrees. */
export function sun(hour: number, yaw: number) {
  const dayT = (hour - 6.2) / 12.9, elev = Math.sin(dayT * Math.PI) * 0.95, az = dayT * Math.PI + yaw;
  return { bearing: Math.atan2(Math.cos(az), Math.sin(az)) * 180 / Math.PI, elev: elev * 180 / Math.PI };
}
