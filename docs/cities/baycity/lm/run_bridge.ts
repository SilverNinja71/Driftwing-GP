import { writeFileSync } from 'node:fs';
import { bridge, bridgeParts, T } from './bridge.ts';
import { deckY } from './tracks.ts';
import { terrain, water, roads, fogDeck } from './world.ts';
const o = 'out/';
bridge(0).dump(o + 'bridge0'); bridge(1).dump(o + 'bridge1'); bridgeParts(0).tower.dump(o + 'tower0'); bridgeParts(1).tower.dump(o + 'tower1');
terrain(-2150, -1130, -2060, -440, 10).dump(o + 'terrB');
water(-3000, 1500, -2700, 300).dump(o + 'water');
roads((x, z) => x < -1000).dump(o + 'roadsB');
fogDeck().dump(o + 'fog');
const golden = { sun: [-0.945, 0.21, 0.253], sunCol: [1.55, 1.08, 0.66], skyCol: [0.26, 0.3, 0.38], sky: [[118, 146, 182], [244, 206, 160]], hazeCol: [0.86, 0.78, 0.7], haze: 0.00055 };
const yd = deckY(-1640);
const jobs = [
  { bases: [o + 'water', o + 'terrB', o + 'roadsB', o + 'bridge0'], eye: [-250, 92, -1180], target: [-1640, 92, -1180], ortho: 1150, W: 1600, H: 460, out: o + 'bridge-elevation.png', label: 'bridge from the east (ortho, LOD 0)', haze: 0.0, sun: [-0.4, 0.6, 0.5] },
  { bases: [o + 'water', o + 'terrB', o + 'roadsB', o + 'bridge0', o + 'fog'], eye: [-1395, 66, -905], target: [-1640, 96, -1430], fov: 55, W: 1280, H: 720, out: o + 'bridge-golden.png', label: 'golden hour from the bay, fog in the strait (LOD 0)', ...golden },
  { bases: [o + 'water', o + 'terrB', o + 'roadsB', o + 'bridge0', o + 'fog'], eye: [-1638, yd + 1.6, -1655], target: [-1640, yd + 22, -1530], fov: 60, W: 1280, H: 720, out: o + 'deck-portal.png', label: 'driver: s 1,000, 125 m before the north portal', ...golden },
  { bases: [o + 'tower0'], eye: [-1640, 80, -1180], target: [-1640, 80, -1530], ortho: 100, W: 600, H: 1000, out: o + 'tower-front.png', label: 'north tower from the south (ortho, LOD 0)', haze: 0, sun: [0.35, 0.5, 0.8] },
  { bases: [o + 'tower1'], eye: [-1640, 80, -1180], target: [-1640, 80, -1530], ortho: 100, W: 600, H: 1000, out: o + 'tower-front-lod1.png', label: 'LOD 1', haze: 0, sun: [0.35, 0.5, 0.8] },
  { bases: [o + 'water', o + 'terrB', o + 'bridge1', o + 'fog'], eye: [-60, 60, -605], target: [-1640, 90, -1180], fov: 20, W: 1280, H: 720, out: o + 'bridge-far.png', label: 'LOD 1 from the finish line, 1.7 km (fov 20)', ...golden },
];
writeFileSync(o + 'jobs_bridge.json', JSON.stringify(jobs));
