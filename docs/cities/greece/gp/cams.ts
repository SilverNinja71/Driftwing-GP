// Camera geometry for the Icarus Leap set piece (Helios Run, proposed sunset sweep 18.68 -> 19.08,
// sunYaw -0.156): where the sun, the temple and the car sit in each proposed shot, and whether a
// camera spot is clear of the ground. Angles in degrees; "right"/"up" are screen offsets from the
// view axis. usage: tsx cams.ts
import { GREECE_ROUTES } from '../tools/greece-routes';
import { Track } from '../tools/track-gr';
import { naturalHeight } from '../tools/greece-region';
import { sun } from './sunf';
import { convert } from './check-gp-lib';

const D = 180 / Math.PI;
const t = new Track(convert(GREECE_ROUTES['greece-helios']()) as never);
const g = (t.gates as any[])[0];
const shape = (u: number) => 16 * u * u * (1 - u) * (1 - u);
const car = (u: number) => [g.start[0] + (g.target[0] - g.start[0]) * u, g.start[1] + (g.target[1] - g.start[1]) * u + g.apex * shape(u), g.start[2] + (g.target[2] - g.start[2]) * u];
const FROM = 18.68, TO = 19.08, YAW = -0.156, TOTAL = 3214;
const s0 = t.sAt(t.startIndex);
const raceAtLip = t.sAt(g.launch) - s0, raceAtLand = t.sAt(g.land) - s0;
const hourAt = (u: number, lead = 0) => FROM + (TO - FROM) * Math.min(1, (raceAtLip + (raceAtLand - raceAtLip) * u + lead) / TOTAL);
const ground = (x: number, z: number) => Math.max(0, naturalHeight(x, z));
const TEMPLE_TOP = [-1960, 66 + 1.26 + 9.15 + 2.55, -258]; // stylobate + column + entablature
const TEMPLE_BASE = [-1960, 66, -258];
console.log(`gate: lip (${g.start.map((v: number) => v.toFixed(1))}) target (${g.target.map((v: number) => v.toFixed(1))}) apex ${g.apex.toFixed(1)} bearing ${(g.bearing * D).toFixed(1)}; race at lip ${raceAtLip.toFixed(0)}, land ${raceAtLand.toFixed(0)}`);

/** view from cam looking at bearing b (deg) and pitch p (deg): screen offsets (deg) of a point */
function view(cam: number[], b: number, p: number, pt: number[]) {
  const dx = pt[0] - cam[0], dy = pt[1] - cam[1], dz = pt[2] - cam[2];
  const brg = Math.atan2(dx, dz) * D, el = Math.atan2(dy, Math.hypot(dx, dz)) * D;
  let right = -(((brg - b + 540) % 360) - 180); // bearing grows towards the left when looking west? compute sign below
  // a point at a larger bearing than the view is to the LEFT when bearings are atan2(x, z) with +z south:
  // looking west (-90), south (bearing 0) is to the left, so left = +delta bearing
  return { right, up: el - p, dist: Math.hypot(dx, dy, dz) };
}
const sunDir = (h: number) => { const s = sun(h, YAW); const b = s.bearing / D, e = s.elev / D; return { b: s.bearing, e: s.elev, v: [Math.sin(b) * Math.cos(e), Math.sin(e), Math.cos(b) * Math.cos(e)] }; };

console.log('\nA. Sun-lock tracking camera: cam = car - 60 m along the sun, looking at the sun (car on the disc)');
for (const u of [0, 0.15, 0.3, 0.5, 0.7, 0.85, 1]) {
  const c = car(u), h = hourAt(u), s = sunDir(h);
  const cam = [c[0] - 60 * s.v[0], c[1] - 60 * s.v[1], c[2] - 60 * s.v[2]];
  const gr = ground(cam[0], cam[2]);
  const top = view(cam, s.b, s.e, TEMPLE_TOP), base = view(cam, s.b, s.e, TEMPLE_BASE);
  console.log(`  t ${u.toFixed(2)} hour ${h.toFixed(3)} sun ${s.b.toFixed(1)}/${s.e.toFixed(2)}  cam (${cam.map((v) => v.toFixed(0)).join(', ')}) ${(cam[1] - gr).toFixed(0)} m over ${gr < 0.5 ? 'sea' : 'ground'}  temple top ${top.right.toFixed(1)} right ${top.up.toFixed(1)} up, base ${base.up.toFixed(1)} up, ${top.dist.toFixed(0)} m`);
}

console.log('\nB. Slot-floor camera (fixed, on the water in Icarus Cove), looking up at the car');
for (const cam of [[-1650, 2.5, -290], [-1650, 2.5, -260], [-1640, 2.5, -230]]) {
  for (const u of [0.3, 0.5, 0.7]) {
    const c = car(u), dx = c[0] - cam[0], dy = c[1] - cam[1], dz = c[2] - cam[2];
    console.log(`  cam (${cam.join(', ')}) ground ${naturalHeight(cam[0], cam[2]).toFixed(1)}: car t ${u} at bearing ${(Math.atan2(dx, dz) * D).toFixed(0)}, ${(Math.atan2(dy, Math.hypot(dx, dz)) * D).toFixed(0)} deg up, ${Math.hypot(dx, dy, dz).toFixed(0)} m`);
  }
}

console.log('\nC. Far-rim camera (fixed, west rim by the landing), looking back east at the car coming');
for (const cam of [[-1790, 0, -318], [-1795, 0, -360], [-1780, 0, -300]]) {
  cam[1] = ground(cam[0], cam[2]) + 1.4;
  const look = car(0.45), dx = look[0] - cam[0], dz = look[2] - cam[2];
  const b = Math.atan2(dx, dz) * D, p = Math.atan2(look[1] - cam[1], Math.hypot(dx, dz)) * D;
  const sv = sunDir(hourAt(0.45));
  const sunRel = ((sv.b - b + 540) % 360) - 180;
  const asp = view(cam, b, p, [-1150, 112, -300]);
  console.log(`  cam (${cam.map((v) => v.toFixed(0)).join(', ')}) looking ${b.toFixed(0)} deg, pitch ${p.toFixed(1)}; car 0.45 at ${Math.hypot(dx, dz).toFixed(0)} m; sun ${sunRel.toFixed(0)} deg from the view axis (behind the camera if |x| > 90); Asprochori ${asp.right.toFixed(0)} deg off-axis ${asp.up.toFixed(1)} up, ${asp.dist.toFixed(0)} m`);
  for (const u of [0, 0.25, 0.5, 0.75]) { const c = car(u); console.log(`     car t ${u}: ${view(cam, b, p, c).right.toFixed(1)} right ${view(cam, b, p, c).up.toFixed(1)} up, ${view(cam, b, p, c).dist.toFixed(0)} m`); }
}

console.log('\nD. Sun window (LANDMARKS 2.2) at the finish: cam = westBayCentre - 107 m along the sun');
const axis = -79.9 / D, dir = [Math.sin(axis), Math.cos(axis)];
const westBay = [TEMPLE_BASE[0] + dir[0] * 22.35, 66 + 1.26 + 4.6, TEMPLE_BASE[2] + dir[1] * 22.35];
for (const lead of [0, 150, 250]) {
  const h = Math.min(TO, FROM + (TO - FROM) * Math.min(1, (3214 - 200 + lead) / TOTAL));
  for (const hh of [h, TO]) {
    const s = sunDir(hh), b = s.b / D;
    const cam = [westBay[0] - 107 * Math.sin(b), westBay[1] - 107 * Math.tan(s.e / D), westBay[2] - 107 * Math.cos(b)];
    const gr = ground(cam[0], cam[2]);
    const fin = view(cam, s.b, s.e, [t.x[t.finishIndex], t.y[t.finishIndex] + 0.8, t.z[t.finishIndex]]);
    console.log(`  hour ${hh.toFixed(3)} sun ${s.b.toFixed(1)}/${s.e.toFixed(2)} (axis -79.9: ${(s.b + 79.9).toFixed(1)} off)  cam (${cam.map((v) => v.toFixed(1)).join(', ')}) ${(cam[1] - gr).toFixed(1)} m above ground; finish line seen ${fin.right.toFixed(0)} deg off-axis, ${fin.dist.toFixed(0)} m; nearest road ${nearestRoad(cam).toFixed(0)} m`);
  }
}
function nearestRoad(p: number[]) { let best = 1e9; for (let i = 0; i < t.n; i++) best = Math.min(best, Math.hypot(t.x[i] - p[0], t.z[i] - p[2])); return best; }

console.log('\nE. Finish head-on (fixed, on the cape beyond the line), looking back east up the cape straight');
for (const cam of [[-2035, 0, -310], [-2025, 0, -352], [-2010, 0, -325]]) {
  cam[1] = ground(cam[0], cam[2]) + 1.2;
  const look = [t.x[t.finishIndex] + 60, t.y[t.finishIndex] + 1, t.z[t.finishIndex]];
  const dx = look[0] - cam[0], dz = look[2] - cam[2], b = Math.atan2(dx, dz) * D, p = Math.atan2(look[1] - cam[1], Math.hypot(dx, dz)) * D;
  const tp = view(cam, b, p, TEMPLE_TOP), sv = sunDir(19.07);
  console.log(`  cam (${cam.map((v) => v.toFixed(0)).join(', ')}) looking ${b.toFixed(0)}: temple ${tp.right.toFixed(0)} right ${tp.up.toFixed(1)} up ${tp.dist.toFixed(0)} m; sun at ${(((sv.b - b + 540) % 360) - 180).toFixed(0)} from the axis; lip ${view(cam, b, p, g.start).right.toFixed(0)} right ${view(cam, b, p, g.start).up.toFixed(1)} up; nearest road ${nearestRoad(cam).toFixed(0)} m`);
}
