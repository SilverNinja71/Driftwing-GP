// Prints arc-length positions (s) of named spots on each route, the checkpoints, and the run-off end.
import { GREECE_ROUTES } from './greece-routes';
import { Track } from './track-gr';
import { naturalHeight, coast } from './greece-region';
const SPOTS: Record<string, [string, number, number][]> = {
  'greece-helios': [
    ['theatre (abeam orchestra)', 18, 268], ['agora corner apex', -245, 225], ['waterfront start', -300, 115], ['waterfront end', -312, -12],
    ['beach', -440, -155], ['old port / Skala foot', -554, -207], ['hairpin 1 apex', -744, -366], ['hairpin 2 apex', -472, -395],
    ['Skala top', -662, -553], ['Mill Ridge ramp', -740, -585], ['Asprochori east', -1005, -387], ['kamara', -1100, -348],
    ['balcony start', -1150, -341], ['balcony end', -1290, -335], ['stair jump', -1330, -340], ['launch', -1540, -340],
    ['cove head', -1650, -463], ['land', -1765, -340], ['temple abeam', -1960, -336],
  ],
  'greece-akropolis': [
    ['S/F', 40, 268], ['agora corner apex', -222, 214], ['Propylaia cutting', -150, -44], ['Propylaia gate', -85, -30],
    ['Parthenon abeam', 62, -22], ['launch', 188, -22], ['viaduct top', 216, -55], ['viaduct foot', 258, -108], ['land', 414, -11],
    ['sweep apex', 626, 140], ['dig ramp', 298, 270],
  ],
};
for (const [id, mk] of Object.entries(GREECE_ROUTES)) {
  const def = mk();
  const t = new Track(def as never);
  console.log(`${id}: n ${t.n}, ds ${t.ds}, length ${t.length.toFixed(0)}, start ${(t.startIndex * t.ds).toFixed(0)}, finish ${(t.finishIndex * t.ds).toFixed(0)}, raceEnd ${(t.raceEnd * t.ds).toFixed(0)}`);
  for (const [name, x, z] of SPOTS[id] ?? []) {
    const i = (t as any).nearestGlobal(x, z);
    const h = Math.atan2(t.x[(i + 1) % t.n] - t.x[i], t.z[(i + 1) % t.n] - t.z[i]) * 180 / Math.PI;
    console.log(`  ${name.padEnd(26)} s ${(i * t.ds).toFixed(0).padStart(5)}  (${t.x[i].toFixed(0)}, ${t.y[i].toFixed(1)}, ${t.z[i].toFixed(0)})  bearing ${h.toFixed(0)}  halfW ${t.halfW[i].toFixed(1)}`);
  }
  console.log('  checkpoints (s):', (t.checkpoints as number[]).map((c) => (c * t.ds).toFixed(0)).join(' '));
  const last = t.n - 1;
  console.log(`  last sample (${t.x[last].toFixed(0)}, ${t.y[last].toFixed(1)}, ${t.z[last].toFixed(0)}) ground ${naturalHeight(t.x[last], t.z[last]).toFixed(1)} coast d ${coast(t.x[last], t.z[last]).d.toFixed(0)} m`);
}
