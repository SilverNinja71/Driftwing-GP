// The arch's underside over the corridor and the wall line, with the arch centred at z -562.5 (P4) and the road along z -560.
import * as K from './kit.js';
const m = K.sundownArch(0);
const shift = 2.5; // the road's centre line in the arch's local frame (+z is south)
for (const [name, half] of [['corridor', 9.13], ['wall line', 9.53]] as const) {
  let low = Infinity, at = [0, 0];
  for (const p of m.parts) { const a = p.geo.getAttribute('position'); for (let i = 0; i < a.count; i++) {
    const x = a.getX(i), y = a.getY(i), z = a.getZ(i);
    if (z > shift - half && z < shift + half && y > 6.5 && y < low) { low = y; at = [x, z]; }
  } }
  console.log(`${name} ±${half}: lowest arch vertex above 6.5 m is ${low.toFixed(1)} m (local x ${at[0].toFixed(1)}, z ${at[1].toFixed(1)})`);
}
// any vertex inside the wall-line band below 6.5 m?
let n = 0; for (const p of m.parts) { const a = p.geo.getAttribute('position'); for (let i = 0; i < a.count; i++) {
  const y = a.getY(i), z = a.getZ(i); if (z > shift - 9.53 && z < shift + 9.53 && y > -0.5 && y <= 6.5) n++; } }
console.log(`vertices inside the wall-line band between road level and 6.5 m: ${n}`);
