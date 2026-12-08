// Scratch: where the sun stands for each suggested Madrid event, at key places on the route,
// using tod.ts's own sun path (dayT = (hour-6.2)/12.9; elev = sin(dayT*pi)*0.95 rad; az = dayT*pi + sunYaw).
import { H } from '../sim/src/world/heightHook';
import { madridHeight } from '../sim/madridTerrain';
H.fn = madridHeight;
import { Track } from '../sim/src/world/track';
import * as R from '../sim/madridRoutes';

const deg = (r: number) => (r * 180) / Math.PI;
function sun(hour: number, yaw: number) {
  const dayT = (hour - 6.2) / 12.9;
  const elev = Math.sin(dayT * Math.PI) * 0.95;
  const az = dayT * Math.PI + yaw;
  const x = Math.cos(az) * Math.cos(elev), z = Math.sin(az) * Math.cos(elev);
  const bearing = (deg(Math.atan2(x, -z)) + 360) % 360; // 0 = north, 90 = east
  return { elev: deg(elev), bearing };
}
function heading(t: Track, s: number) {
  const i = Math.min(t.n - 2, Math.round(s / t.ds));
  return (deg(Math.atan2(t.x[i + 1] - t.x[i], -(t.z[i + 1] - t.z[i]))) + 360) % 360;
}
const rel = (b: number, h: number) => { let d = b - h; while (d > 180) d -= 360; while (d < -180) d += 360; return d; };

interface Ev { name: string; route: 'paseo' | 'anillo'; from: number; to: number; yaw: number; laps: number; spots: [string, number][] }
const sprintSpots: [string, number][] = [['grid', 30], ['R1 lip', 170], ['Glorieta', 440], ['gate lip', 708], ['underpass out', 1422], ['Diosa', 1898], ['Gran Via', 2300], ['Pl. Espana', 2736], ['R2 lip', 2830], ['Cuesta foot', 3300], ['promenade', 3600], ['R3 lip', 3690], ['finish', 3942]];
const circSpots: [string, number][] = [['line', 0], ['Acacias N', 400], ['Esq. Norte', 656], ['Av. Torres', 800], ['R1 lip', 1026], ['Glorieta', 1294], ['gate lip', 1564], ['Ronda R83', 1732], ['Coso', 2100]];
const evs: Ev[] = [
  { name: 'career opener sprint 17.9->18.7 yaw -0.60', route: 'paseo', from: 17.9, to: 18.7, yaw: -0.6, laps: 1, spots: sprintSpots },
  { name: 'sunset 18.6->19.4 yaw -0.60 (clock-driven; s~time)', route: 'paseo', from: 18.6, to: 19.4, yaw: -0.6, laps: 1, spots: sprintSpots },
  { name: 'dawn sprint 6.0->6.9 yaw +0.25', route: 'paseo', from: 6.0, to: 6.9, yaw: 0.25, laps: 1, spots: sprintSpots },
  { name: 'dawn sprint 6.0->6.9 yaw -0.60', route: 'paseo', from: 6.0, to: 6.9, yaw: -0.6, laps: 1, spots: sprintSpots },
  { name: 'time attack circuit 12.5->13.0 yaw 0', route: 'anillo', from: 12.5, to: 13.0, yaw: 0, laps: 1, spots: circSpots },
  { name: 'drift circuit 16.6->17.4 yaw 0', route: 'anillo', from: 16.6, to: 17.4, yaw: 0, laps: 1, spots: circSpots },
  { name: 'drift circuit 16.6->17.4 yaw -0.35', route: 'anillo', from: 16.6, to: 17.4, yaw: -0.35, laps: 1, spots: circSpots },
  { name: 'night circuit 20.8->21.8 yaw 0', route: 'anillo', from: 20.8, to: 21.8, yaw: 0, laps: 1, spots: circSpots },
];
const tracks = { paseo: new Track(R.paseoDorado()), anillo: new Track(R.anilloCaldera()) };
for (const e of evs) {
  const t = tracks[e.route];
  const L = e.route === 'paseo' ? 3942 - 36 : t.length;
  console.log(`\n== ${e.name}`);
  for (const [name, s] of e.spots) {
    const p = Math.min(1, (e.route === 'paseo' ? s - 36 : s) / L);
    const hour = e.from + (e.to - e.from) * Math.max(0, p);
    const sn = sun(hour, e.yaw), hd = heading(t, s);
    const where = Math.abs(rel(sn.bearing, hd)) < 30 ? 'AHEAD' : Math.abs(rel(sn.bearing, hd)) > 150 ? 'behind' : rel(sn.bearing, hd) > 0 ? 'right' : 'left';
    console.log(`${name.padEnd(14)} s=${String(s).padStart(4)} hour ${hour.toFixed(2)}  sun elev ${sn.elev.toFixed(1).padStart(5)}deg bearing ${sn.bearing.toFixed(0).padStart(3)}  road heading ${hd.toFixed(0).padStart(3)}  sun rel ${rel(sn.bearing, hd).toFixed(0).padStart(4)} ${where}`);
  }
}
// sunrise / sunset hours in the game's model
console.log('\nsun crosses the horizon at hour 6.2 and 19.1; elevation 10deg at', (6.2 + 12.9 * Math.asin(10 / deg(0.95)) / Math.PI).toFixed(2), 'and', (19.1 - 12.9 * Math.asin(10 / deg(0.95)) / Math.PI).toFixed(2));
for (const h of [17.0, 17.5, 17.9, 18.3, 18.7, 19.0, 19.1, 19.4, 19.6, 20.0, 20.6]) console.log(`hour ${h}: elev ${sun(h, 0).elev.toFixed(1)}`);
