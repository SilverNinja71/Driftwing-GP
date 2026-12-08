// CITY.md's check entries and placements, measured against both routes with GHW 8.6. Read-only on the game.
import { PLATFORMS, naturalHeight, biomeAt } from '../tools/greece-region';
import { GREECE_ROUTES } from '../tools/greece-routes';
import { Track, glideShape } from '../tools/track-gr';
PLATFORMS[0] = { x: 62, z: 76, r: 36, y: 60, blend: 12 };
const GHW = 8.6;
const T: Record<string, any> = {};
for (const id of ['greece-helios', 'greece-akropolis']) T[id] = new Track(GREECE_ROUTES[id]() as never);
const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2);
function corridorGap(t: any, x: number, z: number) {
  let best = Infinity; const segs = t.closed ? t.n : t.n - 1;
  for (let a = 0; a < segs; a++) {
    const b = (a + 1) % t.n, ax = t.x[a], az = t.z[a], dx = t.x[b] - ax, dz = t.z[b] - az, l2 = dx * dx + dz * dz;
    const u = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
    best = Math.min(best, Math.hypot(x - ax - dx * u, z - az - dz * u) - (t.halfW[a] * (1 - u) + t.halfW[b] * u + t.shoulder));
  }
  return best;
}
function glideOff(t: any, x: number, z: number) {
  let best = Infinity;
  for (const g of t.gates) {
    const ax = g.start[0], az = g.start[2], dx = g.target[0] - ax, dz = g.target[2] - az, l2 = dx * dx + dz * dz;
    const u = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
    best = Math.min(best, Math.hypot(x - ax - dx * u, z - az - dz * u));
  }
  return best;
}
function frame(id: string, s: number) {
  const t = T[id]; const i = Math.round(s / t.ds) % t.n;
  const j = (i + 1) % t.n, k = (i - 1 + t.n) % t.n;
  let fx = t.x[j] - t.x[k], fz = t.z[j] - t.z[k]; const l = Math.hypot(fx, fz); fx /= l; fz /= l;
  // right-hand normal (heading east, right is south +z): (-fz, fx)
  return { x: t.x[i], y: t.y[i], z: t.z[i], fx, fz, rx: -fz, rz: fx, halfW: t.halfW[i], bearing: Math.atan2(fx, fz) * 180 / Math.PI };
}
function at(id: string, s: number, along: number, lat: number) {
  const f = frame(id, s); return { x: f.x + f.fx * along + f.rx * lat, z: f.z + f.fz * along + f.rz * lat };
}
function report(name: string, x: number, z: number, r: number, h: number) {
  const parts: string[] = [];
  let worst = Infinity;
  for (const id of Object.keys(T)) {
    const cg = corridorGap(T[id], x, z) - r; const go = glideOff(T[id], x, z) - GHW - r;
    const tall = h > 10 ? go - 16 : go;
    worst = Math.min(worst, cg, go);
    parts.push(`${id.slice(7)} corr ${f1(cg)} glide ${f1(go)}${h > 10 ? ` tall ${f1(tall)}${tall < 4 ? ' FAIL' : ''}` : ''}`);
  }
  console.log(`${name.padEnd(22)} (${f1(x)}, ${f1(naturalHeight(x, z))}, ${f1(z)}) r ${r} h ${h} | ${parts.join(' | ')}${worst < 5 ? '  <5' : ''}`);
}
// 1. road-relative pieces at the Propylaia (circuit s 672)
const P = frame('greece-akropolis', 672);
console.log('Propylaia frame', f1(P.x), f1(P.y), f1(P.z), 'bearing', f1(P.bearing), 'halfW', f2(P.halfW), 'rot', (P.bearing * Math.PI / 180 - Math.PI).toFixed(4));
for (const [name, al, la, r, h] of [['picture hall a', -14.5, -20.8, 5.3, 9], ['picture hall b', -7.5, -20.8, 5.3, 9], ['nike bastion a', -26, 21.5, 6, 13], ['nike bastion b', -18, 21.5, 6, 13], ['gate half N', 0, -20, 6.5, 14], ['gate half S', 0, 20, 6.5, 14]] as const) {
  const p = at('greece-akropolis', 672, al, la); report(name, p.x, p.z, r, h);
}
// 2. fixed site entries
const list: [string, number, number, number, number][] = [
  ['parthenon', 62, 76, 38, 22], ['maiden temple', -5, 6, 12.8, 13],
  ['stoa W', -96.75, 299, 9, 15], ['stoa M', -50.25, 299, 9, 15], ['stoa E', -3.75, 299, 9, 15],
  ['cavea', 18, 176, 34, 4], ['stage', 18, 225.5, 3.5, 6.5],
  ['dig W', 280, 306, 15, 3], ['dig M', 300, 306, 15, 3], ['dig E', 320, 306, 15, 3],
  ['helios temple', -1960, -258, 28, 12], ['lighthouse', -2110, -295, 3, 14],
  ['palaestra 505,135', 505, 135, 20, 6], ['palaestra 550,120', 550, 120, 20, 6], ['palaestra 545,135', 545, 135, 20, 6], ['palaestra 462,140', 462, 140, 20, 6],
  ['balcony church', -1180, -312, 9, 12], ['bell tower', -1240, -306, 2.9, 14], ['kato church', -170, 322, 7, 12],
  ['chapel h1', -785, -362, 5, 6], ['chapel h2', -445, -410, 5, 6], ['cove chapel', -1650, -438, 4.3, 6],
  ['mill 1', -805, -540, 3.4, 13], ['mill 2', -778, -540, 3.4, 13], ['mill 3', -751, -540, 3.4, 13], ['mill 4', -724, -540, 3.4, 13], ['mill 5', -697, -540, 3.4, 13],
  ['lion 1', 142.2, -37.9, 1.5, 4], ['lion 2', 142.2, -6.1, 1.5, 4], ['lion 3', 154.2, -37.9, 1.5, 4], ['lion 4', 154.2, -6.1, 1.5, 4],
];
for (const [n, x, z, r, h] of list) report(n, x, z, r, h);
// 3. the palaestra's ground: height range over the 40 x 40 court
for (const [x, z] of [[505, 135], [550, 120], [545, 135], [462, 140]]) {
  let lo = Infinity, hi = -Infinity; for (let a = -20; a <= 20; a += 5) for (let b = -20; b <= 20; b += 5) { const h = naturalHeight(x + a, z + b); lo = Math.min(lo, h); hi = Math.max(hi, h); }
  console.log(`court (${x}, ${z}): ground ${f1(lo)}..${f1(hi)} biome ${biomeAt(x, z)}`);
}
// 4. kamara and Propylaia arch posts
for (const [id, s, half, post] of [['greece-akropolis', 672, 20, 6.5], ['greece-helios', 2222, 14.4, 1.7]] as const) {
  const f = frame(id, s);
  const rot = f.bearing * Math.PI / 180 + (id === 'greece-helios' ? Math.PI : -Math.PI);
  const ux = Math.cos(rot), uz = -Math.sin(rot);
  for (const side of [-1, 1]) {
    const px = f.x + ux * half * side, pz = f.z + uz * half * side;
    const t = T[id]; const wall = corridorGap(t, px, pz) - 0.4 - post;
    console.log(`${id} s ${s} post ${side}: (${f1(px)}, ${f1(pz)}) beyond wall ${f2(wall)} glide ${f1(glideOff(t, px, pz))} rot ${rot.toFixed(4)}`);
  }
}
// 5. the theatre straight avenue at OFF 6.5: rows from both routes, kept only where both corridors clear 5.0 + r
