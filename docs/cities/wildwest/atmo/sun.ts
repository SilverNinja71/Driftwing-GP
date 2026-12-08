// Sun and moon for Sundown Mesas' events, with tod.ts's formulas: dayT = (h - 6.2) / 12.9,
// elev = 0.95 sin(dayT pi), azimuth = dayT pi + sunYaw (x = cos, z = sin), bearing = atan2(dx, -dz).
// Also the fog factor of the shared height fog at the city's heights. Run: ./node_modules/.bin/tsx sun.ts
const deg = (r: number) => (r * 180) / Math.PI;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
function sun(h: number, yaw: number) {
  const dayT = (h - 6.2) / 12.9, elev = Math.sin(dayT * Math.PI) * 0.95, az = dayT * Math.PI + yaw;
  const x = Math.cos(az) * Math.cos(elev), z = Math.sin(az) * Math.cos(elev);
  return { elev: deg(elev), bearing: (deg(Math.atan2(x, -z)) + 360) % 360 };
}
function moon(h: number, yaw: number) {
  const mt = (h + 12 - 6.2) / 12.9, melev = Math.max(0.35, Math.sin(clamp(mt, 0, 1) * Math.PI) * 0.9), maz = clamp(mt, 0, 1) * Math.PI + yaw + 0.4;
  const x = Math.cos(maz) * Math.cos(melev), z = Math.sin(maz) * Math.cos(melev);
  return { elev: deg(melev), bearing: (deg(Math.atan2(x, -z)) + 360) % 360 };
}
const EVENTS: [string, number, number, number][] = [
  ['Sundown Run', 18.55, 19.15, 0.0816], ['First Light', 5.6, 6.67, -0.0905], ['Prospector\'s Drift', 16.6, 17.4, 0.0816],
  ['Noonday Hot Lap', 12.0, 12.4, 0], ['Beat the Sundown', 18.6, 18.97, 0.0816], ['Dust Devil Run (spare)', 17.2, 18.2, 0.0816], ['Lantern Night (spare)', 20.8, 21.6, 0.0816],
];
for (const [name, a, b, yaw] of EVENTS) {
  const row = [0, 0.5, 1].map((t) => { const h = a + (b - a) * t; const s = sun(h, yaw), m = moon(h, yaw); return `t${t} ${h.toFixed(2)} h: sun ${s.elev.toFixed(1)} deg @ ${s.bearing.toFixed(1)}, moon ${m.elev.toFixed(1)} @ ${m.bearing.toFixed(1)}`; });
  console.log(`${name.padEnd(24)} ${row.join(' | ')}`);
}
console.log('sun elevation by hour (deg):', [5.6, 5.9, 6.2, 6.4, 6.525, 6.67, 8.5, 12, 12.5, 16.2, 16.6, 17.4, 17.9, 18.2, 18.55, 18.75, 18.9, 19.0, 19.15, 19.35, 19.6, 20.6].map((h) => `${h}: ${sun(h, 0).elev.toFixed(1)}`).join(', '));
// fog: fraction fogged at distance d for density D at world height y (shared chunk), and with a base
const fog = (D: number, d: number, y: number, base = 0) => 1 - Math.exp(-D * D * d * d * (0.3 + 0.95 * Math.exp(-Math.max(y - base - 2, 0) * 0.012)));
for (const [label, D] of [['noon 0.00036', 0.00036], ['16.2 0.0004', 0.0004], ['17.9 0.00046', 0.00046], ['18.55 0.00052', 0.00052], ['18.9 0.00058', 0.00058], ['19.6 0.00066', 0.00066], ['night 0.0007', 0.0007], ['shared noon 0.0004', 0.0004]] as [string, number][]) {
  console.log(`fogD ${label}: at y 120 m ->`, [500, 1000, 2000, 2600, 3400, 4200].map((d) => `${d} m ${(fog(D, d, 120) * 100).toFixed(0)}%`).join(', '), `| playa y 104 at 3400 m ${(fog(D, 3400, 104) * 100).toFixed(0)}%, mesa top y 260 at 3400 m ${(fog(D, 3400, 260) * 100).toFixed(0)}%`);
}
console.log('height factor m (shared, base 2 m): y 80', (0.3 + 0.95 * Math.exp(-78 * 0.012)).toFixed(2), 'y 104', (0.3 + 0.95 * Math.exp(-102 * 0.012)).toFixed(2), 'y 120', (0.3 + 0.95 * Math.exp(-118 * 0.012)).toFixed(2), 'y 150', (0.3 + 0.95 * Math.exp(-148 * 0.012)).toFixed(2), 'y 268', (0.3 + 0.95 * Math.exp(-266 * 0.012)).toFixed(2));
// dust: what WeatherKey.dust does to the fog (proposed): fogD *= 1 + dust * 3.2
for (const dust of [0.1, 0.5, 0.9]) console.log(`dust ${dust}: fogD x${(1 + dust * 3.2).toFixed(2)}; at 18.0 h (0.0005) ->`, [200, 500, 1000, 2000].map((d) => `${d} m ${(fog(0.0005 * (1 + dust * 3.2) * (1 + 0.2 * 2.5), d, 140) * 100).toFixed(0)}%`).join(', '));
