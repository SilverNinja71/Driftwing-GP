// Road grade where the measured crest jumps land (proposed pipeline), for §6 request 4.
import { Track as TrackBay, TrackKnobs } from './trackBay.ts';
import { lanternCircuit, foglineSprint } from './bayRoutes.ts';
TrackKnobs.on = true;
const f = new TrackBay(foglineSprint()), l = new TrackBay(lanternCircuit());
TrackKnobs.on = false;
const g = (t: any, s: number) => (t.grade[Math.round(s / t.ds)] * 100).toFixed(1) + ' %';
// take-off s + flight length (m), Puffin and Albatross, from out_v8_sim.txt
for (const [name, t, jumps] of [
  ['fogline', f, [[2580, 20], [2742, 12], [2890, 44], [2580, 30], [2736, 40], [2872, 82]]],
  ['lantern', l, [[2679, 38], [2791, 50], [2681, 56], [2791, 68]]],
] as const) console.log(name, jumps.map(([s, d]) => `${s}+${d}: lands at ${s + d} on ${g(t, s + d)}`).join('; '));
