// Photo-mode and camera spots (GAMEPLAY.md §5 and §6): ground height under each camera, its distance to
// the nearest road sample (photo mode reaches 40 m from the car), and the bearing and elevation of the
// landmarks it frames, plus the sun at the event hour each spot is meant for (tod.ts's sun path).
//   npx --prefix /home/user/driftwing-gp tsx photo.ts
import { Track as TrackBay, TrackKnobs } from '../scripts/trackBay.ts';
import { lanternCircuit, foglineSprint, BRIDGE, bridgeDeckY } from '../scripts/bayRoutes.ts';
import { bayHeight, BRIDGE_X } from '../scripts/bayRegion.ts';

const D = Math.PI / 180, deg = (r: number) => r / D;
const bearingOf = (x: number, z: number) => (deg(Math.atan2(x, -z)) + 360) % 360;
const rel = (b: number, hd: number) => { let d = b - hd; while (d > 180) d -= 360; while (d < -180) d += 360; return d; };
function sun(h: number, yaw: number) {
  const dayT = (h - 6.2) / 12.9, e = Math.sin(dayT * Math.PI) * 0.95, az = dayT * Math.PI + yaw;
  return { elev: deg(e), bearing: bearingOf(Math.cos(az), Math.sin(az)) };
}
TrackKnobs.on = true;
const lan: any = new TrackBay(lanternCircuit());
const fog: any = new TrackBay(foglineSprint());
TrackKnobs.on = false;
function nearest(t: any, x: number, y: number, z: number) {
  let best = Infinity, bi = 0;
  for (let i = 0; i < t.n; i++) { const d = Math.hypot(t.x[i] - x, t.y[i] - y, t.z[i] - z); if (d < best) { best = d; bi = i; } }
  return { d: best, s: bi * t.ds, y: t.y[bi] };
}
const T: Record<string, [number, number, number]> = {
  'north tower top': [BRIDGE_X, bridgeDeckY(BRIDGE.northTower) + 98, BRIDGE.northTower],
  'south tower top': [BRIDGE_X, bridgeDeckY(BRIDGE.southTower) + 98, BRIDGE.southTower],
  'south oculus': [BRIDGE_X, bridgeDeckY(BRIDGE.southTower) + 91.4, BRIDGE.southTower],
  'lighthouse top': [240, 58.5, -1460],
  'campanile top': [130, 65.2, -655],
  'Rotunda dome': [-605, 51, -470],
  'Brick Fort': [-1640, 23, -750],
  'lantern': [300, 102.9, -20],
  'Tower Hill lookout': [650, 120.5, -330],
  'mast top': [-360, 371.7, 1360],
  'downtown peak': [960, 180, 20],
  'mid-span cable low': [BRIDGE_X, bridgeDeckY(-1180) + 12, -1180],
};
interface Spot { name: string; cam: [number, number | null, number]; lift?: number; face: number; hour: number; yaw: number; evt: string; targets: string[] }
const spots: Spot[] = [
  { name: 'P1 Through the Eye (Lantern line)', cam: [47, 7.6, -605], face: 277.6, hour: 18.75, yaw: 0.218, evt: 'Through the Eye', targets: ['south oculus', 'north tower top', 'lighthouse top'] },
  { name: 'P2 Headland viewpoint terrace', cam: [-1100, null, -1959], lift: 1.7, face: 235, hour: 17.8, yaw: 0, evt: 'Above the Fog', targets: ['north tower top', 'south tower top', 'Brick Fort'] },
  { name: 'P3 Gully glide (paused at the ring; camera 35 m from the car)', cam: [-1281, 104, -1963], face: 220, hour: 17.85, yaw: 0, evt: 'Above the Fog', targets: ['north tower top', 'south tower top'] },
  { name: 'P4 North portal, on the deck', cam: [-1646, null, -1560], lift: 0, face: 180, hour: 18.1, yaw: 0, evt: 'Above the Fog', targets: ['north tower top', 'south tower top', 'lighthouse top'] },
  { name: 'P5 Under the cable, mid-span', cam: [-1652, null, -1200], lift: 0, face: 300, hour: 18.12, yaw: 0, evt: 'Above the Fog', targets: ['north tower top', 'mid-span cable low', 'south tower top'] },
  { name: 'P6 Anchorage Corner, looking back', cam: [-1600, null, -590], lift: 1.7, face: 330, hour: 18.3, yaw: 0, evt: 'Above the Fog', targets: ['south tower top', 'north tower top', 'Brick Fort'] },
  { name: 'P7 Fort Hill Steps, bottom crossing', cam: [-845, null, -590], lift: 0.6, face: 300, hour: 18.6, yaw: 0, evt: 'Above the Fog', targets: ['lighthouse top', 'south tower top'] },
  { name: 'P8 The Leap, operator house', cam: [-282, null, -622], lift: 3, face: 150, hour: 18.85, yaw: 0, evt: 'Above the Fog', targets: ['campanile top', 'lighthouse top'] },
  { name: 'P9 Painted Row, over the park', cam: [30, 88, -52], face: 0, hour: 18.0, yaw: 0.218, evt: 'Through the Eye', targets: ['lighthouse top', 'north tower top', 'south tower top'] },
  { name: 'P10 Hydrangea Bends, from the lantern garden', cam: [300, null, -60], lift: 6, face: 0, hour: 6.6, yaw: -0.35, evt: 'Marine Layer', targets: ['lighthouse top', 'campanile top', 'Tower Hill lookout'] },
  { name: 'P11 The Cable Drop, first crossing', cam: [306, null, -298], lift: 0.6, face: 0, hour: 19.3, yaw: 0, evt: 'Lamplighter', targets: ['lighthouse top', 'campanile top', 'north tower top'] },
  { name: 'P12 By the turntable, looking up the Drop', cam: [285, null, -615], lift: 1.7, face: 178, hour: 19.6, yaw: 0, evt: 'Lamplighter', targets: ['lantern', 'mast top'] },
  { name: 'P13 The Rotunda at dawn', cam: [-666, null, -455], lift: 1.2, face: 76, hour: 6.4, yaw: -0.35, evt: 'Marine Layer', targets: ['Rotunda dome', 'north tower top'] },
  { name: 'P14 Under the deck, the Brick Fort', cam: [-1622, null, -742], lift: 1.7, face: 320, hour: 16.0, yaw: 0, evt: 'Squall', targets: ['south tower top', 'Brick Fort'] },
];
for (const p of spots) {
  const g = bayHeight(p.cam[0], p.cam[2]);
  let y = p.cam[1] ?? g + (p.lift ?? 1.7);
    // on the deck: the camera sits on the road
  if (p.cam[1] === null && p.lift === 0) { const a = nearest(lan, p.cam[0], y, p.cam[2]), b = nearest(fog, p.cam[0], y, p.cam[2]); const n = b.d < a.d ? b : a; y = n.y + 1.4; }
  const nl2 = nearest(lan, p.cam[0], y, p.cam[2]), nf2 = nearest(fog, p.cam[0], y, p.cam[2]);
  const s = sun(p.hour, p.yaw);
  console.log(`${p.name}: camera (${p.cam[0]}, ${y.toFixed(1)}, ${p.cam[2]}), ground ${g.toFixed(1)}; nearest road: fogline ${nf2.d.toFixed(0)} m (s ${nf2.s.toFixed(0)}), lantern ${nl2.d.toFixed(0)} m (s ${nl2.s.toFixed(0)}); facing ${p.face} deg`);
  for (const k of p.targets) {
    const [tx, ty, tz] = T[k]; const dx = tx - p.cam[0], dz = tz - p.cam[2], dist = Math.hypot(dx, dz);
    const b = bearingOf(dx, dz), e = deg(Math.atan2(ty - y, dist));
    console.log(`    ${k}: ${dist.toFixed(0)} m, bearing ${b.toFixed(0)} (rel ${rel(b, p.face).toFixed(0)}), ${e.toFixed(1)} deg up`);
  }
  console.log(`    sun (${p.evt}, ${p.hour} h): ${s.elev.toFixed(1)} deg up at ${s.bearing.toFixed(0)} (rel ${rel(s.bearing, p.face).toFixed(0)})`);
}
