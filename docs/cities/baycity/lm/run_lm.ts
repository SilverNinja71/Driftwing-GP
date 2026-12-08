// Landmark previews: the waterfront (clock pier, finger piers, turntable, Pelican Island) and the Rotunda
import { writeFileSync } from 'node:fs';
import { Kit } from './geo.ts';
import * as LM from './landmarks.ts';
import { terrain, water, roads } from './world.ts';
const o = 'out/';
const k = new Kit('lmA');
for (const f of [LM.clockPier, LM.turntable, LM.piers, LM.drawbridge, LM.canalBridge]) k.take(f(0));
k.take(LM.island(1)); k.take(LM.boats(0).k);
k.dump(o + 'lmWater');
terrain(-700, 700, -1000, -300, 6).dump(o + 'terrW');
const r = new Kit('rot'); r.take(LM.rotunda(0)); r.dump(o + 'lmRot');
terrain(-760, -420, -620, -330, 4).dump(o + 'terrR');
const golden = { sun: [-0.945, 0.21, 0.253], sunCol: [1.55, 1.08, 0.66], skyCol: [0.26, 0.3, 0.38], sky: [[118, 146, 182], [244, 206, 160]], hazeCol: [0.84, 0.78, 0.72], haze: 0.00045 };
const day = { sun: [-0.5, 0.62, 0.35], sunCol: [1.35, 1.2, 1.0], skyCol: [0.3, 0.36, 0.44], sky: [[122, 162, 205], [214, 226, 232]], hazeCol: [0.78, 0.82, 0.86], haze: 0.0005 };
writeFileSync(o + 'jobs_lm.json', JSON.stringify([
  { bases: [o + 'water', o + 'terrW', o + 'roadsAll', o + 'lmWater'], eye: [262, 9.5, -598], target: [140, 32, -660], fov: 60, W: 1280, H: 720, out: o + 'waterfront.png', label: 'the plaza: clock pier and campanile, the turntable and its car, finger piers (LOD0)', ...golden },
  { bases: [o + 'terrR', o + 'lmRot', o + 'roadsAll'], eye: [-676, 24, -420], target: [-605, 28, -470], fov: 55, W: 1280, H: 720, out: o + 'rotunda.png', label: 'the Rotunda from Lagoon Rise (LOD0)', ...day },
]));
