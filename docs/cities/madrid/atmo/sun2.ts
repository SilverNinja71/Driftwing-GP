import { H } from '../sim/src/world/heightHook';
import { madridHeight } from '../sim/madridTerrain';
H.fn = madridHeight;
import { Track } from '../sim/src/world/track';
import * as R from '../sim/madridRoutes';
const deg = (r: number) => (r * 180) / Math.PI;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
function sun(hour: number, yaw: number) {
  const dayT = (hour - 6.2) / 12.9, elev = Math.sin(dayT * Math.PI) * 0.95, az = dayT * Math.PI + yaw;
  const x = Math.cos(az) * Math.cos(elev), z = Math.sin(az) * Math.cos(elev);
  return { elev: deg(elev), bearing: (deg(Math.atan2(x, -z)) + 360) % 360 };
}
function moon(hour: number, yaw: number) {
  const mt = (hour + 12 - 6.2) / 12.9;
  const melev = Math.max(0.35, Math.sin(clamp(mt, 0, 1) * Math.PI) * 0.9);
  const maz = clamp(mt, 0, 1) * Math.PI + yaw + 0.4;
  const x = Math.cos(maz), z = Math.sin(maz);
  return { elev: deg(melev), bearing: (deg(Math.atan2(x, -z)) + 360) % 360 };
}
const t = new Track(R.anilloCaldera());
const hd = (s: number) => { const i = Math.round(s / t.ds); return (deg(Math.atan2(t.x[i + 1] - t.x[i], -(t.z[i + 1] - t.z[i]))) + 360) % 360; };
for (const [name, from, to, yaw] of [['time attack 12.5-13.0', 12.5, 13.0, -0.6], ['drift 16.6-17.4', 16.6, 17.4, -0.6]] as [string, number, number, number][]) {
  console.log(`== ${name} yaw ${yaw}`);
  for (const s of [0, 656, 800, 1026, 1294, 1564, 1732, 2100]) {
    const h = from + (to - from) * (s / t.length);
    const sn = sun(h, yaw); let rel = sn.bearing - hd(s); while (rel > 180) rel -= 360; while (rel < -180) rel += 360;
    console.log(`s ${s} hour ${h.toFixed(2)} elev ${sn.elev.toFixed(1)} bearing ${sn.bearing.toFixed(0)} heading ${hd(s).toFixed(0)} rel ${rel.toFixed(0)}`);
  }
}
for (const yaw of [0, -0.6, -1.8]) for (const h of [20.8, 21.8, 5.0, 6.0]) { const m = moon(h, yaw); console.log(`moon yaw ${yaw} hour ${h}: elev ${m.elev.toFixed(0)} bearing ${m.bearing.toFixed(0)}`); }
for (const yaw of [-0.6]) for (const h of [5.6, 6.0, 6.4, 6.9]) { const s = sun(h, yaw); console.log(`sun yaw ${yaw} hour ${h}: elev ${s.elev.toFixed(1)} bearing ${s.bearing.toFixed(0)}`); }
