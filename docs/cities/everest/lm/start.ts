// Everest landmarks scratch: the start area composed from the prototype kits (preview only).
import * as THREE from 'three';
import { Kit, dump, sbox } from './helpers';
import { gompa, whiteChorten, chorten, maniModule, wheelBay, kaniGate, darchor, lodge, gantry, stand, deco, C, flag } from './kits';
import { groundHeight } from './terrain';
import { foreground } from './scene';

const all: Kit[] = [];
const put = (k: Kit, x: number, z: number, yaw = 0, dy = 0) => { k.place(x, groundHeight(x, z) + dy, z, yaw); all.push(k); return k; };
put(gompa(0), 64, 36);
// compound wall and the colonnade (front facing the road, -x)
const wallK = new Kit('wall');
for (const [z0, z1] of [[25, 80], [-8, 14]]) wallK.add(sbox(0.8, 2.6, z1 - z0, 0, 0, (z0 + z1) / 2), C.white);
put(wallK, 20, 0);
for (const z of [31, 41, 51, 61, 11, 5, -1]) put(wheelBay(0), 18, z, Math.PI / 2);
put(whiteChorten(0), 27, -96);
for (let z = -154; z > -400; z -= 8) put(maniModule(0), 19.5, z, Math.PI / 2);
put(chorten(0.35, 0), 19.5, -146); put(chorten(0.35, 0), 19.5, -404);
put(chorten(1, 0), 32.5, -485.7);
put(kaniGate(0), -26, -40);
put(darchor(12), 50, 36);
const village: [number, number, number][] = [[-38, 10, 0.1], [-52, 26, -0.2], [-40, 44, 0.15], [-66, 8, 0.3], [-72, 40, -0.1], [-58, 58, 0.2], [-86, 22, 0.05], [-90, 52, -0.25], [-48, -6, 0.2], [-78, -10, 0], [-100, 0, 0.3], [-62, 76, -0.1], [-30, 64, 0.2], [-96, 74, 0.1]];
const roofs = [C.green, C.tin, C.rtin];
village.forEach(([x, z, a], i) => put(lodge(0, roofs[i % 3]), x, z, Math.PI / 2 + a, 0));
put(gantry(22), 0, 24);
put(stand(), -20, 22, Math.PI / 2);
// a few flag strings: gompa roof to the courtyard corners (stand-in: flags along straight lines)
const fl = new Kit('flags');
const cols = [C.tblue, C.white, C.tred, C.tgreen, C.yellow];
const string = (a: THREE.Vector3, b: THREE.Vector3, n: number) => {
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, p = a.clone().lerp(b, t); p.y -= Math.sin(Math.PI * t) * a.distanceTo(b) * 0.06;
    const f = flag(); const yaw = Math.atan2(b.x - a.x, b.z - a.z) + Math.PI / 2;
    f.parts[0].col = cols[i % 5]; f.place(p.x, p.y, p.z, yaw); fl.take(f);
  }
};
const gy = groundHeight(64, 36);
for (const [x, z] of [[42, 18], [42, 54], [86, 18], [86, 54]]) string(new THREE.Vector3(80, gy + 24.5, 36), new THREE.Vector3(x, gy + 4, z), 40);
const wy = groundHeight(27, -96);
for (let a = 0; a < 8; a++) string(new THREE.Vector3(27, wy + 18, -96), new THREE.Vector3(27 + 15 * Math.cos(a * Math.PI / 4), wy + 1.5, -96 + 15 * Math.sin(a * Math.PI / 4)), 30);
all.push(fl);
deco.place(0, 0, 0); // (deco parts were built at kit origins; skip in the scene)
dump('out/start', all);
console.log('start area tris', all.reduce((s, k) => s + k.tris(), 0));
foreground('start', [-10, 108, 95], -60, 70, 2500, 6);
