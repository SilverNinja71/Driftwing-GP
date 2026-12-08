import { naturalHeight, inRiver, waterDist } from './romeRegion';
const out: string[] = [];
let n = 0;
for (let x = -2400; x <= 3600; x += 5) for (let z = -2400; z <= 3600; z += 5) {
  n++;
  const h = naturalHeight(x, z);
  if (h < 0 && !inRiver(x, z)) out.push(`(${x}, ${z}) h ${h.toFixed(2)} waterDist ${waterDist(x, z).toFixed(1)}`);
}
console.log(`${out.length} of ${n} samples below 0 outside the water`); console.log(out.slice(0, 12).join('\n'));
