// Where the landmarks sit in the driver's view during the first 30 s of the Fogline Run (and at the
// circuit's grid): bearing relative to the road heading (+ right, - left), elevation, distance.
// Run from this folder: npx --prefix /home/user/driftwing-gp tsx first30.ts
import { Track as TrackBay, TrackKnobs } from './trackBay.ts';
import { lanternCircuit, foglineSprint, type BayRoute } from './bayRoutes.ts';
function build(def: BayRoute) { TrackKnobs.on = true; const t: any = new TrackBay(def); TrackKnobs.on = false; return t; }
const T: [string, number, number, number][] = [
  ['N tower top', -1640, 152, -1530], ['S tower top', -1640, 152, -830], ['island light', 240, 58, -1460],
  ['clock tower', 130, 65, -655], ['Lantern Hill lantern', 300, 102, -20], ['mast top', -360, 369, 1360], ['downtown', 950, 150, -100],
];
const show = (name: string, t: any, ss: number[]) => {
  console.log(`=== ${name}`);
  for (const s of ss) {
    const i = Math.round(s / t.ds), cx = t.x[i], cy = t.y[i] + 1.6, cz = t.z[i];
    const out = T.map(([n, x, y, z]) => {
      const dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz);
      const fwd = dx * t.tx[i] + dz * t.tz[i], right = dx * t.rx[i] + dz * t.rz[i];
      const b = (Math.atan2(right, fwd) * 180) / Math.PI, e = (Math.atan2(y - cy, d) * 180) / Math.PI;
      return `${n} ${b >= 0 ? '+' : ''}${b.toFixed(0)}/${e.toFixed(1)}/${(d / 1000).toFixed(2)}km`;
    });
    console.log(`  s ${s}: (${t.x[i].toFixed(0)}, ${t.y[i].toFixed(0)}, ${t.z[i].toFixed(0)}) yaw ${((Math.atan2(t.tx[i], t.tz[i]) * 180) / Math.PI).toFixed(0)} | ${out.join(' | ')}`);
  }
};
show('Fogline Run (bearing deg + right / elevation deg / distance)', build(foglineSprint()), [36, 112, 280, 444, 555, 650, 745, 857, 1027, 1106, 1377]);
show('Lantern Hill Circuit', build(lanternCircuit()), [0, 340, 640, 1348, 1791, 2192, 2590, 2700, 2918]);
