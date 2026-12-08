// Rome landmarks scratch: triangle counts per LOD, world placement, clearance checks against both
// routes (rules a, c, e) and dumps for render.py. Usage: npx tsx run.ts
import { writeFileSync } from 'node:fs';
import { Track } from '../scripts/romeTrack';
import { naturalHeight } from '../scripts/romeRegion';
import { ROME_ROUTES, U, colosseumCentre } from '../scripts/romeRoutes';
import { Kit, dump, V, quad, fan, tri, THREE } from './geo';
import { colosseum, vittoriano, aqueduct, archConstantine, trajanColumn, stPeters, umbrellaPine, palazzo, COLO, AQ, type Lod } from './rome';

const OUT = '/tmp/claude-0/s/739445758018/scratchpad/cities/rome/lm/out';
const t0 = Date.now();
const anello = new Track(ROME_ROUTES['rome-anello']());
const trionfi = new Track(ROME_ROUTES['rome-trionfi']());
const ground = (x: number, z: number) => anello.terrainHeight(x, z);
const log: string[] = [];
const say = (s: string) => { console.log(s); log.push(s); };
say(`tracks built in ${Date.now() - t0} ms`);

// ---------------- triangle counts ----------------
const counts: [string, number[]][] = [];
const lodsOf = <T>(f: (l: Lod) => Kit, ls: Lod[]) => ls.map((l) => f(l));
const colo = lodsOf(colosseum, [0, 1, 2]);
const vitt = lodsOf(vittoriano, [0, 1]);
const aq = lodsOf((l) => aqueduct(ground, l), [0, 1]);
const arch = lodsOf(archConstantine, [0, 1]);
const col = lodsOf(trajanColumn, [0, 1]);
const sp = stPeters();
const pine = [umbrellaPine(0), umbrellaPine(1)];
const palA = [palazzo('A', 0), palazzo('A', 1)], palB = [palazzo('B', 0), palazzo('B', 1)];
counts.push(['Colosseum', colo.map((k) => k.tris())], ['Vittoriano', vitt.map((k) => k.tris())], ['Arcus Neroniani (300 m)', aq.map((k) => k.tris())],
  ['Arch of Constantine', arch.map((k) => k.tris())], ["Trajan's Column", col.map((k) => k.tris())], ["St Peter's (far only)", [sp.tris()]],
  ['umbrella pine', pine.map((k) => k.tris())], ['palazzo A', palA.map((k) => k.tris())], ['palazzo B', palB.map((k) => k.tris())]);
say('\n| Builder | LOD0 | LOD1 | LOD2 |\n|---|---|---|---|');
for (const [n, c] of counts) say(`| ${n} | ${c.map((v) => v.toLocaleString('en')).join(' | ')} |`);
const byCell: Record<string, number> = {};
for (const p of colo[0].parts) byCell[p.cell] = (byCell[p.cell] ?? 0) + tri(p.g);
say('Colosseum LOD0 by cell: ' + Object.entries(byCell).sort((a, b) => b[1] - a[1]).map(([c, n]) => `${c} ${n}`).join(', '));

// ---------------- placement ----------------
const c = colosseumCentre();
const yawU = Math.atan2(-U[1], U[0]);
const ringGround = (() => {
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < 64; i++) {
    const t = (i / 64) * Math.PI * 2, lx = (COLO.a + 4) * Math.cos(t), lz = (COLO.b + 4) * Math.sin(t);
    const x = c.x + Math.cos(yawU) * lx + Math.sin(yawU) * lz, z = c.z - Math.sin(yawU) * lx + Math.cos(yawU) * lz;
    const g = ground(x, z); lo = Math.min(lo, g); hi = Math.max(hi, g);
  }
  return { lo, hi };
})();
say(`\nColosseum ground round its footprint (+4 m): y ${ringGround.lo.toFixed(2)} to ${ringGround.hi.toFixed(2)}; natural at centre ${naturalHeight(c.x, c.z).toFixed(2)}; yaw ${yawU.toFixed(4)}`);
const yC = ringGround.lo;
// the Vittoriano stands on Piazza Venezia's level: the road's height in front of it
const VY = (() => { const i = anello.nearestGlobal(0, 92); return anello.y[i]; })();
const place = (k: Kit, x: number, z: number, yaw: number, y?: number) => k.clone().place(x, y ?? ground(x, z), z, yaw);
const W = {
  colo: colo.map((k) => place(k, c.x, c.z, yawU, yC)),
  vitt: vitt.map((k) => place(k, 0, 162, 0, VY)),
  arch: arch.map((k) => place(k, 438, 494, -0.57)),
  col: col.map((k) => place(k, 150, 30, 0)),
  sp: place(sp, -1760, -560, -0.108, 15),
  aq,
};
say(`Vittoriano base y ${VY.toFixed(2)} (road in front); natural ground at its front edge ${naturalHeight(0, 100).toFixed(2)}, ground at its centre ${naturalHeight(0, 162).toFixed(2)}, back ${naturalHeight(0, 220).toFixed(2)}; Arch of Constantine y ${ground(438, 494).toFixed(2)}; Trajan's Column y ${ground(150, 30).toFixed(2)}`);
{
  // the aqueduct's ground profile along its axis
  const A = [Math.cos(AQ.rot), Math.sin(AQ.rot)];
  const prof: string[] = [];
  for (let u = -150; u <= 150; u += 25) prof.push(`${u}: ${ground(AQ.cx + A[0] * u, AQ.cz + A[1] * u).toFixed(1)}`);
  say('aqueduct ground along its axis (u: y): ' + prof.join(', '));
}

// ---------------- clearances ----------------
const flights = [
  { name: 'gate', a: [522.5, 16.4, 290.1], b: [714.9, 15.5, 374.1], apex: 6.3 },
  { name: 'R1', a: [440.0, 16.5, 600.1], b: [440.0, 13.7, 720.2], apex: 7.0 },
  { name: 'R2', a: [256.6, 11.9, 775.0], b: [133.0, 10.7, 709.1], apex: 8.0 },
  { name: 'R3', a: [-169.2, 12.3, 569.2], b: [-169.0, 2.8, 449.1], apex: 5.0 },
];
const gShape = (t: number) => 16 * t * t * (1 - t) * (1 - t);
const flightAt = (f: typeof flights[0], t: number) => [f.a[0] + (f.b[0] - f.a[0]) * t, f.a[1] + (f.b[1] - f.a[1]) * t + f.apex * gShape(t), f.a[2] + (f.b[2] - f.a[2]) * t];

function verts(k: Kit) {
  const seen = new Set<string>(), out: [number, number, number][] = [];
  for (const [x, y, z] of k.verts()) {
    const key = `${Math.round(x * 2)},${Math.round(y * 2)},${Math.round(z * 2)}`;
    if (!seen.has(key)) { seen.add(key); out.push([x, y, z]); }
  }
  return out;
}
function clearance(name: string, k: Kit) {
  const pts = verts(k);
  for (const [tn, tr] of [['anello', anello], ['trionfi', trionfi]] as [string, Track][]) {
    let side = Infinity, sideAt = '', head = Infinity, headAt = '';
    for (const [x, y, z] of pts) {
      const i = tr.nearestGlobal(x, z);
      const p = tr.project(x, z, i);
      const edge = tr.halfW[p.a] + tr.shoulder;
      const ry = tr.roadY(p.a, p.b, p.f, Math.max(-edge, Math.min(edge, p.lat)));
      const d = Math.abs(p.lat) - edge, h = y - ry;
      if (h < 6.5) { if (d < side) { side = d; sideAt = `s ${(i * tr.ds).toFixed(0)} (${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)})`; } }
      else if (d < 0 && h < head) { head = h; headAt = `s ${(i * tr.ds).toFixed(0)}`; }
    }
    say(`  ${name} / ${tn}: nearest part below 6.5 m over the road is ${side.toFixed(1)} m outside the corridor at ${sideAt}` + (head < Infinity ? `; lowest part over the corridor ${head.toFixed(1)} m above the road at ${headAt}` : ''));
  }
  for (const f of flights) {
    let plan = Infinity, d3 = Infinity, over = Infinity;
    const N = 120;
    for (const [x, y, z] of pts) {
      for (let s = 0; s <= N; s++) {
        const q = flightAt(f, s / N);
        const dp = Math.hypot(x - q[0], z - q[2]);
        if (dp < plan) plan = dp;
        const dd = Math.hypot(dp, y - q[1]);
        if (dd < d3) d3 = dd;
        if (dp < 4.6 && y > q[1]) over = Math.min(over, y - q[1]);
      }
    }
    if (plan < 60) say(`  ${name} vs ${f.name} flight: plan ${plan.toFixed(1)} m, 3D ${d3.toFixed(1)} m` + (over < Infinity ? `, lowest part over the line ${over.toFixed(1)} m above it` : ''));
  }
}
say('\nclearances (vertex-exact):');
clearance('Colosseum LOD0', W.colo[0]);
clearance('Arch of Constantine', W.arch[0]);
clearance('Arcus Neroniani', W.aq[0]);
clearance('Vittoriano', W.vitt[0]);
clearance("Trajan's Column", W.col[0]);
{
  // the road arch itself: the piers' distance from the road's centre line, the soffit over the road
  const tr = anello, pts = verts(W.aq[0]);
  let pier = Infinity, soffit = Infinity, soffitEdge = Infinity;
  for (const [x, y, z] of pts) {
    if (Math.abs(z - AQ.cz) > 8) continue;
    const i = tr.nearestGlobal(x, z), p = tr.project(x, z, i), ry = tr.roadY(p.a, p.b, p.f, 0);
    if (y < AQ.spring + 0.1 && y > ry) pier = Math.min(pier, Math.abs(p.lat));
    if (Math.abs(p.lat) < 1.0 && y > ry + 2) soffit = Math.min(soffit, y - ry);
    const edge = tr.halfW[p.a] + tr.shoulder + 0.4;
    if (Math.abs(Math.abs(p.lat) - edge) < 0.6 && y > ry + 2) soffitEdge = Math.min(soffitEdge, y - ry);
  }
  say(`  road arch: piers ${pier.toFixed(1)} m from the centre line; soffit ${soffit.toFixed(1)} m over the centre, ${soffitEdge.toFixed(1)} m over the wall line`);
}

// ---------------- dumps for the previews ----------------
// local-frame elevations (turned so the face of interest looks at +z for render.py's ortho 'z')
dump(`${OUT}/colo-north`, [colo[0].clone().apply(new THREE.Matrix4().makeRotationY(Math.PI))]);
dump(`${OUT}/colo-south`, [colo[0].clone()]);
dump(`${OUT}/colo-lod1`, [colo[1].clone().apply(new THREE.Matrix4().makeRotationY(Math.PI))]);
dump(`${OUT}/colo-lod2`, [colo[2].clone().apply(new THREE.Matrix4().makeRotationY(Math.PI))]);
dump(`${OUT}/vitt-front`, [vitt[0].clone().apply(new THREE.Matrix4().makeRotationY(Math.PI))]);
dump(`${OUT}/vitt-side`, [vitt[0].clone().apply(new THREE.Matrix4().makeRotationY(-Math.PI / 2))]);
dump(`${OUT}/vitt-lod1`, [vitt[1].clone().apply(new THREE.Matrix4().makeRotationY(Math.PI))]);
dump(`${OUT}/arch`, [arch[0].clone()]);
dump(`${OUT}/column`, [col[0].clone()]);
dump(`${OUT}/stpeters`, [sp.clone().apply(new THREE.Matrix4().makeRotationY(-Math.PI / 2))]);
dump(`${OUT}/pine`, [pine[0].clone(), pine[1].clone().place(22, 0, 0), umbrellaPine(0, 7).place(-22, 0, 0)]);
dump(`${OUT}/palazzi`, [palA[0].clone().place(-16, 0, 0), palB[0].clone().place(16, 0, 0)]);
{
  // the aqueduct seen from the road (looking south along it): an elevation in its own frame
  const k = aqueduct(() => AQ.roadY, 0);
  k.place(-AQ.cx, 0, -AQ.cz).apply(new THREE.Matrix4().makeRotationY(AQ.rot)).apply(new THREE.Matrix4().makeTranslation(AQ.cx, 0, AQ.cz));
  dump(`${OUT}/aq-elev`, [k.clone().place(-AQ.cx, 0, -AQ.cz)]);
}
// the world scene: terrain, the road ribbons, the landmarks
{
  const terr = new Kit('terrain');
  const x0 = -420, x1 = 920, z0 = -220, z1 = 940, st = 12;
  for (let x = x0; x < x1; x += st) for (let z = z0; z < z1; z += st) {
    const h = (xx: number, zz: number) => naturalHeight(xx, zz);
    const a = V(x, h(x, z), z), b = V(x + st, h(x + st, z), z), cc = V(x + st, h(x + st, z + st), z + st), d = V(x, h(x, z + st), z + st);
    const m = (a.y + cc.y) / 2;
    terr.add(quad(a, d, cc, b), m < 4 ? 'water' : 'earth', m < 4 ? '#ffffff' : m > 30 ? '#b8c08a' : '#d6c89a');
  }
  terr.add(quad(V(-6000, 14, -6000), V(6000, 14, -6000), V(6000, 14, 6000), V(-6000, 14, 6000)), 'earth', '#c8b890');
  const road = new Kit('road');
  for (const tr of [anello]) {
    for (let i = 0; i + 2 < tr.n; i += 2) {
      const L = (j: number, s: number) => { const w = tr.halfW[j] * s; return V(tr.x[j] + tr.rx[j] * w, tr.y[j] + 0.25, tr.z[j] + tr.rz[j] * w); };
      road.add(quad(L(i, -1), L(i + 2, -1), L(i + 2, 1), L(i, 1)), 'granGrey', '#707074');
    }
  }
  const pines = new Kit('pines');
  // a few umbrella pines on the Colle Oppio, the Palatine and round the Circus, for the previews
  const spots: [number, number][] = [];
  for (let i = 0; i < 40; i++) spots.push([560 + 160 * hash2(i), 190 + 110 * hash2(i + 50)]);
  for (let i = 0; i < 30; i++) spots.push([200 + 160 * hash2(i + 9), 560 + 90 * hash2(i + 77)]);
  for (let i = 0; i < 12; i++) spots.push([-60 - 80 * hash2(i + 31), 80 + 140 * hash2(i + 13)]);
  for (const [x, z] of spots) {
    const i = anello.nearestGlobal(x, z), p = anello.project(x, z, i);
    if (Math.abs(p.lat) < anello.halfW[p.a] + anello.shoulder + 8) continue;
    pines.take(umbrellaPine(0, Math.round(x + z)).place(x, naturalHeight(x, z), z, x * 0.1));
  }
  dump(`${OUT}/terrain`, [terr]);
  dump(`${OUT}/road`, [road]);
  dump(`${OUT}/world`, [W.colo[0], W.vitt[0], W.arch[0], W.col[0], W.aq[0], pines]);
  dump(`${OUT}/world-lod1`, [W.colo[1], W.vitt[1], W.arch[1], W.col[1], W.aq[1]]);
  dump(`${OUT}/far`, [W.sp]);
}
function hash2(i: number) { const s = Math.sin(i * 91.7 + 17.3) * 43758.5453; return s - Math.floor(s); }
writeFileSync(`${OUT}/run.txt`, log.join('\n') + '\n');
say(`done in ${Date.now() - t0} ms`);
