// The arch's clear span (local frame: -z is the world's north) at road level and clear height over the road, from the prototype mesh.
import * as K from './kit.ts';
const m = K.sundownArch(0);
let minS = Infinity, minN = Infinity, minTop = Infinity, maxY = -Infinity;
for (const p of m.parts) { const a = p.geo.getAttribute('position'); for (let i = 0; i < a.count; i++) {
  const x = a.getX(i), y = a.getY(i), z = a.getZ(i);
  maxY = Math.max(maxY, y);
  if (y > 0 && y < 6.5 && Math.abs(x) < 9) { if (z < 0) minN = Math.min(minN, -z); else minS = Math.min(minS, z); /* local -z is the world north */ }
  if (Math.abs(z) < 9.1 && Math.abs(x) < 9 && y > 10) minTop = Math.min(minTop, y);
} }
console.log(`inner faces at road level (0-6.5 m): south ${minS.toFixed(1)} m, north ${minN.toFixed(1)} m from the centre line; underside over the corridor ${minTop.toFixed(1)} m; top ${maxY.toFixed(1)} m`);
// With the arch moved north of the road (P4: centre z -562.5, road centre z -560), the corridor (±9.13) is local z -6.63..11.63.
const shift = 2.5;
let minTop2 = Infinity;
for (const p of m.parts) { const a = p.geo.getAttribute('position'); for (let i = 0; i < a.count; i++) {
  const x = a.getX(i), y = a.getY(i), z = a.getZ(i);
  if (z > -9.13 + shift && z < 9.13 + shift && Math.abs(x) < 9 && y > 10) minTop2 = Math.min(minTop2, y);
} }
console.log(`moved ${shift} m north: inner faces ${(16.9 + shift).toFixed(1)} m (north) and ${(17.0 - shift).toFixed(1)} m (south) from the road's centre line; underside over the corridor ${minTop2.toFixed(1)} m`);
