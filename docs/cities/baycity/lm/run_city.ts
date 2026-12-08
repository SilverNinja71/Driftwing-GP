// City previews: the Cable Drop's view to Pelican Island, Painted Row from its park, and the city seen from
// mid-span. Lots switch L0/L1/L2 by their block's distance from the eye (Medium: 160 m, 650 m).
import * as THREE from 'three';
import { writeFileSync } from 'node:fs';
import { Kit, mesh, quad } from './geo.ts';
import { lots, Lot } from './city.ts';
import { victorian, paintedRow, PASTEL, ROOF } from './houses.ts';
import * as LM from './landmarks.ts';
import { bridge } from './bridge.ts';
import { terrain, water, roads, fogDeck } from './world.ts';
import { lan } from './tracks.ts';
import { bayHeight } from '../scripts/bayRegion.ts';

const o = 'out/';
const ALL = lots();
function city(eye: [number, number], D0: number, D1: number, maxD = 4000) {
  const k = new Kit('city');
  const byBlock = new Map<string, Lot[]>();
  for (const l of ALL) { if (!byBlock.has(l.block)) byBlock.set(l.block, []); byBlock.get(l.block)!.push(l); }
  for (const bl of byBlock.values()) {
    let dn = 1e9;
    for (const l of bl) dn = Math.min(dn, Math.hypot(l.x - eye[0], l.z - eye[1]) - 10);
    const lod = dn < D0 ? 0 : dn < D1 ? 1 : 2;
    for (const l of bl) {
      if (Math.hypot(l.x - eye[0], l.z - eye[1]) > maxD) continue;
      const m = new THREE.Matrix4().makeRotationY(l.yaw).setPosition(l.x, l.y, l.z);
      const body = PASTEL[l.colour];
      if (lod < 2) {
        const h = victorian({ ...l, body, lod: lod as 0 | 1, windows: lod === 0 });
        // foundation down the slope (hidden where the ground is higher)
        h.add(new THREE.BoxGeometry(l.w, 6, l.d).translate(0, -3, -l.d / 2), '#9e978c');
        k.take(h.apply(m));
      } else {
        const H = l.plinth + (l.floors - 1) * 3.5, gable = l.type === 'gable';
        const tris = [...quad([-l.w / 2, -3, 0], [l.w / 2, -3, 0], [l.w / 2, H, 0], [-l.w / 2, H, 0])];
        if (gable) tris.push([-l.w / 2, H, 0, l.w / 2, H, 0, 0, H + 3.4, 0], ...quad([-l.w / 2, H, 0], [0, H + 3.4, 0], [0, H + 3.4, -l.d], [-l.w / 2, H, -l.d]), ...quad([0, H + 3.4, 0], [l.w / 2, H, 0], [l.w / 2, H, -l.d], [0, H + 3.4, -l.d]));
        else tris.push(...quad([-l.w / 2, H + 1.2, 0], [l.w / 2, H + 1.2, 0], [l.w / 2, H + 1.2, -l.d], [-l.w / 2, H + 1.2, -l.d]), ...quad([-l.w / 2, H, 0], [l.w / 2, H, 0], [l.w / 2, H + 1.2, 0], [-l.w / 2, H + 1.2, 0]));
        const g = mesh(tris).applyMatrix4(m);
        k.add(g, (x, y, z, nx, ny) => (ny > 0.3 && gable ? ROOF : body));
      }
    }
  }
  return k;
}
function landmarks(lod: 0 | 1) {
  const k = new Kit('landmarks');
  for (const f of [LM.clockPier, LM.island, LM.brickFort, LM.rotunda, LM.lookout, LM.hotels, LM.mast, LM.drawbridge, LM.canalBridge, LM.turntable, LM.lantern, LM.reservoir, LM.viewpoint, LM.piers]) k.take(f(lod));
  k.take(LM.downtown(lod).k); k.take(LM.boats(lod).k);
  return k;
}
const golden = { sun: [-0.945, 0.21, 0.253], sunCol: [1.55, 1.08, 0.66], skyCol: [0.26, 0.3, 0.38], sky: [[118, 146, 182], [244, 206, 160]], hazeCol: [0.84, 0.78, 0.72], haze: 0.00045 };
const day = { sun: [-0.5, 0.62, 0.35], sunCol: [1.35, 1.2, 1.0], skyCol: [0.3, 0.36, 0.44], sky: [[122, 162, 205], [214, 226, 232]], hazeCol: [0.78, 0.82, 0.86], haze: 0.0005 };

// A: the top of the Cable Drop, looking north at Pelican Island
const dropI = Math.round(2600 / lan.ds);
const eyeA: [number, number, number] = [300 - 0.5, lan.y[dropI] + 2.8, lan.z[dropI] + 9];
city([eyeA[0], eyeA[2]], 160, 650, 2200).dump(o + 'cityA');
terrain(-420, 1000, -1700, 60, 10).dump(o + 'terrA');
landmarks(0).dump(o + 'lm0'); landmarks(1).dump(o + 'lm1');
roads().dump(o + 'roadsAll');
water(-3000, 1500, -2700, 300).dump(o + 'water');
// B: Painted Row from the park across Ridge Street
paintedRow(true).dump(o + 'row');
city([30, -36], 160, 650, 900).dump(o + 'cityB');
terrain(-160, 220, -260, 40, 4).dump(o + 'terrB2');
// C: from mid-span, the city to the south-east (everything far)
city([-1640, -1180], 0, 0, 5000).dump(o + 'cityC');
terrain(-1800, 1250, -1700, 950, 20).dump(o + 'terrC');
bridge(0).dump(o + 'bridge0');
fogDeck().dump(o + 'fog');
const jobs = [
  { bases: [o + 'water', o + 'terrA', o + 'roadsAll', o + 'cityA', o + 'lm1', o + 'row'], eye: eyeA, target: [300, 34, -1460], fov: 60, W: 1280, H: 720, out: o + 'cable-drop.png', label: 'top of the Cable Drop (Lantern s 2,600): Pelican Island dead ahead; rows L0 < 160 m, L1 < 650 m, L2 beyond', ...golden },
  { bases: [o + 'terrB2', o + 'roadsAll', o + 'cityB', o + 'row'], eye: [30, 71.2, -36], target: [16, 72.5, -100], fov: 58, W: 1280, H: 720, out: o + 'painted-row.png', label: 'Painted Row from its park, across Ridge Street (window patches stand in for the atlas)', ...day },
  { bases: [o + 'water', o + 'terrC', o + 'roadsAll', o + 'cityC', o + 'lm1', o + 'bridge0', o + 'fog'], eye: [-1640, 60, -1180], target: [-150, 40, -250], fov: 55, W: 1280, H: 720, out: o + 'city-from-span.png', label: 'mid-span, looking south-east over the city (all rows at L2, landmarks at L1)', ...golden },
];
writeFileSync(o + 'jobs_city.json', JSON.stringify(jobs));
console.log('eyeA', eyeA.map((v) => v.toFixed(1)).join(', '));
