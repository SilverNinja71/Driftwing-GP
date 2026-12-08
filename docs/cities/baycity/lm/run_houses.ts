// House sheet: L0 gable/canted, L0 flat/square, L1 gable, L1 flat, hero, from the street at 3/4.
import * as THREE from 'three';
import { writeFileSync } from 'node:fs';
import { Kit, box } from './geo.ts';
import { victorian, PASTEL } from './houses.ts';
const o = 'out/';
const k = new Kit('sheet');
const specs: any[] = [
  { type: 'gable', bay: 'canted', lod: 0, body: PASTEL.lavender, floors: 3 },
  { type: 'flat', bay: 'square', lod: 0, body: PASTEL.mint, floors: 3 },
  { type: 'gable', bay: 'square', lod: 0, body: PASTEL.butter, floors: 2, stairs: 'recessed' },
  { type: 'gable', bay: 'canted', lod: 1, body: PASTEL.rose, floors: 3 },
  { type: 'flat', bay: 'canted', lod: 1, body: PASTEL.sky, floors: 3 },
  { type: 'gable', bay: 'canted', lod: 0, body: PASTEL.sage, floors: 3, hero: true, accent: '#5b6e3e' },
];
specs.forEach((s, i) => {
  const h = victorian({ w: 8, d: 18, plinth: 2.4, side: i % 2 ? -1 : 1, stairs: 'front', windows: true, ...s });
  h.apply(new THREE.Matrix4().makeTranslation(i * 9.5, 0, 0));
  k.take(h);
});
k.add(box(70, 0.2, 30, 24, -0.1, -5), '#8f8a82');
k.dump(o + 'sheet');
const day = { sun: [-0.5, 0.62, 0.35], sunCol: [1.35, 1.2, 1.0], skyCol: [0.3, 0.36, 0.44], sky: [[122, 162, 205], [214, 226, 232]], hazeCol: [0.78, 0.82, 0.86], haze: 0.0005 };
writeFileSync(o + 'jobs_houses.json', JSON.stringify([
  { bases: [o + 'sheet'], eye: [52, 9, 26], target: [22, 6, -6], fov: 50, W: 1280, H: 720, out: o + 'house-sheet.png', label: 'L0 gable/canted, L0 flat/square, L0 2-storey, L1 gable, L1 flat, hero (window patches stand in for the atlas)', ...day },
]));
