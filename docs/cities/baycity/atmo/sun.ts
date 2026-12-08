// Scratch: where the sun and moon stand for each proposed bay city event, at key places on both routes,
// using tod.ts's own paths (sun: dayT = (h - 6.2) / 12.9, elev = sin(dayT pi) * 0.95 rad, az = dayT pi + yaw;
// moon: mt = (h + 12 - 6.2) / 12.9, melev = max(0.35, sin(clamp(mt) pi) * 0.9), maz = clamp(mt) pi + yaw + 0.4).
// Bearings: 0 = north (-z), 90 = east (+x). "rel" = bearing relative to the road heading, + right.
// Run: ./node_modules/.bin/tsx sun.ts
import { Track as TrackBay, TrackKnobs } from '../scripts/trackBay.ts';
import { lanternCircuit, foglineSprint } from '../scripts/bayRoutes.ts';

const deg = (r: number) => (r * 180) / Math.PI;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const bearingOf = (x: number, z: number) => (deg(Math.atan2(x, -z)) + 360) % 360;
function sun(h: number, yaw: number) {
  const dayT = (h - 6.2) / 12.9, e = Math.sin(dayT * Math.PI) * 0.95, az = dayT * Math.PI + yaw;
  return { elev: deg(e), bearing: bearingOf(Math.cos(az) * Math.cos(e), Math.sin(az) * Math.cos(e)) };
}
function moon(h: number, yaw: number) {
  const mt = clamp((h + 12 - 6.2) / 12.9, 0, 1), e = Math.max(0.35, Math.sin(mt * Math.PI) * 0.9), az = mt * Math.PI + yaw + 0.4;
  return { elev: deg(e), bearing: bearingOf(Math.cos(az) * Math.cos(e), Math.sin(az) * Math.cos(e)) };
}
const rel = (b: number, h: number) => { let d = b - h; while (d > 180) d -= 360; while (d < -180) d += 360; return d; };

TrackKnobs.on = true;
const fog: any = new TrackBay(foglineSprint());
const lan: any = new TrackBay(lanternCircuit());
TrackKnobs.on = false;
function heading(t: any, s: number) {
  const i = clamp(Math.round(s / t.ds), 1, t.n - 2);
  return bearingOf(t.x[i + 1] - t.x[i - 1], t.z[i + 1] - t.z[i - 1]);
}
const FSPOTS: [string, number][] = [['grid', 36], ['gully lip', 112], ['bend exit', 745], ['onto deck', 857], ['N tower', 1027], ['mid-span', 1377], ['S tower', 1727], ['Anchorage exit', 2120], ['Hollow lip', 2212], ['Steps', 2740], ['waterfront', 3150], ['Leap', 3468], ['finish', 3726]];
const LSPOTS: [string, number][] = [['line', 0], ['Leap', 340], ['marina', 640], ['Lagoon Sweep', 1100], ['Ridge St', 1400], ['reservoir', 1600], ['Painted Row', 1910], ['Bends top', 2200], ['hairpins', 2420], ['Drop top', 2600], ['Drop mid', 2750], ['plaza', 2950], ['promenade', 3120]];

interface Ev { name: string; t: any; from: number; to: number; yaw: number; laps: number; spots: [string, number][]; s0: number; len: number; moon?: boolean }
const evs: Ev[] = [
  { name: 'E1 Above the Fog (sprint) 17.8->18.9 yaw 0', t: fog, from: 17.8, to: 18.9, yaw: 0, laps: 1, spots: FSPOTS, s0: 36, len: 3690 },
  { name: 'E2 Marine Layer (circuit, dawn) 6.0->6.9 yaw 0', t: lan, from: 6.0, to: 6.9, yaw: 0, laps: 3, spots: LSPOTS, s0: 0, len: lan.length },
  { name: 'E2 Marine Layer (circuit, dawn) 6.0->6.9 yaw -0.35', t: lan, from: 6.0, to: 6.9, yaw: -0.35, laps: 3, spots: LSPOTS, s0: 0, len: lan.length },
  { name: 'E3 time attack (circuit, noon) 12.4->12.9 yaw 0', t: lan, from: 12.4, to: 12.9, yaw: 0, laps: 1, spots: LSPOTS, s0: 0, len: lan.length },
  { name: 'E4 Lamplighter (circuit, dusk) 19.1->19.8 yaw 0', t: lan, from: 19.1, to: 19.8, yaw: 0, laps: 3, spots: LSPOTS, s0: 0, len: lan.length, moon: true },
  { name: 'E5 Foghorn Run (sprint, night) 21.2->21.8 yaw -0.8', t: fog, from: 21.2, to: 21.8, yaw: -0.8, laps: 1, spots: FSPOTS, s0: 36, len: 3690, moon: true },
  { name: 'E5 Foghorn Run (sprint, night) 21.2->21.8 yaw 0', t: fog, from: 21.2, to: 21.8, yaw: 0, laps: 1, spots: FSPOTS, s0: 36, len: 3690, moon: true },
  { name: 'E6 Squall (sprint, afternoon) 15.8->16.6 yaw 0', t: fog, from: 15.8, to: 16.6, yaw: 0, laps: 1, spots: FSPOTS, s0: 36, len: 3690 },
];
for (const e of evs) {
  console.log(`\n== ${e.name}`);
  for (const lap of e.laps > 1 ? [0, e.laps - 1] : [0]) for (const [name, s] of e.spots) {
    const p = clamp(((s - e.s0) + lap * e.len) / (e.len * e.laps), 0, 1);
    const h = e.from + (e.to - e.from) * p;
    const hd = heading(e.t, s), sn = sun(h, e.yaw);
    let line = `${(e.laps > 1 ? `L${lap + 1} ` : '') + name.padEnd(15)} s${String(s).padStart(5)} h ${h.toFixed(2)} road ${hd.toFixed(0).padStart(3)}  sun ${sn.elev.toFixed(1).padStart(5)} deg at ${sn.bearing.toFixed(0).padStart(3)} rel ${rel(sn.bearing, hd).toFixed(0).padStart(4)}`;
    if (e.moon) { const m = moon(h, e.yaw); line += `  moon ${m.elev.toFixed(0)} deg at ${m.bearing.toFixed(0)} rel ${rel(m.bearing, hd).toFixed(0)}`; }
    console.log(line);
  }
}
console.log('\nsun elevation by hour (yaw 0):', [5.6, 6.0, 6.4, 6.9, 12.5, 15.8, 16.6, 17.8, 18.1, 18.5, 18.9, 19.1, 19.4, 19.8].map((h) => `${h}:${sun(h, 0).elev.toFixed(1)}/${sun(h, 0).bearing.toFixed(0)}`).join('  '));
console.log('moon by yaw at night:', [-1.0, -0.8, -0.5, -0.3, 0, 0.3].map((y) => `${y}:${moon(21.5, y).bearing.toFixed(0)}/${moon(21.5, y).elev.toFixed(0)}`).join('  '));
