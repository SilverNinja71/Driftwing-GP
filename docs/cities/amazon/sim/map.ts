// Render the Amazon terrain with the routes on it: npx tsx map.ts [out.png] [x0 z0 x1 z1 mpp]
(globalThis as any).__CITY = 'amazon';
import { baseMap } from './lib';
import { Track } from './src/world/track';
import { sprint, circuit, RAMPS, RINGS } from './routesAmazon';
import { CLEARINGS } from './src/world/amazon';
const a = process.argv.slice(3).map(Number);
const [x0, z0, x1, z1, mpp] = a.length === 5 ? a : [-800, -700, 1100, 900, 2];
const m = baseMap(x0, z0, x1, z1, mpp);
const draw = (t: Track, col: number[]) => {
  for (let i = 0; i + 1 < t.n; i++) {
    const c = t.bridge[i] ? [255, 120, 0] : (t as any).barrierAt?.(i) === 'none' ? [255, 255, 255] : col;
    m.line(t.x[i], t.z[i], t.x[i + 1], t.z[i + 1], c, 1);
  }
  for (const g of t.gates) m.line(g.start[0], g.start[2], g.target[0], g.target[2], [255, 255, 0], 1);
  for (let s = 0; s < t.length; s += 100) { const i = Math.round(s / t.ds); m.plot(t.x[i], t.z[i], [0, 0, 0], 2); }
  m.plot(t.x[t.startIndex], t.z[t.startIndex], [0, 255, 0], 4);
  m.plot(t.x[t.finishIndex], t.z[t.finishIndex], [255, 0, 0], 4);
};
const tracks: Track[] = [];
try { tracks.push(new Track(sprint())); } catch (e) { console.error('sprint', e); }
try { tracks.push(new Track(circuit())); } catch (e) { console.error('circuit', e); }
tracks.forEach((t, k) => draw(t, k === 0 ? [255, 40, 200] : [40, 220, 255]));
// markers: ramps orange squares, rings cyan, crowds magenta, landmarks white, the falls blue
const byId: Record<string, Track> = { 'amazon-canopy': tracks[0], 'amazon-varzea': tracks[1] };
const ring = (x: number, z: number, r: number, c: number[]) => { for (let a = 0; a < 6.3; a += 0.05) m.plot(x + Math.cos(a) * r, z + Math.sin(a) * r, c, 0); };
for (const r of RAMPS) { const t = byId[r.route]; const i = Math.round(r.at / t.ds); for (let d = -r.len; d <= 0; d += mpp * 0.5) { const j = i + Math.round(d / t.ds); m.plot(t.x[j], t.z[j], [255, 150, 0], 2); } }
for (const g of RINGS) { ring(g.at[0], g.at[2], Math.max(g.r, mpp * 3), [0, 255, 255]); m.plot(g.at[0], g.at[2], [0, 255, 255], 1); }
for (const [x, z, hx, hz] of [[70, 478, 4, 15], [108, 540, 3, 15], [1295, 384, 25, 2.5], [1295, 345, 15, 2], [230, -398, 8, 3], [-235, 518, 9, 4]]) for (let a = x - hx; a <= x + hx; a += mpp * 0.5) for (let b = z - hz; b <= z + hz; b += mpp * 0.5) m.plot(a, b, [255, 0, 255], 0);
ring(78, -508, 18, [255, 255, 255]); ring(78, -508, 38, [200, 255, 200]); m.plot(78, -508, [255, 255, 255], 2); // the Mother Tree: buttresses, crown
for (let a = 270; a <= 310; a += mpp * 0.5) for (let b = -365; b <= -325; b += mpp * 0.5) if (Math.abs(a - 290) > 17 || Math.abs(b + 345) > 17) m.plot(a, b, [255, 255, 255], 0); // the Sun Terrace
ring(-565, -42, 7, [255, 255, 255]); m.plot(-565, -42, [255, 255, 255], 1); // the Turnstile Tree
m.line(130, -472, 170, -472, [60, 120, 255], 2); // Sumaúma Falls
for (const c of CLEARINGS) ring(c.x, c.z, c.r, [180, 220, 120]);
{ const t = tracks[0]; for (let s = 674; s <= 710; s += 2) { const i = Math.round(s / t.ds); m.plot(t.x[i], t.z[i], [120, 60, 20], 3); } } // the Hollow
m.save(process.argv[2] ?? 'map.png');
console.log('map', m.W, m.H);
