// Venice landmarks: place every prototype at its LAYOUT position, then (1) render elevation sheets and in-game views,
// (2) count landmark triangles and chunk draws in view per quality, at the race camera (60 deg vertical, 16:9).
// Run: cd /home/user/driftwing-gp && node_modules/.bin/tsx <this file> [noimg]
import * as THREE from 'three';
import { Kit, sboxNB, sbox, hip, archBay } from './kit';
import { campanile, basilica, doge, bonaccia, doganaTower, column, torreOra, tower, sanGiorgio, ilVoto, arsenale, M } from './heroes';
import { procuratie, libreria, palazzo, casa, silenzio, gondola, lamp, flagstaff, leoncino, stoneArch, bricola, vaporetto, pontoon } from './kits';
import { Raster } from './raster';
import { naturalHeight, QUAY_Y } from '../sim/veniceRegion';
import { laguna, ponteLungo } from '../sim/vroutes';

const OUT = new URL('./out/', import.meta.url).pathname;
const noimg = process.argv.includes('noimg');
type Build = (lod: number) => Kit;
interface Placed { tag: string; chunk: string; build: Build; x: number; z: number; yaw: number; y?: number }

// ---------------------------------------------------------------- supporting builders used only here
const arco: Build = (lod) => {
  const k = new Kit('Arco della Sera');
  k.add(archBay(96, 20, 22, 'round', 26, 4, 8, lod ? 6 : 10), lod === 2 ? 'SW_ISTRIAN' : 'T_PROC_UP');
  k.add(sbox(96.6, 0.8, 22.6, 0, 20, 0), 'SW_ISTRIAN');
  return k;
};
const block = (w: number, d: number, h: number, cell: string, roof = 'T_ROOF'): Build => (lod) => {
  const k = new Kit('block'); k.add(sboxNB(w, h, d), lod === 2 ? 'T_FAR' : cell); k.add(hip(w + 0.6, d + 0.6, 3, 0, h, 0), lod === 2 ? 'SW_ROOF' : roof); return k;
};
const twoLions: Build = (lod) => { const k = new Kit('Leoncini'); for (const s of [-1, 1]) k.take(leoncino(lod).place(s * 7, 0, 0)); return k; };
const flags: Build = (lod) => { const k = new Kit('flagstaffs'); for (const dz of [-14, 0, 14]) k.take(flagstaff(lod).place(0, 0, dz)); return k; };
const frari: Build = (lod) => {
  const k = new Kit("Ca' dei Frati");
  k.add(sboxNB(32, 26, 84, 0, 0, 0), lod === 2 ? 'SW_BRICK' : 'T_MILL');
  k.add(hip(32.6, 84.6, 8, 0, 26, 0), lod === 2 ? 'SW_ROOF' : 'T_ROOF');
  k.take(tower({ h: 70, w: 12, top: 'octcone', name: 'Frati campanile', open: true }, lod).place(22, 0, 10));
  return k;
};
const pescheria: Build = (lod) => {
  const k = new Kit('Pescheria');
  k.add(archBay(44, 9, 1.0, 'pointed', 5, 0, 4.5, 4).translate(0, 0, 9), 'T_ISTRIAN');
  for (let i = 0; i < 8; i++) k.add(archBay(5.5, 9, 1.0, 'pointed', 4.2, 0, 4.0, lod ? 2 : 4).translate(-19.25 + i * 5.5, 0, 9), 'T_ISTRIAN');
  k.add(sbox(44, 0.5, 18, 0, 9, 0), 'SW_ISTRIAN');
  k.add(hip(45, 19, 4.5, 0, 9.5, 0), lod === 2 ? 'SW_ROOF' : 'T_ROOF');
  return k;
};
const mill: Build = (lod) => {
  const k = new Kit('brick mill');
  k.add(sboxNB(90, 30, 40, 0, 0, 0), lod === 2 ? 'SW_BRICK' : 'T_MILL');
  k.add(hip(90, 40, 6, 0, 30, 0), 'SW_ROOF');
  k.take(tower({ h: 58, w: 11, top: 'pyramid', name: 'mill tower' }, lod).place(-38, 0, -14));
  return k;
};

// ---------------------------------------------------------------- placements (LAYOUT 4.1 positions)
const P: Placed[] = [
  { tag: 'BT', chunk: 'K2 Piazza', build: campanile, x: -2, z: -28, yaw: 0 },
  { tag: 'BA', chunk: 'K2 Piazza', build: basilica, x: 40, z: -66, yaw: -Math.PI / 2 },
  { tag: 'CT', chunk: 'K2 Piazza', build: torreOra, x: -35, z: -118, yaw: 0 },
  { tag: 'PN', chunk: 'K2 Piazza', build: (l) => procuratie(50, 20, l), x: -185, z: -106, yaw: 0 },
  { tag: 'PS', chunk: 'K2 Piazza', build: (l) => procuratie(61, 22, l), x: -12, z: -34, yaw: Math.PI },
  { tag: 'AR', chunk: 'K2 Piazza', build: arco, x: -201, z: -70, yaw: Math.PI / 2 },
  { tag: 'FL', chunk: 'K2 Piazza', build: flags, x: 2, z: -66, yaw: 0 },
  { tag: 'LN', chunk: 'K2 Piazza', build: twoLions, x: 46, z: -110, yaw: 0 },
  { tag: 'DP', chunk: 'K1 Molo', build: doge, x: 97.8, z: 37.5, yaw: 0 },
  { tag: 'LI', chunk: 'K1 Molo', build: libreria, x: -10, z: 104, yaw: Math.PI / 2 },
  { tag: 'C1', chunk: 'K1 Molo', build: (l) => column('helmsman', l), x: 4, z: 88, yaw: 0 },
  { tag: 'C2', chunk: 'K1 Molo', build: (l) => column('seahorse', l), x: 47, z: 88, yaw: 0 },
  { tag: 'PS2', chunk: 'K1 Molo', build: silenzio, x: 147, z: 40, yaw: 0 },
  { tag: 'PR', chunk: 'K1 Molo', build: block(60, 100, 20, 'T_RENAIS', 'T_LEAD'), x: 185, z: 50, yaw: 0 },
  { tag: 'MW', chunk: 'K1 Molo', build: (l) => palazzo(l, 68, 44, 16, 'T_RENAIS'), x: -206, z: 78, yaw: 0 },
  { tag: 'RE', chunk: 'K3 Riva', build: (l) => palazzo(l, 66, 40, 24, 'T_GOTHIC_POLI'), x: 255, z: 80, yaw: 0 },
  { tag: 'ZA', chunk: 'K3 Riva', build: (l) => { const k = block(30, 50, 26, 'T_RENAIS', 'T_LEAD')(l); k.take(tower({ h: 45, w: 8, top: 'cone' }, l).place(24, 0, 10)); return k; }, x: 290, z: -40, yaw: 0 },
  { tag: 'LT', chunk: 'K3 Riva', build: (l) => tower({ h: 42, w: 7, top: 'cupola', brick: false, lean: (1.5 * Math.PI) / 180, open: true }, l), x: 400, z: -50, yaw: 0 },
  { tag: 'AS', chunk: 'K4 Arsenale', build: arsenale, x: 615, z: -20, yaw: 0 },
  { tag: 'GE', chunk: 'K5 Canal', build: (l) => palazzo(l, 46, 22, 22, 'T_GOTHIC_POLI'), x: -290, z: -12, yaw: -Math.PI / 2 },
  { tag: 'GW', chunk: 'K5 Canal', build: (l) => palazzo(l, 50, 24, 22, 'T_GOTHIC_POLI'), x: -365, z: -10, yaw: Math.PI / 2 },
  { tag: 'MK', chunk: 'K5 Canal', build: pescheria, x: -427, z: -111, yaw: 0 },
  { tag: 'DO', chunk: 'K6 Punta', build: block(10, 65, 12, 'T_ISTRIAN', 'T_ROOF'), x: -366, z: 107.5, yaw: 0 },
  { tag: 'DT', chunk: 'K6 Punta', build: doganaTower, x: -366, z: 146, yaw: 0 },
  { tag: 'SA', chunk: 'K6 Punta', build: bonaccia, x: -437, z: 105, yaw: 0 },
  { tag: 'ZT', chunk: 'K6 Punta', build: block(55, 30, 18, 'T_WAREHOUSE'), x: -507.5, z: 145, yaw: 0 },
  { tag: 'FR', chunk: 'K8 Frati', build: frari, x: -560, z: -300, yaw: 0 },
  { tag: 'SG', chunk: 'K7 Isole', build: sanGiorgio, x: 150, z: 430, yaw: 0 },
  { tag: 'GU', chunk: 'K7 Isole', build: ilVoto, x: -600, z: 420, yaw: 0 },
  { tag: 'GU2', chunk: 'K7 Isole', build: mill, x: -1150, z: 440, yaw: 0 },
];

function at(p: Placed, lod: number) { return p.build(lod).apply(M(p.x, (p.y ?? 0) + QUAY_Y, p.z, p.yaw)); }

// ---------------------------------------------------------------- fabric (the scenery kinds, approximated)
function routeDist(x: number, z: number) {
  let best = Infinity;
  for (const r of [laguna(), ponteLungo()]) {
    const pts = r.points;
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = pts[i], b = pts[i + 1], dx = b.x - a.x, dz = b.z - a.z, L = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / L));
      best = Math.min(best, Math.hypot(x - a.x - dx * t, z - a.z - dz * t));
    }
  }
  return best;
}
const OPEN = [[-10, 62, -20, 131], [-190, 0, -106, -34], [-260, 400, 102, 140], [-650, -330, 165, 210], [-635, -575, -117, -93], [-386, -330, 131, 200], [-160, -80, 60, 104]];
function fabric() {
  const out: { x: number; z: number; w: number; d: number; h: number; kind: 'palazzo' | 'casa'; seed: number }[] = [];
  let seed = 1; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let x = -760; x <= 760; x += 15) for (let z = -420; z <= 540; z += 15) {
    const jx = x + (rnd() - 0.5) * 4, jz = z + (rnd() - 0.5) * 4;
    if (naturalHeight(jx, jz) < QUAY_Y - 0.01 || naturalHeight(jx, jz) > QUAY_Y + 0.5) continue;
    if (OPEN.some(([a, b, c, d]) => jx > a && jx < b && jz > c && jz < d)) continue;
    if (P.some((p) => { const k = FOOT[p.tag]; return k && Math.abs(jx - p.x) < k[0] / 2 + 6 && Math.abs(jz - p.z) < k[1] / 2 + 6; })) continue;
    if (routeDist(jx, jz) < 13) continue;
    let wet = false; for (const [dx, dz] of [[18, 0], [-18, 0], [0, 18], [0, -18]]) if (naturalHeight(jx + dx, jz + dz) < 0) wet = true;
    const pal = wet || rnd() < 0.25;
    out.push({ x: jx, z: jz, w: pal ? 13 + rnd() * 2 : 11 + rnd() * 3, d: pal ? 13 : 11 + rnd() * 3, h: pal ? 16 + rnd() * 8 : 10 + rnd() * 4, kind: pal ? 'palazzo' : 'casa', seed: Math.floor(rnd() * 1000) });
  }
  return out;
}
const FOOT: Record<string, [number, number]> = {
  BT: [18, 14], BA: [66, 60], CT: [20, 12], PN: [140, 12], PS: [172, 12], AR: [22, 96], LI: [56, 118], DP: [74, 127], PR: [60, 100], MW: [68, 44],
  RE: [66, 64], ZA: [44, 60], LT: [7, 7], AS: [86, 16], GE: [50, 76], GW: [60, 50], MK: [84, 40], DO: [10, 65], DT: [10, 10], SA: [60, 42], ZT: [55, 30],
  FR: [50, 90], SG: [150, 80], GU: [40, 56], GU2: [100, 60], C1: [4, 4], C2: [4, 4], FL: [3, 30], LN: [16, 3], PS2: [16, 5],
};
const FAB = fabric();
const campanili = [[-130, -230, 50], [180, -260, 46], [-420, -250, 56], [520, -120, 44], [-260, -300, 40], [60, -300, 52], [-700, -200, 48], [-470, 455, 38], [380, 140, 0], [-880, 450, 42], [-330, -470, 45], [650, -260, 50]]
  .filter(([x, z, h]) => h > 0 && naturalHeight(x, z) >= QUAY_Y - 0.01);

// ---------------------------------------------------------------- budget: landmark triangles and draws in view
const QUAL = { Low: 380, Medium: 650, High: 850, Ultra: 1100 } as const;
function lodFor(d: number, sd: number) { return d < 0.35 * sd ? 0 : d < sd ? 1 : 2; }
const cache = new Map<string, Kit>();
function kitAt(p: Placed, lod: number) { const key = p.tag + lod; if (!cache.has(key)) cache.set(key, at(p, lod)); return cache.get(key)!; }
function inFrustum(cam: { eye: number[]; dir: number[] }, b: { lo: number[]; hi: number[] }) {
  // bounding-sphere test against a 60 deg x 16:9 frustum
  const c = [(b.lo[0] + b.hi[0]) / 2, (b.lo[1] + b.hi[1]) / 2, (b.lo[2] + b.hi[2]) / 2];
  const r = Math.hypot(b.hi[0] - b.lo[0], b.hi[1] - b.lo[1], b.hi[2] - b.lo[2]) / 2;
  const f = new THREE.Vector3(...cam.dir).normalize(), up = new THREE.Vector3(0, 1, 0), rt = new THREE.Vector3().crossVectors(f, up).normalize(), u = new THREE.Vector3().crossVectors(rt, f);
  const d = new THREE.Vector3(c[0] - cam.eye[0], c[1] - cam.eye[1], c[2] - cam.eye[2]);
  const z = d.dot(f); if (z < -r) return false;
  const ty = Math.tan(Math.PI / 6), tx = ty * 16 / 9;
  return Math.abs(d.dot(rt)) < z * tx + r / Math.cos(Math.atan(tx)) && Math.abs(d.dot(u)) < z * ty + r / Math.cos(Math.atan(ty));
}
const VIEWS: Record<string, { eye: number[]; dir: number[] }> = {
  'grid (chase cam, east)': { eye: [3, 7.8, 121], dir: [1, -0.05, 0] },
  'grid, looking up the Piazzetta': { eye: [20, 6, 125], dir: [-0.2, 0.15, -1] },
  'Leoncini into the Piazza': { eye: [30, 7.8, -131], dir: [-55, 0, 36] },
  'the Piazza westbound': { eye: [-30, 7.8, -70], dir: [-1, -0.02, 0] },
  'the glide midpoint': { eye: [-321, 13.5, 155.5], dir: [194, -10, -69] },
  'Zattere, before the kicker': { eye: [-560, 7.8, 190], dir: [1, -0.02, 0] },
  'Bacino postcard (title/replay)': { eye: [120, 32, 470], dir: [-110, -2, -480] },
};
console.log('\n== landmark triangles in view (chunks at LOD by distance to the chunk; far chunks merged in the skyline draw)');
const chunks = [...new Set(P.map((p) => p.chunk))];
for (const [vn, cam] of Object.entries(VIEWS)) {
  const row: string[] = [];
  for (const [q, sd] of Object.entries(QUAL)) {
    let tris = 0, draws = 0, sky = false, shadowDraws = 0;
    for (const ch of chunks) {
      const ps = P.filter((p) => p.chunk === ch);
      const bb = { lo: [Infinity, Infinity, Infinity], hi: [-Infinity, -Infinity, -Infinity] };
      for (const p of ps) { const b = kitAt(p, 1).bbox(); for (let i = 0; i < 3; i++) { bb.lo[i] = Math.min(bb.lo[i], b.lo[i]); bb.hi[i] = Math.max(bb.hi[i], b.hi[i]); } }
      // LOD per landmark inside the chunk's two meshes (near mesh holds LOD0 of members, mid mesh LOD1): pick by member distance
      let chT = 0, near = false;
      for (const p of ps) {
        const b = kitAt(p, 1).bbox();
        const cx = Math.max(b.lo[0], Math.min(cam.eye[0], b.hi[0])), cz = Math.max(b.lo[2], Math.min(cam.eye[2], b.hi[2]));
        const d = Math.hypot(cx - cam.eye[0], cz - cam.eye[2]);
        const lod = lodFor(d, sd);
        if (!inFrustum(cam, kitAt(p, lod).bbox())) continue;
        if (lod === 2) { sky = true; tris += kitAt(p, 2).tris(); continue; }
        near = true; chT += kitAt(p, lod).tris();
      }
      if (near) { draws += 1; tris += chT; if (q === 'High' || q === 'Ultra') shadowDraws += 1; else shadowDraws += 1; }
    }
    if (sky) draws += 1;
    // fabric in view (engine scenery kinds): detailed under 0.6 x sd, simple to sd
    let f0 = 0, f1 = 0;
    const dens = { Low: 0.45, Medium: 0.75, High: 1, Ultra: 1.25 }[q as 'Low']!;
    for (const f of FAB) {
      const d = Math.hypot(f.x - cam.eye[0], f.z - cam.eye[2]); if (d > sd) continue;
      if (!inFrustum(cam, { lo: [f.x - f.w / 2, QUAY_Y, f.z - f.d / 2], hi: [f.x + f.w / 2, QUAY_Y + f.h + 3, f.z + f.d / 2] })) continue;
      if (d < 0.6 * sd) f0 += f.kind === 'palazzo' ? 46 : 52; else f1 += f.kind === 'palazzo' ? 14 : 16;
    }
    const fab = Math.min(1, dens / 0.75) * (f0 + f1);
    row.push(`${q} lm ${Math.round(tris / 100) / 10}k + fabric ${Math.round(fab / 1000)}k tris, lm draws ${draws}+${shadowDraws}`);
  }
  console.log(vn.padEnd(32), row.join(' | '));
}
// whole-city totals per LOD
let t0 = 0, t1 = 0, t2 = 0; for (const p of P) { t0 += kitAt(p, 0).tris(); t1 += kitAt(p, 1).tris(); t2 += kitAt(p, 2).tris(); }
console.log(`\nall fixed landmarks: LOD0 ${Math.round(t0)} | LOD1 ${Math.round(t1)} | LOD2 (skyline) ${Math.round(t2)} tris;`, P.length, 'placements');
console.log('fabric cells in the preview area:', FAB.length, '(palazzo', FAB.filter((f) => f.kind === 'palazzo').length, ', casa', FAB.filter((f) => f.kind === 'casa').length + ')');
for (const n of [0, 1, 2]) console.log(`  palazzo LOD${n} ${palazzo(n).tris()} tris, casa LOD${n} ${casa(n).tris()} tris, campanile kind LOD${n} ${tower({ h: 45, w: 7, top: 'pyramid' }, n).tris()}`);
for (const [nm, f] of [['gondola', gondola], ['lamp', lamp], ['bricola', bricola], ['vaporetto', vaporetto], ['pontoon', pontoon], ['stone arch bridge', (l: number) => stoneArch(l)], ['Ponte del Silenzio', silenzio], ['flagstaff', flagstaff], ['leoncino', leoncino]] as const)
  console.log(`  ${String(nm).padEnd(20)} LOD0 ${(f as Build)(0).tris()} / LOD1 ${(f as Build)(1).tris()}`);

if (noimg) process.exit(0);

// ---------------------------------------------------------------- renders
function scene(r: Raster, eye: number[], sd = 650) {
  // water and land
  r.quad([[-4000, 0, -4000], [4000, 0, -4000], [4000, 0, 4000], [-4000, 0, 4000]], [0.25, 0.42, 0.45], true);
  const G = 6;
  for (let x = -1300; x < 1300; x += G) for (let z = -700; z < 700; z += G) {
    const d = Math.hypot(x - eye[0], z - eye[2]); if (d > 1500 && (x + z) % (G * 4) !== 0) continue;
    const h = naturalHeight(x + G / 2, z + G / 2);
    if (h >= QUAY_Y - 0.01) r.quad([[x, h, z], [x + G, h, z], [x + G, h, z + G], [x, h, z + G]], [0.72, 0.68, 0.6]);
  }
  for (const f of FAB) {
    const d = Math.hypot(f.x - eye[0], f.z - eye[2]); const lod = d < 0.6 * sd ? 0 : d < sd ? 1 : 2;
    const k = f.kind === 'palazzo' ? palazzo(lod, f.w, f.d, f.h, ['T_GOTHIC', 'T_RENAIS', 'T_GOTHIC_POLI'][f.seed % 3]) : casa(lod, f.w, f.d, f.h, f.seed % 2 === 0);
    r.draw(k.apply(M(f.x, QUAY_Y, f.z, (f.seed % 4) * Math.PI / 2)), f.seed);
  }
  for (const [x, z, h] of campanili) { const d = Math.hypot(x - eye[0], z - eye[2]); r.draw(tower({ h, w: 6 + (h % 3), top: (['pyramid', 'cone', 'octcone'] as const)[h % 3] }, d < 230 ? 0 : d < sd ? 1 : 2).apply(M(x, QUAY_Y, z, 0))); }
  for (const p of P) { const b = kitAt(p, 1).bbox(); const cx = Math.max(b.lo[0], Math.min(eye[0], b.hi[0])), cz = Math.max(b.lo[2], Math.min(eye[2], b.hi[2])); r.draw(kitAt(p, lodFor(Math.hypot(cx - eye[0], cz - eye[2]), sd))); }
  // a few gondolas and the Molo lamps
  for (let i = 0; i < 8; i++) r.draw(gondola(0).apply(M(-345 + (i % 4) * 6, 0.1, 96 + Math.floor(i / 4) * 14, Math.PI / 2 + 0.1 * i)));
  for (let x = -250; x < 380; x += 24) r.draw(lamp(0).apply(M(x, QUAY_Y, 129.5, 0)));
}
function render(name: string, eye: number[], target: number[], fov = 60, W = 1600, H = 900) {
  const r = new Raster(W * 2, H * 2); r.setCam({ eye: eye as any, target: target as any, fov });
  scene(r, eye); r.save(OUT + name + '.png'); console.log('wrote', OUT + name + '.png');
}
function sheet(name: string, items: [Kit, number][], oh: number, W: number, H: number, cx: number) {
  const r = new Raster(W * 2, H * 2); r.hazeDist = 1e9;
  r.setCam({ eye: [cx, oh / 2 - 2, 900], target: [cx, oh / 2 - 2, 0], ortho: oh });
  r.quad([[-2000, -0.01, -2000], [2000, -0.01, -2000], [2000, -0.01, 2000], [-2000, -0.01, 2000]], [0.72, 0.68, 0.6]);
  for (const [k, x] of items) r.draw(k.place(x, 0, 0));
  r.save(OUT + name + '.png'); console.log('wrote', OUT + name + '.png');
}
const only = process.argv.find((a) => a.startsWith('only='))?.slice(5);
if (!only || only === 'sheets') {
  sheet('elev-sanmarco', [[campanile(0), 0], [basilica(0), 52], [doge(0), 140], [torreOra(0), 205], [column('helmsman', 0), 228], [column('seahorse', 0), 240]], 104, 1700, 700, 118);
  sheet('elev-others', [[bonaccia(0).apply(M(0, 0, 0, -Math.PI / 2)), 0], [doganaTower(0), 52], [ilVoto(0).apply(M(0, 0, 0, Math.PI)), 92], [sanGiorgio(0).apply(M(0, 0, 0, Math.PI)), 200], [arsenale(0), 330], [tower({ h: 42, w: 7, top: 'cupola', brick: false, lean: 0.026, open: true }, 0), 395], [tower({ h: 50, w: 7, top: 'pyramid' }, 0), 420], [tower({ h: 45, w: 7, top: 'octcone' }, 0), 440]], 82, 2200, 450, 205);
  sheet('lods', [[campanile(0), 0], [campanile(1), 20], [campanile(2), 40], [basilica(0), 95], [basilica(1), 160], [basilica(2), 225], [bonaccia(0).apply(M(0, 0, 0, -Math.PI / 2)), 290], [bonaccia(1).apply(M(0, 0, 0, -Math.PI / 2)), 345], [bonaccia(2).apply(M(0, 0, 0, -Math.PI / 2)), 400]], 104, 1800, 400, 200);
}
if (!only || only === 'views') {
  render('view-postcard', [120, 32, 470], [10, 22, -10], 38);
  render('view-grid-piazzetta', [20, 6, 125], [4, 34, -28], 60);
  render('view-glide', [-321, 13.5, 155.5], [-127, 6, 86.5], 60);
  render('view-piazza-west', [-30, 7.8, -70], [-230, 7, -70], 60);
  render('view-leoncini', [30, 7.8, -131], [-25, 8, -95], 60);
  render('view-title', [60, 4.5, 127], [-200, 14, 112], 50);
}
