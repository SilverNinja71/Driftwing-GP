// Everest landmarks scratch: the cave (the rock bore, the Blue Cathedral, the exit passage, the Sky Gate arch),
// its formations and the Sky Ring, swept along the sprint's own RoutePoints (routes.json). Preview only:
// the shell here is the LANDMARKS recipe for what TunnelDef builds; it is lit as emissive ice in the preview.
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import { Kit, dump, V, torus } from './helpers';
import { skyGate, stalactite, stalagmite, portalFrame, C } from './kits';
import { Simplex } from '/home/user/driftwing-gp/src/core/rng';

const routes = JSON.parse(readFileSync('../routes.json', 'utf8'));
const pts: { x: number; z: number; y: number }[] = routes.windhorse.points;
// polyline s; the portal (219.9, -2484.3) is LAYOUT's s 3254
const S: number[] = [0];
for (let i = 1; i < pts.length; i++) S.push(S[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z));
let i0 = 0, best = 1e9;
pts.forEach((p, i) => { const d = Math.hypot(p.x - 219.9, p.z + 2483.8); if (d < best) { best = d; i0 = i; } });
const off = 3254 - (S[i0] - 0.5);
function at(s: number) {
  const q = s - off;
  let i = 1; while (i < pts.length - 1 && S[i] < q) i++;
  const a = pts[i - 1], b = pts[i], t = (q - S[i - 1]) / (S[i] - S[i - 1]);
  const x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t, y = a.y + (b.y - a.y) * t;
  const L = Math.hypot(b.x - a.x, b.z - a.z);
  return { x, z, y, tx: (b.x - a.x) / L, tz: (b.z - a.z) / L };
}

const n = new Simplex(4410);
const PI = Math.PI;
/** the cross-section at s: points (across, up) round the vault, from the left floor to the right floor */
function section(s: number, m: number): [number, number][] {
  const out: [number, number][] = [];
  if (s < 3324) { // the rock bore: a horseshoe 22 x 10
    for (let i = 0; i <= m; i++) {
      const a = PI * (1 - i / m);
      out.push([11.2 * Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), 0.55), 10.2 * Math.pow(Math.sin(a), 0.4)]);
    }
    return out;
  }
  // the cathedral: a vault 70-90 m wide, 30-45 m tall, uneven; the exit passage blends to the arch
  const k = s < 3610 ? 0 : Math.min(1, (s - 3610) / 50);
  const hw = (1 - k) * (37 + 7 * Math.sin((s - 3324) * 0.021) + 3 * n.noise(s * 0.02, 1)) + k * 15.5;
  const H = (1 - k) * (37 + 7 * Math.sin((s - 3324) * 0.017 + 1.2) + 3 * n.noise(s * 0.02, 7)) + k * 23.4;
  for (let i = 0; i <= m; i++) {
    const a = PI * (1 - i / m);
    const c = Math.cos(a), si = Math.sin(a);
    const sx = Math.sign(c) * Math.pow(Math.abs(c), 0.7 * (1 - k) + 1 * k);
    const sy = Math.pow(si, (1 - k) * 0.55 + k * 0.75);
    const bulge = (1 - k) * 2.2 * n.noise(s * 0.05, a * 2.3);
    out.push([(hw + bulge) * sx, Math.max(0, (H + bulge) * sy - (1 - k) * 2.5 * (1 - si))]);
  }
  return out;
}
export function cave(lod: 0 | 1) {
  const shell = new Kit('caveShell');
  const step = lod === 0 ? 4 : 6, mB = lod === 0 ? 10 : 8, mC = lod === 0 ? 26 : 18;
  const rings: THREE.Vector3[][] = [];
  const ss: number[] = [];
  for (let s = 3254; s <= 3660.01; s += step) {
    const p = at(s), rx = -p.tz, rz = p.tx; // right of the heading (x east, z south): (-tz, tx)
    // across > 0 is to the right; RoutePoint y is the road
    const sec = section(s, s < 3324 ? mB : mC);
    rings.push(sec.map(([u, v]) => V(p.x + rx * u, p.y - 0.4 + v, p.z + rz * u)));
    ss.push(s);
  }
  const pos: number[] = [], cols: number[] = [];
  const hx = (c: string) => parseInt(c.slice(1), 16);
  for (let r = 0; r + 1 < rings.length; r++) {
    const A = rings[r], B = rings[r + 1];
    const m = Math.min(A.length, B.length) - 1;
    if (A.length !== B.length) { // bore to cathedral: a flat rock wall ring (the step in the profile)
      continue;
    }
    for (let i = 0; i < m; i++) {
      const a = A[i], b = A[i + 1], c = B[i], d = B[i + 1];
      for (const [p, q, w] of [[a, c, b], [b, c, d]] as THREE.Vector3[][]) {
        pos.push(p.x, p.y, p.z, q.x, q.y, q.z, w.x, w.y, w.z);
        const yy = (p.y + q.y + w.y) / 3 - at(ss[r]).y;
        const strata = Math.sin(yy * 0.55 + n.noise(ss[r] * 0.03, yy * 0.1) * 2.2);
        const col = ss[r] < 3324 ? (strata > 0.6 ? '#3a3633' : '#2a2826')
          : strata > 0.82 ? '#c8f6ff' : strata < -0.7 ? '#0f5a7a' : yy > 22 ? '#5cc2da' : '#7fd8e8';
        cols.push(hx(col) | ((ss[r] < 3324 ? 0 : 2) << 24));
      }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  shell.add(g, '#7fd8e8', 'E');
  shell.parts[0].triCols = cols.map((c) => c & 0xffffff);
  // the bore to cathedral step: the end wall of the cathedral around the bore's mouth (a fan)
  return { shell, rings };
}

// ------------------------------------------------------------------ formations
export function formations(lod: 0 | 1, count = 600) {
  const k = new Kit('formations');
  const rnd = mulberry(77);
  // stalactites on 6 crack lines along the cathedral's ceiling; tips at least 6.5 m above the road
  let placed = 0;
  for (let line = 0; line < 6; line++) {
    const u = -0.62 + line * 0.25; // fraction of the half-width
    for (let s = 3330 + line * 3; s < 3655 && placed < count; s += 2.2 + rnd() * 1.6) {
      const p = at(s), rx = -p.tz, rz = p.tx;
      const sec = section(s, 26);
      const i = Math.round(((1 - Math.acos(Math.max(-1, Math.min(1, u))) / PI)) * 26);
      const [au, av] = sec[Math.max(0, Math.min(26, i))];
      const L = Math.min(av - 6.5, 1.5 + rnd() * rnd() * 9);
      if (L < 0.8) continue;
      const st = stalactite(lod).apply(new THREE.Matrix4().makeScale(0.9 + L * 0.12, L, 0.9 + L * 0.12));
      st.place(p.x + rx * au * 0.98, p.y + av - 0.6, p.z + rz * au * 0.98);
      st.parts[0].mat = 'E'; st.parts[0].col = rnd() < 0.3 ? '#c8f6ff' : '#9fe4f2';
      k.take(st); placed++;
    }
  }
  // stalagmites: on the floor, at least 4 m outside the corridor (road half 7 + 4)
  for (let j = 0; j < 120; j++) {
    const s = 3330 + rnd() * 270, side = rnd() < 0.5 ? -1 : 1, u = side * (13 + rnd() * 18);
    const p = at(s), rx = -p.tz, rz = p.tx;
    const h = 1 + rnd() * rnd() * 7;
    const sg = stalagmite(lod).apply(new THREE.Matrix4().makeScale(h * 0.55, h, h * 0.55));
    sg.place(p.x + rx * u, p.y - 0.4, p.z + rz * u);
    sg.parts[0].mat = 'E'; sg.parts[0].col = '#8fdcec';
    k.take(sg);
  }
  return { k, placed };
}
function mulberry(a: number) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

if (process.argv[1]?.endsWith('cave.ts')) {
  for (const lod of [0, 1] as const) {
    const { shell } = cave(lod);
    const f = formations(lod, lod === 0 ? 600 : 250);
    console.log(`lod ${lod}: shell ${shell.tris()} tris, formations ${f.k.tris()} (${f.placed} stalactites)`);
  }
  const { shell } = cave(0);
  const f = formations(0, 600);
  // the Sky Gate arch at the mouth (172.6, 291.7, -2878.2), opening along bearing 350
  const arch = skyGate(0); arch.parts.forEach((p) => { if (p.mat === 'I') p.mat = 'E'; p.col = '#9fe4f2'; });
  arch.place(172.6, 291.3, -2878.2, (190 * PI) / 180);
  // the portal frame at the bore's mouth (219.9, 257.2, -2484.3), facing south (the approach)
  const portal = portalFrame(); portal.place(219.9, 257.0, -2484.3, 0);
  // the Sky Ring: a 9 m hoop at the glide's apex, facing 351, rim in the five flag colours
  const ring = new Kit('ring');
  const fc = ['#3b7fc4', '#efe9dc', '#c8392b', '#3f8f4f', '#efc23a'];
  for (let q = 0; q < 5; q++) { const t = torus(4.5, 0.32, 6, 8, (2 * PI) / 5); t.rotateZ((q * 2 * PI) / 5); t.rotateY((189 * PI) / 180); t.translate(153.4, 299.2, -2971.2); ring.add(t, fc[q], 'E'); }
  dump('out/cave', [shell, f.k, arch, portal, ring]);
  console.log('cave scene tris', shell.tris() + f.k.tris() + arch.tris() + portal.tris() + ring.tris());
}
