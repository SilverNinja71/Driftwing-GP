import { naturalHeight } from './greece-region';
const [x0, x1, dx, z0, z1, dz] = process.argv.slice(2).map(Number);
let hdr = '      z\\x';
for (let x = x0; x <= x1; x += dx) hdr += String(x).padStart(6);
console.log(hdr);
for (let z = z0; z <= z1; z += dz) {
  let row = String(z).padStart(9);
  for (let x = x0; x <= x1; x += dx) row += naturalHeight(x, z).toFixed(0).padStart(6);
  console.log(row);
}
