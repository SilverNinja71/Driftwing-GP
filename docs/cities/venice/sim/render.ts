// Map render: land, canals, lagoon, route(s), bridges, gates, landmarks.
import { Img } from './mapLib';
import { naturalHeight, inCanal } from './veniceRegion';
import { Track } from './track';
import { laguna, ponteLungo } from './vroutes';
import { LANDMARKS } from './landmarks';

const [minx, minz, maxx, maxz, scale, out] = [Number(process.argv[2] ?? -800), Number(process.argv[3] ?? -350), Number(process.argv[4] ?? 450), Number(process.argv[5] ?? 300), Number(process.argv[6] ?? 1), process.argv[7] ?? 'map.png'];
const W = Math.round((maxx - minx) / scale), H = Math.round((maxz - minz) / scale);
const img = new Img(W, H, minx, minz, scale);
for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
  const x = minx + X * scale, z = minz + Y * scale;
  const h = naturalHeight(x, z);
  let c = h < 0 ? (inCanal(x, z) ? [40, 120, 150] : [30, 90, 140]) : h > 2.5 ? [120, 150, 100] : [205, 190, 160];
  if ((Math.round(x) % 100 === 0 || Math.round(z) % 100 === 0) && scale <= 2) c = c.map((v) => v * 0.85);
  img.set(X, Y, c);
}
const which = process.argv[8] ?? 'both';
const routes = [...(which !== 'sprint' ? [new Track(laguna())] : []), ...(which !== 'circuit' ? [new Track(ponteLungo())] : [])];
const cols = [[200, 40, 40], [140, 40, 200]];
routes.forEach((t, ri0) => { const ri = t.closed ? 0 : 1;
  for (let i = 0; i < t.n; i++) {
    const c = t.bridge[i] ? [250, 250, 250] : cols[ri];
    const hw = t.halfW[i];
    for (let l = -hw; l <= hw; l += scale * 0.7) img.dot(t.x[i] + t.rx[i] * l, t.z[i] + t.rz[i] * l, c);
    // corridor edge (asphalt + shoulder)
    const e = hw + t.shoulder;
    img.dot(t.x[i] + t.rx[i] * e, t.z[i] + t.rz[i] * e, [60, 60, 60]);
    img.dot(t.x[i] - t.rx[i] * e, t.z[i] - t.rz[i] * e, [60, 60, 60]);
  }
  for (let s = 0; s < t.length; s += 100) { const i = Math.round(s / t.ds); img.text(t.x[i] + 6, t.z[i] + 6, String(s), [0, 0, 0]); }
  for (const g of t.gates) {
    img.line(g.start[0], g.start[2], g.target[0], g.target[2], [255, 200, 0], 1);
    img.dot(g.start[0], g.start[2], [255, 120, 0], 3);
    img.dot(g.target[0], g.target[2], [0, 200, 0], 3);
  }
  img.dot(t.x[0], t.z[0], [0, 0, 0], 4);
});
for (const l of LANDMARKS) {
  const c = l.kind === 'hero' ? [255, 215, 0] : l.kind === 'ring' ? [255, 0, 255] : l.kind === 'crowd' ? [0, 160, 255] : [90, 60, 40];
  if (l.w && l.d) img.rect(l.x, l.z, l.w, l.d, c); else img.dot(l.x, l.z, c, 3);
  img.text(l.x + 4, l.z - 12, l.tag, [20, 20, 20]);
}
img.save(out);
console.log('wrote', out, W, H);
