// The Ember Range: the horizon silhouette in the west, drawn by the sky pass (it lies beyond the
// camera's 4.2 km far plane). Its ridge is set as elevations seen from the Sundown Leap's lip at
// 7 km; the Sundown Gap (272.2-275.3 deg) opens down to the level of the flats, so the hero event's
// sun sinks between its walls down Sundown Grade and sets on the flat horizon inside it. This
// prints the world points and where the sun meets the ridge.
import { Track } from './track';
import { sundownRun } from './wwRoutes';

export const LIP = { x: -1555.1, y: 160.6, z: -554.6 }; // the lip, eye height
export const EMBER_DIST = 7000;
/** compass bearing (deg) -> ridge elevation (deg) seen from the lip */
export const EMBER_PROFILE: [number, number][] = [
  [215, 0.2], [222, 0.5], [230, 1.1], [238, 1.6], [246, 1.2], [253, 1.8], [260, 2.1], [266, 1.9],
  [270.5, 1.5], [271.6, 0.3], [272.2, -0.46], [275.3, -0.46], [276.0, 0.4], [277, 1.5], [281, 2.2], [287, 1.7], [294, 2.0], [302, 1.3],
  [310, 0.9], [318, 0.5], [325, 0.2],
];
const R = Math.PI / 180;
export const EMBER_POINTS = EMBER_PROFILE.map(([b, e]) => ({
  x: LIP.x + EMBER_DIST * Math.sin(b * R), z: LIP.z - EMBER_DIST * Math.cos(b * R), y: LIP.y + EMBER_DIST * Math.tan(e * R),
}));

if (process.argv[1]?.endsWith('ember.ts')) {
  console.log('Ember Range ridge, world points (x, z, y):');
  console.log('  ' + EMBER_POINTS.map((p) => `[${p.x.toFixed(0)}, ${p.z.toFixed(0)}, ${p.y.toFixed(0)}]`).join(', '));
  const t = new Track(sundownRun({ from: 1758, to: 1966 }, { from: 1114, to: 1634 }));
  const total = t.raceEnd * t.ds;
  const dayT = (h: number) => (h - 6.2) / 12.9;
  const sunYaw = 0.0816;
  const compass = (dx: number, dz: number) => ((Math.atan2(dx, -dz) * 180) / Math.PI + 360) % 360;
  // the ridge's elevation seen from (x, y, z) at compass bearing b: walk the ridge's segments
  const ridgeAt = (x: number, y: number, z: number, b: number) => {
    const pts = EMBER_POINTS.map((p) => ({ b: compass(p.x - x, p.z - z), e: Math.atan2(p.y - y, Math.hypot(p.x - x, p.z - z)) / R }));
    for (let k = 1; k < pts.length; k++) if (b >= pts[k - 1].b && b <= pts[k].b) {
      const f = (b - pts[k - 1].b) / (pts[k].b - pts[k - 1].b);
      return { e: pts[k - 1].e + (pts[k].e - pts[k - 1].e) * f, notch: k >= 10 && k <= 10 };
    }
    return null;
  };
  let lastAbove = true;
  for (let s = 1966; s <= 3976; s += 10) {
    const i = Math.round(s / t.ds);
    const h = 18.55 + 0.6 * (s / total);
    const el = Math.sin(dayT(h) * Math.PI) * 0.95, az = dayT(h) * Math.PI + sunYaw;
    const sb = compass(Math.cos(az), Math.sin(az)), se = el / R;
    const r = ridgeAt(t.x[i], t.y[i] + 1.3, t.z[i], sb);
    if (!r) continue;
    const above = se > r.e;
    if (above !== lastAbove || (s - 1966) % 200 === 0) console.log(`s ${s}: sun ${se.toFixed(2)} deg @ ${sb.toFixed(1)}, ridge there ${r.e.toFixed(2)} deg -> ${above ? 'above' : 'BELOW (set behind the range)'}`);
    lastAbove = above;
  }
}
