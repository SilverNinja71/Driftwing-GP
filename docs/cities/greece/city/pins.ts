// CITY.md's pins after its two terrain changes (the Parthenon terrace moved, the dig pit). Read-only on
// the game; mutates only this process's copy of PLATFORMS.
import { PLATFORMS, naturalHeight, biomeAt } from '../tools/greece-region';
PLATFORMS[0] = { x: 62, z: 76, r: 36, y: 60, blend: 12 };
import { GREECE_ROUTES } from '../tools/greece-routes';
import { Track } from '../tools/track-gr';
import { stats, fmt } from '../tools/stats-lib';
const DIG = { x: 300, z: 304, w: 60, d: 40, y: 28, blend: 3 };
function height(x: number, z: number) {
  const h = naturalHeight(x, z);
  const dx = Math.max(0, Math.abs(x - DIG.x) - DIG.w / 2), dz = Math.max(0, Math.abs(z - DIG.z) - DIG.d / 2);
  const d = Math.hypot(dx, dz);
  if (d >= DIG.blend) return h;
  const k = 1 - d / DIG.blend; const s = k * k * (3 - 2 * k);
  return h + (Math.min(h, DIG.y) - h) * s;
}
const f1 = (v: number) => v.toFixed(1);
for (const [id, mk] of Object.entries(GREECE_ROUTES)) {
  const t: any = new Track(mk() as never);
  console.log(fmt(id, stats(t)));
  let over = 0; const end = t.closed ? t.n : t.raceEnd + 1;
  for (let i = 0; i < end; i++) if (Math.abs(t.grade[i]) > 0.10) over += t.ds;
  console.log(`  metres over 10 %: ${over.toFixed(0)}; start ${f1(t.startIndex * t.ds)} (${f1(t.x[t.startIndex])}, ${f1(t.y[t.startIndex])}, ${f1(t.z[t.startIndex])}); finish ${f1(t.finishIndex * t.ds)} (${f1(t.x[t.finishIndex])}, ${f1(t.y[t.finishIndex])}, ${f1(t.z[t.finishIndex])})`);
  for (const g of t.gates) console.log(`  glide (${g.start.map(f1).join(', ')}) -> (${g.target.map(f1).join(', ')}) apex ${g.apex.toFixed(2)}`);
  const list = id === 'greece-helios' ? [36, 470, 2222, 2311, 2410, 2664, 3250] : [0, 672, 820, 900, 946, 1982];
  for (const s of list) { const i = Math.round(s / t.ds) % t.n; console.log(`  s ${s}: (${f1(t.x[i])}, ${f1(t.y[i])}, ${f1(t.z[i])}) halfW ${t.halfW[i].toFixed(2)} grade ${(t.grade[i] * 100).toFixed(1)}%`); }
  if (id === 'greece-akropolis') {
    let b0 = -1, b1 = -1; for (let i = 0; i < t.n; i++) if (t.bridge?.[i]) { if (b0 < 0) b0 = i; b1 = i; }
    console.log(`  bridge s ${f1(b0 * t.ds)}..${f1(b1 * t.ds)}`);
  }
}
for (const [name, x, z] of [['quay', -304, 50], ['Rock summit', 40, 40], ['Parthenon terrace', 62, 76], ['terrace edge S', 62, 112], ['cape platform', -1960, -258], ['orchestra', 18, 206], ['dig floor', 300, 304], ['dig north edge', 300, 284], ['Kameni', -2560, 300], ['Icarus slot', -1650, -360], ['Balcony church', -1180, -312], ['bell tower', -1240, -306], ['mill 1', -805, -540], ['lighthouse', -2110, -295], ['Kato Poli church', -170, 322], ['Lykeion', 505, 135], ['hairpin 1 chapel', -785, -362], ['hairpin 2 chapel', -445, -410], ['cove chapel', -1650, -438]] as const) {
  console.log(`${name.padEnd(18)} (${x}, ${z}): h ${height(x, z).toFixed(2)} biome ${biomeAt(x, z)}`);
}
