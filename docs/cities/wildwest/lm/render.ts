// Headless preview of the Wild West landmark builders: fixed views on one contact sheet (WebGL via SwiftShader).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as K from './kit.ts';
import { Model, mat4 } from './geo.ts';
import { Track } from '../scripts/track';
import { sundownRun, goldspurLoop } from '../scripts/wwRoutes';
import { naturalHeight } from '../scripts/wwTerrain';

const W = 640, H = 400;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.3;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const sprint = new Track(sundownRun());
const circuit = new Track(goldspurLoop());

function meshOf(m: Model, mat?: THREE.Matrix4) {
  const gs: THREE.BufferGeometry[] = [];
  for (const p of m.parts) {
    let g = p.geo.index ? p.geo.toNonIndexed() : p.geo.clone();
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    const c = new THREE.Color(p.col).convertSRGBToLinear();
    const n = g.getAttribute('position').count;
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    gs.push(g);
  }
  const geo = mergeGeometries(gs)!;
  if (mat) geo.applyMatrix4(mat);
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0, side: THREE.DoubleSide }));
  mesh.castShadow = true; mesh.receiveShadow = true;
  return mesh;
}

function stratum(y: number) { return y < 100 ? K.C.rock1 : y < 150 ? K.C.rock2 : y < 170 ? K.C.rock3 : y < 200 ? K.C.rock4 : y < 215 ? K.C.rock5 : K.C.rock6; }

/** Terrain patch from the height function, carved to the roads near them; coloured by strata, dirt where flat. */
function terrain(x0: number, x1: number, z0: number, z1: number, step: number, yOff = 0) {
  const nx = Math.round((x1 - x0) / step), nz = Math.round((z1 - z0) / step);
  const pos: number[] = [], col: number[] = [];
  const hs: number[][] = [];
  const samples: [number, number, number, number][] = [];
  for (const t of [sprint, circuit]) for (let i = 0; i < t.n; i += 2) {
    const sv = i * t.ds;
    if (t === sprint && sv > 1750 && sv < 1975) continue; // inside Last Chance Tunnel: keep the rock
    if (t.x[i] > x0 - 40 && t.x[i] < x1 + 40 && t.z[i] > z0 - 40 && t.z[i] < z1 + 40) samples.push([t.x[i], t.z[i], t.y[i], t.halfW[i] + t.shoulder]);
  }
  for (let i = 0; i <= nx; i++) { hs.push([]); for (let j = 0; j <= nz; j++) {
    const x = x0 + i * step, z = z0 + j * step;
    let h = naturalHeight(x, z);
    let best = 1e9, by = 0, bw = 0;
    for (const [sx, sz, sy, w] of samples) { const d = Math.hypot(x - sx, z - sz); if (d < best) { best = d; by = sy; bw = w; } }
    const carve = h > by || by - h < 10; // cuttings and shallow fills only: the gorge and the leap keep their drop
    if (carve) { if (best < bw + 1) h = by - 0.15; else if (best < bw + 18) { const t = (best - bw - 1) / 17; h = by - 0.15 + (h - by) * t * t * (3 - 2 * t); } }
    hs[i].push(h);
  } }
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i, j + 1]];
    for (const [a, b] of q) {
      const x = x0 + a * step, z = z0 + b * step, y = hs[a][b];
      pos.push(x, y + yOff, z);
      const sl = Math.abs(hs[Math.min(nx, a + 1)][b] - hs[Math.max(0, a - 1)][b]) + Math.abs(hs[a][Math.min(nz, b + 1)] - hs[a][Math.max(0, b - 1)]);
      const c = new THREE.Color(sl / (2 * step) > 0.7 ? stratum(y) : y < 100 ? '#8b6a4c' : '#b48b5e').convertSRGBToLinear();
      col.push(c.r, c.g, c.b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
  m.receiveShadow = true; m.castShadow = true;
  return m;
}

function road(t: Track, s0: number, s1: number, yOff = 0) {
  const pos: number[] = [];
  const i0 = Math.max(1, Math.floor(s0 / t.ds)), i1 = Math.min(t.n - 2, Math.ceil(s1 / t.ds));
  for (let i = i0; i < i1; i++) {
    const p = (k: number) => { const dx = t.x[k + 1] - t.x[k - 1], dz = t.z[k + 1] - t.z[k - 1]; const l = Math.hypot(dx, dz); return [-dz / l, dx / l]; };
    const [ax, az] = p(i), [bx, bz] = p(i + 1);
    const w = t.halfW[i] + 0.6;
    const A = [t.x[i] + ax * w, t.y[i] + 0.05 + yOff, t.z[i] + az * w], B = [t.x[i] - ax * w, t.y[i] + 0.05 + yOff, t.z[i] - az * w];
    const Cc = [t.x[i + 1] - bx * w, t.y[i + 1] + 0.05 + yOff, t.z[i + 1] - bz * w], D = [t.x[i + 1] + bx * w, t.y[i + 1] + 0.05 + yOff, t.z[i + 1] + bz * w];
    pos.push(...A, ...B, ...Cc, ...A, ...Cc, ...D);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: new THREE.Color(K.C.dirt), roughness: 1, side: THREE.DoubleSide }));
  m.receiveShadow = true;
  return m;
}

function scene(sunAz: number, sunEl: number, sunCol: number, skyTop: string, skyBot: string, at: THREE.Vector3, extent = 90, groundY: number | null = null) {
  const s = new THREE.Scene();
  const c = document.createElement('canvas'); c.width = 2; c.height = 256;
  const g = c.getContext('2d')!; const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, skyTop); gr.addColorStop(0.75, skyBot); gr.addColorStop(1, skyBot);
  g.fillStyle = gr; g.fillRect(0, 0, 2, 256);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; s.background = tex;
  s.fog = new THREE.Fog(new THREE.Color(skyBot), 600, 4000);
  s.add(new THREE.HemisphereLight(new THREE.Color(skyTop), new THREE.Color('#8a6a50'), 2.2));
  const sun = new THREE.DirectionalLight(sunCol, 3.0);
  // azimuth: compass bearing the sun stands at (0 = north = -z, 90 = east = +x)
  const a = (sunAz * Math.PI) / 180, e = (sunEl * Math.PI) / 180;
  const dir = new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e));
  sun.position.copy(at).addScaledVector(dir, 600); sun.target.position.copy(at); s.add(sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  const cam = sun.shadow.camera as THREE.OrthographicCamera; cam.left = -extent; cam.right = extent; cam.top = extent; cam.bottom = -extent; cam.near = 10; cam.far = 1400;
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.05;
  s.add(sun);
  if (groundY !== null) { const gnd = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: new THREE.Color(K.C.dirt), roughness: 1 })); gnd.position.set(at.x, groundY, at.z); gnd.receiveShadow = true; s.add(gnd); }
  return s;
}

const shots: { label: string; url: string }[] = [];
function shoot(label: string, s: THREE.Scene, eye: [number, number, number], at: [number, number, number], fov = 40) {
  const cam = new THREE.PerspectiveCamera(fov, W / H, 0.5, 6000);
  cam.position.set(...eye); cam.lookAt(...at);
  renderer.render(s, cam);
  shots.push({ label, url: renderer.domElement.toDataURL('image/png') });
}
const add = (s: THREE.Scene, m: Model, x: number, y: number, z: number, ry = 0) => s.add(meshOf(m, mat4(x, y, z, ry)));

// ---- the town: Main Street as LAYOUT places it (ground 120 m)
function town(s: THREE.Scene, lod = 0) {
  const G = 120;
  const west: [string, number][] = [['saloon', 42], ['assay', 8], ['mercantile', -28], ['livery', -66], ['blacksmith', -96]];
  const east: [string, number][] = [['hotel', 42], ['bank', 8], ['sheriff', -22], ['barber', -52], ['telegraph', -86]];
  for (const [k, z] of west) add(s, K.building(K.SPECS[k], lod), -17.5, G, z, 0);
  for (const [k, z] of east) add(s, K.building(K.SPECS[k], lod), 17.5, G, z, Math.PI);
  add(s, K.liveryExtras(lod), -17.5, G, -66);
  // boardwalks
  for (const sx of [-1, 1]) { const b = new Model('bw'); b.add(new THREE.BoxGeometry(3.4, 0.6, 160).translate(sx * 15.8, 0.3, -24), K.C.board); s.add(meshOf(b, mat4(0, G, 0))); }
  add(s, K.waterTower(lod), 8, G, -221);
  add(s, K.depot(lod), 92, G, -222.5, Math.PI);
  add(s, K.loco(lod), 150, G, -241, Math.PI); add(s, K.tender(lod), 157.5, G, -241, Math.PI);
  for (let k = 0; k < 6; k++) add(s, K.horse(lod, k % 2 ? K.C.horseDun : K.C.horseBay), (k < 3 ? -13.6 : 13.6), G, [-6, -40, -84, 12, -36, -70][k], k < 3 ? Math.PI / 2 : -Math.PI / 2);
  for (let k = 0; k < 7; k++) add(s, K.barrel(), -16.6 + (k % 2) * 0.6, G + 0.6, -20 - k * 0.7);
  for (let k = 0; k < 5; k++) add(s, K.crate(), -16.4, G + 0.6, -34 - k * 0.9);
  add(s, K.church(lod), 12, naturalHeight(12, 206), 206);
  add(s, K.windmill(lod), -120, G, 60, 0.6);
}

// 1. Main Street from the grid, looking north to the water tower (sunset from the west)
{
  const s = scene(262, 7, 0xffb070, '#5c7fb8', '#f2b27c', new THREE.Vector3(0, 120, 0), 90, 120);
  town(s);
  shoot('Main Street from the grid (row 2), north to the water tower', s, [-3, 121.4, 54], [3, 125, -150], 50);
  shoot('Title shot: back south past the saloon and hotel', s, [4, 121.8, 28], [-4, 124, 110], 55);
  shoot('Water tower over Depot Corner (GOLDSPUR band south face)', s, [-14, 121.5, -180], [8, 130, -222], 45);
}
// 1b. Facades in afternoon light (form check)
{
  const s = scene(215, 35, 0xfff0d8, '#5c7fb8', '#e8d8c0', new THREE.Vector3(0, 120, 20), 90, 120);
  town(s);
  shoot('West row from the hotel boardwalk (afternoon)', s, [12, 122.2, 66], [-18, 124, 10], 55);
  shoot('East row from the saloon balcony (afternoon)', s, [-14, 125.5, 36], [18, 124, -10], 60);
}
// 2. Sundown Arch: from the lip (backlit, sun 3.2 deg in the opening) and lit from the south-west
{
  const at = new THREE.Vector3(-1862, 170, -560);
  const s = scene(268.6, 3.2, 0xffa050, '#3f5c9a', '#ff9c5a', at, 120);
  s.add(terrain(-1960, -1540, -660, -460, 5));
  s.add(road(sprint, 1950, 2650));
  add(s, K.sundownArch(0), -1862, 149.7, -562.5);
  shoot('Sundown Arch from the lip (sun 3.2 deg, in the opening)', s, [-1555, 160.5, -555], [-1862, 165, -560], 26);
  const s2 = scene(225, 22, 0xffc890, '#5c7fb8', '#f2c49c', at, 120);
  s2.add(terrain(-1960, -1760, -660, -460, 4));
  s2.add(road(sprint, 2350, 2700));
  add(s2, K.sundownArch(0), -1862, 149.7, -562.5);
  shoot('Sundown Arch from the landing straight (afternoon)', s2, [-1790, 154, -575], [-1862, 168, -560], 50);
}
// 3. Sundown Trestle in the gorge, from the river, with the Sundown Mail on it
{
  const at = new THREE.Vector3(-1652, 115, -510);
  const s = scene(262, 8, 0xffb070, '#4f6fae', '#f6a66e', at, 120);
  s.add(terrain(-1800, -1520, -620, -440, 4));
  const tre = K.trestle(-1708, -1596, 150.5, (x) => naturalHeight(x, -510), 0, 5);
  s.add(meshOf(tre, mat4(0, 0, -510)));
  add(s, K.loco(0), -1640, 150.5, -510, Math.PI); add(s, K.tender(0), -1632.5, 150.5, -510, Math.PI);
  add(s, K.coach(0), -1621, 150.5, -510, Math.PI); add(s, K.coach(0), -1606, 150.5, -510, Math.PI);
  shoot('Sundown Trestle from the river (set-piece camera moved to -1640, 80, -580)', s, [-1640, 80, -580], [-1652, 122, -510], 62);
  shoot('Sundown Trestle from the glide, over the rim', s, [-1604, 163, -556], [-1655, 128, -510], 55);
}
// 4. The train, close
{
  const s = scene(250, 12, 0xffc080, '#5c7fb8', '#f2c49c', new THREE.Vector3(0, 0, 0), 40, 0);
  add(s, K.loco(0), 0, 0, 0); add(s, K.tender(0), -6.3, 0, 0); add(s, K.coach(0), -17.6, 0, 0); add(s, K.coach(0), -32.6, 0, 0); add(s, K.coach(0, true), -44.6, 0, 0);
  shoot('The Sundown Mail (4-4-0, tender, 2 coaches, caboose)', s, [14, 3.2, 12], [-10, 2, 0], 42);
}
// 5. Last Chance Mine: yard, tramway over the road, east portal
{
  const at = new THREE.Vector3(-1180, 160, -575);
  const s = scene(262, 9, 0xffb070, '#4f6fae', '#f6a66e', at, 110);
  s.add(terrain(-1300, -1080, -680, -470, 4));
  s.add(road(sprint, 1580, 1780));
  const gy = (x: number, z: number) => naturalHeight(x, z);
  add(s, K.headframe(0), -1162, gy(-1162, -618), -618, 0.25);
  add(s, K.hoistHouse(0), -1188, gy(-1188, -628), -628, 0.25);
  add(s, K.stampMill(0), -1172, gy(-1172, -522), -522, Math.PI / 2);
  for (const z of [-590, -554]) add(s, K.tramTower(0), -1166, gy(-1166, z), z, Math.PI / 2);
  const cab = new Model('cable');
  const pts: [number, number][] = [[-618, gy(-1162, -618) + 21.9], [-590, gy(-1166, -590) + 18.3], [-554, gy(-1166, -554) + 18.3], [-526, gy(-1172, -526) + 15]];
  for (let i = 0; i + 1 < pts.length; i++) for (const dx of [-1.3, 1.3]) { const a = new THREE.Vector3(-1166 + dx, pts[i][1], pts[i][0]), b = new THREE.Vector3(-1166 + dx, pts[i + 1][1], pts[i + 1][0]); cab.add(new THREE.CylinderGeometry(0.05, 0.05, a.distanceTo(b), 4, 1, true).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2 - 0.6, (a.z + b.z) / 2), K.C.iron); }
  s.add(meshOf(cab));
  for (let z = -610; z < -530; z += 10) { const t = (z + 618) / 92; add(s, K.bucket(), -1164.7, 177 - 6 * t - 2.6, z); }
  add(s, K.tunnelPortal(0), -1233, 158.5, -563.5, Math.PI / 2);
  for (const [x, z] of [[-1205, -600], [-1203, -602], [-1201, -604]]) add(s, K.oreCart(), x, gy(x, z), z);
  shoot('Mine yard from the road east of the tramway', s, [-1105, 163, -566], [-1190, 170, -572], 55);
  shoot('East portal and the tramway over the road', s, [-1150, 160.5, -566], [-1233, 164, -563], 48);
}
// 6. Washout Trestle over the road, from the wash (the replay low camera)
{
  const at = new THREE.Vector3(-605, 118, -236);
  const s = scene(262, 10, 0xffb070, '#4f6fae', '#f6a66e', at, 80);
  s.add(terrain(-700, -500, -320, -170, 3));
  s.add(road(sprint, 760, 980));
  const rot = -0.055;
  const tre = K.trestle(-665 + 605.6, -555 + 605.6, 125.8, (x) => naturalHeight(x - 605.6, -236.3), 0, 5, [-15.6, 15.6]);
  s.add(meshOf(tre, mat4(-605.6, 0, -236.3, rot)));
  add(s, K.howeTruss(31, 5, 1.9, 6, 0, false), -605.6, 124.5, -236.3, rot);
  add(s, K.coach(0), -612, 125.8, -236.6, rot); add(s, K.coach(0), -597, 125.8, -235.8, rot);
  shoot('Washout Trestle from the wash floor (-626, 117.6, -280)', s, [-626, 117.6, -280], [-604, 121, -236], 60);
  shoot('Washout Trestle from above the east bank', s, [-560, 134, -300], [-606, 119, -236], 55);
}
// 7. Narrows Bridge (Howe through truss) and the gorge
{
  const at = new THREE.Vector3(-1648, 150, -670);
  const s = scene(262, 6, 0xffa860, '#4f6fae', '#f6a66e', at, 80);
  s.add(terrain(-1760, -1540, -760, -600, 4));
  s.add(road(sprint, 2150, 2360));
  add(s, K.howeTruss(68, 9, 10, 14, 0, true), -1647.8, 151.9, -670, 0);
  shoot('Narrows Bridge from the east approach', s, [-1592, 155.8, -671], [-1650, 156, -670], 55);
}
// 8. Church, Boot Hill and the windmill
{
  const at = new THREE.Vector3(0, 125, 200);
  const s = scene(262, 8, 0xffb070, '#4f6fae', '#f6a66e', at, 90);
  s.add(terrain(-140, 80, 120, 290, 3));
  s.add(road(circuit, 1150, 1500));
  add(s, K.church(0), 12, naturalHeight(12, 206), 206);
  for (let k = 0; k < 30; k++) { const x = -52 + (k % 6) * 4.2 + Math.sin(k * 7.1) * 0.8, z = 183 + Math.floor(k / 6) * 4 + Math.cos(k * 3.3) * 0.7; add(s, K.cross(0), x, naturalHeight(x, z), z, Math.sin(k) * 0.2); }
  add(s, K.bootHillBits(0), -30, naturalHeight(-30, 190), 190);
  shoot('Church Corner: the church, Boot Hill, crosses against the sky', s, [-60, 123, 238], [-10, 128, 190], 52);
}
// 9. Hero saguaros and the wagon camp against the sunset
{
  const at = new THREE.Vector3(-3000, 104, -700);
  const s = scene(266, 2.5, 0xff9040, '#2f4680', '#ff8f4a', at, 60, 104);
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; add(s, K.wagon(0), -3000 + Math.cos(a) * 14, 104, -700 + Math.sin(a) * 14, -a); }
  add(s, K.saguaro(14, [[4.4, 0.2, 2.1, 4.6], [6.6, 2.5, 1.8, 3.4], [5.4, 4.0, 2.2, 5.0], [8.8, 5.6, 1.5, 2.4]], 0, 0.5), -3035, 104, -690);
  add(s, K.saguaro(13, [[4.8, 1.2, 2.0, 4.0], [6.2, 4.3, 1.8, 3.0], [7.6, 2.6, 1.4, 2.2]], 0, 0.46), -3058, 104, -716);
  for (let k = 0; k < 4; k++) add(s, K.tumbleweed(0), -3020 + k * 6, 104.7, -680 + k * 3);
  shoot('Wagon camp and hero saguaros against the sun', s, [-2950, 105.5, -690], [-3040, 110, -700], 48);
}

// 10. Hero saguaro close, and the scenery saguaro
{
  const s = scene(230, 25, 0xfff0d8, '#5c7fb8', '#e8d8c0', new THREE.Vector3(0, 0, 0), 30, 0);
  add(s, K.saguaro(14, [[4.4, 0.2, 2.1, 4.6], [6.6, 2.5, 1.8, 3.4], [5.4, 4.0, 2.2, 5.0], [8.8, 5.6, 1.5, 2.4]], 0, 0.5), 0, 0, 0);
  add(s, K.saguaro(6, [[2.4, 0.4, 1.1, 2.0], [3.1, 3.4, 0.95, 1.5]], 1, 0.3), 9, 0, 4);
  add(s, K.saguaro(4.5, [], 2, 0.26), -7, 0, 6);
  shoot('Hero saguaro (14 m) and scenery cacti (LOD1, LOD2)', s, [3, 5, 24], [0, 6.5, 0], 50);
}
// contact sheet
const sheet = document.createElement('canvas');
const cols = 3, rows = Math.ceil(shots.length / cols);
sheet.width = cols * W; sheet.height = rows * (H + 24);
const g = sheet.getContext('2d')!;
g.fillStyle = '#222'; g.fillRect(0, 0, sheet.width, sheet.height);
let loaded = 0;
shots.forEach((sh, i) => {
  const img = new Image();
  img.onload = () => {
    const x = (i % cols) * W, y = Math.floor(i / cols) * (H + 24);
    g.drawImage(img, x, y + 24);
    g.fillStyle = '#eee'; g.font = '15px sans-serif'; g.fillText(sh.label, x + 8, y + 17);
    if (++loaded === shots.length) { document.body.appendChild(sheet); (window as unknown as { done: boolean }).done = true; }
  };
  img.src = sh.url;
});
