import { PLATFORMS, naturalHeight } from '../tools/greece-region';
PLATFORMS[0] = { x: 62, z: 76, r: 36, y: 60, blend: 12 };
for (const z of [180, 120, 60, 0, -40]) {
  const row: string[] = [];
  for (let x = -400; x <= -296; x += 8) row.push(naturalHeight(x, z).toFixed(1));
  console.log(`z ${z}: x -400..-296 step 8:`, row.join(' '));
}
for (const z of [-150, -170, -190, -210, -230]) {
  const row: string[] = [];
  for (let x = -640; x <= -480; x += 10) row.push(naturalHeight(x, z).toFixed(1));
  console.log(`z ${z}: x -640..-480 step 10:`, row.join(' '));
}
