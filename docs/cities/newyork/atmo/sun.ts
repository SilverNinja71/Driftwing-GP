// Where the sun and moon stand for each New York event (tod.ts's own sun path), seen from the road,
// and the Arch Sunset check: the sun inside the west Granite tower's arch and between the Lumen Gate
// towers, from the chase camera (7 m behind, 2.6 m up) while the player crosses the bridge.
import { Track } from '../scripts/nyTrack';
import { buildRainlight, buildLumen } from '../scripts/nycRoutes';
const deg = (r: number) => (r * 180) / Math.PI;
function sunDir(hour: number, yaw: number) {
  const dayT = (hour - 6.2) / 12.9, elev = Math.sin(dayT * Math.PI) * 0.95, az = dayT * Math.PI + yaw;
  return { x: Math.cos(az) * Math.cos(elev), y: Math.sin(elev), z: Math.sin(az) * Math.cos(elev), elev: deg(elev) };
}
function moonDir(hour: number, yaw: number) {
  const c = (v: number) => Math.max(0, Math.min(1, v));
  const mt = (hour + 12 - 6.2) / 12.9, me = Math.max(0.35, Math.sin(c(mt) * Math.PI) * 0.9), maz = c(mt) * Math.PI + yaw + 0.4;
  return { x: Math.cos(maz) * Math.cos(me), y: Math.sin(me), z: Math.sin(maz) * Math.cos(me), elev: deg(me) };
}
// bearing: 0 = north (-z), 90 = east (+x)
const bearing = (x: number, z: number) => (deg(Math.atan2(x, -z)) + 360) % 360;
const rel = (b: number, h: number) => { let d = b - h; while (d > 180) d -= 360; while (d < -180) d += 360; return d; };
const R = new Track(buildRainlight().def), L = new Track(buildLumen().def);
const head = (t: Track, s: number) => { const i = Math.min(t.x.length - 2, Math.round(s / t.ds)); return bearing(t.x[i + 1] - t.x[i], t.z[i + 1] - t.z[i]); };
const sprint: [string, number][] = [['grid', 36], ['Ropewalk', 150], ['Ferry sweep', 290], ['Wharf Road', 380], ['slip lip', 436], ['the Quay', 950], ['the Jog', 1240], ['bascule lip', 1430], ['Anchorage Curve', 1800], ['E anchorage', 2158], ['E tower', 2342], ['crown', 2558], ['W tower', 2772], ['Leap lip', 3078], ['finish', 3596]];
const circuit: [string, number][] = [['line', 0], ['Lantern Av', 250], ['Clock St', 450], ['Iron Av', 900], ['Pier St', 1250], ['River Drive', 1550], ['Flyover', 1800], ['Big Left', 2100], ['Leap lip', 2277]];
interface Ev { name: string; t: Track; from: number; to: number; yaw: number; laps: number; sprint: boolean; spots: [string, number][] }
const evs: Ev[] = [
  { name: 'Rainlight Run (sprint) 19.3->20.1', t: R, from: 19.3, to: 20.1, yaw: 0, laps: 1, sprint: true, spots: sprint },
  { name: 'Night Mail (time attack) 20.4->20.9', t: R, from: 20.4, to: 20.9, yaw: 0, laps: 1, sprint: true, spots: sprint },
  { name: 'Lumen Nights (2 laps) 21.0->22.4, lap 1', t: L, from: 21.0, to: 22.4, yaw: 0, laps: 2, sprint: false, spots: circuit },
  { name: 'Belgian Blocks (drift, 1 lap) 22.4->22.9', t: L, from: 22.4, to: 22.9, yaw: 0, laps: 1, sprint: false, spots: circuit },
  { name: 'proposed dawn: Steam at Sunrise (circuit, 1 lap) 5.7->6.6 yaw -0.05', t: L, from: 5.7, to: 6.6, yaw: -0.05, laps: 1, sprint: false, spots: circuit },
  { name: 'proposed dawn B: Steam at Sunrise (circuit, 1 lap) 6.0->6.9 yaw -0.05', t: L, from: 6.0, to: 6.9, yaw: -0.05, laps: 1, sprint: false, spots: circuit },
];
for (const e of evs) {
  console.log(`\n== ${e.name}`);
  for (const [n, s] of e.spots) {
    const p = e.sprint ? (s - 36) / 3560 : s / (L.length * e.laps);
    const hour = e.from + (e.to - e.from) * Math.max(0, Math.min(1, p));
    const sd = sunDir(hour, e.yaw), md = moonDir(hour, e.yaw), h = head(e.t, s);
    const sb = bearing(sd.x, sd.z), mb = bearing(md.x, md.z);
    console.log(`${n.padEnd(16)} s ${String(s).padStart(4)} h ${hour.toFixed(2)}  sun ${sd.elev.toFixed(1).padStart(5)} deg rel ${rel(sb, h).toFixed(0).padStart(4)}  moon ${md.elev.toFixed(0)} deg rel ${rel(mb, h).toFixed(0).padStart(4)}  road heading ${h.toFixed(0)}`);
  }
}
// ---------------------------------------------------------------- Arch Sunset
// timeline (s, time) from LAYOUT 2.7 on the ideal line
const TL: [number, number][] = [[2158, 58.8], [2342, 61.8], [2558, 65.0], [2772, 67.9], [2858, 69.1], [3078, 72.3]];
const sAtTime = (t: number) => { for (let i = 0; i < TL.length - 1; i++) if (t <= TL[i + 1][1]) { const f = (t - TL[i][1]) / (TL[i + 1][1] - TL[i][1]); return TL[i][0] + f * (TL[i + 1][0] - TL[i][0]); } return TL[TL.length - 1][0]; };
for (const T of [88, 91, 94]) {
  console.log(`\n== Arch Sunset, sweep 18.3->19.0 by time / ${T} s, sunYaw 0.07; chase camera 7 m back, 2.6 m up, on the centreline`);
  let inside = 0, n = 0;
  for (let tm = 58.8; tm <= 69.01; tm += 0.6) {
    const s = sAtTime(tm), i = Math.round(s / R.ds);
    const cx = R.x[i] + 7, cy = R.y[i] + 2.6, cz = R.z[i];
    const hour = 18.3 + 0.7 * tm / T, d = sunDir(hour, 0.07);
    // west tower arch plane x = -215: opening |z| < 13, from the deck (27) to the spring (48), then a lancet to 62
    const tA = (-215 - cx) / d.x, zA = cz + tA * d.z, yA = cy + tA * d.y;
    let hw = 0; if (yA >= 27 && yA <= 48) hw = 13; else if (yA > 48 && yA < 62) hw = 13 * Math.sqrt(1 - ((yA - 48) / 14) ** 2);
    const inArch = cx > -215 && Math.abs(zA) < hw - 0.6;
    // Lumen Gate: x = -690, inner faces z = +-24, tops 150
    const tG = (-690 - cx) / d.x, zG = cz + tG * d.z, yG = cy + tG * d.y;
    const inGate = Math.abs(zG) < 24 && yG < 150;
    n++; if (inArch && inGate) inside++;
    console.log(`t ${tm.toFixed(1)} s ${s.toFixed(0)} x ${cx.toFixed(0)}  hour ${hour.toFixed(3)} sun ${d.elev.toFixed(2)} deg up, ${deg(Math.atan2(d.z, -d.x)).toFixed(2)} deg south of west | arch plane: z ${cx > -215 ? zA.toFixed(1) : '--'} y ${cx > -215 ? yA.toFixed(1) : '--'} ${inArch ? 'IN ARCH' : cx > -215 ? 'outside' : 'past it'} | gate z ${zG.toFixed(1)} y ${yG.toFixed(0)} ${inGate ? 'between towers' : ''}`);
  }
  console.log(`inside both ${inside}/${n} samples`);
}
console.log('\nsun crosses the horizon at 6.2 and 19.1 h; elevation at 19.0:', sunDir(19.0, 0).elev.toFixed(2), 'deg; 18.3:', sunDir(18.3, 0).elev.toFixed(2), 'deg');
