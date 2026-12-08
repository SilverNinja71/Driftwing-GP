// Place the landmark kit on the real Amazon routes (the layout's sim Track), count instances and
// triangles per LOD, and dump scene previews (terrain, canopy shell, road, landmarks) for render.py.
(globalThis as any).__CITY = 'amazon';
import * as THREE from 'three';
import { writeFileSync } from 'node:fs';
import { Track } from '../sim/src/world/track';
import { sprint, circuit } from '../sim/routesAmazon';
import { naturalHeight, canopyTop, plateauWaterAt } from '../sim/src/world/amazon';
import { Kit, rng, tris } from './geo';
import { motherTree, turnstileTree, terraceFig } from './trees';
import * as A from './arch';

const S = new Track(sprint()), Cc = new Track(circuit());
const out = 'out/';
const W = (t: Track, s: number) => Math.round(s / t.ds);
const report: string[] = [];
const line = (s: string) => { report.push(s); console.log(s); };

// ---------------------------------------------------------------- per-kind triangle counts
line('kind                 LOD0      LOD1      LOD2   (S solid / L leaf / A glow)');
const kinds: [string, (l: any) => Kit][] = [
  ['mother tree', (l) => motherTree({ lod: l })], ['turnstile tree', (l) => turnstileTree({ lod: l })], ['terrace fig', (l) => terraceFig({ lod: l })],
  ['sun terrace', (l) => A.sunTerrace(l)], ['jaguar', (l) => A.jaguar(l)], ['hollow', (l) => A.hollow(l)], ['riverboat', (l) => A.riverboat(l)],
  ['caiman', (l) => A.caiman(Math.min(1, l) as 0 | 1)], ['lily pad', (l) => A.lilyPad(Math.min(1, l) as 0 | 1)], ['fire bowl', (l) => A.fireBowl(Math.min(1, l) as 0 | 1)],
  ['falls curtain', (l) => A.fallsCurtain(Math.min(1, l) as 0 | 1)], ['stilt stand 30 m', (l) => A.stiltStand(Math.min(1, l) as 0 | 1)], ['palafita', (l) => A.palafita(Math.min(1, l) as 0 | 1)],
  ['liana arch (22 m)', (l) => A.lianaArch(24, 10, Math.min(1, l) as 0 | 1)], ['canoe', () => A.canoe()],
];
for (const [name, f] of kinds) {
  const c = [0, 1, 2].map((l) => f(l));
  line(`${name.padEnd(18)} ${c.map((k) => `${String(k.tris()).padStart(6)} ${JSON.stringify(k.byMat()).replace(/"/g, '')}`.padEnd(32)).join(' ')}`);
}
line(`tepui east (96 segs) ${A.tepui(560, 330, 380, 96).tris()}  west (96) ${A.tepui(320, 220, 260, 96).tris()}  Low (48) ${A.tepui(560, 330, 380, 48).tris()}`);

// ---------------------------------------------------------------- spans: modules per dressed span
const spans = [
  { from: 780, to: 822, dress: 'rope-plank' }, { from: 1178, to: 1290, dress: 'trestle' }, { from: 1290, to: 1385, dress: 'tree-platforms' },
  { from: 1385, to: 1450, dress: 'rope-span' }, { from: 1450, to: 1560, dress: 'trestle' }, { from: 2076, to: 2112, dress: 'rope-plank' },
  { from: 2732, to: 2944, dress: 'stone-viaduct' },
];
const R = rng(1);
let spanTris0 = 0, spanTris1 = 0;
line('\nspan dress (sprint), deck width = 2 (halfW + shoulder)');
for (const sp of spans) {
  let t0 = 0, t1 = 0, maxH = 0, mods = 0;
  const i0 = W(S, sp.from), i1 = W(S, sp.to);
  const w = 2 * (S.halfW[i0] + S.shoulder);
  for (let i = i0; i < i1; i++) { t0 += A.plankRow(w, R).tris(); t1 += 4; }
  if (sp.dress === 'stone-viaduct') { t0 = 0; t1 = 0; } // stone deck skin is the road surface style (see doc), not planks
  const step = sp.dress === 'stone-viaduct' ? 16 : sp.dress === 'trestle' ? 8 : sp.dress === 'rope-plank' ? 14 : sp.dress === 'tree-platforms' ? 8 : 65;
  for (let s = sp.from + step / 2; s < sp.to; s += step) {
    const i = W(S, s);
    const nat = naturalHeight(S.x[i], S.z[i]), h = Math.max(1, S.y[i] - Math.max(nat, -2.5));
    maxH = Math.max(maxH, h); mods++;
    if (sp.dress === 'stone-viaduct') { t0 += A.viaductModule(h, w, 0).tris(); t1 += A.viaductModule(h, w, 1).tris(); }
    else if (sp.dress === 'rope-span') { t0 += A.ropeSpan(sp.to - sp.from, w, 4, 0).tris(); t1 += A.ropeSpan(sp.to - sp.from, w, 4, 1).tris(); }
    else { t0 += A.trestleBent(h, w, 0).tris(); t1 += A.trestleBent(h, w, 1).tris(); }
  }
  spanTris0 += t0; spanTris1 += t1;
  line(`  ${sp.dress.padEnd(15)} ${sp.from}-${sp.to} m: width ${w.toFixed(1)} m, ${mods} modules every ${step} m, tallest ${maxH.toFixed(1)} m, LOD0 ${t0} tris, LOD1 ${t1}`);
}
{
  // the circuit's boardwalk: posts every 4 m in 4 lines, a cross-beam every 4 m, plank rows
  const i0 = W(Cc, 1207), i1 = W(Cc, 1579);
  const rows = Math.round((1579 - 1207) / 4);
  const t0 = rows * (4 * 12 + 12) + (i1 - i0) * 12, t1 = rows * (2 * 8 + 12) + (i1 - i0) * 4;
  spanTris0 += t0; spanTris1 += t1;
  line(`  boardwalk       1207-1579 m (circuit): ${rows} post rows, LOD0 ${t0} tris, LOD1 ${t1}`);
}
line(`  all spans: LOD0 ${spanTris0}, LOD1 ${spanTris1}`);

// fire bowls along the causeway (both edges every 30 m) and beach torches (left, every 25 m)
const bowls = Math.floor((3058 - 2600) / 30 + 1) * 2, torches = Math.floor((3870 - 3640) / 25 + 1), lanterns = Math.floor((1592 - 1195) / 20 + 1) * 2;
line(`\nlamps: causeway fire bowls ${bowls}, beach torches ${torches}, boardwalk lanterns ${lanterns}`);
// liana arches: 9 at 34 m; span from the road there
let lianaSpans: number[] = [];
for (let s = 3120 + 17; s < 3440; s += 34) { const i = W(S, s); lianaSpans.push(2 * (S.halfW[i] + S.shoulder + 0.4 + 2.5 + 1.7)); }
line(`liana arches: ${lianaSpans.length}, post-to-post spans ${lianaSpans.map((x) => x.toFixed(1)).join(', ')}`);

// tree platforms: three trunks beside the road, alternating sides
const platformTrees: [number, number, number, number][] = [];
for (const [s, side] of [[1306, -1], [1338, 1], [1370, -1]] as const) {
  const i = W(S, s), off = S.halfW[i] + S.shoulder + 0.4 + 2.5 + 3.0;
  const p = S.pointAt(i, side * off);
  platformTrees.push([p.x, naturalHeight(p.x, p.z), p.z, S.y[i]]);
}
line(`tree-platform trunks (x, ground, z, deck y): ${platformTrees.map((t) => t.map((v) => v.toFixed(1)).join(' ')).join(' | ')}`);
// Brink Bridge anchor trees
for (const [s, side] of [[2070, -1], [2118, 1]] as const) {
  const i = W(S, s), p = S.pointAt(i, side * (S.halfW[i] + S.shoulder + 0.4 + 2.5 + 3.5));
  line(`Brink Bridge anchor tree @${s} m side ${side}: (${p.x.toFixed(1)}, ${naturalHeight(p.x, p.z).toFixed(1)}, ${p.z.toFixed(1)}), deck y ${S.y[i].toFixed(1)}`);
}
// the Sun Terrace's yaw so its stair faces the Leap landing
const ty = Math.atan2(290 - 254, -345 - -425);
line(`Sun Terrace stair yaw: ${(ty * 180 / Math.PI).toFixed(1)} deg (local -z towards the landing)`);
// the run-off end and the bank beyond the finish, for the riverside landing
{
  const iF = S.finishIndex, iE = S.n - 1;
  line(`finish (${S.x[iF].toFixed(0)}, ${S.y[iF].toFixed(1)}, ${S.z[iF].toFixed(0)}); run-off end (${S.x[iE].toFixed(0)}, ${S.y[iE].toFixed(1)}, ${S.z[iE].toFixed(0)})`);
  for (const x of [1350, 1420, 1500, 1560, 1620]) {
    let z = 300; while (naturalHeight(x, z) > 0 && z < 900) z += 1;
    let best = 1e9; for (let i = 0; i < S.n; i++) best = Math.min(best, Math.hypot(S.x[i] - x, S.z[i] - z) - S.halfW[i] - S.shoulder);
    line(`  bank at x ${x}: waterline z ${z}, ${best.toFixed(1)} m from the road edge`);
  }
}

// ---------------------------------------------------------------- scene previews
function terrain(x0: number, z0: number, x1: number, z1: number, step: number, roads: Track[]) {
  const k = new Kit('terrain');
  const nx = Math.round((x1 - x0) / step), nz = Math.round((z1 - z0) / step);
  const pos: number[] = [], idx: number[] = [], can: number[] = [], cidx: number[] = [];
  const near = (x: number, z: number, pad: number) => roads.some((t) => { for (let i = 0; i < t.n; i += 3) if (Math.abs(t.x[i] - x) < 40 && Math.abs(t.z[i] - z) < 40 && Math.hypot(t.x[i] - x, t.z[i] - z) < t.halfW[i] + t.shoulder + pad) return true; return false; });
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = x0 + i * step, z = z0 + j * step;
    pos.push(x, naturalHeight(x, z), z);
    const c = canopyTop(x, z);
    can.push(x, c > 0 && !near(x, z, 16) ? c - 6 : naturalHeight(x, z) - 3, z);
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; idx.push(a, c, b, b, c, d); cidx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  k.add(g, (x, y, z, nx_, ny) => (y < 0.4 ? '#8d7650' : ny < 0.55 ? (y > 30 ? '#9a4a2c' : '#6f6558') : y > 45 ? '#4a3c26' : '#3d3322'));
  const gc = new THREE.BufferGeometry(); gc.setAttribute('position', new THREE.Float32BufferAttribute(can, 3)); gc.setIndex(cidx);
  k.add(gc, (x, y, z) => (hash3(x, z) > 0.5 ? '#3f6a2a' : '#355a24'), 'L');
  // water: the river plane and the plateau river
  k.add(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2), '#6b4a2a');
  const wp: number[] = [], wi: number[] = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 + i * step, z = z0 + j * step; wp.push(x, plateauWaterAt(x, z) !== null ? 47.5 : -50, z); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; if (wp[a * 3 + 1] > 0 && wp[d * 3 + 1] > 0 && wp[b * 3 + 1] > 0 && wp[c * 3 + 1] > 0) wi.push(a, c, b, b, c, d); }
  const gw = new THREE.BufferGeometry(); gw.setAttribute('position', new THREE.Float32BufferAttribute(wp, 3)); gw.setIndex(wi);
  k.add(gw, '#7a5a36');
  return k;
}
function hash3(x: number, z: number) { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); }
function road(t: Track, s0: number, s1: number, plankSpans: [number, number][]) {
  const k = new Kit('road');
  const pos: number[] = [], idx: number[] = [], cols: string[] = [];
  const i0 = W(t, s0), i1 = Math.min(t.n - 1, W(t, s1));
  for (let i = i0; i <= i1; i++) { const w = t.halfW[i] + t.shoulder; const a = t.pointAt(i, -w), b = t.pointAt(i, w); pos.push(a.x, a.y + 0.05, a.z, b.x, b.y + 0.05, b.z); }
  for (let i = 0; i < i1 - i0; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  k.add(g, (x, y, z) => {
    let best = 0, bd = 1e9; for (let i = i0; i <= i1; i += 2) { const d = Math.hypot(t.x[i] - x, t.z[i] - z); if (d < bd) { bd = d; best = i * t.ds; } }
    return plankSpans.some(([a, b]) => best >= a && best <= b) ? '#9a7650' : '#7a4a32';
  });
  return k;
}
const plankSpans: [number, number][] = [[780, 822], [1178, 1560], [2076, 2112]];
const world = new Kit('world');
const mt = motherTree({ lod: 0 }); mt.place(78, 51.7, -508, -0.46); world.take(mt);
const fc = A.fallsCurtain(0); fc.place(150, 0, -472); world.take(fc);
const st = A.sunTerrace(0); st.place(290, 50.5, -345, ty); world.take(st);
const fg = terraceFig({ lod: 0 }); fg.place(290 + 0, 62.5, -345, ty + Math.PI); world.take(fg);
for (const [x, y, z, yaw] of [[476.8, 49.5, -199.8, 0], [471.2, 45.3, -168.2, Math.PI]] as const) { const j = A.jaguar(0); j.place(x, y, z, yaw + 1.6); world.take(j); }
// the causeway viaduct and the Brink Bridge dress, from the track
for (let s = 2732 + 8; s < 2944; s += 16) {
  const i = W(S, s), w = 2 * (S.halfW[i] + S.shoulder), nat = naturalHeight(S.x[i], S.z[i]), h = Math.max(1, S.y[i] - nat);
  const m = A.viaductModule(h, w, 0); m.place(S.x[i], S.y[i], S.z[i], Math.atan2(S.tx[i], S.tz[i])); world.take(m);
}
for (const [a, b] of [[2076, 2112], [780, 822]] as const) {
  const i0 = W(S, a), i1 = W(S, b), w = 2 * (S.halfW[i0] + S.shoulder);
  const m = A.ropeSpan(b - a, w, 3, 0); m.place(S.x[i0], S.y[i0], S.z[i0], Math.atan2(S.tx[i0], S.tz[i0])); world.take(m);
}
for (let s = 1182; s < 1560; s += 8) {
  if (s > 1385 && s < 1450) continue;
  const i = W(S, s), w = 2 * (S.halfW[i] + S.shoulder), nat = naturalHeight(S.x[i], S.z[i]), h = Math.max(1, S.y[i] - Math.max(nat, -1));
  const m = A.trestleBent(h, w, 0); m.place(S.x[i], S.y[i], S.z[i], Math.atan2(S.tx[i], S.tz[i])); world.take(m);
}
{ const i = W(S, 1385), m = A.ropeSpan(65, 2 * (S.halfW[i] + S.shoulder), 5, 0); m.place(S.x[i], S.y[i], S.z[i], Math.atan2(S.tx[i], S.tz[i])); world.take(m); }
for (const [x, gy, z] of platformTrees) { const t = motherTree({ lod: 1 }); t.place(x, gy, z, 1.0, 0.5); world.take(t); }
const tt = turnstileTree({ lod: 0 }); tt.place(-565, 5.1, -42, 0.3); world.take(tt);
const ho = A.hollow(0); ho.place(-259, S.y[W(S, 692)] , 115, 0); world.take(ho);
world.dump(`${out}world`);
road(S, 1850, 2700, plankSpans).dump(`${out}road-plateau`);
road(S, 1100, 1700, plankSpans).dump(`${out}road-stair`);
road(S, 2550, 3100, plankSpans).dump(`${out}road-causeway`);
road(S, 600, 900, plankSpans).dump(`${out}road-creek`);
terrain(-80, -640, 380, -260, 4, [S]).dump(`${out}terr-plateau`);
terrain(-640, -260, -160, 40, 5, [S]).dump(`${out}terr-stair`);
terrain(420, -260, 900, 60, 5, [S]).dump(`${out}terr-causeway`);
terrain(-420, 40, -180, 200, 4, [S, Cc]).dump(`${out}terr-creek`);
const iL = W(S, 2234), iC = W(S, 2580), iX = W(S, 805), iT = W(S, 1060);
const jobs = [
  { bases: [`${out}terr-plateau`, `${out}road-plateau`, `${out}world`], eye: [150, 60, -430], target: [100, 72, -520], fov: 62, out: `${out}leap-midglide.png`, label: 'The Leap, mid-glide (150, 60, -430), camera eased 25 deg left: falls, Mother Tree, Brink Bridge', haze: 0.0016, sun: [-0.6, 0.35, 0.4] },
  { bases: [`${out}terr-plateau`, `${out}road-plateau`, `${out}world`], eye: [S.x[iL], S.y[iL] + 2.2, S.z[iL]], target: [290, 56, -345], fov: 62, out: `${out}terrace-from-landing.png`, label: 'Sun Terrace from the Leap landing (2234 m)', haze: 0.0016 },
  { bases: [`${out}terr-causeway`, `${out}road-causeway`, `${out}world`], eye: [S.x[iC] - S.tx[iC] * 12, S.y[iC] + 3.5, S.z[iC] - S.tz[iC] * 12], target: [S.x[W(S, 2760)], S.y[W(S, 2760)] - 6, S.z[W(S, 2760)]], fov: 62, out: `${out}causeway-head.png`, label: 'Causeway head (2580 m), chase camera: jaguars, viaduct', haze: 0.0016 },
  { bases: [`${out}terr-plateau`, `${out}road-plateau`, `${out}world`], eye: [-60, 75, -330], target: [110, 60, -480], fov: 55, out: `${out}leap-aerial.png`, label: 'The Leap, replay aerial from the south-west', haze: 0.0012 },
  { bases: [`${out}terr-stair`, `${out}road-stair`, `${out}world`], eye: [-430, 18, -60], target: [-300, 25, -130], fov: 60, out: `${out}stair.png`, label: 'Canopy Stair: trestles, platform trees, rope span over the ravine', haze: 0.0014 },
  { bases: [`${out}terr-creek`, `${out}road-creek`, `${out}world`], eye: [S.x[iX] + 30, 6, S.z[iX] - 26], target: [S.x[iX], 4, S.z[iX]], fov: 60, out: `${out}crossing.png`, label: 'Caiman Crossing from the sandbar', haze: 0.0014 },
];
writeFileSync(`${out}jobs-world.json`, JSON.stringify(jobs));
writeFileSync(`${out}report.txt`, report.join('\n') + '\n');
