// Road heights and headings at the section boundaries quoted in LAYOUT.md (both routes).
import { Track } from './track';
import { sundownRun, goldspurLoop } from './wwRoutes';
const tun = { from: 1758, to: 1966 }, bends = { from: 1114, to: 1634 };
const sprint = new Track(sundownRun(tun, bends)), loop = new Track(goldspurLoop({ from: 1247, to: 1457 }));
const show = (t: Track, list: number[]) => console.log(t.def.id + ': ' + list.map((s) => {
  const i = Math.min(t.n - 1, Math.round(s / t.ds)), j = Math.min(t.n - 1, i + 1);
  const hdg = ((Math.atan2(t.x[j] - t.x[i], -(t.z[j] - t.z[i])) * 180) / Math.PI + 360) % 360;
  return `s${s}: (${t.x[i].toFixed(0)}, ${t.z[i].toFixed(0)}) y ${t.y[i].toFixed(1)} hdg ${hdg.toFixed(0)}`;
}).join('\n  '));
show(sprint, [0, 36, 205, 300, 520, 780, 870, 960, 1050, 1114, 1300, 1500, 1634, 1758, 1966, 2062, 2080, 2150, 2226, 2296, 2392, 2484, 2556, 2700, 2900, 3100, 3300, 3500, 3700, 3976, 4006, 4300, 4486, 4626]);
show(loop, [0, 140, 300, 560, 700, 830, 954, 1100, 1250, 1350, 1460, 1600]);
