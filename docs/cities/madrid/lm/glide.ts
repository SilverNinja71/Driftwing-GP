// Madrid landmarks scratch: the stadium glide's absolute heights, and the envelope structures under it must stay below.
import { H } from '../sim/src/world/heightHook';
import { Track, glideShape } from '../sim/src/world/track';
import { madridHeight, MADRID } from '../sim/madridTerrain';
import * as R from '../sim/madridRoutes';
H.fn = madridHeight;
const f1 = (v: number) => v.toFixed(1);
const def = R.paseoDorado();
const t = new Track(def);
const g = t.gates[0];
const lip = t.pointAt(g.launch, 0);
const y0 = lip.y + 1.15; // the gate's kicker
const tx = t.x[g.land], tz = t.z[g.land], ty = t.y[g.land] + 0.2;
const apex = Math.max(g.apex, 12);
console.log(`gate lip (${f1(lip.x)},${f1(lip.y)},${f1(lip.z)}) y0 ${f1(y0)} land (${f1(tx)},${f1(ty)},${f1(tz)}) apex ${apex}`);
const span = Math.hypot(tx - lip.x, tz - lip.z);
const S = MADRID.stadium;
const rows: string[] = [];
for (let z = -1000; z <= -790; z += 5) {
  const u = (z - lip.z) / (tz - lip.z);
  const x = lip.x + (tx - lip.x) * u;
  const y = y0 + (ty - y0) * u + apex * glideShape(u);
  const gr = madridHeight(x, z);
  const e = Math.hypot((x - S.x) / S.ax, (z - S.z) / S.az);
  rows.push(`z ${z} x ${f1(x)} glide ${f1(y)} ground ${f1(gr)} over ${f1(y - gr)} e ${e.toFixed(2)} cap(y-4) ${f1(y - 4)} capAbovePlaza ${f1(y - 4 - 53.3)}`);
}
console.log(rows.join('\n'));
// terrain cross-section through the stadium centre (E-W) and along the axis (N-S)
const xs: string[] = [];
for (let x = -100; x <= 100; x += 10) xs.push(`${x}:${f1(madridHeight(x, -900))}`);
console.log('E-W section z=-900:', xs.join(' '));
const zs: string[] = [];
for (let z = -990; z <= -810; z += 10) zs.push(`${z}:${f1(madridHeight(0, z))}`);
console.log('N-S section x=0:', zs.join(' '));
// plaza height round the facade ellipse
const ring: string[] = [];
for (let a = 0; a < 360; a += 30) { const r = (a * Math.PI) / 180; const x = S.x + S.ax * 1.02 * Math.sin(r), z = S.z - S.az * 1.02 * Math.cos(r); ring.push(`${a}deg(${f1(x)},${f1(z)}):${f1(madridHeight(x, z))}`); }
console.log('plaza round facade (0=north, clockwise to east):', ring.join(' '));
// nearest road edge distance to the facade ellipse
let best = 1e9, bestAt = '';
for (let a = 0; a < 360; a += 1) { const r = (a * Math.PI) / 180; const x = S.x + S.ax * Math.sin(r), z = S.z - S.az * Math.cos(r);
  const i = t.nearestGlobal(x, z); const d = Math.hypot(t.x[i] - x, t.z[i] - z) - (t.halfW[i] + t.shoulder);
  if (d < best) { best = d; bestAt = `${a}deg (${f1(x)},${f1(z)}) road y ${f1(t.y[i])} halfW ${f1(t.halfW[i])}`; } }
console.log('facade to sprint corridor edge min', f1(best), bestAt);
// road heights round the Ronda
const ronda: string[] = [];
for (let s = 700; s <= 1060; s += 30) { const i = Math.round(s / t.ds); ronda.push(`s${s}:(${f1(t.x[i])},${f1(t.z[i])},y${f1(t.y[i])})`); }
console.log('Ronda:', ronda.join(' '));
// R1 sky-bridge: road and glide heights at z=-1527 and ring A
for (const z of [-1545, -1527, -1510, -1470]) { const i = t.nearestGlobal(0, z); console.log(`road at z ${z}: y ${f1(t.y[i])} halfW ${f1(t.halfW[i])}`); }
// grid, finish, other key heights
const pts: [string, number, number][] = [['towers plaza', 0, -1664], ['Gemelas W', -52, -1527], ['Gemelas E', 52, -1527], ['Lumbre', 110, -1640], ['Abanico', -115, -1600], ['Celosia', 125, -1760], ['Gnomon', -120, -1780], ['Glorieta', 16, -1272], ['Columna', 0, -550], ['Columna plaza edge', 20, -550], ['Diosa', -48, 0], ['Telegrafo', 80, 80], ['Puerta', 0, 230], ['Fenix', -115, 88], ['Cine', -450, 18], ['PlEspana', -800, -10], ['TorrePlaza', -760, -175], ['Mirador', -880, -165], ['Templo', -950, -220], ['Ocaso', -980, 450], ['Basilica', -1000, 610], ['Beach', -1372, 655], ['Alameda', 620, -85]];
console.log(pts.map(([n, x, z]) => `${n} (${x},${z}) y=${f1(madridHeight(x, z))}`).join('\n'));
