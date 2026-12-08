// Parthenon placement variants (moving its terrace south) and the theatre seats behind a stage building.
import { naturalHeight, PLATFORMS, THEATRE } from '../tools/greece-region';
import { GREECE_ROUTES } from '../tools/greece-routes';
import { Track } from '../tools/track-gr';
const T = new Track(GREECE_ROUTES['greece-helios']() as never) as any;
const A = new Track(GREECE_ROUTES['greece-akropolis']() as never) as any;
function at(t: any, s: number, up = 2.6, back = 6.5) {
  const i = Math.round(s / t.ds), l = Math.hypot(t.tx[i], t.tz[i]);
  return { x: t.x[i] - t.tx[i] / l * back, y: t.y[i] + up, z: t.z[i] - t.tz[i] / l * back };
}
type Occ = (x: number, z: number) => number;
function lowest(e: any, tx: number, tz: number, y0: number, y1: number, occ: Occ = naturalHeight) {
  for (let y = y0; y <= y1; y += 0.25) {
    const d = Math.hypot(tx - e.x, tz - e.z), n = Math.ceil(d / 1.5);
    let ok = true;
    for (let k = 2; k < n - 1; k++) {
      const f = k / n, gx = e.x + (tx - e.x) * f, gz = e.z + (tz - e.z) * f, gy = e.y + (y - e.y) * f;
      if (occ(gx, gz) > gy) { ok = false; break; }
    }
    if (ok) return y;
  }
  return Infinity;
}
const P = PLATFORMS[0];
const views: [string, any][] = [['grid s36', at(T, 36)], ['straight s120', at(T, 120)], ['straight s230', at(T, 230)], ['Agora s330', at(T, 330)],
  ['circuit s1900', at(A, 1900)], ['circuit s2100', at(A, 2100)]];
for (const v of [{ z: 44, r: 48, b: 24, y: 57.5 }, { z: 72, r: 38, b: 14, y: 58.5 }, { z: 76, r: 36, b: 12, y: 58.5 }, { z: 76, r: 36, b: 12, y: 60 }]) {
  Object.assign(P, v);
  const base = v.y + 1.53;
  const line = views.map(([n, e]) => {
    const r = [-33, 0, 33].map((dx) => lowest(e, 62 + dx, v.z + 15.45, base, base + 13.7));
    const pct = r.map((y) => (y === Infinity ? 0 : Math.round(((base + 13.7 - y) / 13.7) * 100)));
    return `${n} ${pct.join('/')}%`;
  });
  const edge = [100, 110, 116, 120, 124, 128].map((z) => naturalHeight(62, z).toFixed(1)).join(' ');
  console.log(`Parthenon z ${v.z} r ${v.r}+${v.b} y ${v.y}: colonnade+entablature seen (W/mid/E): ${line.join(' | ')}  [ground x62 z100..128: ${edge}]`);
}
Object.assign(P, { z: 44, r: 48, b: 24, y: 57.5 });
// the theatre: seats at radius r on the axis (north of the orchestra), behind a stage building
const t = THEATRE;
for (const skeneH of [9, 5, 2.5]) {
  const occ: Occ = (x, z) => {
    const g = naturalHeight(x, z);
    return x > t.x - 24 && x < t.x + 24 && z > 222 && z < 229 ? Math.max(g, t.y + skeneH) : g;
  };
  const e = at(T, 36);
  const res = [14, 20, 30, 40, 50, 60].map((r) => {
    const sy = t.y + (r - t.orchR) * t.rake;
    const y = lowest(e, t.x, t.z - r, sy, sy + 0.01, occ);
    return `r${r}:${y === Infinity ? 'hidden' : 'seen'}`;
  });
  // and from 6 m behind the line, low (driver's eye)
  const e2 = at(T, 36, 1.2, 0);
  const res2 = [14, 20, 30, 40, 50, 60].map((r) => {
    const sy = t.y + (r - t.orchR) * t.rake;
    return lowest(e2, t.x, t.z - r, sy, sy + 0.01, occ) === Infinity ? 'h' : 's';
  });
  console.log(`skene ${skeneH} m: chase cam ${res.join(' ')} | driver ${res2.join('')}`);
}
