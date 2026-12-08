// Headless preview of the landmark builders: a few fixed views rendered to one contact sheet.
import * as THREE from 'three';
import * as K from './kit.ts';

const W = 640, H = 400;
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

function meshOf(acc: K.Acc) {
  const m = new THREE.Mesh(acc.geometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0 }));
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

function scene(sunDir: THREE.Vector3, sunCol: number, skyTop: number, skyBot: number, ground: number) {
  const s = new THREE.Scene();
  const c = document.createElement('canvas'); c.width = 2; c.height = 256;
  const g = c.getContext('2d')!; const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#' + skyTop.toString(16).padStart(6, '0')); gr.addColorStop(1, '#' + skyBot.toString(16).padStart(6, '0'));
  g.fillStyle = gr; g.fillRect(0, 0, 2, 256);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  s.background = tex;
  s.add(new THREE.HemisphereLight(skyTop, 0x6b5a48, 0.9));
  const sun = new THREE.DirectionalLight(sunCol, 2.6);
  sun.position.copy(sunDir).multiplyScalar(200); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const cam = sun.shadow.camera as THREE.OrthographicCamera; cam.left = -60; cam.right = 60; cam.top = 60; cam.bottom = -60; cam.far = 500;
  sun.shadow.bias = -0.0004;
  s.add(sun);
  const gnd = new THREE.Mesh(new THREE.CircleGeometry(400, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: ground, roughness: 1 }));
  gnd.position.y = -0.02; gnd.receiveShadow = true; s.add(gnd);
  return s;
}

const shots: { label: string; url: string }[] = [];
function shoot(label: string, s: THREE.Scene, eye: [number, number, number], at: [number, number, number], fov = 40) {
  const cam = new THREE.PerspectiveCamera(fov, W / H, 0.5, 3000);
  cam.position.set(...eye); cam.lookAt(...at);
  renderer.render(s, cam);
  shots.push({ label, url: renderer.domElement.toDataURL('image/png') });
}

// 1-2: the Parthenon in late gold light, from the west-north-west (the classic Propylaia view) and the south-west
{
  const s = scene(new THREE.Vector3(-0.97, 0.12, -0.2).normalize(), 0xffc58a, 0x9fb6d8, 0xf3d2a8, 0x9a8466);
  const a = new K.Acc(); K.doricTemple(a, K.T(0, 0, 0), K.parthenonSpec(), 0); s.add(meshOf(a));
  shoot('Parthenon LOD0, from the north-west', s, [-70, 9, -42], [0, 8, 0]);
  shoot('Parthenon LOD0, from the south-west (fallen south flank)', s, [-38, 6, 64], [4, 7, 0]);
  const b = new K.Acc(); K.doricTemple(b, K.T(0, 0, 0), K.parthenonSpec(), 1);
  const s2 = scene(new THREE.Vector3(-0.97, 0.12, -0.2).normalize(), 0xffc58a, 0x9fb6d8, 0xf3d2a8, 0x9a8466); s2.add(meshOf(b));
  shoot('Parthenon LOD1 (3.5k tris), 260 m', s2, [-230, 40, -120], [0, 8, 0], 12);
}
// 3: the Temple of Helios against the sun, from the east along its axis (sun 2 degrees up behind)
{
  const s = scene(new THREE.Vector3(-1, 0.035, 0).normalize(), 0xffa860, 0x6f86b8, 0xffb27a, 0x6e5a48);
  const a = new K.Acc(); K.doricTemple(a, K.T(0, 0, 0), K.heliosSpec(), 0); s.add(meshOf(a));
  shoot('Temple of Helios from the east, sun behind', s, [62, 3.2, 3], [0, 6, 0], 38);
  shoot('Temple of Helios from the north-east', s, [40, 12, -46], [0, 4, 0], 40);
}
// 4: the Propylaia from the road, the Nike bastion on the right
{
  const s = scene(new THREE.Vector3(-0.8, 0.35, 0.4).normalize(), 0xffd2a0, 0x9fb6d8, 0xf3d2a8, 0x9a8466);
  const a = new K.Acc(); K.propylaia(a, K.T(0, 0, 0), 21, 1.8, 0); K.pictureHall(a, K.T(0, 0, 0), -1, 21, 0); K.nikeBastion(a, K.T(-22, 0, 21), 0); s.add(meshOf(a));
  shoot("Propylaia from the road (21 m clear)", s, [-60, 6, -6], [10, 6, 0], 50);
}
// 5: the maiden temple from the Sacred Way
{
  const s = scene(new THREE.Vector3(-0.6, 0.5, 0.6).normalize(), 0xffe0b8, 0x9fb6d8, 0xf3d2a8, 0x9a8466);
  const a = new K.Acc(); K.maidenTemple(a, K.T(0, 0, 0), 0); s.add(meshOf(a));
  shoot('Maiden temple from the road (porches)', s, [18, 4, -32], [0, 4, -4], 45);
}
// 6: a Cycladic cluster with the Church of the Balcony, the bell tower and windmills
{
  const s = scene(new THREE.Vector3(-0.9, 0.3, 0.3).normalize(), 0xffc890, 0x8fa8d0, 0xf2c8a0, 0x8a6a52);
  const a = new K.Acc();
  K.balconyChurch(a, K.T(0, 0, 0), 0);
  K.bellTower(a, K.T(-14, 0, 6), 0);
  const kinds = ['cube', 'stack', 'vault', 'stack', 'cube', 'stack', 'cave', 'vault'] as const;
  for (let i = 0; i < 40; i++) {
    const x = 14 + (i % 8) * 7.5 + K.hash(i, 1) * 2, z = -18 + Math.floor(i / 8) * 8 + K.hash(i, 2) * 2;
    const y = Math.max(0, (z + 18) * 0.35);
    K.house(a, { x, z, y, w: 3 + K.hash(i, 3) * 5, d: 3.5 + K.hash(i, 4) * 3, h: 3 + K.hash(i, 5) * 2.5, rot: (K.hash(i, 6) - 0.5) * 0.3, kind: kinds[i % 8], seed: i, lit: 0 }, 0);
  }
  for (let i = 0; i < 3; i++) K.millTower(a, K.T(-40 - i * 12, 0, -30), 0);
  s.add(meshOf(a));
  for (let i = 0; i < 3; i++) {
    const wa = new K.Acc(); K.millWheel(wa, 0); const wm = meshOf(wa);
    wm.position.set(-40 - i * 12, 7.2, -30 + 3.3); wm.rotation.z = i * 0.4; s.add(wm);
  }
  shoot('Asprochori kit: church, belfry, houses, mills', s, [-20, 22, -78], [10, 4, 0], 50);
}
// 7: the theatre from the grid side (low skene)
{
  const s = scene(new THREE.Vector3(-0.7, 0.4, 0.5).normalize(), 0xffd8a8, 0x9fb6d8, 0xf3d2a8, 0x9a8466);
  const a = new K.Acc();
  K.theatre(a, K.T(0, -19, 0), { orchR: 12, outerR: 62, y: 19, rake: 0.43, spread: 2.2, row: 2.2, diazoma: 36, wedges: 8 }, 0);
  K.stageRuin(a, K.T(0, -19, 0), 19, 0);
  s.add(meshOf(a));
  shoot('Theatre from the south (low stage ruin)', s, [10, 6, 70], [0, 8, -20], 55);
}
// 8: the kamara over the road, a kaiki
{
  const s = scene(new THREE.Vector3(-0.8, 0.3, 0.5).normalize(), 0xffc890, 0x8fa8d0, 0xf2c8a0, 0x8a6a52);
  const a = new K.Acc(); K.kamara(a, K.T(0, 0, 0), 18.5, 9.5, 24, 0);
  K.kaiki(a, K.T(30, 0, 30), '#1f5fa8', 0); K.kaiki(a, K.T(36, 0, 28), '#d0a032', 0);
  s.add(meshOf(a));
  shoot('Kamara (18.5 m opening, 24 m vault) + kaikia', s, [2, 2.5, -42], [6, 5, 0], 60);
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
    if (++loaded === shots.length) {
      document.body.appendChild(sheet);
      (window as unknown as { done: boolean }).done = true;
    }
  };
  img.src = sh.url;
});
