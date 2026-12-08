// Sun checks for the bay city career (GAMEPLAY.md §1): the sunset event's solve (the sun setting through
// the south tower's oculus, seen from Lantern Hill Circuit's line), a terrain line-of-sight test for that
// view, and the sun's bearing relative to the road at key spots for each event, with tod.ts's own paths
// (sun: dayT = (h - 6.2) / 12.9, elev = 0.95 sin(dayT pi), az = dayT pi + yaw; atmo/sun.ts).
//   npx --prefix /home/user/driftwing-gp tsx sun.ts
import { Track as TrackBay, TrackKnobs } from '../scripts/trackBay.ts';
import { lanternCircuit, foglineSprint, BRIDGE, bridgeDeckY } from '../scripts/bayRoutes.ts';
import { bayHeight, BRIDGE_X } from '../scripts/bayRegion.ts';

const D = Math.PI / 180, deg = (r: number) => r / D;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const bearingOf = (x: number, z: number) => (deg(Math.atan2(x, -z)) + 360) % 360;
function sun(h: number, yaw: number) {
  const dayT = (h - 6.2) / 12.9, e = Math.sin(dayT * Math.PI) * 0.95, az = dayT * Math.PI + yaw;
  return { elev: deg(e), bearing: bearingOf(Math.cos(az), Math.sin(az)) };
}
const rel = (b: number, hd: number) => { let d = b - hd; while (d > 180) d -= 360; while (d < -180) d += 360; return d; };

TrackKnobs.on = true;
const lan: any = new TrackBay(lanternCircuit());
const fog: any = new TrackBay(foglineSprint());
TrackKnobs.on = false;
const heading = (t: any, s: number) => { const i = clamp(Math.round(s / t.ds), 1, t.n - 2); return bearingOf(t.x[i + 1] - t.x[i - 1], t.z[i + 1] - t.z[i - 1]); };

// ---- 1. the solve: the sun in the south tower's oculus (r 4.3 m, centre 91.4 m above the deck)
const oc = { x: BRIDGE_X, y: bridgeDeckY(BRIDGE.southTower) + 91.4, z: BRIDGE.southTower };
const ocN = { x: BRIDGE_X, y: bridgeDeckY(BRIDGE.northTower) + 91.4, z: BRIDGE.northTower };
console.log(`south tower oculus centre (${oc.x}, ${oc.y.toFixed(1)}, ${oc.z}); north (${ocN.x}, ${ocN.y.toFixed(1)}, ${ocN.z})`);
for (const [label, eye] of [['the line, driver eye (+1.2 m)', { x: lan.x[0], y: lan.y[0] + 1.2, z: lan.z[0] }], ['the line, chase camera (7 m back, +2.6 m)', { x: lan.x[0] + 7, y: lan.y[0] + 2.6, z: lan.z[0] }]] as const) {
  const dx = oc.x - eye.x, dz = oc.z - eye.z, dist = Math.hypot(dx, dz), e = Math.atan2(oc.y - eye.y, dist);
  const beta = Math.atan2(dx, -dz); // compass bearing, rad
  const dayT = 1 - Math.asin(Math.sin(e) / 0.95) / Math.PI; // the afternoon branch
  const hour = 6.2 + 12.9 * dayT;
  const yaw = wrap(beta - Math.PI / 2 - dayT * Math.PI);
  const s = sun(hour, yaw);
  console.log(`  ${label}: eye (${eye.x.toFixed(1)}, ${eye.y.toFixed(1)}, ${eye.z.toFixed(1)}); oculus ${dist.toFixed(0)} m away at bearing ${deg(beta).toFixed(2)} deg, ${deg(e).toFixed(3)} deg up; oculus subtends ${(2 * deg(Math.atan(4.3 / dist))).toFixed(3)} deg`);
  console.log(`    solve: hour ${hour.toFixed(3)}, sunYaw ${yaw.toFixed(3)} rad; check: sun ${s.elev.toFixed(3)} deg up at ${s.bearing.toFixed(2)} deg`);
  // line of sight: terrain under the ray (and the road's own height near the line)
  let worst = Infinity, at = 0;
  for (let k = 1; k < 200; k++) {
    const f = k / 200, x = eye.x + dx * f, z = eye.z + dz * f, yRay = eye.y + (oc.y - eye.y) * f;
    const g = bayHeight(x, z);
    if (yRay - g < worst) { worst = yRay - g; at = f; }
  }
  console.log(`    terrain under the ray: least clearance ${worst.toFixed(1)} m at ${(at * dist).toFixed(0)} m from the eye (${(eye.x + dx * at).toFixed(0)}, ${(eye.z + dz * at).toFixed(0)})`);
  // the north tower against the south one, seen from here
  const bN = bearingOf(ocN.x - eye.x, ocN.z - eye.z), eN = deg(Math.atan2(ocN.y - eye.y, Math.hypot(ocN.x - eye.x, ocN.z - eye.z)));
  console.log(`    north tower oculus: bearing ${bN.toFixed(1)}, ${eN.toFixed(2)} deg up (the south one is ${(deg(beta) + 360) % 360 > 0 ? ((deg(beta) + 360) % 360).toFixed(1) : ''})`);
}

// ---- 2. relative bearings along the routes
const LSPOTS: [string, number][] = [['line', 0], ['Leap', 340], ['marina', 640], ['Lagoon Rise', 850], ['Lagoon Sweep', 1100], ['Ridge St', 1400], ['reservoir lip', 1484], ['Painted Row', 1910], ['Bends top', 2200], ['hairpin 1', 2295], ['leg 2', 2360], ['hairpin 2', 2425], ['leg 3', 2480], ['hairpin 3', 2545], ['Drop top', 2600], ['Drop mid', 2750], ['plaza', 2950], ['promenade', 3120]];
// pilot times (albatross-ish lap from the Puffin timeline scaled 88.1/98.8) at each spot, lap 1; lap 2 is
// assumed 3 s quicker (a flying start)
const PUFFIN_T: [number, number][] = [[0, 0], [340, 11.9], [496, 15.3], [640, 18.4], [766, 22.9], [971, 29.0], [1348, 37.9], [1484, 41.1], [1791, 47.0], [2192, 57.6], [2295, 62.4], [2425, 69.3], [2545, 75.6], [2590, 78.2], [2681, 82.1], [2791, 85.3], [2918, 88.6], [3205, 98.0], [3213, 98.3]];
const tAt = (s: number) => { for (let k = 1; k < PUFFIN_T.length; k++) { const [s1, t1] = PUFFIN_T[k], [s0, t0] = PUFFIN_T[k - 1]; if (s <= s1) return (t0 + (t1 - t0) * (s - s0) / (s1 - s0)) * 88.1 / 98.8; } return 88.1; };
interface Ev { name: string; t: any; from: number; to: number; yaw: number; laps: number; spots: [string, number][]; s0: number; len: number; bronze?: number }
const solved = (() => { const eye = { x: lan.x[0] + 7, y: lan.y[0] + 2.6, z: lan.z[0] }; const dx = oc.x - eye.x, dz = oc.z - eye.z, e = Math.atan2(oc.y - eye.y, Math.hypot(dx, dz)); const dayT = 1 - Math.asin(Math.sin(e) / 0.95) / Math.PI; return { hour: 6.2 + 12.9 * dayT, yaw: wrap(Math.atan2(dx, -dz) - Math.PI / 2 - dayT * Math.PI) }; })();
const evs: Ev[] = [
  { name: `E4 Through the Eye (sunset, 2 laps, time-based) 18.0 -> ${solved.hour.toFixed(3)} yaw ${solved.yaw.toFixed(3)}, bronze 216 s`, t: lan, from: 18.0, to: solved.hour, yaw: solved.yaw, laps: 2, spots: LSPOTS, s0: 0, len: lan.length, bronze: 216 },
  { name: 'E2 Marine Layer (drift, 2 laps) 6.0 -> 6.9 yaw -0.35', t: lan, from: 6.0, to: 6.9, yaw: -0.35, laps: 2, spots: LSPOTS, s0: 0, len: lan.length },
  { name: 'E5 Lamplighter (circuit, 3 laps) 19.1 -> 19.8 yaw 0', t: lan, from: 19.1, to: 19.8, yaw: 0, laps: 3, spots: LSPOTS.filter(([n]) => ['line', 'Leap', 'marina', 'hairpin 1', 'hairpin 2', 'hairpin 3', 'plaza', 'promenade'].includes(n)), s0: 0, len: lan.length },
];
for (const e of evs) {
  console.log(`\n== ${e.name}`);
  for (let lap = 0; lap < e.laps; lap++) {
    if (e.laps === 3 && lap === 1) continue;
    for (const [name, s] of e.spots) {
      const p = e.bronze ? clamp((tAt(s) + lap * 85) / e.bronze, 0, 1) : clamp(((s - e.s0) + lap * e.len) / (e.len * e.laps), 0, 1);
      const h = e.from + (e.to - e.from) * p, hd = heading(e.t, s), sn = sun(h, e.yaw);
      console.log(`  L${lap + 1} ${name.padEnd(14)} s${String(s).padStart(5)} ${e.bronze ? `t ${(tAt(s) + lap * 85).toFixed(0).padStart(3)} s ` : ''}h ${h.toFixed(2)} road ${hd.toFixed(0).padStart(3)}  sun ${sn.elev.toFixed(1).padStart(5)} deg at ${sn.bearing.toFixed(0).padStart(3)} rel ${rel(sn.bearing, hd).toFixed(0).padStart(4)}${Math.abs(rel(sn.bearing, hd)) < 25 && sn.elev > -1 && sn.elev < 25 ? '  <- in the eyes' : ''}`);
    }
  }
}
// ---- 3. the deadline view from the line and from the finish camera's hold spot
const fin = sun(solved.hour, solved.yaw);
console.log(`\nat the deadline: sun ${fin.elev.toFixed(2)} deg up at ${fin.bearing.toFixed(2)}; from the Leap's lip (s 340, -300, 6.7, -605) the oculus is at bearing ${bearingOf(oc.x + 300, oc.z + 605).toFixed(1)}, ${deg(Math.atan2(oc.y - 6.7, Math.hypot(oc.x + 300, oc.z + 605))).toFixed(2)} deg up`);
