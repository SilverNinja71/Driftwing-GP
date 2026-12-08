// Build the hero trees at each LOD, print triangle counts, dump previews.
import { writeFileSync } from 'node:fs';
import { motherTree, turnstileTree, terraceFig } from './trees';
import { Kit, box } from './geo';

const out = 'out/';
const rows: string[] = [];
for (const [name, f] of [['mother', motherTree], ['turnstile', turnstileTree], ['fig', terraceFig]] as const) {
  for (const lod of [0, 1, 2] as const) {
    const k = f({ lod });
    const b = k.bbox();
    rows.push(`${name.padEnd(10)} LOD${lod}: ${String(k.tris()).padStart(6)} tris ${JSON.stringify(k.byMat())}  bbox x ${b.min.x.toFixed(1)}..${b.max.x.toFixed(1)} y ${b.min.y.toFixed(1)}..${b.max.y.toFixed(1)} z ${b.min.z.toFixed(1)}..${b.max.z.toFixed(1)}`);
    k.dump(`${out}${name}${lod}`);
  }
}
// a ground disc and a 1.8 m figure + a 4.5 m car for scale
const g = new Kit('ground');
g.add(box(400, 0.2, 400, 0, -0.1, 0), '#4a4030');
g.add(box(4.5, 1.3, 1.9, 22, 0.65, 4), '#d23a2a');
g.dump(`${out}ground`);
console.log(rows.join('\n'));
const jobs = [
  { bases: [`${out}ground`, `${out}mother0`], eye: [0, 50, 260], target: [0, 50, 0], ortho: 240, out: `${out}mother-elev.png`, label: 'Mother Tree LOD0, elevation (ortho 240 m wide)', haze: 0.0 },
  { bases: [`${out}ground`, `${out}mother1`], eye: [0, 50, 260], target: [0, 50, 0], ortho: 240, out: `${out}mother-elev-lod1.png`, label: 'Mother Tree LOD1', haze: 0.0 },
  { bases: [`${out}ground`, `${out}mother2`], eye: [0, 50, 260], target: [0, 50, 0], ortho: 240, out: `${out}mother-elev-lod2.png`, label: 'Mother Tree LOD2', haze: 0.0 },
  { bases: [`${out}ground`, `${out}mother0`], eye: [55, 8, 70], target: [0, 40, 0], fov: 70, out: `${out}mother-foot.png`, label: 'Mother Tree from the road, 90 m off, eye 8 m', haze: 0.002 },
  { bases: [`${out}ground`, `${out}mother0`], eye: [0, 260, 1], target: [0, 0, 0], ortho: 120, out: `${out}mother-plan.png`, label: 'plan', haze: 0.0 },
  { bases: [`${out}ground`, `${out}turnstile0`], eye: [0, 25, 90], target: [0, 22, 0], ortho: 70, out: `${out}turnstile-elev.png`, label: 'Turnstile Tree LOD0 (ortho 70 m)', haze: 0 },
  { bases: [`${out}ground`, `${out}turnstile0`], eye: [24, 3, 20], target: [0, 14, 0], fov: 75, out: `${out}turnstile-near.png`, label: 'Turnstile Tree from the hairpin (eye 3 m)', haze: 0.002 },
];
writeFileSync(`${out}jobs-trees.json`, JSON.stringify(jobs));
