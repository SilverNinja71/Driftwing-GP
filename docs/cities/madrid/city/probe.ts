// CITY.md check: positions at key s values, start/finish, checkpoints, bridges, and the 4.2 height table.
import { H } from '../sim/src/world/heightHook';
import { madridHeight } from '../sim/madridTerrain';
H.fn = madridHeight;
import { Track } from '../sim/src/world/track';
import * as R from '../sim/madridRoutes';
const f = (v: number) => v.toFixed(1);
for (const [label, mk, ss] of [['paseo', R.paseoDorado, [36, 186, 231, 266, 708, 1046, 1422, 2830, 2920, 2916, 3420, 3690, 3780, 3942, 3972]],
  ['anillo', R.anilloCaldera, [0, 1040, 1085, 1120, 1564, 1902]]] as const) {
  const def = R[label === 'paseo' ? 'paseoDorado' : 'anilloCaldera']();
  for (const g of def.wingGates ?? []) (g as any).minApex = 12;
  const t = new Track(def);
  console.log(label, 'length', t.length, 'n', t.n, 'start s', t.sAt(t.startIndex), 'finish s', t.sAt(t.finishIndex), 'raceEnd s', t.sAt(t.raceEnd));
  console.log(label, 'checkpoints s', t.checkpoints.map((i) => t.sAt(i)).join(','));
  const st = t.pointAt(t.startIndex), fi = t.pointAt(t.finishIndex);
  console.log(label, 'start', f(st.x), f(st.y), f(st.z), 'heading deg', f(st.heading * 180 / Math.PI), 'finish', f(fi.x), f(fi.y), f(fi.z));
  for (const s of ss) { const p = t.pointAt(Math.round(s / 2)); console.log(`  s ${s}: (${f(p.x)}, ${f(p.y)}, ${f(p.z)}) halfW ${t.halfW[t.idx(Math.round(s / 2))].toFixed(2)}`); }
  // bridge spans
  const spans: string[] = []; let a = -1;
  for (let i = 0; i < t.n; i++) { if (t.bridge[i] && a < 0) a = i; if (!t.bridge[i] && a >= 0) { spans.push(`${a * 2}-${(i - 1) * 2}`); a = -1; } }
  if (a >= 0) spans.push(`${a * 2}-${(t.n - 1) * 2}`);
  console.log(label, 'bridge spans s', spans.join(' '));
  const g: any = t.gates[0];
  console.log(label, 'gate kickFrom s', g.kickFrom * 2, 'launch s', g.launch * 2, 'land s', g.land * 2, 'apex', g.apex);
}
const pts: [string, number, number][] = [['grid', 0, -1664], ['cutting floor', -600, -1470], ['cutting bank', -600, -1490],
  ['caldera N plaza', 0, -990], ['pitch', 0, -900], ['caldera S plaza', 0, -810], ['underpass floor', 0, -550], ['beside underpass', 40, -550],
  ['diosa plaza out r18', -48, 30], ['plaza espana', -800, -10], ['temple', -950, -220], ['palace', -980, 450], ['basilica', -1000, 610],
  ['promenade', -1433, 600], ['casa de campo', -2000, 0], ['casa de campo 2', -2600, -500], ['sierra 1', 0, -3600], ['sierra 2', -800, -4200],
  ['sierra 3', 0, -4800], ['east hills', 3000, -800], ['meseta', 0, 3000], ['canal bed', -1470, 0], ['diosa centre', -48, 0], ['alameda', 520, -80]];
for (const [n, x, z] of pts) console.log(`h ${n} (${x}, ${z}) = ${madridHeight(x, z).toFixed(2)}`);
