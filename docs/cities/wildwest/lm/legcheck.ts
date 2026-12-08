// The arch's legs at road level (world z with the centre at -562.5) and each half's top.
import * as K from './kit.js';
const m = K.sundownArch(0);
const C = -562.5;
let nz = [Infinity, -Infinity], sz = [Infinity, -Infinity], topN = -Infinity, topS = -Infinity, xMax = 0, talus = [Infinity, -Infinity];
for (const p of m.parts.slice(0, 4)) { const a = p.geo.getAttribute('position'); for (let i = 0; i < a.count; i++) {
  const x = a.getX(i), y = a.getY(i), z = a.getZ(i);
  if (z < 0) topN = Math.max(topN, y); else topS = Math.max(topS, y);
  if (y > -0.3 && y < 0.3) { const w = C + z; if (z < 0) { nz = [Math.min(nz[0], w), Math.max(nz[1], w)]; } else { sz = [Math.min(sz[0], w), Math.max(sz[1], w)]; } xMax = Math.max(xMax, Math.abs(x)); }
} }
console.log(`at road level: north leg z ${nz[0].toFixed(1)}..${nz[1].toFixed(1)}, south leg z ${sz[0].toFixed(1)}..${sz[1].toFixed(1)}, |x| up to ${xMax.toFixed(1)}; tops: north half ${topN.toFixed(1)} m, south half ${topS.toFixed(1)} m`);
console.log('parts:', m.parts.map(p => p.col).join(' '));
