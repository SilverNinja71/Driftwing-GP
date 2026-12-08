// Everest landmarks scratch: the foreground for previews (terrain without the massif, the cloud deck)
// as a wedge of ground in front of an eye, so silhouettes are judged against the real framing.
import * as THREE from 'three';
import { Kit, dump } from './helpers';
import { groundHeight, biomeAt } from './terrain';

const R = Math.PI / 180;
const C: Record<string, string> = {
  pasture: '#8d8a5a', moraine: '#7d756a', snow: '#e9eef4', rock: '#4f4b48', glacier: '#c9dbea', icefall: '#bcd3e6',
  icecap: '#e4edf5', tarn: '#3fb5b0', crevasse: '#6f8fae', rift: '#3e4a5a',
};

/** a wedge of terrain from `eye` over bearings [b0, b1], out to dmax; plus the cloud deck */
export function foreground(name: string, eye: [number, number, number], b0: number, b1: number, dmax = 6500, near = 15) {
  const k = new Kit(name);
  const pos: number[] = [], cols: number[] = [];
  const rings: number[] = [];
  for (let d = near; d < dmax; d *= 1.045) rings.push(d);
  const nb = Math.ceil((b1 - b0) / 0.6);
  const P: THREE.Vector3[][] = rings.map((d) => {
    const row: THREE.Vector3[] = [];
    for (let j = 0; j <= nb; j++) {
      const b = (b0 + ((b1 - b0) * j) / nb) * R;
      const x = eye[0] + Math.sin(b) * d, z = eye[2] - Math.cos(b) * d;
      row.push(new THREE.Vector3(x, Math.max(groundHeight(x, z), 52), z));
    }
    return row;
  });
  const hx = (s: string) => parseInt(s.slice(1), 16);
  for (let i = 0; i + 1 < P.length; i++) for (let j = 0; j < nb; j++) {
    const a = P[i][j], b = P[i][j + 1], c = P[i + 1][j], d = P[i + 1][j + 1];
    for (const [p, q, r] of [[a, c, b], [b, c, d]] as THREE.Vector3[][]) {
      const m = new THREE.Vector3().add(p).add(q).add(r).multiplyScalar(1 / 3);
      pos.push(p.x, p.y, p.z, q.x, q.y, q.z, r.x, r.y, r.z);
      if (m.y < 61) { cols.push(hx('#f4f1ee')); continue; } // the cloud deck (flat at 60 under the ground's 52 floor)
      const n = new THREE.Vector3().subVectors(q, p).cross(new THREE.Vector3().subVectors(r, p)).normalize();
      let bio = biomeAt(m.x, m.z, m.y);
      if (Math.abs(n.y) < 0.55 && bio !== 'glacier' && bio !== 'icecap') bio = 'rock';
      cols.push(hx(C[bio] ?? '#777777'));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  k.add(g, '#ffffff', 'T');
  k.parts[0].triCols = cols;
  dump(`out/fg_${name}`, [k]);
  return pos.length / 9;
}

if (process.argv[1]?.endsWith('scene.ts')) {
  console.log('grid', foreground('grid', [0, 102.5, 30], -40, 40));
  console.log('mouth', foreground('mouth', [172.7, 293.2, -2878], -45, 45, 3800, 8));
  console.log('col', foreground('col', [127.6, 301.5, -3282.4], -45, 45, 3400, 8));
  console.log('lantern', foreground('lantern', [0, 103.5, -60], 140, 200, 4200, 30));
  console.log('basecamp', foreground('basecamp', [200, 126, -1100], -40, 40, 5500, 10));
}
